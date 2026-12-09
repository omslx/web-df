/* =========================================================
   DAROLFONUN SCHOOL
   COMPONENT: QUICK ACTIONS
   (دکمه‌ی تماس ثابت موبایل، کپی شماره، ذخیره‌ی مخاطب)
   ---------------------------------------------------------
   EDIT HERE: اطلاعات رسمی و تأییدشده‌ی هنرستان.
   فقط همین مقدارها؛ ایمیل و ساعت کاری عمداً وجود ندارد.
   ========================================================= */

import { el } from "../utils/helpers.js";

const SCHOOL = Object.freeze({
    name: "هنرستان دارالفنون",
    phone: "03833723750",
    street: "بلوار کشاورز، جنب خانه معلم بن",
    city: "بن",
    region: "شهرکرد",
    country: "IR"
});


/* ---------- پیام‌های وضعیت برای صفحه‌خوان ---------- */

let liveRegion = null;

function announce(message) {
    if (!liveRegion) {
        liveRegion = el("p", "visually-hidden");
        liveRegion.setAttribute("role", "status");
        document.body.appendChild(liveRegion);
    }
    liveRegion.textContent = "";
    setTimeout(() => { liveRegion.textContent = message; }, 30);
}


/* ---------- دکمه‌ی تماس ثابت (فقط موبایل؛ با CSS) ---------- */

function initializeCallBar() {

    if (document.querySelector(".call-bar")) return;

    const link = el("a", "call-bar", "تماس با هنرستان");
    link.href = `tel:${SCHOOL.phone}`;
    link.setAttribute("aria-label", `تماس تلفنی با ${SCHOOL.name}`);

    document.body.appendChild(link);
    document.body.classList.add("has-call-bar");
}


/* ---------- کپی شماره ---------- */

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // روش جایگزین برای مرورگرهای قدیمی
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        let ok = false;
        try { ok = document.execCommand("copy"); } catch { ok = false; }
        area.remove();
        return ok;
    }
}

function initializeCopyButtons() {

    document.querySelectorAll("[data-copy]").forEach(button => {

        const original = button.textContent;

        button.addEventListener("click", async () => {
            const ok = await copyText(button.dataset.copy);
            button.textContent = ok ? "کپی شد ✓" : "کپی نشد";
            announce(ok ? "شماره کپی شد." : "کپی انجام نشد.");
            setTimeout(() => { button.textContent = original; }, 2000);
        });
    });
}


/* ---------- ذخیره‌ی مخاطب (vCard) ---------- */

function buildVCard() {
    return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${SCHOOL.name}`,
        `ORG:${SCHOOL.name}`,
        `TEL;TYPE=WORK,VOICE:${SCHOOL.phone}`,
        `ADR;TYPE=WORK:;;${SCHOOL.street};${SCHOOL.city};${SCHOOL.region};;${SCHOOL.country}`,
        "END:VCARD"
    ].join("\r\n");
}

function initializeVCardButtons() {

    document.querySelectorAll("[data-vcard]").forEach(button => {

        button.addEventListener("click", () => {

            const blob = new Blob([buildVCard()], { type: "text/vcard;charset=utf-8" });
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = "darolfonoon.vcf";
            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1000);
            announce("فایل مخاطب دانلود شد.");
        });
    });
}


export function initializeQuickActions() {
    initializeCallBar();
    initializeCopyButtons();
    initializeVCardButtons();
}
