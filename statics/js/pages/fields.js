/* =========================================================
   DAROLFONUN SCHOOL
   FIELDS PAGE (رشته‌های تحصیلی)
   ---------------------------------------------------------
   BACKEND CONNECTION: api.js -> getFieldsList()
   (GET /api/fields - پیاده‌سازی شده؛ فقط رشته‌های فعال)

   IMPORTANT:
   وجود یک رشته‌ی فنی‌وحرفه‌ای در کشور به معنی ارائه‌ی آن در
   دارالفنون نیست. فقط رشته‌هایی که بک‌اند «فعال» اعلام می‌کند
   نمایش داده می‌شوند و هیچ رشته‌ای در فرانت‌اند ثابت نوشته نشده است.
   ========================================================= */

import { getFieldsList } from "../api.js";
import { safeImageSource, createListView } from "../utils/helpers.js";

const FIELD_PLACEHOLDER = "/statics/images/placeholders/field-placeholder.svg";

export function createFieldCard(field) {

    const name = String(field.name || "رشته بدون نام");

    const card = document.createElement("article");
    card.className = "field-card";

    const image = document.createElement("img");
    image.className = "field-card-image";
    image.src = safeImageSource(field.imageUrl, FIELD_PLACEHOLDER);
    image.alt = name;
    image.width = 640;
    image.height = 400;
    image.loading = "lazy";
    image.addEventListener("error", () => { image.src = FIELD_PLACEHOLDER; }, { once: true });

    const content = document.createElement("div");
    content.className = "field-card-content";

    const category = field.category;
    if (category) {
        const badge = document.createElement("span");
        badge.className = "field-card-category";
        badge.textContent = String(category);
        content.appendChild(badge);
    }

    const title = document.createElement("h3");
    title.className = "field-card-title";
    title.textContent = name;
    content.appendChild(title);

    const description = field.description;
    if (description) {
        const paragraph = document.createElement("p");
        paragraph.className = "field-card-description";
        paragraph.textContent = String(description);
        content.appendChild(paragraph);
    }

    card.append(image, content);
    return card;
}

export function initializeFieldsPage() {

    const list = document.querySelector("#fields-list .fields-grid")
        || document.getElementById("fields-container");
    if (!list) return;

    const view = createListView({
        list,
        prefix: "fields",
        loadingText: "در حال دریافت فهرست رشته‌ها...",
        emptyTitle: "در حال آماده‌سازی فهرست رشته‌ها",
        emptyText: "اطلاعات رشته‌های فعال پس از ثبت در سامانه در این قسمت نمایش داده خواهند شد.",
        errorTitle: "دریافت رشته‌ها با مشکل مواجه شد.",
        onRetry: load
    });

    async function load() {
        view.showLoading();
        try {
            // فیلتر «فعال» داخل getFieldsList (api.js) انجام می‌شود.
            const fields = await getFieldsList();
            if (fields.length === 0) { view.showEmpty(); return; }
            view.showItems(fields.map(createFieldCard));
        } catch (error) {
            console.warn("Fields could not be loaded:", error.message);
            view.showError();
        }
    }

    load();
}
