/*
==================================================
FOOTER COMPONENT
==================================================

وظایف:
1. نمایش سال جاری
2. مدیریت دکمه بازگشت به بالای صفحه
3. مدیریت لینک‌های فوتر

IMPORTANT:
ساختار HTML فوتر در فایل‌های HTML قرار دارد.
این فایل فقط رفتارهای تعاملی فوتر را مدیریت می‌کند.
==================================================
*/


// ================================================
// INITIALIZE FOOTER
// ================================================

export function initializeFooter() {

    setCurrentYear();

    initializeBackToTop();

}


// ================================================
// SET CURRENT YEAR
// ================================================

function setCurrentYear() {

    // سال میلادی جاری (برای حق نشر)، با رقم‌های فارسی
    const year = new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        calendar: "gregory",
        useGrouping: false
    }).format(new Date());

    document
        .querySelectorAll("#current-year, [data-current-year]")
        .forEach(element => { element.textContent = year; });

}


// ================================================
// BACK TO TOP
// ================================================

function initializeBackToTop() {

    const backToTopButton = document.getElementById("back-to-top");

    if (!backToTopButton) return;

    // نمایش دکمه پس از اسکرول
    function updateVisibility() {
        backToTopButton.classList.toggle("active", window.scrollY > 400);
    }

    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();

    // بازگشت به بالای صفحه
    backToTopButton.addEventListener("click", () => {

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        window.scrollTo({
            top: 0,
            behavior: reduceMotion ? "auto" : "smooth"
        });

    });

}