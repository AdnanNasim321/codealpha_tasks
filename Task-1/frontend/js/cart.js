(function () {
  const {
    escapeHtml,
    formatMoney,
    showToast,
    getCartTotals,
    updateCartQuantity,
    removeFromCart,
    initPage
  } = window.ShopEase;

  function renderCart() {
    const root = document.getElementById('cart-root');
    const { items, itemCount, subtotal, total } = getCartTotals();

    if (items.length === 0) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>Your shopping cart is empty</h2>
          <p>Add some products from our catalog before checking out.</p>
          <a class="btn btn-primary" href="/products.html">Browse Products</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="two-col-layout">
        <section class="card" aria-label="Cart items">
          ${items
            .map((item) => {
              const lineTotal = Number(item.price) * Number(item.quantity);
              return `
                <div class="cart-item">
                  <img class="cart-item-img" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
                  <div>
                    <div style="font-size: 0.78rem; color: var(--text-subtle); text-transform: uppercase; font-weight: 600;">
                      ${escapeHtml(item.category)}
                    </div>
                    <a href="/product-details.html?id=${encodeURIComponent(item.productId)}" style="font-weight: 700;">
                      ${escapeHtml(item.name)}
                    </a>
                    <div style="color: var(--text-muted); font-size: 0.9rem; margin-top: 4px;">
                      ${formatMoney(item.price)} each &bull; ${item.stock} available
                    </div>
                  </div>
                  <div class="cart-item-actions">
                    <div class="qty-stepper">
                      <button type="button" class="qty-dec" data-id="${escapeHtml(item.productId)}" data-qty="${item.quantity - 1}">-</button>
                      <span>${item.quantity}</span>
                      <button type="button" class="qty-inc" data-id="${escapeHtml(item.productId)}" data-qty="${item.quantity + 1}">+</button>
                    </div>
                    <div style="font-weight: 800;">${formatMoney(lineTotal)}</div>
                    <button type="button" class="btn btn-danger btn-sm remove-btn" data-id="${escapeHtml(item.productId)}">
                      Remove
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </section>

        <aside class="card" aria-label="Cart summary">
          <h2 style="margin-top: 0;">Order Summary</h2>
          <div class="summary-line">
            <span>Items (${itemCount})</span>
            <span>${formatMoney(subtotal)}</span>
          </div>
          <div class="summary-line">
            <span>Delivery</span>
            <span style="color: var(--success); font-weight: 600;">FREE</span>
          </div>
          <div class="summary-line">
            <span>Payment Method</span>
            <span>Cash on Delivery</span>
          </div>
          <div class="summary-total">
            <span>Total</span>
            <span>${formatMoney(total)}</span>
          </div>
          <a href="/checkout.html" class="btn btn-primary btn-lg btn-full" style="margin-top: 16px;">
            Proceed to Checkout
          </a>
        </aside>
      </div>
    `;

    root.querySelectorAll('.qty-dec, .qty-inc').forEach((btn) => {
      btn.addEventListener('click', () => {
        const productId = btn.getAttribute('data-id');
        const nextQty = Number(btn.getAttribute('data-qty'));
        try {
          updateCartQuantity(productId, nextQty);
          renderCart();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    root.querySelectorAll('.remove-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const productId = btn.getAttribute('data-id');
        removeFromCart(productId);
        showToast('Item removed from cart');
        renderCart();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPage('/cart.html');
    renderCart();
  });
})();
