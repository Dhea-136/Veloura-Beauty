/* ==========================================================================
   VELOURA BEAUTY - COMMON APP LOGIC & STATE MANAGEMENT (katalog diambil dari Laravel API)
   ========================================================================== */

// Diisi dari pengaturan admin (GET /store). 0 = fitur tidak aktif.
let store = { promo_code: '', discount_percent: 0, free_shipping_threshold: 0 };

async function loadStore() {
    try { store = (await apiFetch('/store')).data; } catch (e) { return; }

    const promo = store.promo_code && store.discount_percent > 0;
    const ship = store.free_shipping_threshold > 0;
    const promoText = promo ? `Gunakan kode <strong class="code-tag">${escapeHTML(store.promo_code)}</strong> untuk diskon ${store.discount_percent}%` : '';
    const shipText = ship ? `Gratis ongkir untuk belanja di atas ${formatPrice(store.free_shipping_threshold)}` : '';
    const msg = [shipText, promoText].filter(Boolean).join(' &nbsp;|&nbsp; ');

    const ticker = document.querySelector('.ticker-bar');
    if (ticker) {
        ticker.hidden = !msg;
        // Pesan diulang berjajar: dua paruh yang sama, supaya putarannya tersambung tanpa jeda
        const track = ticker.querySelector('.ticker-track');
        track.innerHTML = `<span class="ticker-msg">${msg}</span>`.repeat(20);
        track.style.setProperty('--ticker-time', `${track.scrollWidth / 2 / 50}s`); // 80px per detik
    }
    document.querySelectorAll('[data-store-email]').forEach(el => { el.textContent = store.store_email || ''; });
    document.querySelectorAll('[data-store-phone]').forEach(el => { el.textContent = store.store_phone || ''; });
    document.querySelectorAll('[data-store-address]').forEach(el => { el.textContent = store.store_address || ''; });
    document.querySelectorAll('[data-promo-text]').forEach(el => { el.innerHTML = promoText; });
    document.querySelectorAll('[data-ship-text]').forEach(el => { el.textContent = shipText; });
    const input = document.querySelector('#promo-input');
    if (input) input.parentElement.hidden = !promo;
    renderCartDrawer();
}
document.addEventListener('DOMContentLoaded', loadStore);

// Global State
let cachedProductsList = [];
let appliedDiscountPercent = 0;

// ==========================================================================
// DATA FETCHING & FORMATTING
// ==========================================================================

/**
 * Mengambil katalog dari Laravel API: GET /api/products (fetch -> response.json() -> data.data).
 * Tidak ada data cadangan hard-code: bila API/CORS bermasalah, error ditampilkan agar terlihat saat demo.
 * Tambahkan ?demo=error pada URL untuk memperlihatkan tampilan error.
 */
async function fetchProducts() {
    if (new URLSearchParams(window.location.search).get('demo') === 'error') {
        throw new ApiError('Simulasi error (?demo=error).');
    }

    const res = await apiFetch('/products', { auth: false });
    cachedProductsList = Array.isArray(res.data) ? res.data : [];
    return cachedProductsList;
}

async function loadProducts(minMs = 400) {
    const [list] = await Promise.all([
        fetchProducts(),
        new Promise(resolve => setTimeout(resolve, minMs))
    ]);
    return list;
}

function formatPrice(number) {
    return 'Rp' + Math.round(number).toLocaleString('id-ID');
}

function salePrice(p) {
    if (!p.discount) return p.price;
    return Math.round((p.price * (1 - p.discount / 100)) / 1000) * 1000;
}

// ==========================================================================
// CART STATE & DRAWER MANAGEMENT
// ==========================================================================

/* Keranjang dipisah per akun. Keranjang tamu pindah ke akun saat ia masuk. */
function getCartItems() {
    const read = key => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; } };
    try {
        localStorage.removeItem('veloura-cart-items'); // keranjang lama yang dipakai bersama
        const user = getSessionUser();
        if (!user) return read('veloura-cart:tamu');

        const key = 'veloura-cart:' + user.id;
        const items = read(key);
        const guest = read('veloura-cart:tamu');
        if (guest.length) {
            guest.forEach(g => { if (!items.some(i => i.id === g.id)) items.push(g); });
            localStorage.setItem(key, JSON.stringify(items));
            localStorage.removeItem('veloura-cart:tamu');
        }
        return items;
    } catch (e) {
        return [];
    }
}

function saveCartItems(items) {
    try {
        localStorage.setItem('veloura-cart:' + (getSessionUser()?.id ?? 'tamu'), JSON.stringify(items));
    } catch (e) {}
    updateHeaderBadges();
    renderCartDrawer();
}

function getCartTotalCount() {
    return getCartItems().reduce((acc, item) => acc + item.qty, 0);
}

async function addToCart(product, qty = 1) {
    // Produk bervarian harus dipilih dulu di halaman detail
    if (!product.variant) {
        try {
            if ((await apiFetch(`/products/${product.id}/detail`)).data.variants?.length) {
                if (!location.pathname.endsWith('product.html')) location.href = 'product.html?id=' + product.id;
                else showToast('Pilih varian dulu.');
                return;
            }
        } catch (e) { /* detail belum tersedia */ }
    }
    if (!(await enoughStock(product.productId || product.id, qty))) return;
    const items = getCartItems();
    const existingIndex = items.findIndex(i => String(i.id) === String(product.id));

    if (existingIndex > -1) {
        items[existingIndex].qty += qty;
    } else {
        items.push({
            id: product.id,
            productId: product.productId,
            variant: product.variant,
            name: product.name,
            price: product.discount ? salePrice(product) : product.price,
            image: product.image,
            category: product.category,
            qty: qty
        });
    }

    saveCartItems(items);
    showToast(`${qty} × ${product.name} masuk keranjang!`);
    toggleCartDrawer(true);
}

async function updateCartQty(productId, delta) {
    if (delta > 0) {
        const item = getCartItems().find(i => String(i.id) === String(productId));
        if (item && !(await enoughStock(item.productId || item.id, delta))) return;
    }
    let items = getCartItems();
    const index = items.findIndex(i => String(i.id) === String(productId));

    if (index > -1) {
        items[index].qty += delta;
        if (items[index].qty <= 0) {
            items.splice(index, 1);
        }
    }
    saveCartItems(items);
}

function removeFromCart(productId) {
    let items = getCartItems();
    items = items.filter(i => String(i.id) !== String(productId));
    saveCartItems(items);
    showToast('Produk dihapus dari keranjang.');
}

function toggleCartDrawer(open) {
    const overlay = document.querySelector('#cart-drawer-overlay');
    if (!overlay) return;
    if (open) {
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    } else {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function renderCartDrawer() {
    const drawerList = document.querySelector('#drawer-cart-list');
    const subtotalEl = document.querySelector('#drawer-subtotal');
    const grandTotalEl = document.querySelector('#drawer-grandtotal');
    const shippingBarFill = document.querySelector('#shipping-progress-fill');
    const shippingTextEl = document.querySelector('#shipping-progress-text');
    
    if (!drawerList) return;

    const items = getCartItems();
    
    if (items.length === 0) {
        drawerList.innerHTML = `
            <div class="empty-cart-state">
                <i class="bi bi-bag-heart"></i>
                <p>Keranjang belanja masih kosong.</p>
                <a href="shop.html" onclick="toggleCartDrawer(false)" class="add-cart-btn" style="margin-top:16px; display:inline-block;">Mulai Belanja</a>
            </div>`;
        if (subtotalEl) subtotalEl.textContent = formatPrice(0);
        if (grandTotalEl) grandTotalEl.textContent = formatPrice(0);
        if (shippingBarFill) shippingBarFill.style.width = '0%';
        if (shippingTextEl) shippingTextEl.textContent = store.free_shipping_threshold ? `Tambah ${formatPrice(store.free_shipping_threshold)} lagi untuk GRATIS Ongkir!` : '';
        return;
    }

    const rawSubtotal = items.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const discountAmount = Math.round(rawSubtotal * (appliedDiscountPercent / 100));
    const finalTotal = Math.max(0, rawSubtotal - discountAmount);

    drawerList.innerHTML = items.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${escapeHTML(item.name)}" class="cart-item-img">
            <div class="cart-item-info">
                <h4 class="cart-item-title">${escapeHTML(item.name)}</h4>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
                <div class="cart-item-controls">
                    <div class="qty-picker">
                        <button type="button" onclick="updateCartQty('${item.id}', -1)">−</button>
                        <span>${item.qty}</span>
                        <button type="button" onclick="updateCartQty('${item.id}', 1)">+</button>
                    </div>
                    <button type="button" onclick="removeFromCart('${item.id}')" class="remove-item-btn" title="Hapus produk">
                        ✕
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    if (subtotalEl) subtotalEl.textContent = formatPrice(rawSubtotal);
    if (grandTotalEl) grandTotalEl.textContent = formatPrice(finalTotal);

    // Free shipping calculation
    if (shippingBarFill) shippingBarFill.parentElement.hidden = !store.free_shipping_threshold;
    if (shippingTextEl && !store.free_shipping_threshold) shippingTextEl.textContent = '';
    if (shippingBarFill && shippingTextEl && store.free_shipping_threshold) {
        const percent = Math.min(100, (rawSubtotal / store.free_shipping_threshold) * 100);
        shippingBarFill.style.width = `${percent}%`;
        if (rawSubtotal >= store.free_shipping_threshold) {
            shippingTextEl.textContent = 'Selamat! Kamu dapat GRATIS Ongkir Ekspres!';
        } else {
            const needed = store.free_shipping_threshold - rawSubtotal;
            shippingTextEl.textContent = `Tambah ${formatPrice(needed)} lagi untuk GRATIS Ongkir Ekspres!`;
        }
    }
}

function applyPromoCode() {
    const input = document.querySelector('#promo-input');
    if (!input) return;
    const code = input.value.trim().toUpperCase();

    if (store.discount_percent > 0 && code === store.promo_code.toUpperCase()) {
        appliedDiscountPercent = store.discount_percent;
        appliedPromoCode = code;
        showToast(`Kode ${code} dipakai! Diskon ${appliedDiscountPercent}%!`);
        renderCartDrawer();
    } else {
        showToast('Kode promo tidak valid.');
    }
}

let appliedPromoCode = '';

// ==========================================================================
// WISHLIST STATE MANAGEMENT
// ==========================================================================

function wishlistKey() {
    return 'veloura-wishlist:' + (getSessionUser()?.id ?? 'tamu');
}

function getWishlistItems() {
    try {
        return JSON.parse(localStorage.getItem(wishlistKey())) || [];
    } catch (e) {
        return [];
    }
}

function isWishlisted(id) {
    return getWishlistItems().includes(String(id));
}

function toggleWishlist(productId) {
    let list = getWishlistItems();
    const strId = String(productId);
    const index = list.indexOf(strId);

    if (index > -1) {
        list.splice(index, 1);
        showToast('Dihapus dari Favorit.');
    } else {
        list.push(strId);
        showToast('Ditambahkan ke Favorit.');
    }

    try {
        localStorage.setItem(wishlistKey(), JSON.stringify(list));
    } catch (e) {}

    updateHeaderBadges();
    
    // Update any heart icons on active page
    document.querySelectorAll(`[data-wishlist-id="${productId}"]`).forEach(btn => {
        btn.classList.toggle('active', list.includes(strId));
    });
}

// ==========================================================================
// BADGE COUNTER UPDATES
// ==========================================================================

function updateHeaderBadges() {
    const cartBadge = document.querySelector('#cart-badge-count');
    const wishlistBadge = document.querySelector('#wishlist-badge-count');
    
    const cartCount = getCartTotalCount();
    const wishlistCount = getWishlistItems().length;

    if (cartBadge) {
        cartBadge.textContent = cartCount;
        cartBadge.classList.add('bump');
        setTimeout(() => cartBadge.classList.remove('bump'), 300);
    }
    if (wishlistBadge) {
        wishlistBadge.textContent = wishlistCount;
    }
}

// ==========================================================================
// TOAST SYSTEM
// ==========================================================================

function showToast(msg) {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.innerHTML = `<span><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></svg></span> <span>${escapeHTML(msg)}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// ==========================================================================
// QUICK VIEW MODAL
// ==========================================================================

function openQuickView(product) {
    let modal = document.querySelector('#quickview-modal');
    if (!modal) return;

    document.querySelector('#qv-image').src = product.image;
    document.querySelector('#qv-category').textContent = product.category;
    document.querySelector('#qv-title').textContent = product.name;
    document.querySelector('#qv-price').textContent = formatPrice(product.discount ? salePrice(product) : product.price);
    document.querySelector('#qv-desc').textContent = product.desc;
    
    const benefitsEl = document.querySelector('#qv-benefits');
    if (benefitsEl) {
        benefitsEl.innerHTML = product.benefits.map(b => `<span class="benefit-chip"><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></svg> ${escapeHTML(b)}</span>`).join('');
    }

    const addBtn = document.querySelector('#qv-add-cart-btn');
    if (addBtn) {
        addBtn.onclick = () => {
            addToCart(product, 1);
            closeQuickView();
        };
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeQuickView() {
    const modal = document.querySelector('#quickview-modal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// ==========================================================================
// SEARCH MODAL & OVERLAY
// ==========================================================================

function toggleSearchModal(open) {
    const modal = document.querySelector('#search-modal');
    if (!modal) return;
    if (open) {
        modal.classList.add('active');
        document.querySelector('#search-input-field')?.focus();
        document.body.style.overflow = 'hidden';
    } else {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

async function handleLiveSearch(query) {
    const resultsContainer = document.querySelector('#search-results-grid');
    if (!resultsContainer) return;

    query = query.trim().toLowerCase();
    if (!query) {
        resultsContainer.innerHTML = '<p class="search-empty">Ketik kata kunci seperti &ldquo;shampoo&rdquo;, &ldquo;lipstick&rdquo;, &ldquo;serum&rdquo;&hellip;</p>';
        return;
    }

    if (cachedProductsList.length === 0) {
        cachedProductsList = await fetchProducts();
    }

    const matched = cachedProductsList.filter(p => 
        p.name.toLowerCase().includes(query) || 
        (p.category || '').toLowerCase().includes(query) ||
        (p.desc || '').toLowerCase().includes(query)
    );

    if (matched.length === 0) {
        resultsContainer.innerHTML = `<p class="search-empty">Tidak ada produk untuk &ldquo;${escapeHTML(query)}&rdquo;.</p>`;
        return;
    }

    resultsContainer.innerHTML = matched.map(p => productCardHTML(p)).join('');
}

// ==========================================================================
// CARD HTML GENERATOR
// ==========================================================================

function productCardHTML(p) {
    const hasDiscount = p.discount > 0;
    const currentPrice = hasDiscount ? salePrice(p) : p.price;
    
    return `
        <article class="product-card" data-href="product.html?id=${encodeURIComponent(p.id)}" tabindex="0">
            <div class="product-card-top">
                <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy">
                ${hasDiscount ? `<span class="discount-badge">-${p.discount}%</span>` : ''}
                <span class="rating-badge">★ ${p.rating.toFixed(1)}</span>
            </div>
            <div class="product-card-body">
                <span class="product-category">${escapeHTML(p.category)}</span>
                <h3 class="product-title"><a href="product.html?id=${encodeURIComponent(p.id)}">${escapeHTML(p.name)}</a></h3>
                <p class="product-subtitle">${escapeHTML(p.subtitle)}</p>
                <div class="product-card-footer">
                    <div class="price-box">
                        <span class="current-price">${formatPrice(currentPrice)}</span>
                        ${hasDiscount ? `<span class="original-price">${formatPrice(p.price)}</span>` : ''}
                    </div>
                    <button type="button" class="add-cart-btn" onclick="event.stopPropagation(); triggerAddToCart('${p.id}')">
                        + Tambah
                    </button>
                </div>
            </div>
        </article>`;
}

async function triggerQuickView(productId) {
    if (cachedProductsList.length === 0) cachedProductsList = await fetchProducts();
    const product = cachedProductsList.find(p => String(p.id) === String(productId));
    if (product) openQuickView(product);
}

async function triggerAddToCart(productId) {
    if (cachedProductsList.length === 0) cachedProductsList = await fetchProducts();
    const product = cachedProductsList.find(p => String(p.id) === String(productId));
    if (product) addToCart(product, 1);
}

// Initialize listeners on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    updateHeaderBadges();
    renderCartDrawer();
});


// ==========================================================================
// CHECKOUT (POST /api/orders, protected) & AUTH UI
// ==========================================================================

function checkoutCart() {
    if (!getCartItems().length) { showToast('Keranjang masih kosong.'); return; }
    if (!getToken()) { location.href = 'login.html'; return; }
    openCheckout();
}

/* Checkout dalam pop-up: metode pengiriman -> ringkasan -> QRIS */
function openCheckout() {
    const items = getCartItems();
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    const box = document.createElement('dialog');
    box.className = 'co';
    box.innerHTML = '<div class="co-head"><h3></h3><button type="button" aria-label="Tutup">✕</button></div><div class="co-body"></div><p class="co-error" role="alert"></p>';
    document.body.append(box);
    box.onclose = () => box.remove();
    box.querySelector('.co-head button').onclick = () => box.close();

    const $ = q => box.querySelector(q);
    const view = (title, html) => { $('h3').textContent = title; $('.co-body').innerHTML = html; $('.co-error').textContent = ''; };
    const run = async (button, fn) => {
        if (button) button.disabled = true;
        $('.co-error').textContent = '';
        try { await fn(); } catch (e) { $('.co-error').textContent = e.errors?.items?.[0] || e.message; }
        if (button) button.disabled = false;
    };

    const option = (value, icon, title, text, badge = '') => `<label class="co-option">
        <span class="co-icon">${icon}</span>
        <span><strong>${title}</strong><small>${text}</small>${badge}</span>
        <input type="radio" name="co-method" value="${value}"></label>`;

    function chooseMethod() {
        view('Pilih Metode Pengiriman',
            option('delivery', '<img src="images/ikon-kirim.png" alt="" width="44">', 'Dikirim ke Alamat', 'Ongkir dihitung dari jarak toko ke alamatmu') +
            option('pickup', '<img src="images/ikon-ambil.png" alt="" width="44">', 'Ambil di Toko', 'Ambil pesanan di toko Veloura', '<em>Bebas biaya kirim</em>') +
            (store.free_shipping_threshold ? `<p class="co-note">Gratis ongkir untuk belanja di atas ${formatPrice(store.free_shipping_threshold)}</p>` : '') +
            '<button type="button" class="primary-cta co-main" disabled>Pilih</button>');
        box.querySelectorAll('[name=co-method]').forEach(r => r.onchange = () => { $('.co-main').disabled = false; });
        $('.co-main').onclick = () => run($('.co-main'), () => summary($('[name=co-method]:checked').value));
    }

    async function summary(method) {
        let shipping = 0, address = '';
        if (method === 'delivery') {
            const { data } = await apiFetch('/address?subtotal=' + subtotal);
            if (!data.address || data.lat === null) {
                view('Alamat Pengiriman', '<p class="co-empty">Kamu belum memiliki alamat tersimpan. Pilih lokasi pengiriman untuk melanjutkan checkout.</p><a class="primary-cta co-main" href="alamat.html?checkout">Pilih lokasi pengiriman</a>');
                return;
            }
            if (!data.shipping) throw new Error('Lokasi toko belum diatur admin.');
            shipping = data.shipping.fee;
            address = `<p class="co-note">${escapeHTML(data.address)}<br><a href="alamat.html?checkout">Ubah alamat</a> · ${data.shipping.km} km</p>`;
        }
        if (method === 'pickup') address = pickupInfo((await apiFetch('/store')).data);
        view('Ringkasan Pesanan', `${address}
            <p class="co-row"><span>Belanja</span><strong>${formatPrice(subtotal)}</strong></p>
            <p class="co-row"><span>Ongkir</span><strong>${formatPrice(shipping)}</strong></p>
            <input class="co-promo" placeholder="Kode promo (jika ada)">
            <p class="co-note">Pembayaran: QRIS (e-wallet). Diskon dipotong saat pesanan dibuat.</p>
            <button type="button" class="primary-cta co-main">Bayar dengan QRIS</button>
            <button type="button" class="co-back">← Ganti metode</button>`);
        $('.co-promo').value = appliedPromoCode;
        $('.co-back').onclick = chooseMethod;
        $('.co-main').onclick = () => run($('.co-main'), async () => {
            const res = await apiFetch('/orders', { method: 'POST', body: {
                items: items.map(i => ({ id: i.productId || i.id, variant: i.variant, qty: i.qty })), promo_code: $('.co-promo').value, delivery_method: method
            } });
            saveCartItems([]);
            renderCartDrawer();
            updateHeaderBadges();
            await payment(res.data.id);
        });
    }

    async function payment(id) {
        view('Pembayaran QRIS', '<div id="qris-box">Memuat...</div>');
        await run(null, () => renderQris($('#qris-box'), id));
    }

    chooseMethod();
    box.showModal();
}

/* Kembali dari halaman alamat: buka lagi pop-up checkout */
document.addEventListener('DOMContentLoaded', () => {
    if (location.search.includes('bayar=1') && getToken() && getCartItems().length) {
        history.replaceState(null, '', location.pathname);
        openCheckout();
    }
});

async function logoutUser() {
    try { await apiFetch('/auth/logout', { method: 'POST' }); } catch (e) {}
    clearSession();
    location.replace(SITE_ROOT + 'index.html');
}

function updateAuthUI() {
    const btn = document.querySelector('.sign-in-btn');
    const user = getSessionUser();

    if (!btn) return;

    /* =========================
       BELUM LOGIN
    ========================= */

    if (!user || !getToken()) {
        return;
    }

    /* =========================
       LOGIN
    ========================= */

    btn.outerHTML = `
        <div class="user-menu">

            <button
                type="button"
                class="user-menu-btn"
                aria-label="Menu akun"
                title="Akun"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="4"></circle>
                    <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"></path>
                </svg>
            </button>

            <div class="user-dropdown">

                <div class="account-info">

                    <div class="account-avatar">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="8" r="4"></circle>
                            <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"></path>
                        </svg>
                    </div>

                    <div>
                        <div class="account-name">
                            ${escapeHTML(user.name)}
                        </div>

                        <div class="account-type">${escapeHTML(user.email)}</div>
                        ${user.role !== 'admin' ? '<a href="profile.html" class="account-link">Lihat profil</a>' : ''}
                    </div>

                </div>


                <!-- MY ORDERS -->
                ${
                    user.role !== 'admin'
                        ? `
                        <a
                            href="orders.html"
                            class="user-dropdown-item"
                        >
                            

                            <span>Pesanan Saya</span>
                        </a>
                        <a href="alamat.html" class="user-dropdown-item">
                            <span>Alamat Pengiriman</span>
                        </a>
                        `
                        : `
                        <a
                            href="admin/index.html"
                            class="user-dropdown-item"
                        >
                            

                            <span>Dasbor Admin</span>
                        </a>
                        `
                }


                <div class="user-dropdown-divider"></div>


                <button
                    type="button"
                    class="user-dropdown-item logout"
                    onclick="logoutUser()"
                >
                    <svg viewBox="0 0 24 24">
                        <path d="M10 17l5-5-5-5"></path>
                        <path d="M15 12H3"></path>
                        <path d="M21 3v18"></path>
                    </svg>

                    <span>Keluar</span>
                </button>

            </div>
        </div>
    `;


    /* =========================
       DROPDOWN INTERACTION
    ========================= */

    const userMenu = document.querySelector('.user-menu');
    const userMenuBtn = document.querySelector('.user-menu-btn');

    if (!userMenu || !userMenuBtn) return;


    userMenuBtn.addEventListener('click', function (event) {

        event.stopPropagation();

        userMenu.classList.toggle('active');

    });


    document.addEventListener('click', function (event) {

        if (!userMenu.contains(event.target)) {
            userMenu.classList.remove('active');
        }

    });
}

document.addEventListener('DOMContentLoaded', updateAuthUI);


// ==========================================================================
// KARTU PRODUK: klik di mana saja pada kartu -> halaman detail produk
// (tombol "+ Add" tetap menambah ke keranjang tanpa pindah halaman)
// ==========================================================================

document.addEventListener('click', ev => {
    const card = ev.target.closest('.product-card[data-href]');
    if (!card || ev.target.closest('button, a')) return;
    location.href = card.dataset.href;
});

document.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return;
    const card = ev.target.closest && ev.target.closest('.product-card[data-href]');
    if (card && ev.target === card) location.href = card.dataset.href;
});

// Ikon hati di header: buka daftar wishlist (shop.html?wishlist=1)
function openWishlist() {
    if (getWishlistItems().length === 0) {
        showToast('Wishlist masih kosong. Buka detail produk lalu pilih Tambah ke Favorit.');
        return;
    }
    location.href = SITE_ROOT + 'shop.html?wishlist=1';
}
/* Menu "Alamat Pengiriman": pop-up kalau belum punya alamat */
document.addEventListener('click', async e => {
    const link = e.target.closest('a.user-dropdown-item[href="alamat.html"]');
    if (!link) return;
    e.preventDefault();
    try {
        if ((await apiFetch('/addresses')).data.length) return location.assign('alamat.html');
    } catch (err) { return showToast(err.message); }

    const box = document.createElement('dialog');
    box.style.cssText = 'margin:auto;border:0;border-radius:12px;padding:24px;max-width:460px;width:90%';
    box.innerHTML = `<h3>Alamat Pengiriman</h3>
        <p style="text-align:center;padding:48px 0">Kamu belum memiliki alamat tersimpan. Pilih lokasi pengiriman untuk melanjutkan checkout.</p>
        <a class="primary-cta" href="alamat.html" style="display:block;text-align:center">Pilih lokasi pengiriman</a>
        <form method="dialog" style="text-align:center;margin-top:10px"><button>Tutup</button></form>`;
    document.body.append(box);
    box.onclose = () => box.remove();
    box.showModal();
});

/* QRIS manual: tampilkan QR, pelanggan unggah bukti, admin mengonfirmasi */
async function renderQris(el, id) {
    const { data } = await apiFetch('/my-orders/' + id);
    if (data.payment_status !== 'unpaid') {
        el.innerHTML = `<p class="co-empty">${data.payment_status === 'paid' ? 'Pembayaran sudah lunas.' : 'Bukti terkirim. Menunggu konfirmasi admin.'}</p><a class="primary-cta co-main" href="orders.html">Lihat pesanan</a>`;
        return;
    }
    el.innerHTML = `<p class="co-row"><span>Total</span><strong>${formatPrice(data.total)}</strong></p>
        <img src="images/qris.png" alt="QRIS toko Veloura" style="display:block;max-width:260px;width:100%;margin:auto">
        <p class="co-note">Bayar tepat sesuai total, lalu unggah bukti bayarnya.</p>
        <label style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;border:2px dashed #e5c5cd;border-radius:10px;padding:14px;margin:10px 0;cursor:pointer">
            <span style="background:#c43d66;color:#fff;border-radius:8px;padding:8px 16px;font-weight:700">Pilih File</span>
            <span data-file-name style="overflow-wrap:anywhere">Belum ada file dipilih</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" style="position:absolute;opacity:0;width:1px;height:1px">
        </label>
        <p role="alert" style="color:#c0264b;font-size:13px"></p>
        <button type="button" class="primary-cta co-main">Kirim Bukti Bayar</button>`;
    const file = el.querySelector('input'), error = el.querySelector('[role=alert]'), button = el.querySelector('button');
    file.onchange = () => { el.querySelector('[data-file-name]').textContent = file.files[0]?.name || 'Belum ada file dipilih'; };
    el.querySelector('img').onerror = () => { error.textContent = 'Gambar images/qris.png belum ada.'; };
    button.onclick = async () => {
        if (!file.files[0]) { error.textContent = 'Pilih foto bukti bayar dulu.'; return; }
        const body = new FormData();
        body.append('proof', file.files[0]);
        button.disabled = true;
        try {
            await apiFetch(`/orders/${id}/proof`, { method: 'POST', body });
            await renderQris(el, id);
        } catch (e) {
            error.textContent = e.errors?.proof?.[0] || e.message;
            button.disabled = false;
        }
    };
}

/* Halaman tanpa panel keranjang & pencarian: ambil panelnya dari shop.html */
document.addEventListener('DOMContentLoaded', async () => {
    if (document.querySelector('#cart-drawer-overlay') || !document.querySelector('#site-header')) return;
    try {
        const page = new DOMParser().parseFromString(await (await fetch('shop.html')).text(), 'text/html');
        ['#cart-drawer-overlay', '#search-modal'].forEach(id => {
            const el = page.querySelector(id);
            if (el && !document.querySelector(id)) document.body.append(el);
        });
        renderCartDrawer();
    } catch (e) { /* tombol header tetap diam kalau gagal dimuat */ }
});

/* Kotak lokasi pengambilan (metode Ambil di Toko) */
function pickupInfo(info) {
    const map = info.store_lat && info.store_lng
        ? `<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.store_lat + ',' + info.store_lng)}" target="_blank" rel="noopener" style="color:#c43d66;font-weight:700">Buka lokasi di Google Maps</a>` : '';
    return `<div style="border:1px solid #f0c9d3;background:#fdf3f5;border-radius:10px;padding:12px;margin:10px 0;text-align:left">
        <strong>Lokasi pengambilan</strong><br>${escapeHTML(info.store_name || 'Toko Veloura')}<br>${escapeHTML(info.store_address || 'Alamat toko belum diisi admin.')}${map}</div>`;
}

// ==========================================================================
// STOK (diperbarui otomatis tiap 5 detik)
// ==========================================================================

function stockLabel(stock) {
    return stock > 0 ? `Stok: ${stock}` : 'Stok habis';
}

function paintStock(el, stock) {
    el.textContent = stockLabel(stock);
    el.classList.toggle('habis', stock < 1);
    applyDetailStock(stock);
}

/** Cek stok terbaru di server. Jumlah di keranjang dihitung gabungan semua varian. */
async function enoughStock(productId, extra) {
    let stock;
    try {
        stock = (await apiFetch(`/products/${productId}`, { auth: false })).data.stock;
    } catch (e) {
        return true; // server tetap memeriksa stok saat pesanan dibuat
    }
    const inCart = getCartItems()
        .filter(i => String(i.productId || i.id) === String(productId))
        .reduce((n, i) => n + i.qty, 0);
    if (inCart + extra <= stock) return true;
    showToast(stock < 1 ? 'Stok habis.' : `Stok hanya ${stock}, di keranjang sudah ${inCart}.`);
    return false;
}

async function refreshStock() {
    const nodes = document.querySelectorAll('[data-stock-id]');
    if (document.hidden || !nodes.length) return;
    try {
        const { data } = await apiFetch('/products', { auth: false });
        const stocks = new Map(data.map(p => [String(p.id), p.stock]));
        cachedProductsList.forEach(p => { p.stock = stocks.get(String(p.id)) ?? 0; });
        nodes.forEach(el => paintStock(el, stocks.get(el.dataset.stockId) ?? 0));
    } catch (e) { /* coba lagi di putaran berikutnya */ }
}

setInterval(refreshStock, 5000);
document.addEventListener('visibilitychange', refreshStock);