/* ADMIN MOCKUP: فقط باز و بسته‌شدن منوی موبایل. هیچ ارتباطی با API ندارد. */
(function () {
    var btn = document.querySelector('.a-menu');
    var side = document.getElementById('a-side');
    if (!btn || !side) return;
    function set(open) {
        side.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { set(!side.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && side.classList.contains('is-open')) { set(false); btn.focus(); }
    });
})();
