/* =========================================================
   DAROLFONUN SCHOOL
   NEWS PAGE (فهرست اخبار)
   ---------------------------------------------------------
   BACKEND CONNECTION: داده از data.js -> getNewsList()
   (GET /api/news - پیشنهادی، هنوز پیاده‌سازی نشده)

   IMPORTANT: هیچ خبر ساختگی نمایش داده نمی‌شود.
   اگر بک‌اند در دسترس نباشد، حالت خطا با «تلاش دوباره» دیده می‌شود.
   ========================================================= */

import { getNewsList, ROUTES } from "../api.js";
import { formatDate, isValidDate } from "../utils/date.js";
import { safeImageSource, createListView } from "../utils/helpers.js";

const NEWS_PLACEHOLDER = "/statics/images/placeholders/news-placeholder.svg";

/**
 * ساخت کارت یک خبر (فقط با DOM امن).
 * API DATA: فیلدهای نرمال‌شده‌ی خبر؛ نگاشت نام‌ها در api.js (بخش FIELD MAPPING).
 */
export function createNewsCard(item) {

    const title = String(item.title || "بدون عنوان");

    const card = document.createElement("article");
    card.className = "news-card";

    const image = document.createElement("img");
    image.className = "news-card-image";
    image.src = safeImageSource(item.imageUrl, NEWS_PLACEHOLDER);
    image.alt = title;
    image.width = 640;
    image.height = 400;
    image.loading = "lazy";
    image.addEventListener("error", () => { image.src = NEWS_PLACEHOLDER; }, { once: true });

    const content = document.createElement("div");
    content.className = "news-card-content";

    const rawDate = item.publishedAt;
    if (rawDate && isValidDate(rawDate)) {
        const date = document.createElement("time");
        date.className = "news-card-date";
        date.dateTime = new Date(rawDate).toISOString();
        date.textContent = formatDate(rawDate);
        content.appendChild(date);
    }

    const heading = document.createElement("h3");
    heading.className = "news-card-title";

    // لینک جزئیات فقط وقتی شناسه‌ی واقعی وجود دارد
    if (item.id !== undefined && item.id !== null && item.id !== "") {
        const link = document.createElement("a");
        link.href = ROUTES.newsDetail(item.id);
        link.textContent = title;
        heading.appendChild(link);
    } else {
        heading.textContent = title;
    }
    content.appendChild(heading);

    const summary = item.summary;
    if (summary) {
        const paragraph = document.createElement("p");
        paragraph.className = "news-card-description";
        paragraph.textContent = String(summary);
        content.appendChild(paragraph);
    }

    card.append(image, content);
    return card;
}

export function initializeNewsPage() {

    const list = document.getElementById("news-list");
    if (!list) return;

    const view = createListView({
        list,
        prefix: "news",
        loadingText: "در حال دریافت اخبار...",
        emptyTitle: "هنوز خبری منتشر نشده است.",
        emptyText: "اخبار و رویدادهای جدید هنرستان پس از انتشار در این بخش قرار می‌گیرند.",
        errorTitle: "دریافت اخبار با مشکل مواجه شد.",
        errorText: "لطفاً کمی بعد دوباره تلاش کنید.",
        onRetry: load
    });

    async function load() {
        view.showLoading();
        try {
            const news = await getNewsList();
            if (news.length === 0) { view.showEmpty(); return; }
            view.showItems(news.map(createNewsCard));
        } catch (error) {
            console.warn("News could not be loaded:", error.message);
            view.showError();
        }
    }

    load();
}
