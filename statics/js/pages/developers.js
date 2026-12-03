/* =========================================================
   DAROLFONUN SCHOOL
   DEVELOPERS PAGE (توسعه‌دهندگان)
   ---------------------------------------------------------
   اطلاعات تیم (نام، نقش، لینک‌های تأییدشده) مستقیماً در
   developers.html نوشته شده است و به بک‌اند وابسته نیست.

   EDIT HERE: برای تغییر لینک‌ها یا تصویر هر عضو، فقط
   templates/pages/developers.html را ویرایش کنید.

   این ماژول فقط یک رفتار دارد: اگر تصویر یک عضو بارگذاری نشد،
   به‌جای آیکن خراب، حروف اول نام نمایش داده می‌شود.
   ========================================================= */

export function initializeDevelopersPage() {

    document.querySelectorAll(".developer-image img").forEach(image => {

        image.addEventListener("error", () => {

            const card = image.closest(".developer-card");
            const name = card?.querySelector("h3")?.textContent?.trim() || "";

            const placeholder = document.createElement("div");
            placeholder.className = "developer-image-placeholder";
            placeholder.setAttribute("aria-hidden", "true");
            placeholder.textContent = name.split(/\s+/).map(part => part[0]).join(".");

            image.replaceWith(placeholder);

        }, { once: true });

    });
}
