/* =========================================================
   DAROLFONUN SCHOOL
   NEWS DETAIL PAGE (جزئیات خبر)
   ---------------------------------------------------------
   BACKEND CONNECTION: data.js -> getNewsItem(id)
   (GET /api/news/{id} - پیشنهادی، هنوز پیاده‌سازی نشده)

   URL مورد انتظار: /news-detail?id=<شناسه>
   IMPORTANT:
   - متن خبر با textContent درج می‌شود؛ هرگز با innerHTML.
   - «خبرهای مرتبط» فقط وقتی داده‌ی واقعی وجود داشته باشد
     اضافه می‌شود (TODO پس از قرارداد API).
   ========================================================= */

import { getNewsItem, APIError } from "../api.js";
import { formatDate, isValidDate } from "../utils/date.js";
import { safeImageSource, el } from "../utils/helpers.js";

const NEWS_PLACEHOLDER = "/statics/images/placeholders/news-placeholder.svg";

// شناسه‌ی معتبر: حروف، عدد، خط تیره و زیرخط (جلوگیری از مسیرهای عجیب)
const VALID_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function initializeNewsDetailPage() {

    const article = document.getElementById("news-detail");
    const title = document.getElementById("news-title");
    const date = document.getElementById("news-date");
    const category = document.getElementById("news-category");
    const image = document.getElementById("news-image");
    const content = document.getElementById("news-content");
    const loading = document.getElementById("news-loading");
    const error = document.getElementById("news-error");

    if (!article || !title || !content) return;

    function show(state, errorHeading, errorText) {
        article.hidden = state !== "article";
        if (loading) loading.hidden = state !== "loading";
        if (error) {
            error.hidden = state !== "error";
            if (state === "error" && errorHeading) {
                error.querySelector("h2").textContent = errorHeading;
                error.querySelector("p").textContent = errorText;
            }
        }
    }


    /* ---------- اشتراک‌گذاری ---------- */
    // آدرس فعلی خبر؛ هیچ داده‌ای جز عنوان و آدرس به سرویس‌های بیرونی داده نمی‌شود.
    function buildShareBar(heading) {

        const bar = document.getElementById("news-share");
        if (!bar) return;

        const url = window.location.href;
        const text = `${heading} - هنرستان دارالفنون`;
        const buttons = [el("span", "share-bar-title", "اشتراک‌گذاری:")];

        if (navigator.share) {
            const nativeShare = el("button", "btn-small", "اشتراک‌گذاری");
            nativeShare.type = "button";
            nativeShare.addEventListener("click", () => {
                navigator.share({ title: heading, text, url }).catch(() => { /* کاربر لغو کرد */ });
            });
            buttons.push(nativeShare);
        }

        const whatsapp = el("a", "btn-small", "واتساپ");
        whatsapp.href = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

        const telegram = el("a", "btn-small", "تلگرام");
        telegram.href = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;

        [whatsapp, telegram].forEach(link => { link.target = "_blank"; link.rel = "noopener noreferrer"; });

        const copy = el("button", "btn-small", "کپی لینک");
        copy.type = "button";
        copy.addEventListener("click", async () => {
            try { await navigator.clipboard.writeText(url); copy.textContent = "کپی شد ✓"; }
            catch { copy.textContent = "کپی نشد"; }
            setTimeout(() => { copy.textContent = "کپی لینک"; }, 2000);
        });

        bar.replaceChildren(...buttons, whatsapp, telegram, copy);
        bar.hidden = false;
    }

    function render(news) {

        const heading = String(news.title || "بدون عنوان");
        title.textContent = heading;
        document.title = `${heading} | هنرستان دارالفنون`;

        // تاریخ: فقط اگر معتبر باشد
        const rawDate = news.publishedAt;
        if (date) {
            const valid = rawDate && isValidDate(rawDate);
            date.hidden = !valid;
            if (valid) date.textContent = formatDate(rawDate);
        }

        // دسته‌بندی: فقط اگر از API آمده باشد
        if (category) {
            category.hidden = !news.category;
            category.textContent = news.category ? String(news.category) : "";
        }

        if (image) {
            image.src = safeImageSource(news.imageUrl, NEWS_PLACEHOLDER);
            image.alt = heading;
            image.addEventListener("error", () => { image.src = NEWS_PLACEHOLDER; }, { once: true });
        }

        // متن خبر: هر خط یک پاراگراف (کاملاً با textContent)
        const body = String(news.body || "");
        const paragraphs = body.split(/\n+/).map(line => line.trim()).filter(Boolean);

        if (paragraphs.length === 0) paragraphs.push("متنی برای این خبر ثبت نشده است.");

        content.replaceChildren(...paragraphs.map(text => {
            const p = document.createElement("p");
            p.textContent = text;
            return p;
        }));

        buildShareBar(heading);

        // TODO (BACKEND CONNECTION): خبرهای مرتبط فقط با داده‌ی واقعی API.
    }

    async function load() {

        const id = new URLSearchParams(window.location.search).get("id");

        // شناسه‌ی نامعتبر یا نبود شناسه
        if (!id || !VALID_ID.test(id)) {
            show("error", "نشانی خبر معتبر نیست.", "شناسه‌ی خبر در نشانی صفحه وجود ندارد یا درست نیست.");
            return;
        }

        show("loading");

        try {
            const news = await getNewsItem(id);
            render(news);
            show("article");

        } catch (err) {
            console.warn("News detail could not be loaded:", err.message);

            if (err instanceof APIError && err.status === 404) {
                show("error", "خبر موردنظر پیدا نشد.", "ممکن است خبر حذف شده باشد یا آدرس آن اشتباه باشد.");
            } else {
                show("error", "دریافت خبر با مشکل مواجه شد.", "لطفاً کمی بعد دوباره تلاش کنید.");
            }
        }
    }

    load();
}
