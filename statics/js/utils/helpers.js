/* =========================================================
   DAROLFONUN SCHOOL
   UTILITY: HELPERS
   توابع کمکی عمومی سایت
   ========================================================= */


/* =========================================================
   01. SELECT ELEMENTS
   انتخاب عناصر HTML
   ========================================================= */

// انتخاب یک عنصر
export function select(selector, parent = document) {
    return parent.querySelector(selector);
}

// انتخاب چند عنصر
export function selectAll(selector, parent = document) {
    return [...parent.querySelectorAll(selector)];
}


/* =========================================================
   02. ELEMENT CREATION
   ساخت عناصر HTML
   ========================================================= */

export function createElement(tag, className = "", text = "") {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text) {
        element.textContent = text;
    }

    return element;
}


/* =========================================================
   03. SAFE TEXT
   درج امن متن
   برای محتوای دریافتی از API
   ========================================================= */

export function setText(element, value, fallback = "") {
    if (!element) return;

    element.textContent = value ?? fallback;
}


/* =========================================================
   04. ATTRIBUTE HELPERS
   مدیریت ویژگی‌های HTML
   ========================================================= */

export function setAttribute(element, name, value) {
    if (!element || value === null || value === undefined) {
        return;
    }

    element.setAttribute(name, String(value));
}


/* =========================================================
   05. VISIBILITY
   نمایش و مخفی کردن عناصر
   ========================================================= */

export function showElement(element) {
    if (!element) return;

    element.hidden = false;
}

export function hideElement(element) {
    if (!element) return;

    element.hidden = true;
}

export function toggleElement(element, force) {
    if (!element) return;

    element.hidden = force === undefined
        ? !element.hidden
        : !force;
}


/* =========================================================
   06. CLASS HELPERS
   مدیریت کلاس‌های CSS
   ========================================================= */

export function addClass(element, className) {
    element?.classList.add(className);
}

export function removeClass(element, className) {
    element?.classList.remove(className);
}

export function toggleClass(element, className) {
    element?.classList.toggle(className);
}


/* =========================================================
   07. DEBOUNCE
   کاهش اجرای پشت سر هم یک تابع
   مناسب جست‌وجو و فیلترها
   ========================================================= */

export function debounce(callback, delay = 300) {
    let timer;

    return (...args) => {
        clearTimeout(timer);

        timer = setTimeout(() => {
            callback(...args);
        }, delay);
    };
}


/* =========================================================
   08. THROTTLE
   محدود کردن تعداد اجرای تابع
   ========================================================= */

export function throttle(callback, delay = 200) {
    let lastExecution = 0;

    return (...args) => {
        const now = Date.now();

        if (now - lastExecution < delay) {
            return;
        }

        lastExecution = now;

        callback(...args);
    };
}


/* =========================================================
   09. URL HELPERS
   مدیریت آدرس‌ها
   ========================================================= */

export function getCurrentPath() {
    return window.location.pathname;
}

export function getQueryParameter(name) {
    const parameters = new URLSearchParams(
        window.location.search
    );

    return parameters.get(name);
}


/* =========================================================
   10. IMAGE FALLBACK
   تصویر جایگزین هنگام خطای بارگذاری
   ========================================================= */

// EDIT HERE:
// مسیر تصویر جایگزین باید بعداً با تصویر واقعی هماهنگ شود.
export function setImageFallback(image, fallbackPath) {
    if (!image) return;

    image.addEventListener("error", () => {
        image.src = fallbackPath;
    }, { once: true });
}


/* =========================================================
   11. LOADING STATE
   مدیریت وضعیت بارگذاری
   ========================================================= */

export function setLoading(element, isLoading) {
    if (!element) return;

    element.classList.toggle("is-loading", isLoading);

    element.setAttribute(
        "aria-busy",
        String(isLoading)
    );
}


/* =========================================================
   12. SCROLL HELPERS
   حرکت به بخش مشخصی از صفحه
   ========================================================= */

export function scrollToElement(element, offset = 0) {
    if (!element) return;

    const top =
        element.getBoundingClientRect().top +
        window.scrollY -
        offset;

    window.scrollTo({
        top,
        behavior: "smooth"
    });
}


/* =========================================================
   13. STORAGE HELPERS
   ذخیره اطلاعات عمومی در مرورگر
   ========================================================= */

export function saveToStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("Storage save error:", error);
        return false;
    }
}

export function getFromStorage(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);

        return value === null
            ? fallback
            : JSON.parse(value);
    } catch (error) {
        console.error("Storage read error:", error);
        return fallback;
    }
}

export function removeFromStorage(key) {
    localStorage.removeItem(key);
}


/* =========================================================
   14. SAFE EXTERNAL URL
   بررسی آدرس لینک خارجی
   ========================================================= */

export function isSafeExternalUrl(value) {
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
   12. SAFE IMAGE SOURCE
   بررسی آدرس تصویر دریافتی از API
   ========================================================= */

// SECURITY: آدرس تصویر از API قابل اعتماد نیست.
// فقط مسیر داخلی (که با / شروع می‌شود و // نیست) یا https پذیرفته می‌شود.
export function safeImageSource(value, fallback) {
    if (typeof value !== "string" || !value.trim()) return fallback;

    const source = value.trim();

    if (source.startsWith("/") && !source.startsWith("//")) return source;

    try {
        return new URL(source).protocol === "https:" ? source : fallback;
    } catch {
        return fallback;
    }
}


/* =========================================================
   13. LIST VIEW (حالت‌های Loading / Empty / Error)
   ---------------------------------------------------------
   مدیریت یکسان وضعیت بارگذاری، خالی و خطا برای فهرست‌هایی که
   داده‌شان از بک‌اند می‌آید (اخبار، اطلاعیه‌ها، رشته‌ها، مدرسان).

   IMPORTANT:
   - فقط DOM امن (createElement / textContent).
   - اگر المان وضعیت در HTML نبود، همین‌جا ساخته می‌شود.
   - خطا هرگز به «موفقیت» یا داده‌ی ساختگی تبدیل نمی‌شود؛
     دکمه‌ی «تلاش دوباره» نمایش داده می‌شود.
   ========================================================= */

// یک المان وضعیت را پیدا می‌کند یا می‌سازد و کنار فهرست قرار می‌دهد.
function ensureStateElement(list, id, className, title, text) {

    let element = document.getElementById(id);

    if (!element) {
        element = document.createElement("div");
        element.id = id;
        element.className = className;

        const heading = document.createElement("h3");
        heading.textContent = title;
        element.appendChild(heading);

        if (text) {
            const paragraph = document.createElement("p");
            paragraph.textContent = text;
            element.appendChild(paragraph);
        }
    }

    // المان وضعیت نباید داخل خود فهرست بماند، چون فهرست بازنویسی می‌شود.
    if (element.parentNode !== list.parentNode || element.previousElementSibling !== list) {
        list.insertAdjacentElement("afterend", element);
    }

    return element;
}

/**
 * @param {object} options
 * @param {HTMLElement} options.list   المان نگه‌دارنده‌ی کارت‌ها
 * @param {string} options.prefix      پیشوند شناسه‌ها (مثلاً "news")
 * @param {Function} options.onRetry   تابع تلاش دوباره
 */
export function createListView(options) {

    const {
        list,
        prefix,
        loadingText = "در حال دریافت اطلاعات...",
        emptyTitle = "موردی برای نمایش وجود ندارد.",
        emptyText = "",
        errorTitle = "دریافت اطلاعات با مشکل مواجه شد.",
        errorText = "لطفاً کمی بعد دوباره تلاش کنید.",
        onRetry = null
    } = options;

    const loading = ensureStateElement(list, `${prefix}-loading`, "loading-state", loadingText, "");

    // حالت loading فقط یک پاراگراف دارد.
    if (loading.firstElementChild && loading.firstElementChild.tagName === "H3") {
        const paragraph = document.createElement("p");
        paragraph.textContent = loadingText;
        loading.replaceChildren(paragraph);
    }
    loading.setAttribute("role", "status");

    // اسکلت بارگذاری (حس سرعت بیشتر)؛ فقط تزئینی است.
    if (!loading.querySelector(".skeleton-grid")) {
        const grid = document.createElement("div");
        grid.className = "skeleton-grid";
        grid.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 3; i++) {
            const card = document.createElement("div");
            card.className = "skeleton-card";
            for (const cls of ["skeleton-line short", "skeleton-line", "skeleton-line"]) {
                const line = document.createElement("span");
                line.className = "skeleton " + cls;
                card.appendChild(line);
            }
            grid.appendChild(card);
        }
        loading.appendChild(grid);
    }

    const empty = ensureStateElement(list, `${prefix}-empty`, "empty-state", emptyTitle, emptyText);
    const error = ensureStateElement(list, `${prefix}-error`, "error-state", errorTitle, errorText);
    error.setAttribute("role", "alert");

    // دکمه‌ی تلاش دوباره (در صورت نبود، ساخته می‌شود)
    if (onRetry && !error.querySelector("[data-retry]")) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-outline";
        button.dataset.retry = "true";
        button.textContent = "تلاش دوباره";
        button.addEventListener("click", onRetry);
        error.appendChild(button);
    }

    function setVisible(target) {
        loading.hidden = target !== "loading";
        empty.hidden = target !== "empty";
        error.hidden = target !== "error";
        list.hidden = target !== "items";
    }

    return {
        showLoading() { list.replaceChildren(); setVisible("loading"); },
        showEmpty()   { list.replaceChildren(); setVisible("empty"); },
        showError()   { list.replaceChildren(); setVisible("error"); },
        showItems(nodes) { list.replaceChildren(...nodes); setVisible("items"); }
    };
}


/* =========================================================
   END OF HELPERS
   ========================================================= */


/* =========================================================
   14. DOM SHORTCUT
   ساخت امن یک المان (فقط createElement / textContent)
   ========================================================= */

export function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}
