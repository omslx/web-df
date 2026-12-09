/* =========================================================
   DAROLFONUN SCHOOL
   THEME INIT (جلوگیری از چشمک‌زدن حالت روشن/تیره)
   ---------------------------------------------------------
   IMPORTANT / DO NOT REMOVE:
   این فایل عمداً کوچک و بدون ماژول است و باید در <head> هر صفحه و
   قبل از CSS اجرا شود تا تم ذخیره‌شده پیش از رسم صفحه اعمال شود.
   - تم: "light" یا "dark" (در localStorage با کلید theme)
   - اگر انتخابی نشده باشد، تنظیم سیستم‌عامل استفاده می‌شود.
   - اندازه‌ی متن: ۱۰۰، ۱۱۲ یا ۱۲۵ درصد (کلید fontscale)
   ========================================================= */
(function () {
    try {
        var root = document.documentElement;
        var theme = localStorage.getItem("theme");

        if (theme !== "light" && theme !== "dark") {
            theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        }
        root.setAttribute("data-theme", theme);

        var scale = localStorage.getItem("fontscale");
        if (scale === "112" || scale === "125") root.style.fontSize = scale + "%";
    } catch (e) { /* storage ممکن است در دسترس نباشد */ }
})();
