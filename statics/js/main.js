/* =========================================================
   DAROLFONUN SCHOOL
   MAIN JAVASCRIPT (نقطه‌ی ورود تنها)
   ---------------------------------------------------------
   - هدر و فوتر در همه‌ی صفحات راه‌اندازی می‌شوند.
   - منطق هر صفحه بر اساس <body data-page="..."> بارگذاری می‌شود.
   - خطای یک صفحه هرگز هدر و فوتر را از کار نمی‌اندازد.

   DO NOT REMOVE: هر صفحه‌ی HTML باید فقط همین فایل را به‌صورت
   <script type="module"> بارگذاری کند (نه اسکریپت‌های صفحه را).
   ========================================================= */

import { initializeHeader } from "./components/header.js";
import { initializeFooter } from "./components/footer.js";


/* =========================================================
   PAGE MODULES
   EDIT HERE: برای افزودن صفحه‌ی جدید، یک خط به این جدول اضافه کنید.
   ========================================================= */

const PAGE_MODULES = {
    "home": () => import("./pages/home.js").then(m => m.initializeHomePage()),
    "news": () => import("./pages/news.js").then(m => m.initializeNewsPage()),
    "news-detail": () => import("./pages/news-detail.js").then(m => m.initializeNewsDetailPage()),
    "announcements": () => import("./pages/announcements.js").then(m => m.initializeAnnouncementsPage()),
    "fields": () => import("./pages/fields.js").then(m => m.initializeFieldsPage()),
    "teachers": () => Promise.all([
        import("./pages/teachers.js").then(m => m.initializeTeachersPage()),
        import("./pages/teachers-vote.js").then(m => m.initializeTeachersVote())
    ]),
    "developers": () => import("./pages/developers.js").then(m => m.initializeDevelopersPage())
    // about / contact / 404: بدون JavaScript اختصاصی
};


/* =========================================================
   INITIALIZE WEBSITE
   ========================================================= */

async function initializeWebsite() {

    initializeHeader();
    initializeFooter();

    const loadPage = PAGE_MODULES[document.body.dataset.page];

    if (!loadPage) return;

    try {
        await loadPage();
    } catch (error) {
        console.error("Page script failed:", error);
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeWebsite, { once: true });
} else {
    initializeWebsite();
}
