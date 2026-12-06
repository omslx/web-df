/* =========================================================
   DAROLFONUN SCHOOL
   TEACHERS PAGE (مدرسان)
   ---------------------------------------------------------
   BACKEND CONNECTION: api.js -> getTeachersList()
   (GET /api/teachers - پیاده‌سازی شده؛ فقط مدرسان تأییدشده)

   IMPORTANT: هیچ مدرس، امتیاز یا نتیجه‌ی نظرسنجی ساختگی ساخته
   نمی‌شود. جست‌وجو فقط روی داده‌ی واقعی دریافت‌شده کار می‌کند و
   تا وقتی داده‌ای نیست نمایش داده نمی‌شود.
   ========================================================= */

import { getTeachersList } from "../api.js";
import { safeImageSource, createListView } from "../utils/helpers.js";

const TEACHER_PLACEHOLDER = "/statics/images/placeholders/teacher-placeholder.svg";

// API DATA: فیلدهای نرمال‌شده‌ی مدرس؛ نگاشت نام‌ها در api.js (بخش FIELD MAPPING).
export function createTeacherCard(teacher) {

    const name = String(teacher.name || "نام ثبت نشده");

    const card = document.createElement("article");
    card.className = "teacher-card";

    const image = document.createElement("img");
    image.className = "teacher-card-image";
    image.src = safeImageSource(teacher.imageUrl, TEACHER_PLACEHOLDER);
    image.alt = `تصویر ${name}`;
    image.width = 640;
    image.height = 400;
    image.loading = "lazy";
    image.addEventListener("error", () => { image.src = TEACHER_PLACEHOLDER; }, { once: true });

    const content = document.createElement("div");
    content.className = "teacher-card-content";

    const heading = document.createElement("h3");
    heading.className = "teacher-card-name";
    heading.textContent = name;
    content.appendChild(heading);

    const specialization = teacher.specialization;
    if (specialization) {
        const span = document.createElement("span");
        span.className = "teacher-card-specialization";
        span.textContent = String(specialization);
        content.appendChild(span);
    }

    const description = teacher.description;
    if (description) {
        const paragraph = document.createElement("p");
        paragraph.className = "teacher-card-description";
        paragraph.textContent = String(description);
        content.appendChild(paragraph);
    }

    card.append(image, content);
    return card;
}

export function initializeTeachersPage() {

    const list = document.getElementById("teachers-container");
    if (!list) return;

    const view = createListView({
        list,
        prefix: "teachers",
        loadingText: "در حال دریافت فهرست مدرسان...",
        emptyTitle: "اطلاعات مدرسان هنوز ثبت نشده است",
        emptyText: "پس از ثبت اطلاعات در سامانه، فهرست مدرسان در این قسمت نمایش داده می‌شود.",
        errorTitle: "دریافت فهرست مدرسان با مشکل مواجه شد.",
        onRetry: load
    });

    async function load() {
        view.showLoading();
        try {
            const teachers = await getTeachersList();
            if (teachers.length === 0) { view.showEmpty(); return; }
            view.showItems(teachers.map(createTeacherCard));
        } catch (error) {
            console.warn("Teachers could not be loaded:", error.message);
            view.showError();
        }
    }

    load();
}
