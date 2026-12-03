/* =========================================================
   DAROLFONUN SCHOOL
   UTILITY: DATE
   ابزار مدیریت تاریخ و زمان
   ========================================================= */


/* =========================================================
   01. DATE CONFIGURATION
   تنظیمات تاریخ
   ========================================================= */

// EDIT HERE:
// زبان نمایش تاریخ در سایت
const DATE_LOCALE = "fa-IR";

// EDIT HERE:
// منطقه زمانی پیش‌فرض
const DATE_TIMEZONE = "Asia/Tehran";


/* =========================================================
   02. VALIDATE DATE
   بررسی معتبر بودن تاریخ
   ========================================================= */

export function isValidDate(value) {
    const date = new Date(value);

    return !Number.isNaN(date.getTime());
}


/* =========================================================
   03. FORMAT DATE
   تبدیل تاریخ به قالب فارسی
   ========================================================= */

export function formatDate(value, options = {}) {
    if (!isValidDate(value)) {
        return "تاریخ نامشخص";
    }

    const date = new Date(value);

    const defaultOptions = {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: DATE_TIMEZONE
    };

    return new Intl.DateTimeFormat(
        DATE_LOCALE,
        {
            ...defaultOptions,
            ...options
        }
    ).format(date);
}


/* =========================================================
   04. FORMAT DATE AND TIME
   نمایش تاریخ همراه ساعت
   ========================================================= */

export function formatDateTime(value) {
    if (!isValidDate(value)) {
        return "زمان نامشخص";
    }

    const date = new Date(value);

    return new Intl.DateTimeFormat(DATE_LOCALE, {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: DATE_TIMEZONE
    }).format(date);
}


/* =========================================================
   05. FORMAT TIME
   نمایش ساعت
   ========================================================= */

export function formatTime(value) {
    if (!isValidDate(value)) {
        return "ساعت نامشخص";
    }

    const date = new Date(value);

    return new Intl.DateTimeFormat(DATE_LOCALE, {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: DATE_TIMEZONE
    }).format(date);
}


/* =========================================================
   06. RELATIVE DATE
   نمایش زمان نسبی
   مثال: امروز، دیروز، چند روز پیش
   ========================================================= */

export function getRelativeDate(value) {
    if (!isValidDate(value)) {
        return "تاریخ نامشخص";
    }

    const date = new Date(value);
    const now = new Date();

    const difference = now.getTime() - date.getTime();

    const minutes = Math.floor(difference / 60000);
    const hours = Math.floor(difference / 3600000);
    const days = Math.floor(difference / 86400000);

    if (minutes < 1 && difference >= 0) {
        return "همین لحظه";
    }

    if (minutes < 60 && minutes >= 0) {
        return `${minutes} دقیقه پیش`;
    }

    if (hours < 24 && hours >= 0) {
        return `${hours} ساعت پیش`;
    }

    if (days === 1) {
        return "دیروز";
    }

    if (days >= 2 && days < 7) {
        return `${days} روز پیش`;
    }

    return formatDate(value);
}


/* =========================================================
   07. CURRENT DATE
   دریافت تاریخ امروز
   ========================================================= */

export function getCurrentDate() {
    return formatDate(new Date());
}


/* =========================================================
   08. ISO DATE
   تبدیل تاریخ به فرمت استاندارد برای API
   ========================================================= */

export function toISOString(value) {
    if (!isValidDate(value)) {
        return null;
    }

    return new Date(value).toISOString();
}


/* =========================================================
   09. DATE COMPARISON
   مقایسه دو تاریخ
   ========================================================= */

export function isSameDay(firstDate, secondDate) {
    if (
        !isValidDate(firstDate) ||
        !isValidDate(secondDate)
    ) {
        return false;
    }

    const first = new Date(firstDate);
    const second = new Date(secondDate);

    return (
        first.getFullYear() === second.getFullYear() &&
        first.getMonth() === second.getMonth() &&
        first.getDate() === second.getDate()
    );
}


/* =========================================================
   END OF DATE UTILITY
   ========================================================= */