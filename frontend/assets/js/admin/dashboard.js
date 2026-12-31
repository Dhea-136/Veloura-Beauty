/* ==========================================================================
   VELOURA ADMIN - DASHBOARD (data dari GET /api/admin/dashboard?period=N)
   Statistik, grafik penjualan, penjualan per kategori, produk terlaris, dan
   pesanan terbaru semuanya berasal dari database lewat Laravel API.
   ========================================================================== */

const D_ICONS = {

    search:
        '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path>',

    bell:
        '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path>',

    calendar:
        '<rect x="3" y="4" width="18" height="17" rx="2"></rect><path d="M16 2v4M8 2v4M3 10h18"></path>',

    cart:
        '<path d="M3 4h2l2.5 11h10L21 7H6"></path><circle cx="9" cy="19" r="1.5"></circle><circle cx="17" cy="19" r="1.5"></circle>',

    money:
        '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v10M15 9.5c-.5-1-1.5-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 2 3 2 3 .8 3 2-1.3 2-3 2c-1.5 0-2.5-.5-3-1.5"></path>',

    box:
        '<path d="m4 7 8-4 8 4-8 4-8-4Z"></path><path d="M4 7v10l8 4 8-4V7M12 11v10"></path>',

    users:
        '<circle cx="9" cy="8" r="3"></circle><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"></path><path d="M16 5a3 3 0 0 1 0 6M18 14c2 .8 3 2.5 3 5"></path>',

    grid:
        '<rect x="4" y="4" width="6" height="6" rx="1"></rect><rect x="14" y="4" width="6" height="6" rx="1"></rect><rect x="4" y="14" width="6" height="6" rx="1"></rect><rect x="14" y="14" width="6" height="6" rx="1"></rect>',

    order:
        '<path d="M6 3h12v18H6z"></path><path d="M9 8h6M9 12h6M9 16h3"></path>',

    tag:
        '<path d="M3 12V4h8l10 10-7 7L3 12Z"></path><circle cx="8" cy="8" r="1"></circle>',

    settings:
        '<circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"></path>',

    logout:
        '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"></path>'
};


function dIcon(name, className = '') {

    return `
        <svg
            class="${className}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
        >
            ${D_ICONS[name] || ''}
        </svg>
    `;
}



const PERIODS = [[7, '7 Hari Terakhir'], [30, '30 Hari Terakhir'], [90, '3 Bulan Terakhir'], [180, '6 Bulan Terakhir'], [365, 'Tahun Ini']];
const DONUT_COLORS = ['#c95b79', '#dd8da5', '#edb7c6', '#f3d6df'];
let selectedPeriod = 30;

const money = n => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const moneyShort = n => n >= 1e6 ? 'Rp' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + ' jt' : n >= 1e3 ? 'Rp' + Math.round(n / 1e3) + ' rb' : 'Rp' + Math.round(n);
const e = s => escapeHTML(s);
const EMPTY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>';
const emptyState = (title, text) => `<div class="empty-state">${EMPTY_ICON}<strong>${title}</strong><span>${text}</span></div>`;

// Skala sumbu-Y yang "bulat": 0 / 100rb / 200rb ... atau 0 / 1 jt / 2 jt ...
function niceMax(v) {
    if (v <= 0) return 500000;
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    return Math.ceil(v / pow * 2) / 2 * pow;
}

/* ---------- Kartu statistik ---------- */
function statCards(stats) {
    const cards = [
        ['Total Pesanan', stats.orders.value, stats.orders.growth, 'cart'],
        ['Total Pendapatan', money(stats.revenue.value), stats.revenue.growth, 'money'],
        ['Total Produk', stats.products.value, stats.products.growth, 'box'],
        ['Total Pelanggan', stats.customers.value, stats.customers.growth, 'users'],
    ];
    return cards.map(([label, value, growth, icon]) => `
        <article class="stat-card">
            <div class="stat-card-top"><div class="stat-label">${label}</div><div class="stat-icon">${dIcon(icon)}</div></div>
            <div class="stat-value">${value}</div>
            <div class="stat-growth">${growth === null ? '—' : (growth >= 0 ? '↑ +' : '↓ ') + growth + '%'} <span>dari bulan lalu</span></div>
        </article>`).join('');
}

/* ---------- Grafik penjualan (SVG dibuat dari data API) ---------- */
function smoothPath(points) {
    return points.map((p, i) => {
        if (!i) return `M${p[0]} ${p[1]}`;
        const prev = points[i - 1], mx = (prev[0] + p[0]) / 2;
        return `C${mx} ${prev[1]},${mx} ${p[1]},${p[0]} ${p[1]}`;
    }).join(' ');
}

function salesChart(sales) {
    const empty = sales.every(s => s.revenue === 0);
    const maxRev = niceMax(Math.max(...sales.map(s => s.revenue)));
    const maxOrd = Math.max(...sales.map(s => s.orders), 1);
    const x = i => (i / (sales.length - 1)) * 700;
    const rev = sales.map((s, i) => [x(i), 200 - (s.revenue / maxRev) * 170]);
    const ord = sales.map((s, i) => [x(i), 205 - (s.orders / maxOrd) * 110]);
    const yLabels = [5, 4, 3, 2, 1, 0].map(k => `<span>${moneyShort(maxRev * k / 5)}</span>`).join('');
    return `
        <section class="dashboard-card sales-card">
            <div class="card-header">
                <div><h2>Ringkasan Penjualan</h2><p>Kinerja pendapatan dan pesanan</p></div>
                <div class="chart-legend">
                    <span class="legend-item"><i class="legend-dot"></i> Pendapatan</span>
                    <span class="legend-item"><i class="legend-dot orders"></i> Pesanan</span>
                </div>
            </div>
            <div class="chart-area">
                <div class="chart-y">${yLabels}</div>
                <div class="chart-grid">${'<div class="chart-line"></div>'.repeat(6)}</div>
                ${empty ? '<div class="chart-empty">Belum ada penjualan<br>pada periode ini</div>' : `
                <svg class="chart-svg" viewBox="0 0 700 220" preserveAspectRatio="none">
                    <defs><linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#d47791" stop-opacity=".25"/><stop offset="100%" stop-color="#d47791" stop-opacity="0"/>
                    </linearGradient></defs>
                    <path d="${smoothPath(rev)} L700 220 L0 220 Z" fill="url(#revenueGradient)"/>
                    <path d="${smoothPath(rev)}" fill="none" stroke="#c95b79" stroke-width="3"/>
                    <path d="${smoothPath(ord)}" fill="none" stroke="#e7a9bb" stroke-width="2" stroke-dasharray="5 4"/>
                </svg>`}
                <div class="chart-x">${sales.map(s => `<span>${e(s.label)}</span>`).join('')}</div>
            </div>
        </section>`;
}

/* ---------- Pesanan terbaru ---------- */
function recentOrders(orders) {
    const rows = orders.map(o => `
        <tr>
            <td><span class="order-code">#${e(o.code)}</span></td>
            <td>${e(o.customer_name)}</td>
            <td>${money(o.total)}</td>
            <td><span class="status ${e(o.status)}">${e(STATUS_LABEL[o.status] || o.status)}</span></td>
        </tr>`).join('');
    return `
        <section class="dashboard-card orders-card">
            <div class="card-header">
                <div><h2>Pesanan Terbaru</h2><p>Pesanan pelanggan terakhir</p></div>
                <a href="orders.html" class="view-all">Lihat Semua</a>
            </div>
            ${orders.length ? `<div style="overflow-x:auto;">
                <table class="orders-table">
                    <thead><tr><th>ID Pesanan</th><th>Pelanggan</th><th>Total</th><th>Status</th></tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>` : emptyState('Belum ada pesanan', 'Pesanan pelanggan akan tampil di sini.')}
        </section>`;
}

/* ---------- Produk terlaris ---------- */
function topProducts(products) {
    const imgSrc2 = u => !u ? '../images/logo-128.png' : /^https?:/.test(u) ? u : '../' + u;
    const rows = products.map(p => `
        <div class="product-row">
            <div class="product-image"><img src="${e(imgSrc2(p.image))}" alt="${e(p.name)}" onerror="this.src='../images/logo-128.png'"></div>
            <div><div class="product-name">${e(p.name)}</div><div class="product-category">${e(p.category || '-')}</div></div>
            <div class="product-sold">${p.sold} sold</div>
            <div class="product-revenue">${money(p.revenue)}</div>
        </div>`).join('');
    return `
        <section class="dashboard-card">
            <div class="card-header">
                <div><h2>Produk Terlaris</h2><p>Produk dengan kinerja terbaik</p></div>
                <a href="products.html" class="view-all">Lihat Semua</a>
            </div>
            ${products.length ? rows : emptyState('Belum ada penjualan', 'Produk terlaris muncul setelah ada pesanan.')}
        </section>`;
}

/* ---------- Penjualan per kategori (donut) ---------- */
function categoryChart(cats) {
    const total = cats.reduce((a, c) => a + c.revenue, 0);
    let offset = 25;
    const rings = total ? cats.map((c, i) => {
        const pct = c.revenue / total * 100;
        const ring = `<circle cx="21" cy="21" r="15.915" fill="transparent" stroke="${DONUT_COLORS[i % 4]}" stroke-width="5" stroke-dasharray="${pct.toFixed(1)} ${(100 - pct).toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>`;
        offset -= pct;
        return ring;
    }).join('') : '';
    const ringBase = `<circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#f5dce4" stroke-width="5"/>`;
    const list = cats.map((c, i) => `
        <div class="category-item">
            <span class="category-label"><i class="category-dot" style="background:${DONUT_COLORS[i % 4]}"></i>${e(c.name)}</span>
            <strong class="category-percent">${total ? (c.revenue / total * 100).toFixed(1) : '0.0'}%</strong>
        </div>`).join('') || '<div class="empty-state" style="min-height:0;padding:0;"><strong>Belum ada data</strong><span>Muncul setelah ada penjualan.</span></div>';
    return `
        <section class="dashboard-card">
            <div class="card-header"><div><h2>Penjualan per Kategori</h2><p>Sebaran pendapatan</p></div></div>
            <div class="category-content">
                <div class="donut">
                    <svg viewBox="0 0 42 42">${ringBase}${rings}</svg>
                    <div class="donut-center"><strong>${moneyShort(total)}</strong><span>Total Pendapatan</span></div>
                </div>
                <div class="category-list">${list}</div>
            </div>
        </section>`;
}

/* ---------- Halaman ---------- */
function periodFilter() {
    const current = PERIODS.find(p => p[0] === selectedPeriod)[1];
    return `
        <div class="date-filter-wrapper">
            <button type="button" class="date-filter" id="dateFilterButton" onclick="toggleDateFilter()">
                <span class="date-filter-icon">${dIcon('calendar')}</span><span id="dateFilterLabel">${current}</span><span class="date-filter-arrow">▾</span>
            </button>
            <div class="date-filter-dropdown" id="dateFilterDropdown">
                ${PERIODS.map(([d, l]) => `<button type="button" class="date-option${d === selectedPeriod ? ' active' : ''}" onclick="selectDateFilter(${d})"><span>${l}</span>${d === selectedPeriod ? '<span class="check">✓</span>' : ''}</button>`).join('')}
            </div>
        </div>`;
}

async function loadDashboard() {
    const main = document.querySelector('#content');
    main.innerHTML = loadingHTML('Memuat beranda...');
    try {
        const { data } = await apiFetch('/admin/dashboard?period=' + selectedPeriod);
        main.innerHTML = `
            <section class="dashboard-heading" style="justify-content:flex-end;">${periodFilter()}</section>
            <section class="stats-grid">${statCards(data.stats)}</section>
            <section class="dashboard-grid">${salesChart(data.sales)}${recentOrders(data.recent_orders)}</section>
            <section class="bottom-grid">${topProducts(data.top_products)}${categoryChart(data.category_sales)}</section>`;
    } catch (err) {
        main.innerHTML = errorHTML(err.message);
    }
}

window.toggleDateFilter = function () {
    const dd = document.getElementById('dateFilterDropdown'), w = document.querySelector('.date-filter-wrapper');
    if (!dd || !w) return;
    dd.classList.toggle('show');
    w.classList.toggle('open', dd.classList.contains('show'));
};
window.selectDateFilter = function (days) { selectedPeriod = days; loadDashboard(); };
document.addEventListener('click', ev => {
    const w = document.querySelector('.date-filter-wrapper'), dd = document.getElementById('dateFilterDropdown');
    if (w && dd && !w.contains(ev.target)) { dd.classList.remove('show'); w.classList.remove('open'); }
});

// Dipanggil oleh admin.js setelah guard login + role admin lolos.
window.renderPage = function () { loadDashboard(); };