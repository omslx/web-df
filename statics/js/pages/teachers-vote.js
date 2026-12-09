/* =========================================================
   DAROLFONUN SCHOOL
   TEACHERS VOTE (نظرسنجی مدرسان - آماده‌ی اتصال)
   ---------------------------------------------------------
   IMPORTANT:
   این ماژول عمداً هیچ درخواستی به سرور ارسال نمی‌کند.
   - endpoint ثبت رأی هنوز وجود ندارد و تأیید نشده است.
   - طبق ماده ۲۱ قوانین، روش جلوگیری از رأی تکراری باید ابتدا
     توسط تیم (محمدامین) طراحی شود؛ غیرفعال‌کردن دکمه کافی نیست.
   - هرگز پیام «رأی ثبت شد» نمایش داده نمی‌شود.

   TODO (BACKEND CONNECTION):
   رأی‌گیری تا زمان تصویب قرارداد احراز هویت و جلوگیری از رأی تکراری غیرفعال می‌ماند.
   این ماژول نباید پیام ثبت رأی موفق نمایش دهد یا درخواست رأی ارسال کند.
   ========================================================= */

// DO NOT REMOVE: تا تأیید قرارداد API باید false بماند.
const VOTING_CONTRACT_APPROVED = false;

export function initializeTeachersVote() {

    const form = document.getElementById("teacher-vote-form");

    // در حال حاضر صفحه فرم رأی‌گیری ندارد؛ بی‌خطر خارج می‌شویم.
    if (!form) return;

    const message = document.getElementById("vote-message");

    // همه‌ی کنترل‌های فرم تا آماده‌شدن بک‌اند غیرفعال می‌شوند.
    if (!VOTING_CONTRACT_APPROVED) {

        form.querySelectorAll("input, select, button, textarea")
            .forEach(control => { control.disabled = true; });

        if (message) {
            message.hidden = false;
            message.className = "vote-message info";
            message.textContent = "نظرسنجی هنوز فعال نشده است و رأی‌ها در حال حاضر ثبت نمی‌شوند.";
        }

        form.addEventListener("submit", event => event.preventDefault());
    }
}
