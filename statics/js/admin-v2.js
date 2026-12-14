import { adminGet, adminPost, adminPatch, adminDelete } from "./admin-api.js";

const PAGE_SIZE = 25;
const ROLE_LABELS = {
    super_admin: "مدیر ارشد",
    content_manager: "مدیر محتوا",
    education_manager: "مسئول آموزشی",
    admissions_manager: "مسئول پذیرش",
    viewer: "ناظر"
};

const CONTENT_FIELDS = {
    news: [
        { key: "title", label: "عنوان خبر", type: "text", required: true, max: 200 },
        { key: "summary", label: "خلاصه", type: "textarea", max: 2000 },
        { key: "content", label: "متن خبر", type: "textarea", required: true, max: 100000, wide: true },
        { key: "image_url", label: "نشانی تصویر (HTTPS یا مسیر /statics)", type: "text", max: 1000 },
        { key: "category", label: "دسته‌بندی", type: "text", max: 100 },
        { key: "is_published", label: "انتشار در وب‌سایت", type: "checkbox" }
    ],
    announcements: [
        { key: "title", label: "عنوان اطلاعیه", type: "text", required: true, max: 200 },
        { key: "description", label: "توضیحات", type: "textarea", max: 10000, wide: true },
        { key: "category", label: "دسته‌بندی", type: "text", max: 100 },
        { key: "is_published", label: "انتشار در وب‌سایت", type: "checkbox" }
    ],
    fields: [
        { key: "name", label: "نام رشته", type: "text", required: true, max: 150 },
        { key: "description", label: "توضیحات", type: "textarea", max: 10000, wide: true },
        { key: "category", label: "گروه رشته", type: "text", max: 100 },
        { key: "image_url", label: "نشانی تصویر (HTTPS یا مسیر /statics)", type: "text", max: 1000 },
        { key: "sort_order", label: "ترتیب نمایش", type: "number", min: 0, max: 10000 },
        { key: "is_active", label: "نمایش رشته در سایت", type: "checkbox" }
    ],
    teachers: [
        { key: "full_name", label: "نام مدرس", type: "text", required: true, max: 150 },
        { key: "specialization", label: "تخصص", type: "text", max: 200 },
        { key: "description", label: "توضیحات", type: "textarea", max: 10000, wide: true },
        { key: "image_url", label: "نشانی تصویر (HTTPS یا مسیر /statics)", type: "text", max: 1000 },
        { key: "sort_order", label: "ترتیب نمایش", type: "number", min: 0, max: 10000 },
        { key: "is_public", label: "نمایش مدرس در سایت", type: "checkbox" }
    ]
};

function byId(id) {
    return document.getElementById(id);
}

function showToast(message, isError = false) {
    const toast = byId("admin-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle("is-error", isError);
    toast.hidden = false;
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => { toast.hidden = true; }, 3500);
}

function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
}

function textCell(value, className = "") {
    const cell = document.createElement("td");
    cell.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
    if (className) cell.className = className;
    return cell;
}

function statusLabel(resource, status) {
    const active = status === "published";
    if (resource === "fields") return active ? "فعال" : "غیرفعال";
    if (resource === "teachers") return active ? "قابل‌نمایش" : "پنهان";
    return active ? "منتشرشده" : "پیش‌نویس";
}

function makeActionButton(label, action, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `a-btn ${className}`.trim();
    button.textContent = label;
    button.dataset.action = action;
    return button;
}

async function initLogin() {
    const form = byId("admin-login-form");
    if (!form) return;
    const errorBox = byId("login-error");
    const submit = byId("login-submit");
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        errorBox.hidden = true;
        submit.disabled = true;
        submit.textContent = "در حال بررسی…";
        try {
            await adminPost("auth/login", {
                username: form.elements.username.value.trim(),
                password: form.elements.password.value
            });
            form.elements.password.value = "";
            window.location.assign("/admin");
        } catch (error) {
            errorBox.textContent = error.message || "ورود انجام نشد.";
            errorBox.hidden = false;
        } finally {
            submit.disabled = false;
            submit.textContent = "ورود امن";
        }
    });
}

async function initLogout() {
    const button = byId("admin-logout");
    if (!button) return;
    button.addEventListener("click", async () => {
        button.disabled = true;
        try {
            await adminPost("auth/logout");
        } catch {
            // The server may already have expired this session.
        } finally {
            window.location.assign("/admin/login");
        }
    });
}

async function initDashboard() {
    const root = byId("dashboard-stats");
    if (!root) return;
    try {
        const data = await adminGet("dashboard");
        for (const [key, value] of Object.entries({
            news_published: data.news_published,
            announcements_published: data.announcements_published,
            fields_active: data.fields_active,
            teachers_public: data.teachers_public
        })) {
            const node = root.querySelector(`[data-stat="${key}"]`);
            if (node) node.textContent = String(value ?? 0);
        }
        for (const [key, value] of Object.entries({
            news_total: data.news_total,
            announcements_total: data.announcements_total,
            fields_total: data.fields_total,
            teachers_total: data.teachers_total
        })) {
            const node = root.querySelector(`[data-stat-total="${key}"]`);
            if (node) node.textContent = `از ${value ?? 0}`;
        }
        root.setAttribute("aria-busy", "false");
        const tbody = byId("dashboard-activity");
        tbody.replaceChildren();
        const activities = data.recent_activity || [];
        if (!activities.length) {
            tbody.append(textCell("هنوز فعالیتی ثبت نشده است."));
            tbody.lastChild.colSpan = 3;
            return;
        }
        for (const item of activities) {
            const row = document.createElement("tr");
            row.append(textCell(item.actor_username), textCell(item.summary), textCell(formatDate(item.created_at)));
            tbody.append(row);
        }
    } catch (error) {
        root.setAttribute("aria-busy", "false");
        const tbody = byId("dashboard-activity");
        tbody.replaceChildren();
        const row = document.createElement("tr");
        const cell = textCell(error.message || "دریافت اطلاعات ناموفق بود.");
        cell.colSpan = 3;
        row.append(cell);
        tbody.append(row);
    }
}

function createFormField(definition, value) {
    const label = document.createElement("label");
    label.className = definition.type === "checkbox" ? "a-check-field" : "a-field";
    let input;
    if (definition.type === "textarea") {
        input = document.createElement("textarea");
        input.rows = definition.key === "content" || definition.wide ? 5 : 3;
        input.className = "a-input a-textarea";
    } else {
        input = document.createElement("input");
        input.type = definition.type === "checkbox" ? "checkbox" : definition.type;
        input.className = definition.type === "checkbox" ? "a-checkbox" : "a-input";
    }
    input.name = definition.key;
    input.id = `field-${definition.key}`;
    if (definition.required) input.required = true;
    if (definition.max) input.maxLength = definition.max;
    if (definition.min !== undefined) input.min = String(definition.min);
    if (definition.max !== undefined && definition.type === "number") input.max = String(definition.max);
    if (definition.type === "checkbox") {
        input.checked = Boolean(value);
        const caption = document.createElement("span");
        caption.textContent = definition.label;
        label.append(input, caption);
    } else {
        label.append(document.createTextNode(definition.label), input);
        if (value !== null && value !== undefined) input.value = String(value);
    }
    if (definition.wide) label.classList.add("is-wide");
    return label;
}

function buildContentForm(resource, fieldsRoot, values = {}) {
    fieldsRoot.replaceChildren();
    for (const definition of CONTENT_FIELDS[resource]) {
        fieldsRoot.append(createFormField(definition, values[definition.key]));
    }
}

async function initContent() {
    const root = byId("admin-content");
    if (!root) return;
    const resource = root.dataset.resource;
    const canWrite = root.dataset.canWrite === "true";
    const canDelete = root.dataset.canDelete === "true";
    const tbody = byId("content-rows");
    const statusSelect = byId("content-status");
    const searchInput = byId("content-search");
    const count = byId("content-count");
    const pageLabel = byId("content-page-label");
    const feedback = byId("content-feedback");
    const dialog = byId("content-dialog");
    const form = byId("content-form");
    const fieldsRoot = byId("content-fields");
    let offset = 0;
    let activeItem = null;
    let total = 0;
    let searchTimer;

    function setFeedback(message, isError = false) {
        feedback.textContent = message;
        feedback.classList.toggle("is-error", isError);
    }

    function renderRows(items) {
        tbody.replaceChildren();
        if (!items.length) {
            const row = document.createElement("tr");
            const cell = textCell("موردی برای نمایش وجود ندارد.", "a-muted-cell");
            cell.colSpan = 4;
            row.append(cell);
            tbody.append(row);
            return;
        }
        for (const item of items) {
            const row = document.createElement("tr");
            row.append(textCell(item.title));
            const state = document.createElement("td");
            const chip = document.createElement("span");
            chip.className = `a-chip ${item.status === "published" ? "is-ok" : "is-mute"}`;
            chip.textContent = statusLabel(resource, item.status);
            state.append(chip);
            row.append(state, textCell(formatDate(item.updated_at)));
            const actions = document.createElement("td");
            const actionWrap = document.createElement("div");
            actionWrap.className = "a-rowact";
            if (canWrite) {
                actionWrap.append(makeActionButton("ویرایش", "edit"));
                const flag = resource === "fields" ? "is_active" : resource === "teachers" ? "is_public" : "is_published";
                actionWrap.append(makeActionButton(item.status === "published" ? "پنهان‌کردن" : "انتشار", "toggle"));
                if (canDelete) actionWrap.append(makeActionButton("حذف", "delete"));
                row.dataset.flag = flag;
            } else {
                actionWrap.append(document.createTextNode("فقط مشاهده"));
            }
            actions.append(actionWrap);
            row.append(actions);
            row.dataset.id = item.id;
            row.dataset.item = JSON.stringify(item.fields);
            tbody.append(row);
        }
    }

    async function load() {
        tbody.setAttribute("aria-busy", "true");
        try {
            const data = await adminGet(`content/${resource}`, {
                limit: PAGE_SIZE,
                offset,
                status: statusSelect.value,
                search: searchInput.value.trim() || undefined
            });
            total = data.total;
            count.textContent = `${total.toLocaleString("fa-IR")} مورد`;
            pageLabel.textContent = total
                ? `نمایش ${(offset + 1).toLocaleString("fa-IR")} تا ${Math.min(offset + data.items.length, total).toLocaleString("fa-IR")} از ${total.toLocaleString("fa-IR")}`
                : "فهرست خالی است";
            byId("content-prev").disabled = offset <= 0;
            byId("content-next").disabled = offset + PAGE_SIZE >= total;
            renderRows(data.items || []);
            setFeedback("");
        } catch (error) {
            renderRows([]);
            setFeedback(error.message || "دریافت فهرست ناموفق بود.", true);
        } finally {
            tbody.setAttribute("aria-busy", "false");
        }
    }

    function openEditor(item = null) {
        if (!canWrite) return;
        activeItem = item;
        byId("content-dialog-title").textContent = item ? "ویرایش مورد" : "افزودن مورد جدید";
        byId("content-form-error").hidden = true;
        buildContentForm(resource, fieldsRoot, item?.fields || {});
        dialog.showModal();
    }

    if (canWrite) {
        byId("content-create").addEventListener("click", () => openEditor());
        byId("content-cancel").addEventListener("click", () => dialog.close());
        form.addEventListener("submit", async event => {
            event.preventDefault();
            const errorBox = byId("content-form-error");
            if (!form.reportValidity()) return;
            errorBox.hidden = true;
            const payload = {};
            for (const definition of CONTENT_FIELDS[resource]) {
                const input = form.elements.namedItem(definition.key);
                if (!input) continue;
                if (definition.type === "checkbox") payload[definition.key] = input.checked;
                else if (definition.type === "number") payload[definition.key] = input.value === "" ? 0 : Number(input.value);
                else payload[definition.key] = input.value.trim() || null;
            }
            const save = byId("content-save");
            save.disabled = true;
            try {
                const suffix = activeItem ? `/${encodeURIComponent(activeItem.id)}` : "";
                if (activeItem) await adminPatch(`content/${resource}${suffix}`, payload);
                else await adminPost(`content/${resource}`, payload);
                dialog.close();
                showToast("تغییرات ذخیره شد.");
                await load();
            } catch (error) {
                errorBox.textContent = error.message || "ذخیره‌سازی انجام نشد.";
                errorBox.hidden = false;
            } finally {
                save.disabled = false;
            }
        });
    }

    tbody.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const row = button.closest("tr");
        const id = row?.dataset.id;
        if (!id) return;
        const fields = JSON.parse(row.dataset.item || "{}");
        const item = { id, fields, status: row.querySelector(".a-chip")?.textContent };
        const action = button.dataset.action;
        if (action === "edit") {
            openEditor(item);
            return;
        }
        if (action === "delete") {
            if (!canDelete || !window.confirm("این مورد برای همیشه حذف شود؟")) return;
            button.disabled = true;
            try {
                await adminDelete(`content/${resource}/${encodeURIComponent(id)}`);
                showToast("مورد حذف شد.");
                await load();
            } catch (error) {
                showToast(error.message || "حذف انجام نشد.", true);
                button.disabled = false;
            }
            return;
        }
        if (action === "toggle") {
            const flag = row.dataset.flag;
            const current = Boolean(fields[flag]);
            button.disabled = true;
            try {
                await adminPatch(`content/${resource}/${encodeURIComponent(id)}`, { [flag]: !current });
                showToast(!current ? "مورد در سایت فعال شد." : "نمایش مورد متوقف شد.");
                await load();
            } catch (error) {
                showToast(error.message || "تغییر وضعیت انجام نشد.", true);
                button.disabled = false;
            }
        }
    });

    statusSelect.addEventListener("change", () => { offset = 0; load(); });
    searchInput.addEventListener("input", () => {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(() => { offset = 0; load(); }, 300);
    });
    byId("content-prev").addEventListener("click", () => { offset = Math.max(0, offset - PAGE_SIZE); load(); });
    byId("content-next").addEventListener("click", () => { if (offset + PAGE_SIZE < total) { offset += PAGE_SIZE; load(); } });
    await load();
}

async function initSettings() {
    const root = byId("admin-settings");
    if (!root) return;
    const tbody = byId("accounts-rows");
    const form = byId("admin-account-form");

    async function loadAccounts() {
        try {
            const data = await adminGet("accounts");
            tbody.replaceChildren();
            for (const account of data.items || []) {
                const row = document.createElement("tr");
                row.append(textCell(account.display_name), textCell(account.username));
                const roleCell = document.createElement("td");
                const roleSelect = document.createElement("select");
                roleSelect.className = "a-input a-role-select";
                for (const [role, label] of Object.entries(ROLE_LABELS)) {
                    const option = document.createElement("option");
                    option.value = role;
                    option.textContent = label;
                    option.selected = role === account.role;
                    roleSelect.append(option);
                }
                roleCell.append(roleSelect);
                row.append(roleCell);
                const status = document.createElement("td");
                const chip = document.createElement("span");
                chip.className = `a-chip ${account.is_active ? "is-ok" : "is-mute"}`;
                chip.textContent = account.is_active ? "فعال" : "غیرفعال";
                status.append(chip);
                row.append(status, textCell(formatDate(account.last_login_at)));
                const actions = document.createElement("td");
                const wrap = document.createElement("div");
                wrap.className = "a-rowact";
                const update = makeActionButton("ذخیره نقش", "role");
                const toggle = makeActionButton(account.is_active ? "غیرفعال‌سازی" : "فعال‌سازی", "active");
                wrap.append(update, toggle);
                actions.append(wrap);
                row.append(actions);
                row.dataset.id = String(account.id);
                row.dataset.active = String(account.is_active);
                tbody.append(row);
            }
            if (!data.items?.length) {
                const row = document.createElement("tr");
                const cell = textCell("حساب مدیریتی ثبت نشده است.", "a-muted-cell");
                cell.colSpan = 6;
                row.append(cell);
                tbody.append(row);
            }
        } catch (error) {
            tbody.replaceChildren();
            const row = document.createElement("tr");
            const cell = textCell(error.message || "دریافت فهرست مدیران ناموفق بود.");
            cell.colSpan = 6;
            row.append(cell);
            tbody.append(row);
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const errorBox = byId("account-form-error");
        errorBox.hidden = true;
        const submit = byId("account-create-submit");
        submit.disabled = true;
        const payload = Object.fromEntries(new FormData(form).entries());
        try {
            await adminPost("accounts", payload);
            form.reset();
            showToast("حساب مدیر ایجاد شد.");
            await loadAccounts();
        } catch (error) {
            errorBox.textContent = error.message || "ایجاد حساب ناموفق بود.";
            errorBox.hidden = false;
        } finally {
            submit.disabled = false;
        }
    });

    tbody.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const row = button.closest("tr");
        const id = row?.dataset.id;
        if (!id) return;
        button.disabled = true;
        try {
            if (button.dataset.action === "role") {
                const role = row.querySelector("select").value;
                await adminPatch(`accounts/${id}`, { role });
            } else {
                const is_active = row.dataset.active !== "true";
                if (!window.confirm(is_active ? "این حساب فعال شود؟" : "دسترسی این مدیر غیرفعال شود؟")) return;
                await adminPatch(`accounts/${id}`, { is_active });
            }
            showToast("دسترسی مدیر به‌روزرسانی شد.");
            await loadAccounts();
        } catch (error) {
            showToast(error.message || "به‌روزرسانی انجام نشد.", true);
            button.disabled = false;
        }
    });

    await loadAccounts();
}

async function initAudit() {
    const tbody = byId("audit-rows");
    if (!tbody) return;
    try {
        const data = await adminGet("audit", { limit: 100 });
        tbody.replaceChildren();
        for (const item of data.items || []) {
            const row = document.createElement("tr");
            row.append(
                textCell(item.actor_username),
                textCell(item.action),
                textCell(item.resource_type),
                textCell(item.summary),
                textCell(formatDate(item.created_at))
            );
            tbody.append(row);
        }
        byId("audit-count").textContent = `${(data.items || []).length.toLocaleString("fa-IR")} رویداد اخیر`;
        if (!data.items?.length) {
            const row = document.createElement("tr");
            const cell = textCell("هنوز رویدادی ثبت نشده است.");
            cell.colSpan = 5;
            row.append(cell);
            tbody.append(row);
        }
    } catch (error) {
        tbody.replaceChildren();
        const row = document.createElement("tr");
        const cell = textCell(error.message || "دریافت گزارش ناموفق بود.");
        cell.colSpan = 5;
        row.append(cell);
        tbody.append(row);
    }
}

function initMobileMenu() {
    const button = document.querySelector(".a-menu");
    const side = byId("a-side");
    if (!button || !side) return;
    const setOpen = open => {
        side.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));
    };
    button.addEventListener("click", () => setOpen(!side.classList.contains("is-open")));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && side.classList.contains("is-open")) {
            setOpen(false);
            button.focus();
        }
    });
}

initMobileMenu();
initLogin();
initLogout();
initDashboard();
initContent();
initSettings();
initAudit();
