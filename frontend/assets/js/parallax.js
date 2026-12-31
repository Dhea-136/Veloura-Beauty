/* Latar hero bergerak setengah kecepatan scroll; teks & gambar depan bergerak normal. */
(function () {
    const bg = document.querySelector('.hero-bg');
    if (!bg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const SPEED = 0.5; // 0 = latar ikut normal, makin besar (maks. 1) makin lambat
    let waiting = false;

    function update() {
        const limit = bg.parentElement.offsetTop + bg.parentElement.offsetHeight;
        bg.style.transform = `translate3d(0, ${Math.min(window.scrollY, limit) * SPEED}px, 0)`;
        waiting = false;
    }

    window.addEventListener('scroll', () => {
        if (!waiting) {
            waiting = true;
            requestAnimationFrame(update);
        }
    }, { passive: true });

    update();
})();