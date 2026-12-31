document.addEventListener('DOMContentLoaded', () => {
    if (!getToken()) return location.replace('login.html');
    const $ = s => document.querySelector(s);
    const items = getCartItems();
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    const method = () => $('[name=m]:checked').value;
    let id = new URLSearchParams(location.search).get('order');

    async function info() {
        let text = `Belanja: ${formatPrice(subtotal)}`;
        if (method() === 'delivery') {
            const { data } = await apiFetch('/address?subtotal=' + subtotal);
            if (!data.address || data.lat === null) return location.assign('alamat.html?checkout');
            text += data.shipping
                ? ` | Ongkir (${data.shipping.km} km): ${formatPrice(data.shipping.fee)} | Ke: ${data.address}`
                : ' | Lokasi toko belum diatur admin.';
        }
        $('#info').textContent = text + ' (diskon dipotong saat pesanan dibuat)';
    }

    async function showQr() {
        $('#form').hidden = true;
        await renderQris($('#qr'), id);
    }

    const run = fn => fn().catch(e => showToast(e.errors?.items?.[0] || e.message));

    $('#order').onclick = () => run(async () => {
        if (!items.length) return showToast('Keranjang masih kosong.');
        $('#order').disabled = true;
        try {
            const res = await apiFetch('/orders', { method: 'POST', body: {
                items: items.map(i => ({ id: i.productId || i.id, variant: i.variant, qty: i.qty })), promo_code: $('#promo').value, delivery_method: method()
            } });
            id = res.data.id;
            saveCartItems([]);
            history.replaceState(null, '', '?order=' + id);
            await showQr();
        } finally { $('#order').disabled = false; }
    });

    document.querySelectorAll('[name=m]').forEach(r => r.onchange = () => run(info));
    run(id ? showQr : info);
});