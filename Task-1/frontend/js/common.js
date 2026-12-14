
(function (window) {
  'use strict';

  const API_BASE_URL = 'http://localhost:5001';

  const TOKEN_KEY = 'shopease_token';
  const USER_KEY = 'shopease_user';
  const CART_KEY = 'shopease_cart';

  // Utility functions
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(amount || 0));
  }

  function showToast(message, isError = false) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast${isError ? ' error' : ''}`;
    toast.textContent = message;

    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  // Authentication
  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setAuthSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearAuthSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  // Backend API request
  async function apiRequest(url, options = {}) {
    const headers = { ...(options.headers || {}) };

    if (options.body && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const token = getToken();

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const apiUrl = url.startsWith('http')
      ? url
      : `${API_BASE_URL}${url.startsWith('/') ? url : '/' + url}`;

    let response;

    try {
      response = await fetch(apiUrl, {
        ...options,
        headers
      });
    } catch (error) {
      throw new Error(
        'Unable to connect to the backend. Make sure the server is running on port 5001.'
      );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401 && token && !url.includes('/api/auth/login')) {
        clearAuthSession();
      }

      const error = new Error(
        data.message || `Request failed (${response.status})`
      );

      error.status = response.status;
      throw error;
    }

    return data;
  }

  // Cart management
  function getCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateCartBadge();
  }

  function clearCart() {
    localStorage.removeItem(CART_KEY);
    updateCartBadge();
  }

  function addToCart(product, quantity = 1) {
    const stock = Number(product.stock || 0);

    if (stock <= 0) {
      throw new Error(`"${product.name}" is currently out of stock.`);
    }

    const items = getCart();
    const productId = product._id;

    const existing = items.find(
      item => item.productId === productId
    );

    const currentQty = existing ? existing.quantity : 0;
    const targetQty = currentQty + quantity;

    if (targetQty > stock) {
      throw new Error(
        `Only ${stock} unit(s) of "${product.name}" available in stock.`
      );
    }

    if (existing) {
      existing.quantity = targetQty;
      existing.stock = stock;
      existing.price = product.price;
    } else {
      items.push({
        productId,
        name: product.name,
        price: product.price,
        image: product.image,
        category: product.category,
        stock,
        quantity
      });
    }

    saveCart(items);
    return items;
  }

  function updateCartQuantity(productId, nextQuantity) {
    let items = getCart();

    if (nextQuantity <= 0) {
      items = items.filter(item => item.productId !== productId);
      saveCart(items);
      return items;
    }

    const target = items.find(
      item => item.productId === productId
    );

    if (!target) return items;

    if (nextQuantity > target.stock) {
      throw new Error(
        `Cannot exceed available stock (${target.stock}) for "${target.name}".`
      );
    }

    target.quantity = nextQuantity;
    saveCart(items);

    return items;
  }

  function removeFromCart(productId) {
    const items = getCart().filter(
      item => item.productId !== productId
    );

    saveCart(items);
    return items;
  }

  function getCartTotals() {
    const items = getCart();

    let itemCount = 0;
    let subtotal = 0;

    for (const item of items) {
      itemCount += Number(item.quantity);
      subtotal += Number(item.price) * Number(item.quantity);
    }

    subtotal = Number(subtotal.toFixed(2));

    return {
      items,
      itemCount,
      subtotal,
      total: subtotal
    };
  }

  function updateCartBadge() {
    const badge = document.getElementById('nav-cart-count');

    if (!badge) return;

    const { itemCount } = getCartTotals();
    badge.textContent = String(itemCount);
  }

  // Navbar
  function renderNavbar(activePath) {
    const header = document.getElementById('site-header');

    if (!header) return;

    const user = getUser();

    header.innerHTML = `
      <div class="container nav-inner">
        <a class="brand" href="/">
          <span class="brand-mark">S</span>
          <span>ShopEase</span>
        </a>

        <button id="nav-toggle-btn" class="nav-toggle"
          type="button" aria-label="Toggle navigation">
          Menu
        </button>

        <nav id="main-nav-links" class="nav-links"
          aria-label="Main navigation">

          <a class="nav-link ${activePath === '/' ? 'active' : ''}"
            href="/">Home</a>

          <a class="nav-link ${activePath === '/products.html' ? 'active' : ''}"
            href="/products.html">Products</a>

          ${
            user
              ? `<a class="nav-link ${activePath === '/my-orders.html' ? 'active' : ''}"
                  href="/my-orders.html">My Orders</a>`
              : ''
          }

          <a class="cart-pill" href="/cart.html" aria-label="Shopping cart">
            <span>Cart</span>
            <span id="nav-cart-count" class="cart-badge">0</span>
          </a>

          ${
            user
              ? `
                <div class="user-menu">
                  <span class="user-chip">Hi, ${escapeHtml(user.name)}</span>
                  <button id="logout-btn" class="btn btn-secondary btn-sm"
                    type="button">Logout</button>
                </div>
              `
              : `
                <a class="nav-link ${activePath === '/login.html' ? 'active' : ''}"
                  href="/login.html">Login</a>

                <a class="btn btn-primary btn-sm"
                  href="/register.html">Register</a>
              `
          }
        </nav>
      </div>
    `;

    const toggleBtn = document.getElementById('nav-toggle-btn');
    const navLinks = document.getElementById('main-nav-links');

    if (toggleBtn && navLinks) {
      toggleBtn.addEventListener('click', () => {
        navLinks.classList.toggle('open');
      });
    }

    const logoutBtn = document.getElementById('logout-btn');

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        clearAuthSession();
        showToast('Logged out successfully.');
        window.location.href = '/';
      });
    }

    updateCartBadge();
  }

  // Footer
  function renderFooter() {
    const footer = document.getElementById('site-footer');

    if (!footer) return;

    footer.innerHTML = `
      <div class="container footer-inner">
        <span>&copy; ${new Date().getFullYear()} ShopEase. All rights reserved.</span>
        <span>Cash on Delivery &bull; Powered by Express.js &amp; MongoDB</span>
      </div>
    `;
  }

  function initPage(activePath) {
    renderNavbar(activePath);
    renderFooter();
  }

  // Expose functions to other frontend scripts
  window.ShopEase = {
    escapeHtml,
    formatMoney,
    showToast,
    getToken,
    getUser,
    setAuthSession,
    clearAuthSession,
    apiRequest,
    getCart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    getCartTotals,
    updateCartBadge,
    initPage
  };

})(window);
