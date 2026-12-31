/* Galeri foto, varian, dan tab Deskripsi / Cara Pakai / Kandungan */
const renderBase = renderProductDetails;
renderProductDetails = async function (p, all) {
    renderBase(p, all);
    let d;
    try { d = (await apiFetch(`/products/${p.id}/detail`)).data; } catch (e) { return; }

    const $ = s => document.querySelector(s);
    const image = $('#detail-image');
    const photos = [p.image, ...d.photos];
    const thumbs = document.createElement('div');
    thumbs.style.cssText = 'display:flex;gap:8px;overflow-x:auto;margin-top:12px';
    thumbs.innerHTML = photos.length > 1 ? photos.map((u, i) => `<img src="${escapeHTML(u)}" data-i="${i}" alt="Foto ${i + 1}" style="width:68px;height:68px;object-fit:cover;border-radius:8px;cursor:pointer;border:2px solid transparent">`).join('') : '';
    // Foto besar + foto kecil satu kolom, info produk tetap di sampingnya
    const frame = image.parentElement;
    const column = document.createElement('div');
    column.style.minWidth = '0';
    frame.before(column);
    column.append(frame, thumbs);
    const show = i => {
        image.src = photos[i] || p.image;
        [...thumbs.children].forEach((t, n) => { t.style.borderColor = n === i ? '#c43d66' : 'transparent'; });
    };
    thumbs.onmouseover = thumbs.onclick = e => { if (e.target.dataset.i) show(+e.target.dataset.i); };
    show(0);

    if (d.variants.length) {
        const box = document.createElement('div');
        box.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';
        box.innerHTML = '<strong style="width:100%">Varian</strong>' + d.variants.map((v, i) => `<button type="button" data-v="${i}" style="padding:8px 16px;border:1px solid #ddd;border-radius:8px">${escapeHTML(v.name)}</button>`).join('');
        $('#detail-price').parentElement.after(box);
        const pick = i => {
            const v = d.variants[i];
            box.querySelectorAll('button').forEach((b, n) => { b.style.cssText += n === i ? ';border-color:#c43d66;color:#c43d66' : ';border-color:#ddd;color:inherit'; });
            const item = { ...p, price: v.price };
            $('#detail-price').textContent = formatPrice(p.discount ? salePrice(item) : v.price);
            const old = $('#detail-old-price');
            if (old) old.textContent = p.discount ? formatPrice(v.price) : '';
            show(v.photo);
            $('#detail-add-cart-btn').onclick = () => addToCart({ ...item, id: (i + 1) * 1000000 + p.id, productId: p.id, variant: v.name, name: `${p.name} - ${v.name}`, image: photos[v.photo] || p.image }, currentQuantity);
        };
        box.onclick = e => { if (e.target.dataset.v) pick(+e.target.dataset.v); };
        pick(0);
    }

    // Jumlah, keranjang, dan favorit: diperkecil, tepat di bawah varian (di atas tab)
    const actions = $('#detail-add-cart-btn').parentElement;
    actions.classList.add('actions-compact');
    ($('[data-v]')?.parentElement || $('#detail-price').parentElement).after(actions);

    const tabs = [['Deskripsi', p.desc], ['Cara Pakai', d.how_to_use], ['Kandungan', d.ingredients]];
    const panel = document.createElement('div');
    panel.innerHTML = `<div style="display:flex;border-bottom:2px solid #eee;margin:16px 0 12px">${tabs.map(([t], i) => `<button type="button" data-t="${i}" style="flex:1;padding:12px;font-weight:700">${t}</button>`).join('')}</div><p style="white-space:pre-line;line-height:1.7"></p>`;
    const open = i => {
        panel.querySelectorAll('button').forEach((b, n) => { b.style.boxShadow = n === i ? '0 2px 0 #c43d66' : 'none'; });
        panel.querySelector('p').textContent = tabs[i][1] || 'Belum diisi.';
    };
    panel.onclick = e => { if (e.target.dataset.t) open(+e.target.dataset.t); };
    $('#detail-desc').after(panel);
    $('#detail-desc').hidden = true;
    open(0);
    // Akordeon lama berisi teks contoh, diganti tab di atas
    document.querySelectorAll('.accordion-item').forEach(a => { if (/Formula|Pemakaian/.test(a.textContent)) a.hidden = true; });
};