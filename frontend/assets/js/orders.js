const STATUS_INFO = {
    pending: {
        label: 'Pesanan dibuat',
        icon: '<svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M6 2h9l5 5v15H6zM15 2v5h5M9 13h8M9 17h8"/></svg>'
    },

    processing: {
        label: 'Sedang diproses',
        icon: '<svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>'
    },

    shipped: {
        label: 'Sedang dikirim',
        icon: '<svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8M7 17a2 2 0 1 0 0 .1M18 17a2 2 0 1 0 0 .1"/></svg>'
    },

    completed: {
        label: 'Pesanan sampai',
        icon: '<svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M5 13l4 4L19 7"/></svg>'
    }
};

const STATUS_ORDER = [
    'pending',
    'processing',
    'shipped',
    'completed'
];

function rupiahOrder(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(value);
}

function formatOrderDate(value) {
    if (!value) return '-';

    return new Date(value.replace(' ', 'T')).toLocaleDateString(
        'id-ID',
        {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }
    );
}

function getStatusLabel(status) {
    return {
        pending: 'Menunggu',
        processing: 'Diproses',
        shipped: 'Dikirim',
        completed: 'Selesai',
        cancelled: 'Dibatalkan'
    }[status] || status;
}

function renderTracking(status) {

    if (status === 'cancelled') {
        return `
            <div class="tracking">
                <div class="tracking-title">
                    <svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M6 6l12 12M18 6L6 18"/></svg> Pesanan Dibatalkan
                </div>

                <p>
                    Pesanan ini telah dibatalkan.
                </p>
            </div>
        `;
    }

    const currentIndex = STATUS_ORDER.indexOf(status);

    return `
        <div class="tracking">

            <div class="tracking-title">
                <svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/></svg> Lacak Pesanan
            </div>

            <div class="tracking-line">

                <div class="tracking-progress"></div>

                ${STATUS_ORDER.map((item, index) => {

                    let state = '';

                    if (index < currentIndex) {
                        state = 'done';
                    }

                    if (index === currentIndex) {
                        state = 'active';
                    }

                    return `
                        <div class="tracking-step ${state}">

                            <div class="tracking-dot">
                                ${STATUS_INFO[item].icon}
                            </div>

                            <div class="tracking-label">
                                ${STATUS_INFO[item].label}
                            </div>

                        </div>
                    `;

                }).join('')}

            </div>

        </div>
    `;
}

let productImages = {};
let pickupStore = {};
const PIN_ICON = '<svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4"/></svg>';

function renderOrder(order) {
    const pickup = order.delivery_method !== 'delivery';
    const first = order.items[0] || {};
    const count = order.items.reduce((n, i) => n + i.qty, 0);
    const unpaid = order.payment_status === 'unpaid' && order.status === 'pending';
    let tracking = renderTracking(order.status);
    if (pickup) tracking = tracking.replace('Sedang dikirim', 'Siap diambil').replace('Pesanan sampai', 'Sudah diambil');

    return `
        <details class="order-row">
            <summary>
                <p class="order-place">${PIN_ICON} ${pickup ? 'Ambil di Toko Veloura' : 'Dikirim ke ' + escapeHTML(order.shipping_address || '-')}</p>
                <div class="order-head">
                    <img src="${escapeHTML(productImages[first.product_id] || 'images/favicon.png')}" alt="">
                    <div>
                        <strong>${escapeHTML(order.code)}</strong>
                        <small>${count} produk • ${formatOrderDate(order.created_at)}</small>
                    </div>
                    <span class="status-badge status-${order.status}">● ${getStatusLabel(order.status)}</span>
                </div>
            </summary>
            ${pickup && !['completed', 'cancelled'].includes(order.status) ? pickupInfo(pickupStore) : ''}
            ${order.items.map(i => `<div class="order-line"><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${rupiahOrder(i.price * i.qty)}</span></div>`).join('')}
            ${pickup ? '' : `<div class="order-line"><span>Ongkir</span><span>${rupiahOrder(order.shipping_fee || 0)}</span></div>`}
            <div class="order-line"><strong>Total</strong><strong>${rupiahOrder(order.total)}</strong></div>
            ${order.payment_status === 'review' ? '<p>Menunggu konfirmasi pembayaran.</p>' : ''}
            ${unpaid ? `<a class="shop-now-btn" href="checkout.html?order=${order.id}">Bayar Sekarang</a>` : ''}
            ${tracking}
        </details>
    `;
}

function renderGroups(orders) {
    return [['pickup', 'Ambil di Toko', 'toko'], ['delivery', 'Dikirim ke Alamat', 'kirim']].map(([method, title, icon]) => {
        const list = orders.filter(o => (o.delivery_method === 'delivery' ? 'delivery' : 'pickup') === method);
        return list.length ? `<section class="order-group"><h3><img src="images/ikon-${icon}.png" alt=""> ${title} (${list.length})</h3>${list.map(renderOrder).join('')}</section>` : '';
    }).join('');
}

async function loadOrders() {

    const container = document.querySelector('#orders-container');
    const count = document.querySelector('#order-count');

    if (!getToken()) {
        location.replace('login.html');
        return;
    }

    container.innerHTML = `
        <div class="orders-loading">
            <div class="loading-spinner"></div>
            <p>Memuat pesananmu...</p>
        </div>
    `;

    try {

        const response = await apiFetch('/my-orders');

        const orders = response.data || [];

        try { pickupStore = (await apiFetch('/store')).data; } catch (e) { /* lokasi hanya info */ }

        try {
            const products = (await apiFetch('/products')).data;
            productImages = Object.fromEntries(products.map(p => [p.id, p.image]));
        } catch (e) { /* foto hanya pelengkap */ }

        count.textContent =
            `${orders.length} pesanan`;

        if (!orders.length) {

            container.innerHTML = `
                <div class="empty-orders">

                    <div class="empty-icon">
                        <svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2"/></svg>
                    </div>

                    <h3>
                        Belum Ada Pesanan
                    </h3>

                    <p>
                        Kamu belum pernah memesan.
                    </p>

                    <a
                        href="shop.html"
                        class="shop-now-btn"
                    >
                        Mulai Belanja
                    </a>

                </div>
            `;

            return;
        }

        container.innerHTML = renderGroups(orders);

    } catch (error) {

        container.innerHTML = `
            <div class="empty-orders">

                <div class="empty-icon">
                    <svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 3l10 18H2zM12 10v5M12 18v.1"/></svg>
                </div>

                <h3>
                    Pesanan Gagal Dimuat
                </h3>

                <p>
                    ${escapeHTML(error.message)}
                </p>

                <button
                    class="shop-now-btn"
                    onclick="loadOrders()"
                >
                    Coba Lagi
                </button>

            </div>
        `;

    }
}

document.addEventListener('DOMContentLoaded', () => {

    loadOrders();

    const refreshButton =
        document.querySelector('#refresh-orders');

    if (refreshButton) {
        refreshButton.addEventListener(
            'click',
            loadOrders
        );
    }

});
// Back/Forward browser: kalau sudah logout, jangan tampilkan pesanan dari cache.
window.addEventListener('pageshow', () => {
    if (!getToken()) {
        document.body.style.visibility = 'hidden';
        location.replace('login.html');
    }
});