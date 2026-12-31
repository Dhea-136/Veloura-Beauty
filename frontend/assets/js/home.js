/* ==========================================================================
   VELOURA BEAUTY - HOMEPAGE LOGIC
   ========================================================================== */

const newArrivalsGrid = document.querySelector('#new-arrivals-grid');
const bestSellersGrid = document.querySelector('#best-sellers-grid');
const saleGrid = document.querySelector('#sale-grid');
const homeGrids = [newArrivalsGrid, bestSellersGrid, saleGrid];

function renderSkeletonLoading(container) {
    if (!container) return;
    container.innerHTML = Array(4).fill(0).map(() => `
        <div class="product-card" style="opacity:0.6; pointer-events:none;">
            <div class="product-card-top" style="background:#f0e6e8; animation: pulse 1.5s infinite ease-in-out;"></div>
            <div class="product-card-body">
                <div style="height:12px; width:40%; background:#e8dadc; margin-bottom:10px; border-radius:4px;"></div>
                <div style="height:18px; width:80%; background:#e8dadc; margin-bottom:10px; border-radius:4px;"></div>
                <div style="height:14px; width:60%; background:#f0e6e8; margin-top:auto; border-radius:4px;"></div>
            </div>
        </div>
    `).join('');
}

function renderErrorState(container, error, retryFn) {
    if (!container) return;
    container.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:40px 20px;">
            <div style="font-size:32px; margin-bottom:10px;"><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 3l10 18H2zM12 10v5M12 18v.1"/></svg></div>
            <h3 style="font-family:var(--font-serif); font-size:20px;">Produk gagal dimuat</h3>
            <p style="color:#777; font-size:14px; margin:6px 0 16px;">${error.message}</p>
            <button type="button" class="primary-cta" style="padding:10px 24px; font-size:13px;" onclick="${retryFn.name}()">Coba Lagi</button>
        </div>`;
}

/**
 * Memilih produk untuk tiga bagian beranda dari daftar produk API.
 *  - New Arrivals : 4 produk terbaru (API mengurutkan id terbaru lebih dulu)
 *  - Best Sellers : 4 produk dengan rating tertinggi, diutamakan yang belum tampil di New Arrivals
 *  - Sale         : semua produk yang punya diskon, diskon terbesar lebih dulu (tidak bergantung bagian lain,
 *                   jadi bagian ini tidak kosong hanya karena produknya sedikit)
 */
function pickSections(list) {
    const newArrivals = list.slice(0, 4);
    const shown = new Set(newArrivals.map(p => p.id));

    const byRating = [...list].sort((a, b) => b.rating - a.rating);
    const bestSellers = [
        ...byRating.filter(p => !shown.has(p.id)),
        ...byRating.filter(p => shown.has(p.id)),      // pelengkap bila produk sedikit
    ].slice(0, 4);

    const sale = list
        .filter(p => p.discount > 0)
        .sort((a, b) => b.discount - a.discount)
        .slice(0, 4);

    return { newArrivals, bestSellers, sale };
}

function fillGrid(grid, items, emptyText) {
    if (!grid) return;
    grid.innerHTML = items.length
        ? items.map(p => productCardHTML(p)).join('')
        : `<p style="grid-column:1/-1; text-align:center; padding:36px 0; color:var(--text-light);">${emptyText}</p>`;
}

async function loadHome() {
    homeGrids.forEach(renderSkeletonLoading);

    try {
        const list = await loadProducts();
        const { newArrivals, bestSellers, sale } = pickSections(list);

        fillGrid(newArrivalsGrid, newArrivals, 'Belum ada produk.');
        fillGrid(bestSellersGrid, bestSellers, 'Belum ada produk.');
        fillGrid(saleGrid, sale, 'Belum ada produk yang sedang diskon.');

    } catch (error) {
        homeGrids.forEach(grid => renderErrorState(grid, error, loadHome));
    }
}

document.addEventListener('DOMContentLoaded', loadHome);