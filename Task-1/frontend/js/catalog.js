
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', async function () {

    // Check common.js initialization
    if (!window.ShopEase) {
      console.error('ShopEase is undefined. Check common.js loading.');
      return;
    }

    const {
      escapeHtml,
      formatMoney,
      showToast,
      apiRequest,
      addToCart,
      initPage
    } = window.ShopEase;

    const state = {
      category: 'All',
      search: '',
      sort: 'newest',
      products: [],
      categories: []
    };

    let searchTimeout = null;

    const grid = document.getElementById('product-grid');

    function renderCategoryPills() {
      const container = document.getElementById('category-pills');
      if (!container) return;

      const allCats = ['All', ...state.categories];

      container.innerHTML = allCats.map(cat => `
        <button
          type="button"
          class="pill-btn ${state.category === cat ? 'active' : ''}"
          data-category="${escapeHtml(cat)}">
          ${escapeHtml(cat)}
        </button>
      `).join('');

      container.querySelectorAll('.pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          state.category = btn.getAttribute('data-category');
          syncCategoryShortcuts();
          renderCategoryPills();
          fetchProducts();
        });
      });
    }

    function syncCategoryShortcuts() {
      document.querySelectorAll('#category-shortcuts .category-tile')
        .forEach(tile => {
          tile.classList.toggle(
            'active',
            tile.getAttribute('data-category') === state.category
          );
        });
    }

    function renderProducts() {
      const status = document.getElementById('catalog-status');

      if (status) {
        status.textContent = `Showing ${state.products.length} products`;
      }

      if (!grid) return;

      if (state.products.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <h3>No products found</h3>
            <p>Try another search or category.</p>
            <button id="clear-filters-btn"
              class="btn btn-secondary" type="button">
              Reset Filters
            </button>
          </div>
        `;

        document.getElementById('clear-filters-btn')
          .addEventListener('click', () => {
            state.category = 'All';
            state.search = '';
            state.sort = 'newest';

            const search = document.getElementById('search-input');
            const sort = document.getElementById('sort-select');

            if (search) search.value = '';
            if (sort) sort.value = 'newest';

            syncCategoryShortcuts();
            renderCategoryPills();
            fetchProducts();
          });

        return;
      }

      grid.innerHTML = state.products.map(product => {
        const outOfStock = Number(product.stock) <= 0;
        const detailsHref =
          `/product-details.html?id=${encodeURIComponent(product._id)}`;

        return `
          <article class="product-card">
            <a class="product-thumb" href="${detailsHref}">
              <img
                src="${escapeHtml(product.image)}"
                alt="${escapeHtml(product.name)}"
                loading="lazy">
            </a>

            <div class="product-body">
              <div class="product-meta">
                <span>${escapeHtml(product.category)}</span>
                <span class="rating">
                  &#9733; ${Number(product.rating || 0).toFixed(1)}
                </span>
              </div>

              <h3 class="product-title">
                <a href="${detailsHref}">
                  ${escapeHtml(product.name)}
                </a>
              </h3>

              <p class="product-desc">
                ${escapeHtml(product.description)}
              </p>

              <div class="product-price-row">
                <span class="price">${formatMoney(product.price)}</span>
                <span>
                  ${outOfStock ? 'Out of stock' : `${product.stock} in stock`}
                </span>
              </div>

              <div class="product-actions">
                <a class="btn btn-secondary btn-sm"
                  href="${detailsHref}">View Details</a>

                <button
                  type="button"
                  class="btn btn-primary btn-sm add-cart-btn"
                  data-id="${escapeHtml(product._id)}"
                  ${outOfStock ? 'disabled' : ''}>
                  ${outOfStock ? 'Sold Out' : 'Add to Cart'}
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');

      grid.querySelectorAll('.add-cart-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const product = state.products.find(
            p => p._id === btn.dataset.id
          );

          if (!product) return;

          try {
            addToCart(product, 1);
            showToast(`Added "${product.name}" to cart`);
          } catch (error) {
            showToast(error.message, true);
          }
        });
      });
    }

    async function fetchProducts() {
      if (!grid) return;

      grid.innerHTML = `
        <div class="loading-state" style="grid-column: 1 / -1;">
          Loading products...
        </div>
      `;

      const params = new URLSearchParams();

      if (state.category !== 'All') {
        params.set('category', state.category);
      }

      if (state.search) {
        params.set('search', state.search);
      }

      if (state.sort) {
        params.set('sort', state.sort);
      }

      try {
        const data = await apiRequest(
          `/api/products?${params.toString()}`
        );

        state.products = Array.isArray(data.products)
          ? data.products
          : [];

        if (state.categories.length === 0) {
          state.categories = Array.isArray(data.categories)
            ? data.categories
            : [];

          renderCategoryPills();
        }

        renderProducts();

      } catch (error) {
        console.error('Product loading error:', error);

        grid.innerHTML = `
          <div class="alert alert-error"
            style="grid-column: 1 / -1;">
            Failed to load products: ${escapeHtml(error.message)}
          </div>
        `;
      }
    }

    // Initialize page
    const isProductsPage =
      window.location.pathname.endsWith('products.html');

    initPage(isProductsPage ? '/products.html' : '/');

    const urlParams = new URLSearchParams(window.location.search);
    const initialCategory = urlParams.get('category');

    if (initialCategory) {
      state.category = initialCategory;
    }

    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');

    if (searchInput) {
      searchInput.addEventListener('input', event => {
        state.search = event.target.value.trim();

        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(fetchProducts, 300);
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', event => {
        state.sort = event.target.value;
        fetchProducts();
      });
    }

    document.querySelectorAll(
      '#category-shortcuts .category-tile'
    ).forEach(tile => {
      tile.addEventListener('click', () => {
        const chosen = tile.getAttribute('data-category');

        state.category =
          state.category === chosen ? 'All' : chosen;

        syncCategoryShortcuts();
        renderCategoryPills();
        fetchProducts();

        document.getElementById('catalog-section')
          ?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    await fetchProducts();

  });
})();
