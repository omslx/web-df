/* =========================================================
   DAROLFONUN SCHOOL
   ANNOUNCEMENTS PAGE (اطلاعیه‌ها)
   ---------------------------------------------------------
   BACKEND CONNECTION: data.js -> getAnnouncementsList()
   (GET /api/announcements - پیشنهادی، هنوز پیاده‌سازی نشده)

   IMPORTANT: اولویت/وضعیت فقط در صورت وجود در داده‌ی واقعی نمایش
   داده می‌شود؛ اطلاعیه‌ی ساختگی ساخته نمی‌شود.
   ========================================================= */

import { getAnnouncementsList } from "../api.js";
import { createListView } from "../utils/helpers.js";
import { formatDate, isValidDate } from "../utils/date.js";

export function createAnnouncementCard(item) {

    const card = document.createElement("article");
    card.className = "announcement-card";

    // API DATA: دسته‌بندی/نوع اطلاعیه (فقط اگر ارسال شده باشد)
    const category = item.category;
    if (category) {
        const badge = document.createElement("span");
        badge.className = "announcement-category";
        badge.textContent = String(category);
        card.appendChild(badge);
    }

    const title = document.createElement("h3");
    title.className = "announcement-title";
    title.textContent = String(item.title || "بدون عنوان");
    card.appendChild(title);

    const rawDate = item.publishedAt;
    if (rawDate && isValidDate(rawDate)) {
        const date = document.createElement("time");
        date.className = "announcement-date";
        date.dateTime = new Date(rawDate).toISOString();
        date.textContent = formatDate(rawDate);
        card.appendChild(date);
    }

    const text = item.description;
    if (text) {
        const paragraph = document.createElement("p");
        paragraph.className = "announcement-description";
        paragraph.textContent = String(text);
        card.appendChild(paragraph);
    }

    return card;
}

export function initializeAnnouncementsPage() {

    const list = document.getElementById("announcements-list");
    if (!list) return;

    const view = createListView({
        list,
        prefix: "announcements",
        loadingText: "در حال دریافت اطلاعیه‌ها...",
        emptyTitle: "در حال حاضر اطلاعیه‌ای ثبت نشده است.",
        emptyText: "اطلاعیه‌های جدید پس از ثبت توسط مدیریت هنرستان در این قسمت نمایش داده می‌شوند.",
        errorTitle: "دریافت اطلاعیه‌ها با مشکل مواجه شد.",
        onRetry: load
    });

    async function load() {
        view.showLoading();
        try {
            const items = await getAnnouncementsList();
            if (items.length === 0) { view.showEmpty(); return; }
            view.showItems(items.map(createAnnouncementCard));
        } catch (error) {
            console.warn("Announcements could not be loaded:", error.message);
            view.showError();
        }
    }

    load();
}
