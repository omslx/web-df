/* =========================================================
   DAROLFONUN SCHOOL
   API CONFIGURATION
   مرکز ارتباط فرانت‌اند با بک‌اند FastAPI
   ========================================================= */


/* =========================================================
   01. API CONFIGURATION
   تنظیمات اصلی ارتباط با سرور
   ========================================================= */

// BACKEND CONNECTION:
// آدرس پایه API در یک نقطه مرکزی نگهداری می‌شود.
// در صورت تغییر آدرس سرور، فقط همین مقدار را تغییر بده.

export const API_BASE_URL = "/api";

// مدت انتظار برای دریافت پاسخ از سرور
const REQUEST_TIMEOUT = 15000;


/* =========================================================
   02. API ERROR
   مدیریت خطاهای ارتباط با سرور
   ========================================================= */

export class APIError extends Error {
    constructor(message, status = 0, data = null) {
        super(message);

        this.name = "APIError";
        this.status = status;
        this.data = data;
    }
}


/* =========================================================
   03. BUILD URL
   ساخت آدرس درخواست
   ========================================================= */

function buildURL(endpoint, params = {}) {
    const cleanEndpoint = endpoint.replace(/^\/+/, "");

    const url = new URL(
        `${API_BASE_URL}/${cleanEndpoint}`,
        window.location.origin
    );

    Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
            url.searchParams.set(key, value);
        }
    });

    return url;
}


/* =========================================================
   04. API REQUEST
   تابع مرکزی ارسال درخواست
   ========================================================= */

// BACKEND CONNECTION:
// تمام ارتباطات REST API باید از این تابع عبور کنند.
// اطلاعات دریافتی از سرور باید پیش از نمایش بررسی شوند.

export async function apiRequest(
    endpoint,
    options = {}
) {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, REQUEST_TIMEOUT);

    const {
        params = {},
        headers = {},
        ...requestOptions
    } = options;

    try {
        const url = buildURL(endpoint, params);

        const response = await fetch(url, {
            ...requestOptions,

            headers: {
                Accept: "application/json",
                ...headers
            },

            signal: controller.signal
        });

        const contentType =
            response.headers.get("content-type") || "";

        let data = null;

        if (contentType.includes("application/json")) {
            data = await response.json();
        } else {
            data = await response.text();
        }

        if (!response.ok) {
            const message =
                data?.detail ||
                data?.message ||
                `خطای سرور (${response.status})`;

            throw new APIError(
                message,
                response.status,
                data
            );
        }

        return data;

    } catch (error) {

        if (error instanceof APIError) {
            throw error;
        }

        if (error.name === "AbortError") {
            throw new APIError(
                "زمان انتظار برای پاسخ سرور به پایان رسید."
            );
        }

        console.error("API Connection Error:", error);

        throw new APIError(
            "ارتباط با سرور برقرار نشد."
        );

    } finally {
        clearTimeout(timeout);
    }
}


/* =========================================================
   05. GET REQUEST
   دریافت اطلاعات
   ========================================================= */

export function apiGet(endpoint, params = {}) {
    return apiRequest(endpoint, {
        method: "GET",
        params
    });
}


/* =========================================================
   06. POST REQUEST
   ارسال اطلاعات جدید
   ========================================================= */

export function apiPost(endpoint, data = {}) {
    return apiRequest(endpoint, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(data)
    });
}


/* =========================================================
   07. PUT REQUEST
   ویرایش کامل اطلاعات
   ========================================================= */

export function apiPut(endpoint, data = {}) {
    return apiRequest(endpoint, {
        method: "PUT",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(data)
    });
}


/* =========================================================
   08. PATCH REQUEST
   ویرایش بخشی از اطلاعات
   ========================================================= */

export function apiPatch(endpoint, data = {}) {
    return apiRequest(endpoint, {
        method: "PATCH",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(data)
    });
}


/* =========================================================
   09. DELETE REQUEST
   حذف اطلاعات
   ========================================================= */

export function apiDelete(endpoint) {
    return apiRequest(endpoint, {
        method: "DELETE"
    });
}


/* =========================================================
   10. UPLOAD FILE
   ارسال فایل به بک‌اند
   ========================================================= */

// BACKEND CONNECTION:
// مسیر endpoint و نام فیلد فایل باید با قرارداد API
// که محمدامین در FastAPI تعریف می‌کند هماهنگ شود.

export function apiUpload(endpoint, file, fieldName = "file") {
    const formData = new FormData();

    formData.append(fieldName, file);

    return apiRequest(endpoint, {
        method: "POST",
        body: formData
    });
}


/* =========================================================
   11. API STATUS
   بررسی دسترسی سرور
   ========================================================= */

// BACKEND CONNECTION:
// پس از مشخص شدن مسیر health check در FastAPI
// مقدار endpoint را با مسیر واقعی هماهنگ کنید.

export async function checkAPIConnection() {
    try {
        await apiGet("health");

        return {
            connected: true,
            message: "ارتباط با سرور برقرار است."
        };

    } catch (error) {

        return {
            connected: false,
            message: error.message
        };
    }
}


/* =========================================================
   12. INTERNAL ROUTES
   لینک‌های داخلی که به داده‌ی API وابسته‌اند
   ========================================================= */

// EDIT HERE: آدرس صفحه‌ها فقط از همین‌جا ساخته شوند.
// IMPORTANT: روتر فعلی بک‌اند فقط "/" را سرو می‌کند؛ مسیر
// "/news-detail" باید توسط محمدامین به FastAPI اضافه شود.
export const ROUTES = Object.freeze({
    newsDetail: id => `/news-detail?id=${encodeURIComponent(id)}`
});


/* =========================================================
   13. FIELD MAPPING (نگاشت نام فیلدها)
   ---------------------------------------------------------
   IMPORTANT / TODO (هماهنگی با MSLX):
   نام فیلدهای پاسخ API هنوز توافق نشده است. نام‌های سمت راست
   (raw.xxx) فقط «پیشنهاد» هستند. پس از تعیین قرارداد، تغییر
   فقط در همین بخش انجام می‌شود و بقیه‌ی کد فرانت‌اند دست‌نخورده
   می‌ماند.
   ========================================================= */

// API DATA: خبر
function normalizeNews(raw) {
    return {
        id: raw.id,                       // TODO: نام فیلد شناسه
        title: raw.title,                 // TODO: نام فیلد عنوان
        summary: raw.summary,             // TODO: نام فیلد خلاصه
        body: raw.content,                // TODO: نام فیلد متن کامل
        imageUrl: raw.image_url,          // TODO: نام فیلد تصویر
        publishedAt: raw.published_at,    // TODO: نام و قالب تاریخ انتشار
        category: raw.category            // TODO: آیا دسته‌بندی وجود دارد؟
    };
}

// API DATA: اطلاعیه
function normalizeAnnouncement(raw) {
    return {
        id: raw.id,
        title: raw.title,
        description: raw.description,
        category: raw.category,           // TODO: نوع یا اولویت اطلاعیه (در صورت وجود)
        publishedAt: raw.published_at
    };
}

// API DATA: رشته‌ی تحصیلی
function normalizeField(raw) {
    return {
        id: raw.id,
        name: raw.name,
        description: raw.description,
        category: raw.category,           // TODO: گروه/زمینه‌ی رشته (مثلاً صنعت، خدمات)
        imageUrl: raw.image_url,
        isActive: raw.is_active !== false // TODO: بک‌اند فقط رشته‌های فعال را برگرداند
    };
}

// API DATA: مدرس
function normalizeTeacher(raw) {
    return {
        id: raw.id,
        name: raw.full_name,              // TODO: نام فیلد نام مدرس
        specialization: raw.specialization,
        description: raw.description,
        imageUrl: raw.image_url
    };
}


/* =========================================================
   14. DATA FUNCTIONS (لایه‌ی داده برای صفحه‌ها)
   ---------------------------------------------------------
   Page JavaScript -> این توابع -> apiGet -> FastAPI

   IMPORTANT:
   هیچ‌کدام از endpointهای زیر هنوز وجود ندارد (بک‌اند شروع
   نشده). همه «پیشنهادی» هستند و باید توسط محمدامین (MSLX)
   تأیید شوند. مستندات: API_INTEGRATION_REQUIREMENTS.md
   ========================================================= */

// BACKEND CONNECTION: با قرارداد نهایی API هماهنگ شود.
const ENDPOINTS = Object.freeze({
    news: "news",
    announcements: "announcements",
    fields: "fields",
    teachers: "teachers"
});

// API DATA: پاسخ فهرست باید آرایه یا شیء دارای items باشد.
// TODO: شکل نهایی پاسخ فهرست (صفحه‌بندی؟) با MSLX توافق شود.
function toList(response) {
    if (Array.isArray(response)) return response;
    if (response && Array.isArray(response.items)) return response.items;
    return [];
}

// BACKEND CONNECTION: GET /api/news
export async function getNewsList() {
    return toList(await apiGet(ENDPOINTS.news)).map(normalizeNews);
}

// BACKEND CONNECTION: GET /api/news/{id}
export async function getNewsItem(id) {
    return normalizeNews(await apiGet(`${ENDPOINTS.news}/${encodeURIComponent(id)}`));
}

// BACKEND CONNECTION: GET /api/announcements
export async function getAnnouncementsList() {
    return toList(await apiGet(ENDPOINTS.announcements)).map(normalizeAnnouncement);
}

// BACKEND CONNECTION: GET /api/fields
// IMPORTANT: فقط رشته‌هایی که مدیر در پنل «فعال» کرده نمایش داده می‌شوند.
// انتخاب رشته‌ها (از میان رشته‌های کشوری) کار پنل مدیریت بک‌اند است.
export async function getFieldsList() {
    return toList(await apiGet(ENDPOINTS.fields)).map(normalizeField).filter(field => field.isActive);
}

// BACKEND CONNECTION: GET /api/teachers
export async function getTeachersList() {
    return toList(await apiGet(ENDPOINTS.teachers)).map(normalizeTeacher);
}

/* TODO (پس از تأیید قرارداد): ثبت رأی مدرسان.
   عمداً تابع submitVote اینجا نیست؛ تا وقتی endpoint و روش جلوگیری
   از رأی تکراری (ماده ۲۱ قوانین) توافق نشده، ارسال ممنوع است. */


/* =========================================================
   END OF API CONFIGURATION
   ========================================================= */
