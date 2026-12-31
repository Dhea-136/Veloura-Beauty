/* ==========================================================================
   VELOURA - LAYOUT BERSAMA (header + footer)
   Satu sumber untuk semua halaman toko, jadi ukuran, warna, dan ikonnya selalu sama.
   Halaman cukup menyediakan <header id="site-header"> dan <footer id="site-footer">
   serta <body data-page="home|shop|product|login|orders">.
   ========================================================================== */

(function () {
    const page = document.body.dataset.page || '';
    const onHome = page === 'home';
    const anchor = id => (onHome ? '' : 'index.html') + '#' + id;
    const active = name => (page === name || (name === 'shop' && page === 'product') ? ' active' : '');

    const icons = {
        search: '<circle cx="11" cy="11" r="7"></circle><line x1="16.5" y1="16.5" x2="21" y2="21"></line>',
        heart: '<path d="M20.8 8.7c0 5.5-8.8 10.2-8.8 10.2S3.2 14.2 3.2 8.7A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.6Z"></path>',
        cart: '<path d="M3 5h2l2 11h10l3-8H6"></path><circle cx="9" cy="20" r="1.3"></circle><circle cx="17" cy="20" r="1.3"></circle>',
        user: '<circle cx="12" cy="8" r="4"></circle><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"></path>',
        mail: '<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path>',
        phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"></path>',
        pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"></path><circle cx="12" cy="9.5" r="2.5"></circle>',
    };
    const svg = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;

    const header = document.getElementById('site-header');
    if (header) {
        const ticker = document.createElement('div');
        ticker.className = 'ticker-bar';
        ticker.hidden = true;
        const msg = '';
        ticker.innerHTML = `<div class="ticker-track"><span class="ticker-msg">${msg}</span><span class="ticker-msg">${msg}</span></div>`;
        header.before(ticker);

        header.className = 'site-header';
        header.innerHTML = `
            <a href="index.html" class="brand-logo">
                <img src="images/logo-128.png" alt="Logo Veloura" class="logo-icon" width="36" height="36">
                <span class="brand-name">VELOURA</span>
            </a>

            <nav class="nav-menu" aria-label="Menu utama">
                <ul>
                    <li><a href="index.html" class="nav-link${active('home')}">Beranda</a></li>
                    <li><a href="shop.html" class="nav-link${active('shop')}">Belanja</a></li>
                    <li><a href="${anchor('new-arrivals-section')}" class="nav-link">Terbaru</a></li>
                    <li><a href="${anchor('best-sellers-section')}" class="nav-link">Terlaris</a></li>
                    <li><a href="${anchor('sale-section')}" class="nav-link">Diskon</a></li>
                </ul>
            </nav>

            <div class="header-actions">
                <button type="button" class="header-icon-btn" onclick="toggleSearchModal(true)" aria-label="Cari produk" title="Cari">${svg('search')}</button>
                <button type="button" class="header-icon-btn" onclick="openWishlist()" aria-label="Favorit" title="Favorit">
                    ${svg('heart')}<span class="header-badge" id="wishlist-badge-count">0</span>
                </button>
                <button type="button" class="header-icon-btn" onclick="toggleCartDrawer(true)" aria-label="Buka keranjang" title="Keranjang belanja">
                    ${svg('cart')}<span class="header-badge" id="cart-badge-count">0</span>
                </button>
                <a href="login.html" class="header-icon-btn sign-in-btn" aria-label="Akun" title="Akun">${svg('user')}</a>
            </div>`;
    }

    const footer = document.getElementById('site-footer');
    if (footer) {
        footer.className = 'site-footer';
        footer.innerHTML = `
            <div class="footer-inner">
                <div class="footer-brand-info">
                    <a href="index.html" class="brand-logo">
                        <img src="images/logo-128.png" alt="" class="logo-icon" width="32" height="32">
                        <span class="brand-name">VELOURA</span>
                    </a>
                    <p>Kecantikan harian yang bersih dan lembut untuk kulit, rambut, dan tubuhmu.</p>
                </div>

                <div class="footer-col">
                    <h4>Belanja</h4>
                    <ul>
                        <li><a href="shop.html">Semua Produk</a></li>
                        <li><a href="${anchor('new-arrivals-section')}">Terbaru</a></li>
                        <li><a href="${anchor('best-sellers-section')}">Terlaris</a></li>
                        <li><a href="${anchor('sale-section')}">Diskon</a></li>
                    </ul>
                </div>

                <div class="footer-col">
                    <h4>Akun</h4>
                    <ul>
                        <li><a href="login.html">Masuk / Daftar</a></li>
                        <li><a href="orders.html">Pesanan Saya</a></li>
                        <li><a href="shop.html?category=Skincare">Skincare</a></li>
                        <li><a href="shop.html?category=Makeup">Makeup</a></li>
                    </ul>
                </div>

                <div class="footer-col">
                    <h4>Hubungi Kami</h4>
                    <ul class="footer-contact">
                        <li>${svg('mail')}<span data-store-email></span></li>
                        <li>${svg('phone')}<span data-store-phone></span></li>
                        <li>${svg('pin')}<span data-store-address></span></li>
                    </ul>
                </div>
            </div>

            <div class="footer-bottom">
                <span>© ${new Date().getFullYear()} Veloura Beauty. Hak cipta dilindungi.</span>
            </div>`;

    }
})();