/* =========================================================
   DAROLFONUN SCHOOL
   COMPONENT: EFFECTS (ظاهر شدن نرم بخش‌ها هنگام اسکرول)
   ---------------------------------------------------------
   - فقط یک بار و با سرعت کم؛ بدون JavaScript یا با «کاهش حرکت»
     سیستم‌عامل، همه‌چیز بدون افکت و کامل نمایش داده می‌شود.
   ========================================================= */

const TARGETS = [
    ".quick-access-card", ".benefit-card", ".developer-card", ".contact-info-card",
    ".about-preview-content", ".teaser-box", ".status-card"
].join(",");

export function initializeEffects() {

    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const items = [...document.querySelectorAll(TARGETS)];
    if (items.length === 0) return;

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    items.forEach((item, index) => {
        item.classList.add("reveal");
        item.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
        observer.observe(item);
    });
}
