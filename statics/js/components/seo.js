/* =========================================================
   DAROLFONUN SCHOOL
   COMPONENT: SEO HELPERS
   ---------------------------------------------------------
   - canonical مطلق (در صورت نبود) از روی آدرس فعلی
   - داده‌ی ساختاریافته‌ی BreadcrumbList از روی مسیر صفحه
   IMPORTANT:
   - هیچ دامنه‌ای در کد نوشته نشده؛ از origin خود مرورگر استفاده می‌شود.
   - بهترین حالت: canonical و داده‌ی ساختاریافته سمت سرور (SSR) تولید
     شوند. این فایل فقط جایگزین مطمئن برای زمانی است که سرور نمی‌دهد.
   ========================================================= */

function currentCanonical() {
    const url = new URL(window.location.href);
    const keep = new URLSearchParams();

    // فقط پارامترهایی که محتوای صفحه را تعیین می‌کنند
    if (document.body.dataset.page === "news-detail" && url.searchParams.get("id")) {
        keep.set("id", url.searchParams.get("id"));
    }

    return `${url.origin}${url.pathname}${keep.toString() ? `?${keep}` : ""}`;
}

function ensureCanonical() {

    const robots = document.querySelector('meta[name="robots"]');
    if (robots && /noindex/i.test(robots.content)) return;

    if (document.querySelector('link[rel="canonical"]')) return;

    const link = document.createElement("link");
    link.rel = "canonical";
    link.href = currentCanonical();
    document.head.appendChild(link);
}

function addBreadcrumbSchema() {

    const list = document.querySelector(".breadcrumb ol");
    if (!list || document.querySelector('script[data-breadcrumb-schema]')) return;

    const items = [...list.children].map((li, index) => {
        const link = li.querySelector("a");
        const href = link ? link.getAttribute("href") : window.location.pathname;
        return {
            "@type": "ListItem",
            position: index + 1,
            name: li.textContent.trim(),
            item: new URL(href, window.location.origin).href
        };
    });

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.breadcrumbSchema = "true";
    script.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items
    });
    document.head.appendChild(script);
}

export function initializeSeo() {
    ensureCanonical();
    addBreadcrumbSchema();
}
