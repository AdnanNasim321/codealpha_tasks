(function () {
  const { escapeHtml, formatMoney, showToast, apiRequest, addToCart, initPage } = window.ShopEase;

  let currentProduct = null;
  let quantity = 1;

  function renderDetails(product, related) {
    document.title = `${product.name} — ShopEase`;

    const breadcrumb = document.getElementById('breadcrumb');
    breadcrumb.innerHTML = `
      <a href="/">Home</a>
      <span>/</span>
      <a href="/products.html?category=${encodeURIComponent(product.category)}">${escapeHtml(product.category)}</a>
      <span>/</span>
      <span style="color: var(--text); font-weight: 600;">${escapeHtml(product.name)}</span>
    `;

    const outOfStock = product.stock <= 0;
    const root = document.getElementById('product-detail-root');
    root.innerHTML = `
      <div class="detail-card">
        <div class="detail-image">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />
        </div>
        <div>
          <div class="product-meta">
            <span>${escapeHtml(product.category)}</span>
            <span class="rating">&#9733; ${Number(product.rating).toFixed(1)} / 5.0</span>
          </div>
          <h1 style="margin: 8px 0 12px; font-size: 1.9rem; line-height: 1.2;">${escapeHtml(product.name)}</h1>
          <span class="stock-badge ${outOfStock ? 'stock-out' : 'stock-in'}">
            ${outOfStock ? 'Out of stock' : `In Stock (${product.stock} available)`}
          </span>
          <div style="font-size: 1.8rem; font-weight: 800; margin: 16px 0;">
            ${formatMoney(product.price)}
          </div>
          <p style="color: var(--text-muted); margin-bottom: 24px;">
            ${escapeHtml(product.description)}
          </p>

          <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
            <div class="qty-stepper" aria-label="Select quantity">
              <button id="qty-dec-btn" type="button" ${outOfStock ? 'disabled' : ''}>-</button>
              <span id="qty-display">${quantity}</span>
              <button id="qty-inc-btn" type="button" ${outOfStock ? 'disabled' : ''}>+</button>
            </div>
            <button id="add-to-cart-btn" class="btn btn-primary btn-lg" type="button" ${outOfStock ? 'disabled' : ''}>
              ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <a href="/cart.html" class="btn btn-secondary btn-lg">Go to Cart</a>
          </div>
        </div>
      </div>
    `;

    const qtyDisplay = document.getElementById('qty-display');
    document.getElementById('qty-dec-btn').addEventListener('click', () => {
      if (quantity > 1) {
        quantity -= 1;
        qtyDisplay.textContent = String(quantity);
      }
    });

    document.getElementById('qty-inc-btn').addEventListener('click', () => {
      if (quantity < product.stock) {
        quantity += 1;
        qtyDisplay.textContent = String(quantity);
      } else {
        showToast(`Maximum available stock is ${product.stock}`, true);
      }
    });

    document.getElementById('add-to-cart-btn').addEventListener('click', () => {
      try {
        addToCart(currentProduct, quantity);
        showToast(`Added ${quantity} × "${currentProduct.name}" to cart`);
      } catch (err) {
        showToast(err.message, true);
      }
    });

    if (related && related.length > 0) {
      const relatedSection = document.getElementById('related-section');
      const relatedGrid = document.getElementById('related-grid');
      relatedSection.style.display = 'block';

      relatedGrid.innerHTML = related
        .map(
          (item) => `
            <article class="product-card">
              <a class="product-thumb" href="/product-details.html?id=${encodeURIComponent(item._id)}">
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
              </a>
              <div class="product-body">
                <div class="product-meta">
                  <span>${escapeHtml(item.category)}</span>
                  <span class="rating">&#9733; ${Number(item.rating).toFixed(1)}</span>
                </div>
                <h3 class="product-title">
                  <a href="/product-details.html?id=${encodeURIComponent(item._id)}">${escapeHtml(item.name)}</a>
                </h3>
                <div class="product-price-row">
                  <span class="price">${formatMoney(item.price)}</span>
                  <a class="btn btn-secondary btn-sm" href="/product-details.html?id=${encodeURIComponent(item._id)}">View Details</a>
                </div>
              </div>
            </article>
          `
        )
        .join('');
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initPage('/products.html');

    const root = document.getElementById('product-detail-root');
    const id = new URLSearchParams(window.location.search).get('id');

    if (!id) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>No product selected</h2>
          <a class="btn btn-primary" href="/products.html">Browse Products</a>
        </div>
      `;
      return;
    }

    try {
      const data = await apiRequest(`/api/products/${encodeURIComponent(id)}`);
      currentProduct = data.product;
      renderDetails(data.product, data.related);
    } catch (err) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>Unable to load product</h2>
          <p>${escapeHtml(err.message)}</p>
          <a class="btn btn-primary" href="/products.html">Back to Catalog</a>
        </div>
      `;
    }
  });
})();
