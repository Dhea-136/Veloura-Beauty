/* Products: CRUD ke Laravel API + upload gambar (FormData) + method spoofing untuk PATCH */
let categories = [];
let editing = null;

const params = new URLSearchParams(location.search);

window.renderPage = async function (main) {
    main.innerHTML = loadingHTML();
    try { categories = (await apiFetch('/categories', { auth: false })).data; } catch (e) { main.innerHTML = errorHTML(e.message); return; }

    main.innerHTML = `
        <div class="mb-6 flex flex-wrap items-center gap-3">
            <input id="q" type="search" placeholder="Cari produk..." class="field max-w-xs" aria-label="Cari produk">
            <select id="cat" class="field max-w-[180px]" aria-label="Filter kategori"><option value="">Semua kategori</option>${categories.map(c => `<option>${esc(c.name)}</option>`).join('')}</select>
            <button type="button" id="add" class="btn-primary ml-auto">${icon('plus', 'size-4')} Tambah Produk</button>
        </div>
        <section class="card overflow-x-auto" id="list"></section>`;
    $('#q').oninput = debounce(loadProducts);
    $('#cat').onchange = loadProducts;
    $('#add').onclick = () => openForm(null);
    await loadProducts();
    if (params.get('new')) openForm(null);
};

async function loadProducts() {
    const list = $('#list');
    list.innerHTML = loadingHTML();
    try {
        const qs = new URLSearchParams({ q: $('#q').value, category: $('#cat').value });
        const { data } = await apiFetch('/products?' + qs, { auth: false });
        if (!data.length) { list.innerHTML = emptyHTML('Tidak ada produk.'); return; }
        list.innerHTML = `<table class="w-full min-w-[720px]"><thead class="bg-brand-50/60"><tr>${['Produk', 'Kategori', 'Harga', 'Stok', 'Aksi'].map(h => `<th class="th">${h}</th>`).join('')}</tr></thead>
            <tbody class="divide-y divide-line">${data.map(p => `<tr>
                <td class="td"><div class="flex items-center gap-3"><img src="${esc(imgSrc(p.image))}" alt="" class="size-12 object-cover"><div><p class="font-medium">${esc(p.name)}</p><p class="text-xs text-slate-500">${esc(p.subtitle)}</p></div></div></td>
                <td class="td">${esc(p.category || '-')}</td>
                <td class="td">${rupiah(p.price)}${p.discount ? ` <span class="badge bg-brand-100 text-brand-700">-${p.discount}%</span>` : ''}</td>
                <td class="td ${p.stock < 10 ? 'font-semibold text-red-500' : ''}">${p.stock}</td>
                <td class="td whitespace-nowrap"><button type="button" class="btn-ghost" data-edit="${p.id}">Ubah</button> <button type="button" class="btn-ghost" data-detail="${p.id}">Detail &amp; Varian</button> <button type="button" class="btn-danger" data-del="${p.id}">Hapus</button></td></tr>`).join('')}</tbody></table>`;
        $$('[data-detail]', list).forEach(b => b.onclick = () => openDetail(data.find(p => p.id == b.dataset.detail)));
        $$('[data-edit]', list).forEach(b => b.onclick = () => openForm(data.find(p => p.id == b.dataset.edit)));
        $$('[data-del]', list).forEach(b => b.onclick = () => removeProduct(b.dataset.del));
    } catch (e) { list.innerHTML = errorHTML(e.message); }
}

function openForm(p) {
    editing = p;
    const v = k => esc(p?.[k] ?? '');
    const m = openModal(p ? 'Ubah Produk' : 'Tambah Produk', `<form id="pf" class="space-y-4" novalidate>
        <div><label class="label" for="name">Nama</label><input id="name" name="name" class="field" value="${v('name')}" required>${fieldErr('name')}</div>
        <div class="grid grid-cols-2 gap-4">
            <div><label class="label" for="category_id">Kategori</label><select id="category_id" name="category_id" class="field">${categories.map(c => `<option value="${c.id}" ${p?.category_id == c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>${fieldErr('category_id')}</div>
            <div><label class="label" for="subtitle">Keterangan singkat</label><input id="subtitle" name="subtitle" class="field" value="${v('subtitle')}">${fieldErr('subtitle')}</div></div>
        <div><label class="label" for="description">Deskripsi</label><textarea id="description" name="description" rows="3" class="field">${v('desc')}</textarea>${fieldErr('description')}</div>
        <div class="grid grid-cols-3 gap-4">
            <div><label class="label" for="price">Harga (Rp)</label><input id="price" name="price" type="number" min="0" class="field" value="${v('price')}">${fieldErr('price')}</div>
            <div><label class="label" for="discount">Diskon %</label><input id="discount" name="discount" type="number" min="0" max="90" class="field" value="${p?.discount ?? 0}">${fieldErr('discount')}</div>
            <div><label class="label" for="stock">Stok</label><input id="stock" name="stock" type="number" min="0" class="field" value="${p?.stock ?? 0}">${fieldErr('stock')}</div></div>
        <div><label class="label" for="benefits">Manfaat (pisahkan dengan koma)</label><input id="benefits" name="benefits" class="field" value="${esc((p?.benefits || []).join(', '))}">${fieldErr('benefits')}</div>
        <div><p class="label">Gambar (JPG/PNG/WEBP, maks 2MB)${p ? ' — kosongkan untuk mempertahankan gambar lama' : ' — wajib diisi'}</p>
            <label class="upload-box" for="image" id="upload-box">
            <img id="preview" src="${p ? esc(imgSrc(p.image)) : '../images/logo-128.png'}" alt="Pratinjau" class="upload-preview">
            <span class="upload-text">
                <span class="upload-btn">Pilih File</span>
                <span class="upload-name" id="upload-name">${p ? 'Gambar saat ini (klik untuk mengganti)' : 'Belum ada file dipilih'}</span>
                <span class="upload-hint">Klik atau seret gambar ke sini · JPG, PNG, WEBP · maks 2MB</span>
            </span>
            <input id="image" name="image" type="file" accept="image/*" class="upload-input">
        </label>${fieldErr('image')}</div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" class="btn-ghost" data-close>Batal</button><button type="submit" class="btn-primary">Simpan</button></div></form>`, { wide: true });

    const showPicked = f => { if (!f) return; $('#preview', m).src = URL.createObjectURL(f); $('#upload-name', m).textContent = f.name; };
    $('#image', m).onchange = e => showPicked(e.target.files[0]);
    const box = $('#upload-box', m);
    ['dragenter', 'dragover'].forEach(ev => box.addEventListener(ev, e => { e.preventDefault(); box.classList.add('is-drag'); }));
    ['dragleave', 'drop'].forEach(ev => box.addEventListener(ev, e => { e.preventDefault(); box.classList.remove('is-drag'); }));
    box.addEventListener('drop', e => {
        const f = e.dataTransfer.files[0];
        if (f && f.type.startsWith('image/')) { $('#image', m).files = e.dataTransfer.files; showPicked(f); }
    });
    $('#pf', m).onsubmit = e => {
        e.preventDefault();
        submitForm(e.target, async () => {
            const fd = new FormData(e.target);
            if (!fd.get('image')?.size) fd.delete('image');
            if (editing) fd.append('_method', 'PATCH'); // PHP tidak membaca multipart pada PATCH -> Laravel memakai method spoofing (_method)
            await apiFetch(editing ? `/products/${editing.id}` : '/products', { method: 'POST', body: fd });
            closeModal(); toast(editing ? 'Produk diperbarui.' : 'Produk ditambahkan.'); loadProducts();
        });
    };
}

async function removeProduct(id) {
    if (!(await confirmBox('Hapus produk ini? Tindakan tidak bisa dibatalkan.'))) return;
    try { await apiFetch(`/products/${id}`, { method: 'DELETE' }); toast('Produk dihapus.'); loadProducts(); }
    catch (e) { toast(e.message, 'err'); }
}