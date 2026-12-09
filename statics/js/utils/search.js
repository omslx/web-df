/* =========================================================
   DAROLFONUN SCHOOL
   UTIL: SEARCH ENGINE (موتور جست‌وجو و پیشنهاد حین تایپ)
   ---------------------------------------------------------
   - سمت مرورگر کار می‌کند؛ بدون وابستگی خارجی.
   - منابع: ۱) صفحه‌های ثابت سایت  ۲) داده‌ی API (اخبار، اطلاعیه‌ها،
     رشته‌ها، مدرسان، کلاس‌ها) به‌صورت تنبل و فقط در صورت در دسترس بودن.
   - اگر API در دسترس نباشد، فقط صفحه‌های ثابت جست‌وجو می‌شوند و
     هیچ نتیجه‌ی ساختگی ساخته نمی‌شود.

   BACKEND CONNECTION (اختیاری، پیشنهادی):
   وقتی داده زیاد شد، بهتر است پیشنهادها از سرور بیایند:
   GET /api/search/suggest?q=... (PROPOSED - NOT IMPLEMENTED).
   ========================================================= */

import {
    getNewsList,
    getAnnouncementsList,
    getFieldsList,
    getTeachersList,
    getLibraryList,
    getGalleryList,
    getStatusNotices,
    ROUTES
} from "../api.js";


/* =========================================================
   01. NORMALIZATION (یکسان‌سازی متن فارسی)
   ========================================================= */

const DIGITS = { "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
                 "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };

export function normalize(value) {
    return String(value ?? "")
        .toLowerCase()
        .replace(/[۰-۹٠-٩]/g, d => DIGITS[d])
        .replace(/ك/g, "ک")
        .replace(/[يى]/g, "ی")
        .replace(/[أإآ]/g, "ا")
        .replace(/ۀ|ة/g, "ه")
        .replace(/[\u064B-\u065F\u0670\u0640]/g, "")   // اعراب و کشیده
        .replace(/\u200c/g, " ")                        // نیم‌فاصله ← فاصله
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
}


/* =========================================================
   02. STATIC INDEX (صفحه‌های ثابت سایت)
   ---------------------------------------------------------
   EDIT HERE: فقط واژه‌های هم‌معنی و مرتبط. اطلاعات جدید درباره‌ی
   هنرستان اینجا ساخته نشود.
   ========================================================= */

const STATIC_PAGES = [
    { title: "صفحه اصلی", url: "/", keywords: "خانه ورودی هنرستان دارالفنون" },
    { title: "درباره ما", url: "/about", keywords: "معرفی هنرستان درباره هنرستان رویکرد آموزشی مأموریت" },
    { title: "رشته‌های تحصیلی", url: "/fields", keywords: "رشته ها هنرجو دانش آموز فنی حرفه ای کار دانش زمینه" },
    { title: "مدرسان", url: "/teachers", keywords: "معلمان اساتید کادر آموزشی هنرآموز دبیر نظرسنجی" },
    { title: "اخبار", url: "/news", keywords: "رویدادها خبرها اخبار هنرستان" },
    { title: "اطلاعیه‌ها", url: "/announcements", keywords: "اطلاع رسانی اعلان ها اطلاعیه ها" },
    { title: "کتابخانه دیجیتال", url: "/library", keywords: "کتاب منابع آموزشی جزوه فایل pdf دانلود مطالعه" },
    { title: "گالری تصاویر", url: "/gallery", keywords: "عکس تصاویر فضای هنرستان" },
    { title: "وضعیت و اطلاعیه‌های مهم", url: "/status", keywords: "تعطیلی تغییر ساعت آموزش غیرحضوری اطلاعیه فوری" },
    { title: "پیش‌ثبت‌نام", url: "/pre-registration", keywords: "ثبت نام پیگیری وضعیت کد پیگیری درخواست ورود" },
    { title: "ارتباط با ما", url: "/contact", keywords: "تماس شماره تلفن آدرس نشانی تماس با هنرستان شهرکرد بن بلوار کشاورز" },
    { title: "توسعه‌دهندگان سایت", url: "/developers", keywords: "تیم سازندگان طراحی سایت" }
].map(page => ({ ...page, type: "صفحه", summary: "" }));


/* =========================================================
   03. DYNAMIC INDEX (از API؛ فقط در صورت وجود)
   ========================================================= */

let dynamicDocs = null;      // کش
let loadingPromise = null;

async function safe(loader) {
    try { return await loader(); } catch { return []; }
}

export function loadDynamicDocs() {

    if (dynamicDocs) return Promise.resolve(dynamicDocs);
    if (loadingPromise) return loadingPromise;

    loadingPromise = Promise.all([
        safe(getNewsList),
        safe(getAnnouncementsList),
        safe(getFieldsList),
        safe(getTeachersList),
        safe(getLibraryList),
        safe(getGalleryList),
        safe(() => getStatusNotices("active"))
    ]).then(([news, announcements, fields, teachers, library, gallery, notices]) => {

        dynamicDocs = [
            ...news.map(n => ({ type: "خبر", title: n.title, summary: n.summary, image: n.imageUrl,
                url: (n.id !== undefined && n.id !== null && n.id !== "") ? ROUTES.newsDetail(n.id) : "/news" })),
            ...announcements.map(a => ({ type: "اطلاعیه", title: a.title, summary: a.description, url: "/announcements" })),
            ...fields.map(f => ({ type: "رشته", title: f.name, summary: f.description, image: f.imageUrl, url: "/fields" })),
            ...teachers.map(t => ({ type: "مدرس", title: t.name, summary: t.specialization, image: t.imageUrl, url: "/teachers" })),
            ...library.map(l => ({ type: "کتابخانه", title: l.title, summary: [l.description, l.fieldName, l.category].filter(Boolean).join(" "), url: "/library" })),
            ...gallery.map(g => ({ type: "گالری", title: g.title, summary: g.category, image: g.thumbUrl || g.imageUrl, url: "/gallery" })),
            ...notices.map(n => ({ type: "اطلاعیه وضعیت", title: n.title, summary: n.message, url: "/status" }))
        ].filter(doc => doc.title);

        return dynamicDocs;
    });

    return loadingPromise;
}


/* =========================================================
   04. RANKING (رتبه‌بندی نتایج)
   ========================================================= */

function prepare(doc) {
    if (!doc._t) {
        doc._t = normalize(doc.title);
        doc._k = normalize(`${doc.summary || ""} ${doc.keywords || ""}`);
    }
    return doc;
}

function scoreDoc(doc, query, tokens) {

    prepare(doc);

    let score = 0;
    const titleTokens = doc._t.split(" ");

    for (const token of tokens) {

        let tokenScore = 0;

        if (titleTokens.includes(token))                       tokenScore = 30;
        else if (titleTokens.some(w => w.startsWith(token)))   tokenScore = 24;
        else if (doc._t.includes(token))                       tokenScore = 14;
        else if (doc._k.split(" ").some(w => w.startsWith(token))) tokenScore = 8;
        else if (doc._k.includes(token))                       tokenScore = 4;

        if (tokenScore === 0) return 0;     // همه‌ی واژه‌ها باید پیدا شوند
        score += tokenScore;
    }

    if (doc._t === query)            score += 60;   // تطابق کامل عنوان
    else if (doc._t.startsWith(query)) score += 30;  // عنوان با عبارت شروع می‌شود

    if (doc.type === "صفحه") score += 2;            // کمی اولویت برای صفحه‌های اصلی

    return score;
}

/**
 * جست‌وجو؛ نتیجه بر اساس مرتبط‌ترین بودن مرتب می‌شود.
 * @param {string} rawQuery
 * @param {number} limit
 */
export async function search(rawQuery, limit = 8) {

    const query = normalize(rawQuery);
    if (query.length < 1) return [];

    const tokens = query.split(" ");
    const docs = [...STATIC_PAGES, ...(await loadDynamicDocs())];

    return docs
        .map(doc => ({ doc, score: scoreDoc(doc, query, tokens) }))
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => item.doc);
}

// پیشنهادهای پیش‌فرض وقتی کادر جست‌وجو هنوز خالی است
export function defaultSuggestions() {
    return STATIC_PAGES.filter(p => ["/fields", "/news", "/announcements", "/contact"].includes(p.url));
}


/* =========================================================
   05. HIGHLIGHT (برجسته‌کردن عبارت جست‌وجو؛ فقط با DOM امن)
   ========================================================= */

const CHAR_CLASS = { "ک": "[کك]", "ی": "[یيى]", "ا": "[اأإآ]", "ه": "[هۀة]" };

function escapeRegex(char) {
    return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * متن را با <mark> برای عبارت جست‌وجو برمی‌گرداند (DocumentFragment).
 * حروف مشابه فارسی/عربی، اعراب و نیم‌فاصله را هم می‌پذیرد.
 */
export function highlight(text, query) {

    const fragment = document.createDocumentFragment();
    const value = String(text ?? "");
    const tokens = normalize(query).split(" ").filter(Boolean);

    if (tokens.length === 0) { fragment.append(value); return fragment; }

    const optional = "[\\u064B-\\u065F\\u0670\\u0640\\u200c]*";
    const pattern = tokens
        .map(token => [...token].map(char => (CHAR_CLASS[char] || escapeRegex(char)) + optional).join(""))
        .join("|");

    let last = 0;

    for (const match of value.matchAll(new RegExp(pattern, "giu"))) {
        if (match[0].length === 0) continue;
        if (match.index > last) fragment.append(value.slice(last, match.index));
        const mark = document.createElement("mark");
        mark.textContent = match[0];
        fragment.append(mark);
        last = match.index + match[0].length;
    }

    if (last < value.length) fragment.append(value.slice(last));
    return fragment;
}
