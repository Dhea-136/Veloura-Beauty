/* ==========================================================================
   VELOURA BEAUTY - PRODUCT DETAIL & REVIEW LOGIC
   ========================================================================== */

const params = new URLSearchParams(window.location.search);
let currentProduct = null;
let currentQuantity = 1;

async function initProductPage() {
    let list;
    try {
        list = await loadProducts();
    } catch (e) {
        showToast('Detail produk gagal dimuat.');
        return;
    }

    const id = params.get('id');
    currentProduct = list.find(p => String(p.id) === String(id));

    if (!currentProduct) {
        document.querySelector('#product-detail-page').innerHTML = `
            <div style="text-align:center; padding:100px 20px;">
                <h2>Produk Tidak Ditemukan</h2>
                <a href="shop.html" class="primary-cta" style="margin-top:20px; display:inline-block;">Kembali Belanja</a>
            </div>`;
        return;
    }

    renderProductDetails(currentProduct, list);
}

function renderProductDetails(p, allProducts) {
    document.title = `${p.name} - Veloura Beauty`;

    const crumbCat = document.querySelector('#crumb-category');
    const crumbName = document.querySelector('#crumb-name');
    if (crumbCat) crumbCat.textContent = p.category;
    if (crumbName) crumbName.textContent = p.name;

    document.querySelector('#detail-image').src = p.image;
    document.querySelector('#detail-category').textContent = p.category;
    document.querySelector('#detail-title').textContent = p.name;
    document.querySelector('#detail-subtitle').textContent = p.subtitle;

    const actualPrice = p.discount ? salePrice(p) : p.price;
    document.querySelector('#detail-price').textContent = formatPrice(actualPrice);
    
    const oldPriceEl = document.querySelector('#detail-old-price');
    if (oldPriceEl) {
        oldPriceEl.textContent = p.discount ? formatPrice(p.price) : '';
    }

    document.querySelector('#detail-rating-text').textContent = `${p.rating.toFixed(1)} (${p.reviewCount} ulasan)`;
    document.querySelector('#detail-desc').textContent = p.desc;

    const benefitsEl = document.querySelector('#detail-benefits');
    if (benefitsEl) {
        benefitsEl.innerHTML = p.benefits.map(b => `<span class="benefit-chip"><svg viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-0.2em"><path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></svg> ${escapeHTML(b)}</span>`).join('');
    }

    // Wishlist Heart state
    const wishlistBtn = document.querySelector('#detail-wishlist-btn');
    if (wishlistBtn) {
        const paint = () => {
            const on = isWishlisted(p.id);
            wishlistBtn.classList.toggle('active', on);
            wishlistBtn.querySelector('span').textContent = on ? 'Ada di Favorit' : 'Tambah ke Favorit';
        };
        wishlistBtn.onclick = () => { toggleWishlist(p.id); paint(); };
        paint();
    }

    // Stok: tampilkan jumlahnya, lalu diperbarui otomatis oleh refreshStock() di common.js
    const stockEl = document.querySelector('#detail-stock');
    if (stockEl) {
        stockEl.dataset.stockId = p.id;
        paintStock(stockEl, p.stock);
    }

    // Quantity Picker
    const qtyValEl = document.querySelector('#detail-qty-val');
    document.querySelector('#qty-plus-btn').onclick = () => {
        if (currentQuantity >= currentProduct.stock) {
            showToast(`Stok hanya ${currentProduct.stock}.`);
            return;
        }
        currentQuantity++;
        if (qtyValEl) qtyValEl.textContent = currentQuantity;
    };
    document.querySelector('#qty-minus-btn').onclick = () => {
        if (currentQuantity > 1) {
            currentQuantity--;
            if (qtyValEl) qtyValEl.textContent = currentQuantity;
        }
    };

    // Add to Cart
    document.querySelector('#detail-add-cart-btn').onclick = () => {
        addToCart(p, currentQuantity);
    };

    // Related Products
    const related = allProducts
        .filter(item => item.id !== p.id)
        .sort((a, b) => (b.category === p.category) - (a.category === p.category))
        .slice(0, 4);

    const relatedGrid = document.querySelector('#related-products-grid');
    if (relatedGrid) {
        relatedGrid.innerHTML = related.map(item => productCardHTML(item)).join('');
    }
}

/** Kunci tombol saat stok habis dan batasi jumlah sesuai sisa stok. */
function applyDetailStock(stock) {
    if (currentProduct) currentProduct.stock = stock;
    currentQuantity = Math.max(1, Math.min(currentQuantity, stock));
    document.querySelector('#detail-qty-val').textContent = currentQuantity;
    ['#qty-minus-btn', '#qty-plus-btn', '#detail-add-cart-btn'].forEach(s => { document.querySelector(s).disabled = stock < 1; });
}

function toggleAccordion(btn) {
    const item = btn.closest('.accordion-item');
    if (item) {
        item.classList.toggle('active');
    }
}

function handleReviewSubmit(e) {
    e.preventDefault();
    const name = document.querySelector('#review-name').value.trim();
    const rating = document.querySelector('#review-rating-select').value;
    const comment = document.querySelector('#review-comment').value.trim();

    const starStr = '★'.repeat(rating) + '☆'.repeat(5 - rating);

    const listBox = document.querySelector('#reviews-list-box');
    if (listBox) {
        const newReview = document.createElement('div');
        newReview.className = 'review-card';
        newReview.innerHTML = `
            <div class="review-header">
                <span class="review-author">${name} <small style="color:var(--brand); font-weight:normal;">(Pembeli Terverifikasi)</small></span>
                <span class="review-rating">${starStr}</span>
            </div>
            <p style="font-size:14px; color:var(--text-secondary);">${comment}</p>
        `;
        listBox.prepend(newReview);
    }

    showToast('Terima kasih atas ulasanmu!');
    document.querySelector('#add-review-form').reset();
}

document.addEventListener('DOMContentLoaded', initProductPage);