/* =========================================================
   DAROLFONUN SCHOOL
   COMPONENT: HEADER SEARCH (جست‌وجوی هدر با پیشنهاد حین تایپ)
   ---------------------------------------------------------
   - دکمه‌ی جست‌وجو در هدر، پنجره‌ی جست‌وجو را باز می‌کند.
   - کلیدها: ↑ ↓ برای حرکت، Enter برای رفتن، Esc برای بستن،
     «/» برای باز کردن از هر جای صفحه.
   - ساخت DOM فقط با createElement/textContent (بدون innerHTML).
   ========================================================= */

import { search, defaultSuggestions, highlight } from "../utils/search.js";
import { safeImageSource } from "../utils/helpers.js";

const SEARCH_PAGE = "/search";
const DEBOUNCE_MS = 120;

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

export function initializeSearch() {

    const toggle = document.querySelector(".header-search-toggle");
    if (!toggle || document.getElementById("site-search")) return;

    /* ---------- DOM ---------- */

    const dialog = el("div", "site-search");
    dialog.id = "site-search";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "جست‌وجو در سایت");
    dialog.hidden = true;

    const backdrop = el("div", "site-search-backdrop");

    const panel = el("div", "site-search-panel");

    const form = el("form", "site-search-form");
    form.setAttribute("role", "search");
    form.action = SEARCH_PAGE;
    form.method = "get";

    const label = el("label", "visually-hidden", "عبارت جست‌وجو");
    label.htmlFor = "site-search-input";

    const input = el("input", "site-search-input");
    input.id = "site-search-input";
    input.name = "q";
    input.type = "search";
    input.autocomplete = "off";
    input.placeholder = "جست‌وجو در رشته‌ها، اخبار، اطلاعیه‌ها و ...";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", "site-search-list");
    input.maxLength = 100;

    const close = el("button", "site-search-close", "بستن");
    close.type = "button";

    form.append(label, input, close);

    const list = el("ul", "site-search-list");
    list.id = "site-search-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "پیشنهادها");

    const status = el("p", "site-search-status");
    status.setAttribute("role", "status");

    const all = el("a", "site-search-all", "نمایش همه‌ی نتایج");
    all.href = SEARCH_PAGE;
    all.hidden = true;

    panel.append(form, status, list, all);
    dialog.append(backdrop, panel);
    document.body.appendChild(dialog);

    /* ---------- STATE ---------- */

    let items = [];
    let activeIndex = -1;
    let timer = null;
    let requestId = 0;

    function setActive(index) {
        activeIndex = index;
        items.forEach((li, i) => {
            const isActive = i === index;
            li.classList.toggle("active", isActive);
            li.setAttribute("aria-selected", String(isActive));
        });
        if (index >= 0) {
            input.setAttribute("aria-activedescendant", items[index].id);
            items[index].scrollIntoView({ block: "nearest" });
        } else {
            input.removeAttribute("aria-activedescendant");
        }
    }

    function render(results, heading, query = "") {

        list.replaceChildren();
        items = [];

        let lastType = null;

        results.forEach((doc, i) => {

            // سرتیتر دسته (فقط وقتی نتیجه‌ی جست‌وجو دارد)
            if (query && doc.type !== lastType) {
                lastType = doc.type;
                const group = el("li", "site-search-group", doc.type);
                group.setAttribute("role", "presentation");
                list.appendChild(group);
            }

            const li = el("li", "site-search-item");
            li.id = `site-search-option-${i}`;
            li.setAttribute("role", "option");
            li.setAttribute("aria-selected", "false");

            const link = el("a", "site-search-link");
            link.href = doc.url;
            link.tabIndex = -1;

            if (doc.image) {
                const thumb = el("img", "site-search-thumb");
                thumb.src = safeImageSource(doc.image, "/statics/images/placeholders/news-placeholder.svg");
                thumb.alt = "";
                thumb.width = 44;
                thumb.height = 44;
                thumb.loading = "lazy";
                link.appendChild(thumb);
            }

            const text = el("span", "site-search-text");
            const title = el("span", "site-search-title");
            title.appendChild(highlight(doc.title, query));
            text.appendChild(title);

            if (doc.summary && query) {
                const summary = el("span", "site-search-summary");
                summary.textContent = String(doc.summary).slice(0, 90);
                text.appendChild(summary);
            }

            link.append(text, el("span", "site-search-type", doc.type));
            li.appendChild(link);
            li.addEventListener("mousemove", () => setActive(i));
            list.appendChild(li);
            items.push(li);
        });

        input.setAttribute("aria-expanded", String(results.length > 0));
        status.textContent = heading;
        setActive(-1);
    }

    async function update() {

        const query = input.value.trim();
        const current = ++requestId;

        if (!query) {
            render(defaultSuggestions(), "پیشنهادها");
            all.hidden = true;
            return;
        }

        const results = await search(query, 8);
        if (current !== requestId) return;      // پاسخ قدیمی نادیده گرفته شود

        all.hidden = false;
        all.href = `${SEARCH_PAGE}?q=${encodeURIComponent(query)}`;

        if (results.length) {
            render(results, "پیشنهادهای مرتبط", query);
        } else {
            // پیشنهاد جایگزین وقتی نتیجه‌ای پیدا نشد
            render(defaultSuggestions(), "نتیجه‌ای پیدا نشد. شاید این بخش‌ها به کارتان بیاید:");
        }
    }

    /* ---------- OPEN / CLOSE ---------- */

    function open() {
        dialog.hidden = false;
        document.body.classList.add("search-open");
        toggle.setAttribute("aria-expanded", "true");
        input.value = "";
        update();
        input.focus();
    }

    function closeDialog() {
        if (dialog.hidden) return;
        dialog.hidden = true;
        document.body.classList.remove("search-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
    }

    /* ---------- EVENTS ---------- */

    toggle.setAttribute("aria-haspopup", "dialog");
    toggle.setAttribute("aria-controls", "site-search");
    toggle.addEventListener("click", open);

    // دکمه‌های دیگر صفحه (مثل کادر جست‌وجوی hero) هم می‌توانند جست‌وجو را باز کنند
    document.querySelectorAll("[data-open-search]").forEach(trigger => trigger.addEventListener("click", open));
    backdrop.addEventListener("click", closeDialog);
    close.addEventListener("click", closeDialog);

    input.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(update, DEBOUNCE_MS);
    });

    form.addEventListener("submit", event => {
        // اگر گزینه‌ای انتخاب شده، مستقیم به همان صفحه برود
        if (activeIndex >= 0) {
            event.preventDefault();
            window.location.href = items[activeIndex].querySelector("a").href;
            return;
        }
        if (!input.value.trim()) event.preventDefault();
    });

    dialog.addEventListener("keydown", event => {

        if (event.key === "Escape") { event.preventDefault(); closeDialog(); return; }

        if (event.key === "ArrowDown" && items.length) {
            event.preventDefault();
            setActive((activeIndex + 1) % items.length);
        } else if (event.key === "ArrowUp" && items.length) {
            event.preventDefault();
            setActive(activeIndex <= 0 ? items.length - 1 : activeIndex - 1);
        } else if (event.key === "Tab") {
            // نگه‌داشتن فوکوس داخل پنجره
            const focusable = [input, close, ...(all.hidden ? [] : [all])];
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
    });

    // کلید «/» برای باز کردن، وقتی کاربر در حال تایپ نیست
    document.addEventListener("keydown", event => {
        const target = event.target;
        const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
        if (event.key === "/" && !typing && dialog.hidden && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();
            open();
        }
    });
}
