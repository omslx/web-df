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

import { getNewsList, getAnnouncementsList, getFieldsList } from "../api.js";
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

export function initializeHomePage() {

    fillSection("home-news-list", getNewsList, createNewsCard, 3);
    fillSection("home-announcements-list", getAnnouncementsList, createAnnouncementCard, 3);
    fillSection("home-fields-list", getFieldsList, createFieldCard, 6);
}
