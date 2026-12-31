/* Orders: filter, ubah status, detail, hapus */
const STATUSES = ['pending', 'processing', 'shipped', 'completed', 'cancelled'];
const PICKUP_LABEL = { shipped: 'Siap diambil', completed: 'Sudah diambil' };
const isPickup = o => o.delivery_method !== 'delivery';
let method = '';

window.renderPage = function (main) {
    main.innerHTML = `<div class="mb-6 flex flex-wrap items-center gap-3">
        <input id="q" type="search" placeholder="Cari kode / pelanggan..." class="field max-w-xs" aria-label="Cari pesanan">
        <select id="st" class="field max-w-[180px]" aria-label="Filter status"><option value="">Semua status</option>${STATUSES.map(s => `<option value="${s}">${STATUS_LABEL[s] || s}</option>`).join('')}</select></div>
        <div class="mb-4 flex flex-wrap gap-2" id="tabs">${[['', 'Semua'], ['pickup', 'Ambil di Toko'], ['delivery', 'Dikirim ke Alamat']].map(([v, t]) => `<button type="button" class="btn-ghost" data-method="${v}">${t} <span></span></button>`).join('')}</div>
        <section class="card overflow-x-auto" id="list"></section>`;
    method = '';
    $('#tabs').onclick = e => { const b = e.target.closest('[data-method]'); if (b) { method = b.dataset.method; load(); } };
    $('#q').oninput = debounce(load);
    $('#st').onchange = load;
    load();
    const v = new URLSearchParams(location.search).get('view');   // dari lonceng notifikasi
    if (v) view(v);
};

async function load() {
    const list = $('#list');
    list.innerHTML = loadingHTML();
    try {
        const { data } = await apiFetch('/orders?' + new URLSearchParams({ q: $('#q').value, status: $('#st').value }));
        const match = (o, v) => !v || (v === 'pickup') === isPickup(o);
        $$('#tabs [data-method]').forEach(b => {
            b.querySelector('span').textContent = `(${data.filter(o => match(o, b.dataset.method)).length})`;
            b.style.cssText = b.dataset.method === method ? 'background:#c43d66;color:#fff' : '';
        });
        const rows = data.filter(o => match(o, method));
        if (!rows.length) { list.innerHTML = emptyHTML('Tidak ada pesanan.'); return; }
        list.innerHTML = `<table class="w-full min-w-[760px]"><thead class="bg-brand-50/60"><tr>${['Pesanan', 'Pelanggan', 'Metode', 'Tanggal', 'Barang', 'Total', 'Status', 'Aksi'].map(h => `<th class="th">${h}</th>`).join('')}</tr></thead>
            <tbody class="divide-y divide-line">${rows.map(o => `<tr><td class="td font-medium">#${esc(o.code)}</td><td class="td">${esc(o.customer_name)}</td><td class="td whitespace-nowrap"><span class="badge ${isPickup(o) ? 'bg-slate-100 text-slate-600' : 'bg-green-50 text-green-700'}">${isPickup(o) ? 'Ambil di Toko' : 'Dikirim'}</span>${o.payment_status === 'review' ? '<br><small>Cek bukti bayar</small>' : ''}</td><td class="td text-slate-500">${fmtDate(o.created_at)}</td>
            <td class="td">${o.items_count}</td><td class="td">${rupiah(o.total)}</td>
            <td class="td"><select class="field !w-auto !py-1" data-status="${o.id}" aria-label="Status pesanan ${esc(o.code)}">${STATUSES.map(s => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${(isPickup(o) && PICKUP_LABEL[s]) || STATUS_LABEL[s] || s}</option>`).join('')}</select></td>
            <td class="td whitespace-nowrap"><button type="button" class="btn-ghost" data-view="${o.id}">Lihat</button> <button type="button" class="btn-danger" data-del="${o.id}">Hapus</button></td></tr>`).join('')}</tbody></table>`;
        $$('[data-status]', list).forEach(s => s.onchange = async () => {
            try { await apiFetch(`/orders/${s.dataset.status}/status`, { method: 'PATCH', body: { status: s.value } }); toast('Status diperbarui.'); }
            catch (e) { toast(e.message, 'err'); load(); }
        });
        $$('[data-view]', list).forEach(b => b.onclick = () => view(b.dataset.view));
        $$('[data-del]', list).forEach(b => b.onclick = async () => {
            if (!(await confirmBox('Hapus pesanan ini?'))) return;
            try { await apiFetch(`/orders/${b.dataset.del}`, { method: 'DELETE' }); toast('Pesanan dihapus.'); load(); } catch (e) { toast(e.message, 'err'); }
        });
    } catch (e) { list.innerHTML = errorHTML(e.message); }
}

async function view(id) {
    try {
        const { data: o } = await apiFetch(`/orders/${id}`);
        openModal(`Pesanan #${o.code}`, `<dl class="grid grid-cols-2 gap-3 text-sm"><dt class="text-slate-500">Pelanggan</dt><dd>${esc(o.customer_name)}</dd><dt class="text-slate-500">Tanggal</dt><dd>${fmtDate(o.created_at)}</dd><dt class="text-slate-500">Pengiriman</dt><dd>${o.delivery_method === 'delivery' ? 'Dikirim ke ' + esc(o.shipping_address) : 'Diambil di toko'}</dd><dt class="text-slate-500">Pembayaran</dt><dd>${o.payment_status === 'paid' ? 'Lunas' : o.payment_status === 'review' ? 'Menunggu konfirmasi' : 'Belum dibayar'}</dd><dt class="text-slate-500">Status</dt><dd>${statusBadge(o.status)}</dd></dl>
            <table class="mt-5 w-full text-sm"><thead><tr class="border-b border-line text-left text-xs uppercase text-slate-500"><th class="py-2">Barang</th><th>Jumlah</th><th class="text-right">Harga</th></tr></thead>
            <tbody>${o.items.map(i => `<tr class="border-b border-line"><td class="py-2">${esc(i.name)}</td><td>${i.qty}</td><td class="text-right">${rupiah(i.price * i.qty)}</td></tr>`).join('')}</tbody></table>
            <p class="mt-4 text-right text-lg font-bold">Total: ${rupiah(o.total)}</p>`);
        if (o.payment_status === 'review') showProofBox(o);
    } catch (e) { toast(e.message, 'err'); }
}
/* Bukti bayar + tombol konfirmasi di detail pesanan */
async function showProofBox(o) {
    try {
        const { data } = await apiFetch(`/orders/${o.id}/proof`);
        const box = document.createElement('div');
        box.innerHTML = `<p class="mt-4 font-bold">Bukti bayar</p><img src="${data.image}" alt="Bukti bayar" style="max-height:320px;margin:8px auto">
            <p class="text-sm text-slate-500">Cek dulu di mutasi QRIS bahwa uangnya benar-benar masuk.</p>
            <button type="button" class="btn-primary mt-3">Konfirmasi Lunas</button>`;
        $$('table').pop().parentElement.append(box);
        box.querySelector('button').onclick = async () => {
            try {
                await apiFetch(`/orders/${o.id}/confirm-payment`, { method: 'POST' });
                closeModal(); toast('Pembayaran dikonfirmasi.'); load();
            } catch (e) { toast(e.message, 'err'); }
        };
    } catch (e) { toast(e.message, 'err'); }
}