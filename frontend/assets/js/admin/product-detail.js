/* Admin: foto tambahan, cara pakai, kandungan, dan varian */
async function openDetail(p) {
    let d;
    try { ({ data: d } = await apiFetch(`/products/${p.id}/detail`)); } catch (e) { toast(e.message, 'err'); return; }

    const thumb = (u, n, extra = '') => `<label class="text-xs text-center"><img src="${esc(u)}" alt="" style="width:72px;height:72px;object-fit:cover;border-radius:8px"><br>Foto ${n}${extra}</label>`;
    const m = openModal('Detail & Varian: ' + p.name, `<form class="space-y-4" novalidate>
        <div><p class="label">Foto (Foto 1 = foto utama)</p><div class="flex flex-wrap gap-3">${thumb(imgSrc(p.image), 1)}${d.photos.map((u, i) => thumb(u, i + 2, ` <br><input type="checkbox" name="remove[]" value="${i}"> hapus`)).join('')}</div></div>
        <div><p class="label">Tambah foto (JPG/PNG/WEBP, maks 2MB per foto)</p>
            <label class="upload-box" for="photos">
            <img id="preview" src="../images/logo-128.png" alt="Pratinjau" class="upload-preview">
            <span class="upload-text">
                <span class="upload-btn">Pilih File</span>
                <span class="upload-name" id="upload-name">Belum ada file dipilih</span>
                <span class="upload-hint">Klik untuk memilih, bisa beberapa foto sekaligus</span>
            </span>
            <input id="photos" name="photos[]" type="file" multiple accept="image/jpeg,image/png,image/webp" class="upload-input">
        </label></div>
        <div><label class="label" for="how">Cara pemakaian</label><textarea id="how" name="how_to_use" rows="4" class="field">${esc(d.how_to_use)}</textarea></div>
        <div><label class="label" for="ing">Kandungan</label><textarea id="ing" name="ingredients" rows="4" class="field">${esc(d.ingredients)}</textarea></div>
        <div><p class="label">Varian (nama, harga, nomor foto)</p><div id="rows" class="space-y-2"></div><button type="button" class="btn-ghost" id="add-row">+ Tambah varian</button></div>
        <p class="text-xs text-slate-500">Deskripsi diubah lewat tombol Ubah. Foto baru mendapat nomor setelah disimpan. Stok dipakai bersama semua varian.</p>
        <div class="flex justify-end gap-2"><button type="button" class="btn-ghost" data-close>Batal</button><button type="submit" class="btn-primary">Simpan</button></div></form>`, { wide: true });

    $('#photos', m).onchange = e => {
        const files = [...e.target.files];
        $('#preview', m).src = files[0] ? URL.createObjectURL(files[0]) : '../images/logo-128.png';
        $('#upload-name', m).textContent = !files.length ? 'Belum ada file dipilih' : files.length === 1 ? files[0].name : `${files.length} foto dipilih`;
    };

    const rows = $('#rows', m);
    const addRow = (v = {}) => {
        const row = document.createElement('div');
        row.className = 'flex gap-2';
        row.innerHTML = `<input class="field" placeholder="Contoh: 150 ml" value="${esc(v.name || '')}"><input class="field" type="number" min="1" placeholder="Harga" value="${v.price || ''}"><input class="field" type="number" min="1" max="${d.photos.length + 1}" title="Nomor foto" value="${(v.photo || 0) + 1}" style="max-width:80px"><button type="button" class="btn-danger">×</button>`;
        row.querySelector('button').onclick = () => row.remove();
        rows.append(row);
    };
    d.variants.forEach(addRow);
    $('#add-row', m).onclick = () => addRow();

    $('form', m).onsubmit = async e => {
        e.preventDefault();
        const body = new FormData(e.target);
        body.append('variants', JSON.stringify([...rows.children].map(r => {
            const [name, price, photo] = r.querySelectorAll('input');
            return { name: name.value, price: +price.value, photo: Math.max(0, photo.value - 1) };
        })));
        // Nomor foto bergeser kalau ada foto yang dihapus
        try {
            await apiFetch(`/products/${p.id}/detail`, { method: 'POST', body });
            closeModal();
            toast('Detail produk disimpan.');
        } catch (err) { toast(Object.values(err.errors || {})[0]?.[0] || err.message, 'err'); }
    };
}