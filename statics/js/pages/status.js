/* =========================================================
   DAROLFONUN SCHOOL
   STATUS PAGE (اطلاع‌رسانی تعطیلی و تغییر وضعیت فعالیت)
   ---------------------------------------------------------
   BACKEND CONNECTION: api.js -> getStatusNotices("active" | "archive")
   (GET /api/status-notices?state=... - پیشنهادی، پیاده‌سازی نشده)

   IMPORTANT:
   - فقط اطلاعیه‌های «منتشرشده» توسط مدیر مجاز نمایش داده می‌شوند.
     ثبت، تأیید، ویرایش، لغو و حذف سمت سرور و پنل مدیریت است.
   - اطلاعیه‌ی تعطیلی ساختگی نمایش داده نمی‌شود.
   ========================================================= */

import { getStatusNotices } from "../api.js";
import { createListView, el } from "../utils/helpers.js";
import { formatDate, isValidDate } from "../utils/date.js";
import { NOTICE_TYPE_LABELS, isNoticeValidNow } from "../components/notice-bar.js";

export function createStatusCard(notice) {

    const card = el("article", `status-card status-${notice.type in NOTICE_TYPE_LABELS ? notice.type : "other"}`);

    card.appendChild(el("span", "status-badge", NOTICE_TYPE_LABELS[notice.type] || NOTICE_TYPE_LABELS.other));
    card.appendChild(el("h3", "status-title", String(notice.title || "بدون عنوان")));

    if (notice.message) card.appendChild(el("p", "status-message", String(notice.message)));

    const dates = [];
    if (notice.startsAt && isValidDate(notice.startsAt)) dates.push(`از ${formatDate(notice.startsAt)}`);
    if (notice.endsAt && isValidDate(notice.endsAt)) dates.push(`تا ${formatDate(notice.endsAt)}`);
    if (dates.length) card.appendChild(el("p", "status-dates", dates.join(" ")));

    return card;
}

function initSection(listId, prefix, state, texts, filter) {

    const list = document.getElementById(listId);
    if (!list) return;

    const view = createListView({
        list,
        prefix,
        loadingText: "در حال دریافت اطلاعیه‌ها...",
        emptyTitle: texts.emptyTitle,
        emptyText: texts.emptyText,
        errorTitle: "دریافت اطلاعیه‌ها با مشکل مواجه شد.",
        onRetry: load
    });

    async function load() {
        view.showLoading();
        try {
            const items = (await getStatusNotices(state)).filter(filter);
            if (items.length === 0) { view.showEmpty(); return; }
            view.showItems(items.map(createStatusCard));
        } catch (error) {
            console.warn(`Status notices (${state}) could not be loaded:`, error.message);
            view.showError();
        }
    }

    load();
}

export function initializeStatusPage() {

    initSection("status-active", "status-active", "active", {
        emptyTitle: "در حال حاضر اطلاعیه‌ی تعطیلی یا تغییر وضعیتی ثبت نشده است.",
        emptyText: "اطلاعیه‌های رسمی پس از تأیید مدیریت هنرستان در این قسمت نمایش داده می‌شوند."
    }, notice => isNoticeValidNow(notice));

    initSection("status-archive", "status-archive", "archive", {
        emptyTitle: "آرشیوی برای نمایش وجود ندارد.",
        emptyText: "اطلاعیه‌های گذشته پس از پایان اعتبار در این قسمت نگهداری می‌شوند."
    }, () => true);
}
