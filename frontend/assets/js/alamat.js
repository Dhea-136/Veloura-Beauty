document.addEventListener('DOMContentLoaded', () => {
    if (!getToken()) return location.replace('login.html');
    const $ = s => document.querySelector(s);
    const form = $('#form');
    const checkout = location.search.includes('checkout');
    let map, pin, point, editing = null, rows = [];

    const run = fn => fn().catch(e => showToast(e.message));
    const place = (p, zoom) => {
        point = p;
        pin ? pin.setLatLng(p) : (pin = L.marker(p).addTo(map));
        if (zoom) map.setView(p, zoom);
    };

    const loc = $('#loc');
    const marked = () => { loc.textContent = point ? 'Lokasi ditandai (ubah)' : '+ Tambah Lokasi'; };
    function setPoint(p, zoom) {
        point = p;
        if (!pin) {
            pin = L.marker(p, { draggable: true }).addTo(map);
            pin.on('dragend', () => { manual = true; point = pin.getLatLng(); });
        }
        pin.setLatLng(p);
        if (zoom) map.setView(p, zoom);
        marked();
    }

    /* Cari nama jalan dulu; kalau tidak ketemu, peta hanya diarahkan ke kecamatan */
    const note = text => { $('#picker small').textContent = text; };
    const osm = async url => (await fetch('https://nominatim.openstreetmap.org/' + url + '&format=json&accept-language=id')).json();

    async function showPicker() {
        $('#picker').hidden = false;
        if (!map) {
            map = L.map('map').setView([-7.9666, 112.6326], 13);
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(map);
            map.on('click', async e => {
                manual = true;
                setPoint(e.latlng);
                try {
                    const r = await osm(`reverse?lat=${e.latlng.lat}&lon=${e.latlng.lng}`);
                    note('Pin berada di: ' + (r.display_name || 'tidak diketahui'));
                } catch (err) { note('Pastikan pin tepat di rumahmu.'); }
            });
        }
        map.invalidateSize();
        if (point) return setPoint(point, 17);
        await autoLocate();
    }

    /* Titik mengikuti wilayah & nama jalan, kecuali sudah dipilih manual */
    let manual = false, seq = 0, timer;
    async function autoLocate() {
        const current = ++seq;
        const street = form.elements.street.value.replace(/\b(no|nomor|rt|rw|blok)\b\.?\s*[\w/-]+/gi, '').replace(/[,\s]+$/, '').trim();
        const kec = form.elements.district.value.split(',')[0];
        const kota = form.elements.city.value.split(', ').pop();
        if (!kota || manual) return;
        note('Mencari lokasi...');

        const tries = [[street && `${street}, ${kec}, ${kota}`, 17], [street && `${street}, ${kota}`, 17], [`${kec}, ${kota}`, 14], [kota, 12]];
        for (const [q, zoom] of tries) {
            if (!q) continue;
            const [hit] = await osm('search?limit=1&countrycodes=id&q=' + encodeURIComponent(q));
            if (current !== seq || manual) return;
            if (hit) {
                setPoint(L.latLng(+hit.lat, +hit.lon), zoom);
                return note(zoom === 17
                    ? 'Titik mengikuti nama jalan. Geser pin kalau belum tepat di rumahmu.'
                    : 'Jalan tidak ditemukan, titik masih di area kecamatan/kota. Geser pin ke rumahmu.');
            }
            await new Promise(r => setTimeout(r, 1100));
            if (current !== seq || manual) return;
        }
        note('Lokasi tidak ditemukan. Klik peta di rumahmu.');
    }

    function follow() {
        seq++;
        clearTimeout(timer);
        if (manual || !form.elements.city.value) return;
        timer = setTimeout(() => run(showAndLocate), 1200);
    }
    async function showAndLocate() {
        if ($('#picker').hidden) {
            const keep = point;
            point = null;
            try { await showPicker(); } finally { point = point || keep; }
        } else {
            await autoLocate();
        }
    }
    form.elements.street.addEventListener('input', follow);

    /* Pilihan wilayah bertingkat: Provinsi > Kota > Kecamatan > Kode Pos */
    let wilayah = null;
    const TABS = ['Provinsi', 'Kota', 'Kecamatan', 'Kode Pos'];
    let picked = [], step = 0, items = [], request = 0;

    function drawOptions() {
        const word = $('#find').value.toLowerCase();
        $('#options').innerHTML = items.map((v, i) => v.name.toLowerCase().includes(word)
            ? `<button type="button" data-i="${i}">${escapeHTML(v.name)}</button>` : '').join('');
    }

    async function showStep(n) {
        step = n;
        const current = ++request;
        $('#tabs').innerHTML = TABS.map((t, i) => `<button type="button" data-step="${i}" class="${i === n ? 'on' : ''}" ${i > picked.length ? 'disabled' : ''}>${t}</button>`).join('');
        $('#find').value = '';
        $('#options').textContent = 'Memuat...';
        try {
            if (!wilayah) {
                const res = await fetch('assets/data/wilayah.json');
                if (!res.ok) throw new Error();
                wilayah = await res.json();
            }
            if (current !== request) return;
            const list = n === 0 ? wilayah : picked[n - 1].children;
            items = list.map(v => n === 3 ? { name: v } : { name: v[0], children: v[1] });
            drawOptions();
            if (!items.length) $('#options').textContent = 'Kode pos belum tersedia untuk kecamatan ini.';
        } catch (e) {
            if (current === request) $('#options').textContent = 'File assets/data/wilayah.json tidak ditemukan.';
        }
    }

    function setRegion(city, district) {
        form.elements.city.value = city;
        form.elements.district.value = district;
        $('#region').value = [city, district].filter(v => v && v !== '-').join(', ');
    }

    $('#region').onclick = () => {
        $('#panel').hidden = !$('#panel').hidden;
        if (!$('#panel').hidden) { picked = []; showStep(0); }
    };
    $('#find').oninput = drawOptions;
    $('#tabs').onclick = e => { if (e.target.dataset.step) showStep(+e.target.dataset.step); };
    $('#options').onclick = e => {
        if (!e.target.dataset.i) return;
        picked = picked.slice(0, step);
        picked[step] = items[+e.target.dataset.i];
        if (step < 3) return showStep(step + 1);
        const [prov, kota, kec, pos] = picked.map(v => v.name);
        setRegion(`${prov}, ${kota}`, `${kec}, ${pos}`);
        $('#panel').hidden = true;
        follow();
    };

    function open(a) {
        editing = a?.id ?? null;
        manual = false;
        seq++;
        clearTimeout(timer);
        form.reset();
        setRegion('', '');
        $('#panel').hidden = true;
        if (a) {
            form.elements.name.value = a.name;
            form.elements.phone.value = a.phone;
            form.elements.street.value = a.street;
            form.elements.detail.value = a.detail || '';
            setRegion(a.city || '', a.district);
            form.elements.label.value = a.label || 'Rumah';
            form.elements.primary.checked = !!+a.is_primary;
        }
        if (pin) { pin.remove(); pin = null; }
        point = a ? L.latLng(a.lat, a.lng) : null;
        $('#picker').hidden = true;
        marked();
        $('#modal').showModal();
    }

    const close = () => $('#modal').close();

    loc.onclick = () => run(showPicker);
    $('#gps').onclick = () => navigator.geolocation.getCurrentPosition(
        pos => (manual = true) && setPoint(L.latLng(pos.coords.latitude, pos.coords.longitude), 18),
        () => showToast('Lokasi tidak bisa diambil. Izinkan akses lokasi.'));
    $('#coord').onchange = e => {
        const m = e.target.value.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        if (m) manual = true, setPoint(L.latLng(+m[1], +m[2]), 18);
        else showToast('Format koordinat: -7.96662, 112.63263');
    };

    async function load() {
        rows = (await apiFetch('/addresses')).data;
        $('#list').innerHTML = rows.map(a => `<div class="card">
            <strong>${escapeHTML(a.name)}</strong> | ${escapeHTML(a.phone)} <small>${escapeHTML(a.label || '')}</small>
            <p>${escapeHTML(a.street)}, ${escapeHTML([a.detail, a.city, a.district].filter(v => v && v !== '-').join(', '))}</p>
            ${+a.is_primary ? '<small style="color:#c43d66">[Utama]</small><br>' : ''}
            <button data-act="use" data-id="${a.id}">${checkout ? 'Pakai alamat ini' : 'Jadikan utama'}</button>
            <button data-act="edit" data-id="${a.id}">Ubah</button>
            <button data-act="del" data-id="${a.id}">Hapus</button>
        </div>`).join('') || '<p>Belum ada alamat.</p>';
        if (!rows.length) open();
    }

    $('#list').onclick = e => run(async () => {
        const { act, id } = e.target.dataset;
        if (!act) return;
        if (act === 'edit') return open(rows.find(a => a.id == id));
        if (act === 'del') {
            if (!confirm('Hapus alamat ini?')) return;
            await apiFetch('/addresses/' + id, { method: 'DELETE' });
        } else {
            await apiFetch(`/addresses/${id}/primary`, { method: 'POST' });
            if (checkout) return location.assign('shop.html?bayar=1');
        }
        await load();
    });

    $('#add').onclick = () => open();
    $('#cancel').onclick = close;
    form.onsubmit = e => {
        e.preventDefault();
        if (!form.elements.district.value) return showToast('Pilih provinsi sampai kode pos dulu.');
        if (!point) { showToast('Tambahkan lokasi dulu.'); return run(showPicker); }
        run(async () => {
            const body = { ...Object.fromEntries(new FormData(form)), primary: form.elements.primary.checked, lat: point.lat, lng: point.lng };
            await apiFetch('/addresses' + (editing ? '/' + editing : ''), { method: editing ? 'PUT' : 'POST', body });
            if (checkout && !rows.length) return location.assign('shop.html?bayar=1');
            close();
            await load();
        });
    };

    run(load);
});