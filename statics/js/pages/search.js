/* =========================================================
   DAROLFONUN SCHOOL
   SEARCH RESULTS PAGE (/search?q=...)
   ---------------------------------------------------------
   از همان موتور جست‌وجوی هدر استفاده می‌کند (utils/search.js).
   IMPORTANT: صفحه‌ی نتایج جست‌وجو برای موتورهای جست‌وجو noindex است.
   ========================================================= */

import { search, highlight } from "../utils/search.js";
import { safeImageSource } from "../utils/helpers.js";

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

export function initializeSearchPage() {

    const input = document.getElementById("search-page-input");
    const status = document.getElementById("search-page-status");
    const results = document.getElementById("search-page-results");
    if (!input || !status || !results) return;

    const query = (new URLSearchParams(window.location.search).get("q") || "").slice(0, 100).trim();
    input.value = query;

    async function run() {

        results.replaceChildren();

        if (!query) {
            status.textContent = "عبارت موردنظر را وارد کنید.";
            return;
        }

        status.textContent = "در حال جست‌وجو...";
        const found = await search(query, 50);

        if (found.length === 0) {
            status.textContent = `نتیجه‌ای برای «${query}» پیدا نشد.`;
            return;
        }

        status.textContent = `${found.length.toLocaleString("fa-IR")} نتیجه برای «${query}»`;

        results.replaceChildren(...found.map(doc => {
            const li = el("li", "search-result");
            if (doc.image) {
                const thumb = el("img", "search-result-thumb");
                thumb.src = safeImageSource(doc.image, "/statics/images/placeholders/news-placeholder.svg");
                thumb.alt = "";
                thumb.width = 72;
                thumb.height = 72;
                thumb.loading = "lazy";
                li.appendChild(thumb);
            }
            const body = el("div", "search-result-body");
            const link = el("a", "search-result-title");
            link.href = doc.url;
            link.appendChild(highlight(doc.title, query));
            body.append(link, el("span", "search-result-type", doc.type));
            if (doc.summary) {
                const summary = el("p", "search-result-summary");
                summary.appendChild(highlight(String(doc.summary).slice(0, 180), query));
                body.appendChild(summary);
            }
            li.appendChild(body);
            return li;
        }));
    }

    run();
}
