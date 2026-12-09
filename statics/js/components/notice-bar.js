/* =========================================================
   DAROLFONUN SCHOOL
   COMPONENT: NOTICE BAR (اعلان برجسته‌ی تعطیلی و تغییر وضعیت)
   ---------------------------------------------------------
   BACKEND CONNECTION: api.js -> getStatusNotices("active")
   (GET /api/status-notices?state=active - پیشنهادی، پیاده‌سازی نشده)

   IMPORTANT:
   - اعلان ساختگی ساخته نمی‌شود؛ بدون داده یا بدون API چیزی نمایش
     داده نمی‌شود.
   - فقط موارد «منتشرشده» که سرور برمی‌گرداند نمایش داده می‌شوند
     (تأیید مدیر مجاز سمت سرور است).
   - اعتبار زمانی (شروع/پایان) علاوه بر سرور، اینجا هم بررسی می‌شود.
   - بستن اعلان فقط در همین نشست مرورگر یادآوری می‌شود.
   ========================================================= */

import { getStatusNotices } from "../api.js";
import { el } from "../utils/helpers.js";

export const NOTICE_TYPE_LABELS = Object.freeze({
    closure: "تعطیلی",
    hours_change: "تغییر ساعت فعالیت",
    remote_learning: "آموزش غیرحضوری",
    other: "اطلاعیه مهم"
});

export function isNoticeValidNow(notice, now = new Date()) {
    const start = notice.startsAt ? new Date(notice.startsAt) : null;
    const end = notice.endsAt ? new Date(notice.endsAt) : null;
    if (start && !Number.isNaN(start.getTime()) && now < start) return false;
    if (end && !Number.isNaN(end.getTime()) && now > end) return false;
    return true;
}

function dismissedKey(id) { return `notice-dismissed-${id}`; }

function wasDismissed(id) {
    try { return sessionStorage.getItem(dismissedKey(id)) === "1"; } catch { return false; }
}

function rememberDismissed(id) {
    try { sessionStorage.setItem(dismissedKey(id), "1"); } catch { /* اختیاری */ }
}

export async function initializeNoticeBar() {

    if (document.querySelector(".notice-bar")) return;

    let notices = [];
    try {
        notices = await getStatusNotices("active");
    } catch {
        return;     // بدون API: هیچ اعلانی ساخته نمی‌شود
    }

    const notice = notices.find(n => n.title && n.id !== undefined && isNoticeValidNow(n) && !wasDismissed(n.id));
    if (!notice) return;

    const bar = el("div", "notice-bar");
    bar.setAttribute("role", "status");

    const label = NOTICE_TYPE_LABELS[notice.type] || NOTICE_TYPE_LABELS.other;
    bar.appendChild(el("strong", "notice-bar-label", label));
    bar.appendChild(el("span", "notice-bar-text", String(notice.title)));

    const more = el("a", "notice-bar-link", "جزئیات");
    more.href = "/status";
    bar.appendChild(more);

    const close = el("button", "notice-bar-close", "✕");
    close.type = "button";
    close.setAttribute("aria-label", "بستن اعلان");
    close.addEventListener("click", () => { rememberDismissed(notice.id); bar.remove(); });
    bar.appendChild(close);

    document.body.insertBefore(bar, document.body.firstChild);
}
