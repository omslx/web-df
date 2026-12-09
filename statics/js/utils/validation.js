/* =========================================================
   DAROLFONUN SCHOOL
   UTILITY: VALIDATION
   اعتبارسنجی فرم‌های سایت
   ========================================================= */


/* =========================================================
   01. REQUIRED VALIDATION
   بررسی خالی نبودن مقدار
   ========================================================= */

export function isRequired(value) {
    return (
        value !== null &&
        value !== undefined &&
        String(value).trim().length > 0
    );
}


/* =========================================================
   02. EMAIL VALIDATION
   بررسی ساختار ایمیل
   ========================================================= */

export function isValidEmail(email) {
    if (!isRequired(email)) return false;

    const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return pattern.test(String(email).trim());
}


/* =========================================================
   03. IRANIAN PHONE VALIDATION
   بررسی شماره موبایل ایران
   ========================================================= */

export function isValidIranianMobile(phone) {
    if (!isRequired(phone)) return false;

    const normalized = String(phone)
        .replace(/[\s-]/g, "")
        .replace(/[۰-۹]/g, digit =>
            String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
        )
        .replace(/[٠-٩]/g, digit =>
            String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
        );

    return /^(\+98|0098|0)?9\d{9}$/.test(normalized);
}


/* =========================================================
   04. LENGTH VALIDATION
   بررسی حداقل و حداکثر طول متن
   ========================================================= */

export function hasMinLength(value, minimum) {
    return String(value ?? "").trim().length >= minimum;
}

export function hasMaxLength(value, maximum) {
    return String(value ?? "").trim().length <= maximum;
}


/* =========================================================
   05. NUMBER VALIDATION
   بررسی عدد
   ========================================================= */

export function isNumber(value) {
    return (
        value !== null &&
        value !== "" &&
        Number.isFinite(Number(value))
    );
}


/* =========================================================
   06. PASSWORD VALIDATION
   بررسی اولیه رمز عبور
   ========================================================= */

export function isValidPassword(password) {
    if (!isRequired(password)) return false;

    return String(password).length >= 8;
}


/* =========================================================
   07. URL VALIDATION
   بررسی آدرس اینترنتی
   ========================================================= */

export function isValidUrl(value) {
    if (!isRequired(value)) return false;

    try {
        const url = new URL(value);

        return (
            url.protocol === "https:" ||
            url.protocol === "http:"
        );
    } catch {
        return false;
    }
}


/* =========================================================
   08. FORM VALIDATION
   بررسی عمومی فرم
   ========================================================= */

// BACKEND CONNECTION:
// این بررسی فقط در مرورگر انجام می‌شود.
// اعتبارسنجی نهایی اطلاعات باید در FastAPI نیز انجام شود.

export function validateForm(form) {
    if (!(form instanceof HTMLFormElement)) {
        return {
            valid: false,
            errors: ["فرم معتبر نیست."]
        };
    }

    const errors = [];

    const requiredFields = form.querySelectorAll(
        "[required]"
    );

    requiredFields.forEach(field => {
        if (!isRequired(field.value)) {
            errors.push(
                `فیلد ${field.labels?.[0]?.textContent || field.name || "ضروری"} الزامی است.`
            );
        }
    });

    const emailFields = form.querySelectorAll(
        'input[type="email"]'
    );

    emailFields.forEach(field => {
        if (
            isRequired(field.value) &&
            !isValidEmail(field.value)
        ) {
            errors.push("ساختار ایمیل واردشده معتبر نیست.");
        }
    });

    return {
        valid: errors.length === 0,
        errors
    };
}


/* =========================================================
   09. SHOW FIELD ERROR
   نمایش خطای یک فیلد
   ========================================================= */

export function showFieldError(field, message) {
    if (!field) return;

    field.classList.add("is-invalid");
    field.setAttribute("aria-invalid", "true");

    const group = field.closest(".form-group");

    if (!group) return;

    let errorElement = group.querySelector(".form-error");

    if (!errorElement) {
        errorElement = document.createElement("small");
        errorElement.className = "form-error";

        group.appendChild(errorElement);
    }

    errorElement.textContent = message;
}


/* =========================================================
   10. CLEAR FIELD ERROR
   پاک کردن خطای یک فیلد
   ========================================================= */

export function clearFieldError(field) {
    if (!field) return;

    field.classList.remove("is-invalid");
    field.removeAttribute("aria-invalid");

    const group = field.closest(".form-group");

    const errorElement = group?.querySelector(".form-error");

    errorElement?.remove();
}


/* =========================================================
   11. RESET FORM ERRORS
   پاک کردن تمام خطاهای فرم
   ========================================================= */

export function clearFormErrors(form) {
    if (!form) return;

    form.querySelectorAll(".is-invalid").forEach(field => {
        clearFieldError(field);
    });
}


/* =========================================================
   END OF VALIDATION
   ========================================================= */

/* =========================================================
   12. IRANIAN NATIONAL CODE (کد ملی)
   ---------------------------------------------------------
   فقط بررسی ساختار (رقم کنترل). اعتبارسنجی نهایی در بک‌اند انجام شود.
   ========================================================= */

export function normalizeDigits(value) {
    return String(value ?? "")
        .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
        .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function isValidIranianNationalCode(value) {

    const code = normalizeDigits(value).trim();

    if (!/^\d{10}$/.test(code)) return false;
    if (/^(\d)\1{9}$/.test(code)) return false;

    const sum = [...code.slice(0, 9)].reduce((total, digit, index) => total + Number(digit) * (10 - index), 0);
    const remainder = sum % 11;
    const check = Number(code[9]);

    return remainder < 2 ? check === remainder : check === 11 - remainder;
}
