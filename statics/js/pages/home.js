/* =========================================================
   DAROLFONUN SCHOOL
   HOME PAGE (صفحه اصلی)
   ---------------------------------------------------------
   BACKEND CONNECTION: data.js -> getNewsList / getAnnouncementsList / getFieldsList

   IMPORTANT:
   - اگر داده‌ای نباشد یا بک‌اند در دسترس نباشد، همان «حالت خالی»
     طراحی‌شده‌ی HTML باقی می‌ماند؛ هیچ داده‌ی ساختگی ساخته نمی‌شود.
   - هر بخش مستقل است: خطای یک بخش بقیه را خراب نمی‌کند.
   ========================================================= */

import { getNewsList, getAnnouncementsList, getFieldsList, getStatusNotices, getTeaser, getGalleryList } from "../api.js";
import { el, safeImageSource } from "../utils/helpers.js";
import { createStatusCard } from "./status.js";
import { isNoticeValidNow } from "../components/notice-bar.js";
import { createNewsCard } from "./news.js";
import { createAnnouncementCard } from "./announcements.js";
import { createFieldCard } from "./fields.js";

/**
 * یک بخش صفحه‌ی اصلی را با داده‌ی واقعی پر می‌کند.
 * اگر داده نبود، محتوای فعلی (empty state در HTML) دست‌نخورده می‌ماند.
 */
async function fillSection(containerId, fetchItems, buildCard, limit) {

    const container = document.getElementById(containerId);
    if (!container) return;

    try {
        const items = await fetchItems();
        if (items.length === 0) return;

        container.replaceChildren(...items.slice(0, limit).map(buildCard));

    } catch (error) {
        console.warn(`Home section "${containerId}" could not be loaded:`, error.message);
    }
}

/* ---------- اطلاعیه‌ی مهم (فقط در صورت وجود) ---------- */
async function fillStatusHighlight() {

    const section = document.getElementById("home-status");
    const list = document.getElementById("home-status-list");
    if (!section || !list) return;

    try {
        const notices = (await getStatusNotices("active")).filter(n => n.title && isNoticeValidNow(n));
        if (notices.length === 0) return;

        list.replaceChildren(...notices.slice(0, 2).map(createStatusCard));
        section.hidden = false;

    } catch (error) {
        console.warn("Home status could not be loaded:", error.message);
    }
}

/* ---------- تیزر (فقط در صورت وجود؛ بدون پخش خودکار) ---------- */
function safeMediaUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    const source = value.trim();
    if (source.startsWith("/") && !source.startsWith("//")) return source;
    try { return new URL(source).protocol === "https:" ? source : null; } catch { return null; }
}

async function fillTeaser() {

    const box = document.getElementById("home-teaser-box");
    if (!box) return;

    const teaser = await getTeaser();
    const src = teaser && safeMediaUrl(teaser.videoUrl);
    if (!src) return;       // نگه‌دارنده‌ی HTML باقی می‌ماند

    const video = document.createElement("video");
    video.className = "teaser-video";
    video.controls = true;
    video.preload = "none";          // سبک برای اینترنت ضعیف
    video.playsInline = true;
    video.setAttribute("aria-label", teaser.title || "تیزر معرفی هنرستان");

    const poster = safeMediaUrl(teaser.posterUrl);
    if (poster) video.poster = poster;

    const source = document.createElement("source");
    source.src = src;
    video.appendChild(source);

    box.replaceChildren(video);
}

/* ---------- پیش‌نمایش گالری (فقط در صورت وجود تصویر) ---------- */
async function fillGalleryPreview() {

    const section = document.getElementById("home-gallery");
    const grid = document.getElementById("home-gallery-grid");
    if (!section || !grid) return;

    try {
        const items = (await getGalleryList()).filter(i => i.imageUrl).slice(0, 6);
        if (items.length === 0) return;

        grid.replaceChildren(...items.map(item => {
            const link = el("a", "gallery-item");
            link.href = "/gallery";
            const image = el("img", "gallery-thumb");
            image.src = safeImageSource(item.thumbUrl || item.imageUrl, "/statics/images/placeholders/news-placeholder.svg");
            image.alt = item.alt || item.title || "تصویر گالری";
            image.width = 640;
            image.height = 480;
            image.loading = "lazy";
            link.appendChild(image);
            return link;
        }));
        section.hidden = false;

    } catch (error) {
        console.warn("Home gallery could not be loaded:", error.message);
    }
}


export function initializeHomePage() {

    fillStatusHighlight();
    fillTeaser();
    fillGalleryPreview();

    fillSection("home-news-list", getNewsList, createNewsCard, 3);
    fillSection("home-announcements-list", getAnnouncementsList, createAnnouncementCard, 3);
    fillSection("home-fields-list", getFieldsList, createFieldCard, 6);
}
