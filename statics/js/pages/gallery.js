/* =========================================================
   DAROLFONUN SCHOOL
   GALLERY PAGE (گالری تصاویر)
   ---------------------------------------------------------
   BACKEND CONNECTION: api.js -> getGalleryList()
   (GET /api/gallery - پیشنهادی، هنوز پیاده‌سازی نشده)

   IMPORTANT:
   - عکس ساختگی نمایش داده نمی‌شود؛ تصاویر از پنل مدیریت می‌آیند.
   - نمای بزرگ: کلیدهای ← → و Esc، کشیدن انگشت، بازگشت فوکوس.
   ========================================================= */

import { getGalleryList } from "../api.js";
import { createListView, el, safeImageSource } from "../utils/helpers.js";

const PLACEHOLDER = "/statics/images/placeholders/news-placeholder.svg";
const SWIPE_DISTANCE = 50;

/* ---------- LIGHTBOX ---------- */

function createLightbox() {

    const root = el("div", "lightbox");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "نمای بزرگ تصویر");
    root.hidden = true;

    const backdrop = el("div", "lightbox-backdrop");
    const figure = el("figure", "lightbox-figure");
    const image = el("img", "lightbox-image");
    const caption = el("figcaption", "lightbox-caption");
    const counter = el("span", "lightbox-counter");
    figure.append(image, caption);

    const close = el("button", "lightbox-btn lightbox-close", "✕");
    close.type = "button";
    close.setAttribute("aria-label", "بستن");

    const prev = el("button", "lightbox-btn lightbox-prev", "›");
    prev.type = "button";
    prev.setAttribute("aria-label", "تصویر قبلی");

    const next = el("button", "lightbox-btn lightbox-next", "‹");
    next.type = "button";
    next.setAttribute("aria-label", "تصویر بعدی");

    root.append(backdrop, figure, counter, close, prev, next);
    document.body.appendChild(root);

    let items = [];
    let index = 0;
    let opener = null;
    let touchStartX = null;

    function show(i) {
        index = (i + items.length) % items.length;
        const item = items[index];
        image.src = safeImageSource(item.imageUrl, PLACEHOLDER);
        image.alt = item.alt || item.title || "تصویر گالری";
        caption.textContent = item.title || "";
        counter.textContent = `${(index + 1).toLocaleString("fa-IR")} از ${items.length.toLocaleString("fa-IR")}`;
        prev.hidden = next.hidden = items.length < 2;
    }

    function open(list, startIndex, trigger) {
        items = list;
        opener = trigger;
        show(startIndex);
        root.hidden = false;
        document.body.classList.add("lightbox-open");
        close.focus();
    }

    function hide() {
        if (root.hidden) return;
        root.hidden = true;
        document.body.classList.remove("lightbox-open");
        image.removeAttribute("src");
        if (opener) opener.focus();
    }

    close.addEventListener("click", hide);
    backdrop.addEventListener("click", hide);
    next.addEventListener("click", () => show(index + 1));
    prev.addEventListener("click", () => show(index - 1));

    root.addEventListener("keydown", event => {
        if (event.key === "Escape") { event.preventDefault(); hide(); }
        // جهت صفحه راست‌به‌چپ است: چپ = بعدی، راست = قبلی
        else if (event.key === "ArrowLeft") { event.preventDefault(); show(index + 1); }
        else if (event.key === "ArrowRight") { event.preventDefault(); show(index - 1); }
        else if (event.key === "Tab") {
            const focusable = [close, ...(items.length > 1 ? [prev, next] : [])];
            const first = focusable[0], last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
    });

    figure.addEventListener("touchstart", event => { touchStartX = event.touches[0].clientX; }, { passive: true });
    figure.addEventListener("touchend", event => {
        if (touchStartX === null) return;
        const dx = event.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(dx) < SWIPE_DISTANCE) return;
        show(index + (dx < 0 ? 1 : -1));       // کشیدن به چپ = بعدی (راست‌به‌چپ)
    }, { passive: true });

    return { open };
}

/* ---------- PAGE ---------- */

function createThumb(item, onOpen) {

    const button = el("button", "gallery-item");
    button.type = "button";
    button.setAttribute("aria-label", `نمایش بزرگ: ${item.title || "تصویر"}`);

    const image = el("img", "gallery-thumb");
    image.src = safeImageSource(item.thumbUrl || item.imageUrl, PLACEHOLDER);
    image.alt = item.alt || item.title || "تصویر گالری";
    image.width = Number(item.width) > 0 ? Number(item.width) : 640;
    image.height = Number(item.height) > 0 ? Number(item.height) : 480;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => { image.src = PLACEHOLDER; }, { once: true });

    button.appendChild(image);
    button.addEventListener("click", () => onOpen(button));
    return button;
}

export function initializeGalleryPage() {

    const list = document.getElementById("gallery-grid");
    const filters = document.getElementById("gallery-filters");
    if (!list) return;

    const lightbox = createLightbox();
    let all = [];
    let activeCategory = "";

    const view = createListView({
        list,
        prefix: "gallery",
        loadingText: "در حال دریافت تصاویر...",
        emptyTitle: "هنوز تصویری در گالری ثبت نشده است.",
        emptyText: "تصاویر پس از بارگذاری توسط مدیریت هنرستان در این بخش نمایش داده می‌شوند.",
        errorTitle: "دریافت تصاویر با مشکل مواجه شد.",
        onRetry: load
    });

    function render() {
        const visible = activeCategory ? all.filter(i => i.category === activeCategory) : all;
        if (visible.length === 0) { view.showEmpty(); return; }
        view.showItems(visible.map((item, i) => createThumb(item, trigger => lightbox.open(visible, i, trigger))));
    }

    function buildFilters() {
        if (!filters) return;
        const categories = [...new Set(all.map(i => i.category).filter(Boolean))];
        filters.hidden = categories.length < 2;
        filters.replaceChildren();
        if (categories.length < 2) return;

        ["", ...categories].forEach(category => {
            const chip = el("button", "chip", category || "همه");
            chip.type = "button";
            chip.setAttribute("aria-pressed", String(category === activeCategory));
            chip.addEventListener("click", () => {
                activeCategory = category;
                filters.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(c === chip)));
                render();
            });
            filters.appendChild(chip);
        });
    }

    async function load() {
        view.showLoading();
        try {
            all = (await getGalleryList()).filter(i => i.imageUrl);
            if (all.length === 0) { view.showEmpty(); return; }
            buildFilters();
            render();
        } catch (error) {
            console.warn("Gallery could not be loaded:", error.message);
            view.showError();
        }
    }

    load();
}
