/* =========================================================
   DAROLFONUN SCHOOL
   COMPONENT: DISPLAY CONTROLS (حالت تیره/روشن و اندازه‌ی متن)
   ---------------------------------------------------------
   - دکمه‌ی تغییر تم در هدر (روشن ⇄ تیره)، با ذخیره در localStorage
   - منوی اندازه‌ی متن (کوچک / عادی / بزرگ)
   - اگر کاربر انتخابی نکرده باشد، تنظیم سیستم‌عامل دنبال می‌شود.
   - تم قبل از رسم صفحه توسط theme-init.js اعمال شده است.
   ========================================================= */

import { el } from "../utils/helpers.js";

const THEME_KEY = "theme";
const SCALE_KEY = "fontscale";
const SCALES = [{ value: "100", label: "عادی" }, { value: "112", label: "بزرگ" }, { value: "125", label: "خیلی بزرگ" }];

function readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key, value) {
    try { localStorage.setItem(key, value); } catch { /* اختیاری */ }
}

function svg(markup) {
    const wrapper = document.createElement("span");
    wrapper.className = "icon";
    wrapper.setAttribute("aria-hidden", "true");
    // markup ثابت و داخلی است (نه داده‌ی کاربر)
    const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" focusable="false">${markup}</svg>`, "image/svg+xml");
    wrapper.appendChild(document.importNode(doc.documentElement, true));
    return wrapper;
}

/* ---------- THEME ---------- */

function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0E1022" : "#4F46E5");
}

function createThemeToggle() {

    const button = el("button", "header-icon-btn theme-toggle");
    button.type = "button";

    // ماه (نمایش در حالت روشن) و خورشید (نمایش در حالت تیره)
    button.append(
        svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
        svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')
    );
    button.children[0].classList.add("icon-moon");
    button.children[1].classList.add("icon-sun");

    function refresh() {
        const dark = currentTheme() === "dark";
        button.setAttribute("aria-label", dark ? "تغییر به حالت روشن" : "تغییر به حالت تیره");
        button.setAttribute("aria-pressed", String(dark));
        button.title = dark ? "حالت روشن" : "حالت تیره";
    }

    button.addEventListener("click", () => {
        const next = currentTheme() === "dark" ? "light" : "dark";
        applyTheme(next);
        writeStorage(THEME_KEY, next);
        refresh();
    });

    // اگر کاربر انتخابی نکرده، با تغییر تنظیم سیستم هماهنگ شود
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", event => {
        if (readStorage(THEME_KEY)) return;
        applyTheme(event.matches ? "dark" : "light");
        refresh();
    });

    refresh();
    return button;
}

/* ---------- FONT SCALE ---------- */

function currentScale() {
    const stored = readStorage(SCALE_KEY);
    return SCALES.some(s => s.value === stored) ? stored : "100";
}

function applyScale(value) {
    document.documentElement.style.fontSize = value === "100" ? "" : `${value}%`;
}

function createScaleGroup(onChange) {

    const group = el("div", "scale-group");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "اندازه‌ی متن");

    const buttons = SCALES.map(scale => {
        const button = el("button", "scale-option", scale.label);
        button.type = "button";
        button.dataset.value = scale.value;
        button.addEventListener("click", () => {
            applyScale(scale.value);
            writeStorage(SCALE_KEY, scale.value);
            document.querySelectorAll(".scale-option").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.value === scale.value)));
            if (onChange) onChange();
        });
        return button;
    });

    buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.value === currentScale())));
    group.append(...buttons);
    return group;
}

function createScaleMenu() {

    const wrapper = el("div", "scale-menu");

    const toggle = el("button", "header-icon-btn scale-toggle", "Aa");
    toggle.type = "button";
    toggle.setAttribute("aria-label", "اندازه‌ی متن");
    toggle.setAttribute("aria-haspopup", "true");
    toggle.setAttribute("aria-expanded", "false");

    const popover = el("div", "scale-popover");
    popover.hidden = true;
    popover.appendChild(createScaleGroup(() => close()));

    function close() {
        popover.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", () => {
        const willOpen = popover.hidden;
        popover.hidden = !willOpen;
        toggle.setAttribute("aria-expanded", String(willOpen));
    });

    document.addEventListener("click", event => { if (!wrapper.contains(event.target)) close(); });
    wrapper.addEventListener("keydown", event => { if (event.key === "Escape") { close(); toggle.focus(); } });

    wrapper.append(toggle, popover);
    return wrapper;
}

/* ---------- INIT ---------- */

export function initializeDisplayControls() {

    const actions = document.querySelector(".header-actions");
    if (!actions || actions.querySelector(".theme-toggle")) return;

    applyScale(currentScale());

    const search = actions.querySelector(".header-search-toggle");
    const anchor = search ? search.nextSibling : actions.firstChild;

    actions.insertBefore(createThemeToggle(), anchor);
    actions.insertBefore(createScaleMenu(), anchor);

    // در موبایل، منوی اندازه‌ی متن داخل منوی اصلی هم قرار می‌گیرد
    const mobileNav = document.querySelector(".mobile-nav");
    if (mobileNav && !mobileNav.querySelector(".mobile-display")) {
        const row = el("div", "mobile-display");
        row.append(el("span", "mobile-display-label", "اندازه‌ی متن"), createScaleGroup());
        mobileNav.appendChild(row);
    }
}
