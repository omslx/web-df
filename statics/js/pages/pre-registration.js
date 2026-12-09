/* =========================================================
   DAROLFONUN SCHOOL
   PRE-REGISTRATION PAGE (پیش‌ثبت‌نام و پیگیری وضعیت)
   ---------------------------------------------------------
   BACKEND CONNECTION: api.js
     submitPreRegistration(formData)      POST /api/pre-registrations
     getPreRegistrationStatus(code)       POST /api/pre-registrations/status
   (پیشنهادی؛ پیاده‌سازی نشده)

   IMPORTANT / DO NOT REMOVE:
   - تا وقتی PRE_REGISTRATION_CONTRACT_APPROVED در api.js برابر false است،
     هیچ داده‌ای ارسال نمی‌شود و هرگز «ثبت شد» یا کد پیگیری ساختگی
     نمایش داده نمی‌شود.
   - کد پیگیری فقط از پاسخ واقعی سرور خوانده و نمایش داده می‌شود.
   - اعتبارسنجی این فایل فقط برای تجربه‌ی کاربر است؛ اعتبارسنجی نهایی
     و ذخیره‌ی امن مدارک در بک‌اند انجام می‌شود (امنیت داده‌ی شخصی).
   - هیچ اطلاعاتی در localStorage/sessionStorage ذخیره نمی‌شود.
   - فیلدهای فرم پیشنهادی هستند و باید توسط هنرستان تأیید شوند.
   ========================================================= */

import { getFieldsList, submitPreRegistration, getPreRegistrationStatus, PRE_REGISTRATION_CONTRACT_APPROVED, APIError } from "../api.js";
import { el } from "../utils/helpers.js";
import {
    isRequired, isValidIranianMobile, isValidIranianNationalCode, normalizeDigits,
    showFieldError, clearFieldError, clearFormErrors
} from "../utils/validation.js";

/* EDIT HERE: محدودیت‌های مدارک (فقط سمت کاربر؛ بک‌اند هم باید بررسی کند) */
const MAX_FILES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];

/* TODO (با MSLX): نام وضعیت‌ها */
const STATUS_LABELS = Object.freeze({
    pending: "در انتظار بررسی",
    approved: "تأیید شده",
    rejected: "رد شده",
    needs_correction: "نیازمند اصلاح مدارک"
});

function showMessage(box, type, text) {
    box.hidden = false;
    box.className = `form-message form-message-${type}`;
    box.setAttribute("role", type === "error" ? "alert" : "status");
    box.textContent = text;
}

/* ---------- VALIDATION ---------- */

function validateForm(form) {

    clearFormErrors(form);
    const errors = [];
    const get = name => form.elements[name];

    function fail(name, message) {
        errors.push({ name, message });
        showFieldError(get(name), message);
    }

    const first = get("first_name").value.trim();
    const last = get("last_name").value.trim();
    if (first.length < 2 || first.length > 50) fail("first_name", "نام را بین ۲ تا ۵۰ حرف وارد کنید.");
    if (last.length < 2 || last.length > 50) fail("last_name", "نام خانوادگی را بین ۲ تا ۵۰ حرف وارد کنید.");

    if (!isValidIranianNationalCode(get("national_code").value)) fail("national_code", "کد ملی معتبر نیست (۱۰ رقم).");

    const birth = normalizeDigits(get("birth_date").value).trim();
    const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(birth);
    const validBirth = match && Number(match[1]) >= 1300 && Number(match[1]) <= 1450 &&
        Number(match[2]) >= 1 && Number(match[2]) <= 12 && Number(match[3]) >= 1 && Number(match[3]) <= 31;
    if (!validBirth) fail("birth_date", "تاریخ تولد را به شکل ۱۳۸۹/۰۵/۱۲ وارد کنید.");

    if (!isRequired(get("field_id").value)) fail("field_id", "رشته‌ی موردنظر را انتخاب کنید.");

    if (get("guardian_name").value.trim().length < 3) fail("guardian_name", "نام ولی را وارد کنید.");
    if (!isValidIranianMobile(get("guardian_phone").value)) fail("guardian_phone", "شماره‌ی موبایل ولی معتبر نیست (مثل ۰۹۱۲۱۲۳۴۵۶۷).");

    const studentPhone = get("student_phone").value;
    if (isRequired(studentPhone) && !isValidIranianMobile(studentPhone)) fail("student_phone", "شماره‌ی موبایل معتبر نیست.");

    if (get("notes").value.length > 500) fail("notes", "توضیحات حداکثر ۵۰۰ حرف باشد.");

    const files = [...get("documents").files];
    if (files.length > MAX_FILES) fail("documents", `حداکثر ${MAX_FILES.toLocaleString("fa-IR")} فایل مجاز است.`);
    else if (files.some(f => !ALLOWED_TYPES.includes(f.type))) fail("documents", "فقط فایل PDF، JPG یا PNG مجاز است.");
    else if (files.some(f => f.size > MAX_FILE_SIZE)) fail("documents", "حجم هر فایل حداکثر ۵ مگابایت باشد.");

    if (!get("consent").checked) fail("consent", "برای ادامه باید صحت اطلاعات را تأیید کنید.");

    return errors;
}

/* ---------- FORM ---------- */

async function loadFields(select, hint) {
    try {
        const fields = await getFieldsList();
        if (fields.length === 0) throw new Error("empty");
        fields.forEach(field => {
            if (field.id !== undefined && field.name) select.appendChild(new Option(String(field.name), String(field.id)));
        });
    } catch {
        select.disabled = true;
        if (hint) hint.textContent = "فهرست رشته‌ها هنوز در دسترس نیست.";
    }
}

function initializeForm() {

    const form = document.getElementById("prereg-form");
    if (!form) return;

    const box = document.getElementById("prereg-message");
    const submit = form.querySelector('[type="submit"]');
    const select = form.elements.field_id;

    loadFields(select, document.getElementById("prereg-field-hint"));

    if (!PRE_REGISTRATION_CONTRACT_APPROVED) {
        showMessage(box, "info", "پیش‌ثبت‌نام آنلاین هنوز فعال نشده است. می‌توانید فرم را ببینید، اما اطلاعات ارسال یا ذخیره نمی‌شود.");
    }

    form.addEventListener("input", event => clearFieldError(event.target));

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const errors = validateForm(form);
        if (errors.length) {
            form.elements[errors[0].name].focus();
            showMessage(box, "error", "لطفاً خطاهای مشخص‌شده را اصلاح کنید.");
            return;
        }

        if (!PRE_REGISTRATION_CONTRACT_APPROVED) {
            showMessage(box, "info", "اطلاعات بررسی شد، اما پیش‌ثبت‌نام آنلاین هنوز فعال نیست و چیزی ارسال نشد.");
            return;
        }

        submit.disabled = true;
        showMessage(box, "info", "در حال ارسال...");

        try {
            const response = await submitPreRegistration(new FormData(form));
            const code = response && response.tracking_code;     // TODO: نام فیلد کد پیگیری

            if (!code) throw new APIError("پاسخ نامعتبر از سرور دریافت شد.");

            box.hidden = false;
            box.className = "form-message form-message-success";
            box.setAttribute("role", "status");
            box.replaceChildren(
                el("p", "", "درخواست شما ثبت شد. کد پیگیری خود را نگه دارید:"),
                el("strong", "tracking-code", String(code))
            );
            form.reset();

        } catch (error) {
            showMessage(box, "error", error instanceof APIError ? error.message : "ارسال انجام نشد. لطفاً دوباره تلاش کنید.");
        } finally {
            submit.disabled = false;
        }
    });
}

/* ---------- STATUS LOOKUP ---------- */

function initializeStatusLookup() {

    const form = document.getElementById("status-form");
    if (!form) return;

    const box = document.getElementById("status-message");
    const input = form.elements.code;

    form.addEventListener("submit", async event => {

        event.preventDefault();
        clearFieldError(input);

        const code = input.value.trim();
        if (code.length < 4 || code.length > 40) {
            showFieldError(input, "کد پیگیری را درست وارد کنید.");
            return;
        }

        if (!PRE_REGISTRATION_CONTRACT_APPROVED) {
            showMessage(box, "info", "پیگیری آنلاین هنوز فعال نشده است.");
            return;
        }

        showMessage(box, "info", "در حال بررسی...");

        try {
            const response = await getPreRegistrationStatus(code);
            const label = STATUS_LABELS[response && response.status];     // TODO: نام فیلد وضعیت
            if (!label) throw new APIError("پاسخ نامعتبر از سرور دریافت شد.");

            box.hidden = false;
            box.className = "form-message form-message-success";
            const parts = [el("p", "", `وضعیت درخواست: ${label}`)];
            if (response.note) parts.push(el("p", "", String(response.note)));   // TODO: توضیحات مدیر
            box.replaceChildren(...parts);

        } catch (error) {
            showMessage(box, "error", error instanceof APIError ? error.message : "بررسی انجام نشد.");
        }
    });
}

export function initializePreRegistrationPage() {
    initializeForm();
    initializeStatusLookup();
}
