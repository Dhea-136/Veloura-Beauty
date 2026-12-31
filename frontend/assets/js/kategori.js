/* Kartu "Belanja per Kategori" mengikuti data admin */
document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.querySelector('.category-grid');
    const bawaan = { Skincare: 'images/skincare.jpg', Makeup: 'images/makeup.jpg', Haircare: 'images/haircare.jpg', Bodycare: 'images/bodycare.jpg' };
    try {
        const { data } = await apiFetch('/categories', { auth: false });
        if (!grid || !data.length) return;
        grid.innerHTML = data.map(c => `
            <a href="shop.html?category=${encodeURIComponent(c.name)}" class="category-card">
                <div class="category-img-wrapper">
                    <img src="${escapeHTML(c.image_url || bawaan[c.name] || 'images/favicon.png')}" alt="Kategori ${escapeHTML(c.name)}">
                </div>
                <h3>${escapeHTML(c.name)}</h3>
                <span>${escapeHTML(c.description || '')}</span>
            </a>`).join('');
    } catch (e) { /* gagal memuat: kartu bawaan tetap tampil */ }
});