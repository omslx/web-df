/* =========================================================
   DAROLFONUN SCHOOL
   COMPONENT: HEADER
   مدیریت هدر و منوی سایت
   ========================================================= */


/* =========================================================
   01. INITIALIZE HEADER
   راه‌اندازی هدر
   ========================================================= */

export function initializeHeader() {

    const header = document.querySelector(".site-header");

    if (!header) return;


    /* =====================================================
       02. SELECT ELEMENTS
       انتخاب عناصر هدر
       ===================================================== */

    const menuToggle = header.querySelector(".header-menu-toggle");
    const mobileNav = header.querySelector(".mobile-nav");

    const mobileLinks = header.querySelectorAll(
        ".mobile-nav-link"
    );

    const desktopLinks = header.querySelectorAll(
        ".header-nav-link"
    );


    /* =====================================================
       03. MOBILE MENU
       مدیریت منوی موبایل
       ===================================================== */

    function openMenu() {

        if (!menuToggle || !mobileNav) return;

        menuToggle.classList.add("active");

        mobileNav.classList.add("active");

        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "بستن منو");

        mobileNav.setAttribute("aria-hidden", "false");

        document.body.classList.add("menu-open");
    }


    function closeMenu() {

        if (!menuToggle || !mobileNav) return;

        menuToggle.classList.remove("active");

        mobileNav.classList.remove("active");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "باز کردن منو");

        mobileNav.setAttribute("aria-hidden", "true");

        document.body.classList.remove("menu-open");
    }


    function toggleMenu() {

        if (!mobileNav) return;

        const isOpen = mobileNav.classList.contains("active");

        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    }


    /* =====================================================
       04. MENU BUTTON EVENTS
       رویدادهای دکمه منو
       ===================================================== */

    if (menuToggle && mobileNav) {

        menuToggle.addEventListener("click", toggleMenu);

        menuToggle.setAttribute("aria-expanded", "false");

        mobileNav.setAttribute("aria-hidden", "true");
    }


    /* =====================================================
       05. CLOSE MENU ON LINK CLICK
       بستن منو پس از انتخاب لینک
       ===================================================== */

    mobileLinks.forEach(link => {

        link.addEventListener("click", closeMenu);

    });


    /* =====================================================
       06. CLOSE MENU ON OUTSIDE CLICK
       بستن منو با کلیک بیرون از آن
       ===================================================== */

    document.addEventListener("click", event => {

        if (!mobileNav || !menuToggle) return;

        const clickedInsideMenu = mobileNav.contains(event.target);

        const clickedToggle = menuToggle.contains(event.target);

        if (!clickedInsideMenu && !clickedToggle) {
            closeMenu();
        }

    });


    /* =====================================================
       07. ESCAPE KEY
       بستن منو با کلید Escape
       ===================================================== */

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && mobileNav && mobileNav.classList.contains("active")) {
            closeMenu();
            if (menuToggle) menuToggle.focus();
        }

    });


    /* =====================================================
       08. RESPONSIVE MENU
       بستن منو هنگام تغییر اندازه صفحه
       ===================================================== */

    window.addEventListener("resize", () => {

        if (window.innerWidth > 992) {
            closeMenu();
        }

    });


    /* =====================================================
       09. ACTIVE NAVIGATION
       تشخیص صفحه فعلی
       ===================================================== */

    function normalizePath(path) {

        if (path.length > 1) {
            return path.replace(/\/+$/, "");
        }

        return path;
    }


    function setActiveLink(links) {

        const currentPath = normalizePath(
            window.location.pathname
        );

        links.forEach(link => {

            const href = link.getAttribute("href");

            if (!href || !href.startsWith("/")) return;

            const linkPath = normalizePath(
                new URL(href, window.location.origin).pathname
            );

            // صفحه‌ی جزئیات خبر (/news-detail) زیرمجموعه‌ی «اخبار» است.
            const isActive =
                currentPath === linkPath ||
                (linkPath === "/news" && currentPath === "/news-detail");

            link.classList.toggle("active", isActive);

            if (isActive) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }

        });

    }


    setActiveLink(desktopLinks);

    setActiveLink(mobileLinks);


    /* =====================================================
       10. HEADER SCROLL EFFECT
       تغییر ظاهر هدر هنگام اسکرول
       ===================================================== */

    function handleHeaderScroll() {

        const isScrolled = window.scrollY > 40;

        header.classList.toggle("scrolled", isScrolled);

    }


    window.addEventListener(
        "scroll",
        handleHeaderScroll,
        { passive: true }
    );

    handleHeaderScroll();


    /* =====================================================
       END OF HEADER INITIALIZATION
       ===================================================== */

}