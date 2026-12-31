/* Settings: info toko (PATCH /admin/settings) + ganti password */
window.renderPage = async function (main) {
    main.innerHTML = loadingHTML();
    let s;
    try { ({ data: s } = await apiFetch('/admin/settings')); } catch (e) { main.innerHTML = errorHTML(e.message); return; }
    const f = (name, label, type = 'text') => `<div><label class="label" for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" class="field" value="${esc(s[name] ?? '')}">${fieldErr(name)}</div>`;

    main.innerHTML = `<div class="grid gap-6 xl:grid-cols-2">
        <section class="card p-6" aria-labelledby="si"><h2 id="si" class="font-serif text-2xl">Informasi Toko</h2>
            <form id="store-form" class="mt-5 space-y-4" novalidate>${f('store_name', 'Nama toko')}${f('store_email', 'Email', 'email')}${f('store_phone', 'Telepon')}${f('store_address', 'Alamat')}
            ${f('free_shipping_threshold', 'Batas gratis ongkir (Rp)', 'number')}${f('promo_code', 'Kode promo')}${f('discount_percent', 'Diskon promo % (0 = tidak ada diskon)', 'number')}${f('store_lat', 'Latitude toko (dari Google Maps)')}${f('store_lng', 'Longitude toko')}${f('shipping_per_km', 'Ongkir per km (isi 2000)', 'number')}<button type="submit" class="btn-primary">Simpan perubahan</button></form></section>
        <section class="card p-6 self-start" aria-labelledby="pw"><h2 id="pw" class="font-serif text-2xl">Ganti Kata Sandi</h2>
            <form id="pw-form" class="mt-5 space-y-4" novalidate>
            <div><label class="label" for="current_password">Kata sandi saat ini</label><input id="current_password" name="current_password" type="password" class="field">${fieldErr('current_password')}</div>
            <div><label class="label" for="new_password">Kata sandi baru</label><input id="new_password" name="new_password" type="password" class="field">${fieldErr('new_password')}</div>
            <button type="submit" class="btn-primary">Perbarui kata sandi</button></form></section></div>`;

    document.querySelector('#store-form [name="store_email"]').readOnly = true;
    pickStoreLocation();
    $('#store-form').onsubmit = e => { e.preventDefault(); submitForm(e.target, async () => { await apiFetch('/admin/settings', { method: 'PATCH', body: Object.fromEntries(new FormData(e.target)) }); toast('Pengaturan disimpan.'); }); };
    $('#pw-form').onsubmit = e => { e.preventDefault(); submitForm(e.target, async () => { await apiFetch('/auth/change-password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); e.target.reset(); toast('Kata sandi diperbarui.'); }); };
};

/* Pilih lokasi toko: tombol lokasi perangkat atau klik peta */
function pickStoreLocation() {
    const form = document.querySelector('#store-form');
    const lat = form.querySelector('[name="store_lat"]');
    const lng = form.querySelector('[name="store_lng"]');
    lat.readOnly = lng.readOnly = true;

    const wrap = document.createElement('div');
    wrap.style.cssText = 'grid-column:1/-1;margin:8px 0';
    wrap.innerHTML = '<button type="button" style="padding:8px 14px;border:1px solid #c43d66;border-radius:8px;margin-bottom:8px"><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4"/></svg> Gunakan lokasi perangkat ini</button><p style="font-size:12px">atau klik peta, lalu simpan.</p><div style="height:280px;isolation:isolate"></div>';
    lng.closest('div, label').after(wrap);

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
    const js = document.createElement('script');
    js.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
    js.onload = () => {
        const saved = lat.value && lng.value ? [+lat.value, +lng.value] : null;
        const map = L.map(wrap.lastChild).setView(saved || [-7.9666, 112.6326], saved ? 16 : 13);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(map);
        let pin = saved && L.marker(saved).addTo(map);
        const set = p => {
            lat.value = p.lat.toFixed(7);
            lng.value = p.lng.toFixed(7);
            pin ? pin.setLatLng(p) : (pin = L.marker(p).addTo(map));
        };
        map.on('click', e => set(e.latlng));
        wrap.querySelector('button').onclick = () => navigator.geolocation.getCurrentPosition(
            pos => { const p = L.latLng(pos.coords.latitude, pos.coords.longitude); set(p); map.setView(p, 17); },
            () => alert('Lokasi tidak bisa diambil. Izinkan akses lokasi di browser.'));
    };
    document.head.append(css, js);
}