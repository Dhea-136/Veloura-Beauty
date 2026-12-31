/* ==========================================================================
   VELOURA ADMIN - SHARED LAYOUT, AUTH GUARD & HELPERS (JavaScript murni + DOM)
   ========================================================================== */

// Pastikan CSS kerangka admin selalu termuat (walau <link> di file HTML belum ditambahkan).
(function ensureShellCss() {
    if ([...document.styleSheets].some(x => (x.href || '').includes('admin-shell.css'))) return;
    if (document.querySelector('link[href*="admin-shell.css"]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = '../assets/css/admin/admin-shell.css';
    document.head.appendChild(l);
})();

// Tombol Back/Forward browser: halaman bisa dipulihkan dari cache (bfcache) tanpa menjalankan skrip lagi.
// Cek sesi setiap halaman ditampilkan; kalau sudah logout, langsung kembali ke login.
window.addEventListener('pageshow', e => {
    if (!getToken()) {
        document.body.style.visibility = 'hidden';
        location.replace('../login.html');
    }
});

const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    box: '<path d="M4 7h16v13H4z"/><path d="M3 4h18v3H3z"/><path d="M10 12h4"/>',
    order: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2 .7 3.5 2.4 3.5 5.6"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    out: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    dollar: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 13l4 4L19 7"/>', heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1"/>',
};
const icon = (name, cls = 'size-5') =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const NAV = [
    { id: 'dashboard', href: 'index.html', label: 'Dasbor', icon: 'grid', group: 'MENU UTAMA' },
    { id: 'products', href: 'products.html', label: 'Produk', icon: 'box', group: 'MENU UTAMA' },
    { id: 'categories', href: 'categories.html', label: 'Kategori', icon: 'grid', group: 'MENU UTAMA' },
    { id: 'orders', href: 'orders.html', label: 'Pesanan', icon: 'order', group: 'MENU UTAMA' },
    { id: 'customers', href: 'customers.html', label: 'Pelanggan', icon: 'users', group: 'MENU UTAMA' },
    { id: 'settings', href: 'settings.html', label: 'Pengaturan', icon: 'cog', group: 'LAINNYA' },
];
const PAGE_META = {
    dashboard: u => ['Dasbor', `Selamat datang, ${u.name}. Ini kabar terbaru tokomu.`], products: () => ['Produk', 'Kelola katalog produk'],
    categories: () => ['Kategori', 'Kelompokkan produk'], orders: () => ['Pesanan', 'Lacak dan perbarui pesanan pelanggan'],
    customers: () => ['Pelanggan', 'Lihat dan kelola pelanggan terdaftar'],
    settings: () => ['Pengaturan', 'Informasi toko dan keamanan akun'],
};

// ---------- helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = escapeHTML;
const rupiah = n => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const fmtDate = s => new Date(String(s).replace(' ', 'T')).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
const imgSrc = url => (!url ? '../images/logo-128.png' : /^https?:/.test(url) ? url : '../' + url);
const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

const STATUS_STYLE = {
    completed: 'bg-green-50 text-green-700', processing: 'bg-yellow-50 text-yellow-700', shipped: 'bg-blue-50 text-blue-700',
    pending: 'bg-slate-100 text-slate-600', cancelled: 'bg-red-50 text-red-600',
};
const STATUS_LABEL = { pending: 'Menunggu', processing: 'Diproses', shipped: 'Dikirim', completed: 'Selesai', cancelled: 'Dibatalkan' };
const statusBadge = s => `<span class="badge ${STATUS_STYLE[s] || STATUS_STYLE.pending}">${esc(STATUS_LABEL[s] || s)}</span>`;

function toast(message, type = 'ok') {
    const t = document.createElement('div');
    t.className = `rounded-md px-4 py-3 text-sm font-medium text-white shadow-lg ${type === 'ok' ? 'bg-brand-600' : 'bg-red-600'}`;
    t.textContent = message;
    $('#toast-root').appendChild(t);
    setTimeout(() => t.remove(), 3000);
}

const loadingHTML = (text = 'Memuat data...') => `<div class="py-16 text-center text-sm text-slate-500"><span class="mr-2 inline-block size-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600 align-[-3px]"></span>${text}</div>`;
const errorHTML = msg => `<div class="py-16 text-center"><p class="text-3xl"><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 3l10 18H2zM12 10v5M12 18v.1"/></svg></p><p class="mt-2 font-semibold">Gagal memuat data</p><p class="mt-1 text-sm text-slate-500">${esc(msg)}</p><button type="button" class="btn-primary mt-4" onclick="location.reload()">Coba lagi</button></div>`;
const emptyHTML = text => `<p class="py-12 text-center text-sm text-slate-500">${esc(text)}</p>`;

/** Modal generik: body berisi HTML (sudah di-escape oleh pemanggil). Mengembalikan elemen modal. */
function openModal(title, bodyHTML, { wide = false } = {}) {
    closeModal();
    const wrap = document.createElement('div');
    wrap.id = 'modal';
    wrap.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4';
    wrap.innerHTML = `<div class="max-h-[90vh] w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} overflow-y-auto bg-white shadow-xl" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="flex items-center justify-between border-b border-line px-6 py-4">
            <h2 class="font-serif text-xl">${esc(title)}</h2>
            <button type="button" data-close class="text-2xl leading-none text-slate-400 hover:text-ink" aria-label="Tutup">&times;</button>
        </div><div class="px-6 py-5">${bodyHTML}</div></div>`;
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) closeModal(); });
    $('#modal-root').appendChild(wrap);
    return wrap;
}
const closeModal = () => $('#modal')?.remove();

function confirmBox(message) {
    return new Promise(resolve => {
        const m = openModal('Konfirmasi', `<p class="text-sm text-slate-600">${esc(message)}</p>
            <div class="mt-6 flex justify-end gap-2"><button type="button" class="btn-ghost" data-close>Batal</button><button type="button" id="confirm-yes" class="btn-primary">Ya, lanjutkan</button></div>`);
        $('#confirm-yes', m).onclick = () => { closeModal(); resolve(true); };
        m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) resolve(false); });
    });
}

/** Tampilkan error validasi 422 per field di elemen [data-error="nama_field"]. */
function showFieldErrors(form, errors = {}) {
    $$('[data-error]', form).forEach(el => { el.textContent = errors[el.dataset.error]?.[0] || ''; });
}

/** Jalankan aksi async pada tombol submit dengan loading state + penanganan error/422. */
async function submitForm(form, action) {
    const btn = $('button[type="submit"]', form);
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    showFieldErrors(form);
    try { await action(); }
    catch (e) {
        if (e.status === 422) showFieldErrors(form, e.errors); else toast(e.message, 'err');
    } finally { btn.disabled = false; btn.textContent = label; }
}

const fieldErr = name => `<p data-error="${name}" class="mt-1 text-xs text-red-600"></p>`;

// ---------- layout ----------
/** Foto profil admin: disimpan di browser ini (localStorage), diperkecil ke 160px agar ringan. */
function setupProfile(user) {
    const KEY = 'veloura-admin-avatar-' + (user.id ?? 'x');
    const load = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    const initials = (user.name || 'A').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const paint = () => {
        const photo = load();
        ['#avatar-small', '#avatar-large'].forEach(sel => {
            const el = $(sel);
            el.innerHTML = photo ? `<img src="${photo}" alt="Foto profil">` : esc(initials);
        });
        $('#avatar-remove').hidden = !photo;
    };
    const btn = $('#profile-btn'), menu = $('#profile-menu'), input = $('#avatar-input');
    const setOpen = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
    btn.onclick = e => { e.stopPropagation(); if (menu.hidden) document.dispatchEvent(new CustomEvent('menu-open', { detail: 'profile' })); setOpen(menu.hidden); };
    document.addEventListener('click', e => { if (!$('#profile').contains(e.target)) setOpen(false); });
    document.addEventListener('menu-open', e => { if (e.detail !== 'profile') setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

    $('#avatar-change').onclick = () => input.click();
    $('#avatar-remove').onclick = () => { try { localStorage.removeItem(KEY); } catch (e) {} paint(); setOpen(false); toast('Foto profil dihapus.'); };
    input.onchange = () => {
        const file = input.files[0]; input.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast('File harus berupa gambar.', 'err'); return; }
        const img = new Image();
        img.onload = () => {
            const size = 160, side = Math.min(img.width, img.height);
            const c = document.createElement('canvas'); c.width = c.height = size;
            c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
            try { localStorage.setItem(KEY, c.toDataURL('image/jpeg', 0.85)); } catch (e) { toast('Foto tidak bisa disimpan.', 'err'); return; }
            URL.revokeObjectURL(img.src); paint(); setOpen(false); toast('Foto profil diperbarui.');
        };
        img.onerror = () => toast('Gambar tidak bisa dibaca.', 'err');
        img.src = URL.createObjectURL(file);
    };
    paint();
}

/** Lonceng notifikasi: memberi tahu ada pesanan baru, klik untuk membuka detail di halaman Orders. */
function setupNotifications(user) {
    const KEY = 'veloura-admin-seen-order-' + (user.id ?? 'x');
    const getSeen = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch (e) { return 0; } };
    const setSeen = n => { try { localStorage.setItem(KEY, String(n)); } catch (e) {} };
    const btn = $('#notif-btn'), menu = $('#notif-menu'), badge = $('#notif-badge'), list = $('#notif-list');
    let orders = [], first = true;

    const ago = d => {
        const t = new Date(String(d).replace(' ', 'T')).getTime();
        if (isNaN(t)) return '';
        const m = Math.max(0, Math.round((Date.now() - t) / 60000));
        if (m < 1) return 'baru saja';
        if (m < 60) return m + ' menit lalu';
        if (m < 1440) return Math.round(m / 60) + ' jam lalu';
        return Math.round(m / 1440) + ' hari lalu';
    };
    // Hanya pesanan yang masih perlu ditangani: yang sudah completed / cancelled tidak ditampilkan.
    const active = o => !['completed', 'cancelled'].includes(String(o.status).toLowerCase());
    const unseen = () => orders.filter(o => active(o) && o.id > getSeen()).sort((a, b) => b.id - a.id);
    const paintBadge = () => {
        const n = unseen().length;
        badge.hidden = !n;
        badge.textContent = n > 9 ? '9+' : String(n);
        btn.setAttribute('aria-label', n ? `${n} pesanan baru` : 'Tidak ada pesanan baru');
    };
    const paintList = () => {
        const items = unseen().slice(0, 5);
        list.innerHTML = items.length
            ? items.map(o => `<a class="notif-item" href="orders.html?view=${o.id}">
                <span class="notif-dot"></span>
                <span class="notif-text"><strong>${esc(o.customer_name)}</strong> memesan #${esc(o.code)}<small>${rupiah(o.total)} · ${esc(ago(o.created_at))}</small></span></a>`).join('')
            : '<p class="notif-empty">Belum ada pesanan baru.</p>';
    };
    const markSeen = () => { if (orders.length) setSeen(Math.max(getSeen(), ...orders.map(o => o.id))); paintBadge(); };

    const setOpen = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
    btn.onclick = e => {
        e.stopPropagation();
        if (!menu.hidden) { setOpen(false); return; }
        document.dispatchEvent(new CustomEvent('menu-open', { detail: 'notif' }));
        paintList(); setOpen(true); markSeen();
    };
    document.addEventListener('click', e => { if (!$('#notif').contains(e.target)) setOpen(false); });
    document.addEventListener('menu-open', e => { if (e.detail !== 'notif') setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

    async function poll() {
        try {
            const { data } = await apiFetch('/orders');
            const known = new Set(orders.map(o => o.id));
            const fresh = first ? [] : data.filter(o => !known.has(o.id) && active(o));
            orders = data; first = false;
            paintBadge();
            if (fresh.length) toast(fresh.length === 1 ? `Pesanan baru dari ${fresh[0].customer_name}` : `${fresh.length} pesanan baru masuk`);
        } catch (e) { /* abaikan: coba lagi pada polling berikutnya */ }
    }
    poll();
    setInterval(() => { if (!document.hidden) poll(); }, 15000);          // cek tiap 15 detik
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });   // cek langsung saat tab dibuka lagi
}

function renderShell(user, page) {
    const groups = [...new Set(NAV.map(n => n.group))];
    $('#sidebar').innerHTML = `
        <a href="index.html" class="flex items-center gap-3 border-b border-line px-6 py-5">
            <img src="../images/logo-128.png" alt="Logo Veloura" class="size-9 object-contain">
            <span class="font-serif text-xl tracking-[0.18em]">VELOURA</span>
        </a>
        <nav class="flex-1 overflow-y-auto px-3 py-6">${groups.map((g, i) => `
            ${i ? '<hr class="my-5 border-line">' : ''}
            <p class="mb-3 px-3 text-[11px] font-bold tracking-[0.2em] text-slate-400">${g}</p>
            <ul class="space-y-1">${NAV.filter(n => n.group === g).map(n => `
                <li><a href="${n.href}" class="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${n.id === page ? 'bg-brand-600 text-white' : 'text-slate-700 hover:bg-brand-50'}" ${n.id === page ? 'aria-current="page"' : ''}>${icon(n.icon, 'size-[18px]')}${n.label}</a></li>`).join('')}
            </ul>`).join('')}
        </nav>
        <div class="space-y-1 border-t border-line p-3">
            <a href="../index.html" class="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-slate-700 transition hover:bg-brand-50">${icon('store', 'size-[18px]')}Kembali ke Toko</a>
            <button type="button" id="logout-btn" class="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm text-slate-700 transition hover:bg-brand-50">${icon('out', 'size-[18px]')}Keluar</button>
        </div>`;

    const [title] = PAGE_META[page](user);
    $('#topbar').parentElement.classList.add('shell-main');
    $('#topbar').innerHTML = `
        <div class="topbar-left">
            <button type="button" id="menu-btn" class="cursor-pointer lg:hidden" aria-label="Buka menu">${icon('menu', 'size-6')}</button>
            <div class="topbar-title"><p class="topbar-greet">Selamat datang, Admin</p><h1 class="font-serif">${esc(title)}</h1></div>
        </div>
        <div class="topbar-right">
            <div class="notif" id="notif">
                <button type="button" id="notif-btn" class="notif-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Notifikasi pesanan baru">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>
                    <span class="notif-badge" id="notif-badge" hidden>0</span>
                </button>
                <div class="notif-menu" id="notif-menu" role="menu" hidden>
                    <p class="notif-head">Pesanan baru</p>
                    <div id="notif-list" class="notif-list"></div>
                    <a class="notif-all" href="orders.html">Lihat semua pesanan</a>
                </div>
            </div>
            <div class="profile" id="profile">
                <button type="button" id="profile-btn" class="profile-btn" aria-haspopup="menu" aria-expanded="false">
                    <span class="avatar" id="avatar-small"></span>
                    <span class="profile-meta"><span class="profile-name">${esc(user.name)}</span></span>
                    <svg class="profile-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
                </button>
                <div class="profile-menu" id="profile-menu" role="menu" hidden>
                    <div class="profile-head">
                        <span class="avatar avatar-lg" id="avatar-large"></span>
                        <div><p class="profile-name">${esc(user.name)}</p><p class="profile-email">${esc(user.email || '')}</p></div>
                    </div>
                    <button type="button" class="profile-item" id="avatar-change" role="menuitem">Ganti foto profil</button>
                    <button type="button" class="profile-item" id="avatar-remove" role="menuitem" hidden>Hapus foto</button>
                </div>
                <input type="file" id="avatar-input" accept="image/*" hidden>
            </div>
        </div>`;
    setupProfile(user);
    setupNotifications(user);

    const toggle = open => { $('#sidebar').classList.toggle('-translate-x-full', !open); $('#backdrop').classList.toggle('hidden', !open); };
    $('#menu-btn').onclick = () => toggle(true);
    $('#backdrop').onclick = () => toggle(false);
    $('#logout-btn').onclick = async () => {
        try { await apiFetch('/auth/logout', { method: 'POST' }); } catch (e) {}
        clearSession();
        location.replace('../login.html');   // replace: halaman admin tidak tersisa di riwayat browser
    };
}

/** Route guard: wajib login & role admin (diverifikasi server lewat GET /auth/me). */
async function guardAdmin() {
    if (!getToken()) { location.replace('../login.html'); return null; }
    try {
        const { data } = await apiFetch('/auth/me');
        if (data.role !== 'admin') { location.replace('../index.html'); return null; }
        return data;
    } catch (e) {
        if (e.status === 0) { document.body.innerHTML = `<div class="p-10">${errorHTML(e.message)}</div>`; }
        return null;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const page = document.body.dataset.page;
    const user = await guardAdmin();
    if (!user) return;
    renderShell(user, page);
    window.renderPage($('#content'), user);
});