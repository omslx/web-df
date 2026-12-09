/* =========================================================
   DAROLFONUN SCHOOL
   LIBRARY PAGE (کتابخانه‌ی دیجیتال)
   ---------------------------------------------------------
   BACKEND CONNECTION: api.js -> getLibraryList()
   (GET /api/library - پیشنهادی، هنوز پیاده‌سازی نشده)

   IMPORTANT:
   - منبع ساختگی ساخته نمی‌شود. فیلترها (رشته، دسته) از خود داده‌ی
     واقعی ساخته می‌شوند، نه از فهرست ثابت.
   - فقط آدرس داخلی یا https برای فایل پذیرفته می‌شود.
   - بارگذاری، ویرایش و آرشیو منابع از پنل مدیریت (بک‌اند) انجام می‌شود.
   ========================================================= */

import { getLibraryList } from "../api.js";
import { createListView, el } from "../utils/helpers.js";
import { normalize } from "../utils/search.js";

function safeFileUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    const source = value.trim();
    if (source.startsWith("/") && !source.startsWith("//")) return source;
    try { return new URL(source).protocol === "https:" ? source : null; } catch { return null; }
}

export function formatFileSize(bytes) {
    const size = Number(bytes);
    if (!Number.isFinite(size) || size <= 0) return "";
    if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024)).toLocaleString("fa-IR")} کیلوبایت`;
    return `${(size / 1024 / 1024).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} مگابایت`;
}

export function createLibraryCard(item) {

    const card = el("article", "library-card");

    const top = el("div", "library-card-top");
    if (item.format) top.appendChild(el("span", "library-badge", String(item.format).toUpperCase()));
    if (item.category) top.appendChild(el("span", "library-category", String(item.category)));
    card.appendChild(top);

    card.appendChild(el("h3", "library-card-title", String(item.title || "منبع بدون عنوان")));

    if (item.description) card.appendChild(el("p", "library-card-text", String(item.description)));

    const meta = [item.fieldName, formatFileSize(item.fileSize)].filter(Boolean).join(" • ");
    if (meta) card.appendChild(el("p", "library-card-meta", meta));

    const url = safeFileUrl(item.fileUrl);
    const actions = el("div", "library-actions");

    if (url) {
        if (String(item.format).toLowerCase() === "pdf") {
            const view = el("a", "btn btn-outline", "مشاهده");
            view.href = url;
            view.target = "_blank";
            view.rel = "noopener noreferrer";
            actions.appendChild(view);
        }
        const download = el("a", "btn btn-primary", "دانلود");
        download.href = url;
        download.setAttribute("download", "");
        actions.appendChild(download);
    } else {
        actions.appendChild(el("p", "library-card-meta", "فایل این منبع در دسترس نیست."));
    }

    card.appendChild(actions);
    return card;
}

export function initializeLibraryPage() {

    const list = document.getElementById("library-list");
    const queryInput = document.getElementById("library-query");
    const fieldSelect = document.getElementById("library-field");
    const categorySelect = document.getElementById("library-category");
    const count = document.getElementById("library-count");
    const toolbar = document.getElementById("library-toolbar");
    if (!list) return;

    let all = [];

    const view = createListView({
        list,
        prefix: "library",
        loadingText: "در حال دریافت منابع...",
        emptyTitle: "هنوز منبعی در کتابخانه ثبت نشده است.",
        emptyText: "منابع آموزشی پس از بارگذاری توسط مدیریت هنرستان در این بخش نمایش داده می‌شوند.",
        errorTitle: "دریافت منابع با مشکل مواجه شد.",
        onRetry: load
    });

    function fillSelect(select, values, allLabel) {
        if (!select) return;
        select.replaceChildren(new Option(allLabel, ""));
        values.forEach(value => select.appendChild(new Option(value, value)));
    }

    function apply() {
        const q = normalize(queryInput ? queryInput.value : "");
        const field = fieldSelect ? fieldSelect.value : "";
        const category = categorySelect ? categorySelect.value : "";

        const visible = all.filter(item =>
            (!field || item.fieldName === field) &&
            (!category || item.category === category) &&
            (!q || normalize(`${item.title} ${item.description || ""}`).includes(q))
        );

        if (count) count.textContent = `${visible.length.toLocaleString("fa-IR")} منبع`;

        if (visible.length === 0) {
            view.showEmpty();
            return;
        }
        view.showItems(visible.map(createLibraryCard));
    }

    async function load() {
        view.showLoading();
        if (toolbar) toolbar.hidden = true;
        try {
            all = await getLibraryList();
            if (all.length === 0) { view.showEmpty(); return; }

            fillSelect(fieldSelect, [...new Set(all.map(i => i.fieldName).filter(Boolean))], "همه‌ی رشته‌ها");
            fillSelect(categorySelect, [...new Set(all.map(i => i.category).filter(Boolean))], "همه‌ی دسته‌ها");
            if (toolbar) toolbar.hidden = false;
            apply();
        } catch (error) {
            console.warn("Library could not be loaded:", error.message);
            view.showError();
        }
    }

    [queryInput, fieldSelect, categorySelect].forEach(control => control && control.addEventListener("input", apply));
    const form = document.getElementById("library-form");
    if (form) form.addEventListener("submit", event => event.preventDefault());

    load();
}
