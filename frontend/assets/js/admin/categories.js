/* Categories: CRUD sederhana */
window.renderPage = async function (main) {
    main.innerHTML = `<div class="mb-6 flex"><button type="button" id="add" class="btn-primary ml-auto">${icon('plus', 'size-4')} Tambah Kategori</button></div><section class="card overflow-x-auto" id="list"></section>`;
    $('#add').onclick = () => openForm(null);
    load();
};

async function load() {
    const list = $('#list');
    list.innerHTML = loadingHTML();
    try {
        const { data } = await apiFetch('/categories', { auth: false });
        list.innerHTML = data.length ? `<table class="w-full min-w-140"><thead class="bg-brand-50/60"><tr>${['Nama', 'Deskripsi', 'Produk', 'Aksi'].map(h => `<th class="th">${h}</th>`).join('')}</tr></thead>
            <tbody class="divide-y divide-line">${data.map(c => `<tr><td class="td font-medium">${esc(c.name)}</td><td class="td text-slate-500">${esc(c.description || '-')}</td><td class="td">${c.products_count}</td>
            <td class="td whitespace-nowrap"><button type="button" class="btn-ghost" data-edit="${c.id}">Ubah</button> <button type="button" class="btn-danger" data-del="${c.id}">Hapus</button></td></tr>`).join('')}</tbody></table>` : emptyHTML('Belum ada kategori.');
        $$('[data-edit]', list).forEach(b => b.onclick = () => openForm(data.find(c => c.id == b.dataset.edit)));
        $$('[data-del]', list).forEach(b => b.onclick = async () => {
            if (!(await confirmBox('Hapus kategori ini? Produk di dalamnya akan menjadi tanpa kategori.'))) return;
            try { await apiFetch(`/categories/${b.dataset.del}`, { method: 'DELETE' }); toast('Kategori dihapus.'); load(); } catch (e) { toast(e.message, 'err'); }
        });
    } catch (e) { list.innerHTML = errorHTML(e.message); }
}

function openForm(c) {
    const m = openModal(c ? 'Ubah Kategori' : 'Tambah Kategori', `<form class="space-y-4" novalidate>
        <div><label class="label" for="name">Nama</label><input id="name" name="name" class="field" value="${esc(c?.name || '')}">${fieldErr('name')}</div>
        <div><label class="label" for="description">Deskripsi</label><input id="description" name="description" class="field" value="${esc(c?.description || '')}">${fieldErr('description')}</div>
        <div><p class="label">Foto kartu di Beranda (JPG/PNG/WEBP, maks 2MB)</p>
            <label class="upload-box" for="image">
            <img id="preview" src="${esc(c?.image_url ? imgSrc(c.image_url) : '../images/logo-128.png')}" alt="Pratinjau" class="upload-preview">
            <span class="upload-text">
                <span class="upload-btn">Pilih File</span>
                <span class="upload-name" id="upload-name">${c?.image_url ? 'Foto saat ini (klik untuk mengganti)' : 'Belum ada file dipilih'}</span>
                <span class="upload-hint">Klik untuk memilih gambar · JPG, PNG, WEBP · maks 2MB</span>
            </span>
            <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" class="upload-input">
        </label>${fieldErr('image')}</div>
        <div class="flex justify-end gap-2"><button type="button" class="btn-ghost" data-close>Batal</button><button type="submit" class="btn-primary">Simpan</button></div></form>`);
    $('#image', m).onchange = e => {
        const f = e.target.files[0];
        if (f) { $('#preview', m).src = URL.createObjectURL(f); $('#upload-name', m).textContent = f.name; }
    };
    $('form', m).onsubmit = e => {
        e.preventDefault();
        submitForm(e.target, async () => {
            const body = new FormData(e.target);
            if (c) body.append('_method', 'PATCH');
            await apiFetch(c ? `/categories/${c.id}` : '/categories', { method: 'POST', body });
            closeModal(); toast('Kategori disimpan.'); load();
        });
    };
}