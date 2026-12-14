(function () {
  const {
    escapeHtml,
    formatMoney,
    showToast,
    getToken,
    getUser,
    apiRequest,
    getCartTotals,
    clearCart,
    initPage
  } = window.ShopEase;

  function renderCheckout(user) {
    const root = document.getElementById('checkout-root');
    const { items, itemCount, total } = getCartTotals();

    if (items.length === 0) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>Your cart is empty</h2>
          <p>Add items to your cart before proceeding to checkout.</p>
          <a class="btn btn-primary" href="/products.html">Browse Products</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="two-col-layout">
        <section class="card">
          <h2 style="margin-top: 0;">Delivery Details</h2>
          <div id="checkout-error" class="alert alert-error" style="display: none;"></div>
          <form id="checkout-form" novalidate>
            <div class="form-group">
              <label for="cust-name">Full Name</label>
              <input id="cust-name" class="input" type="text" required value="${escapeHtml(user?.name || '')}" />
            </div>
            <div class="form-group">
              <label for="cust-phone">Phone Number</label>
              <input id="cust-phone" class="input" type="tel" required placeholder="+1 555 234 5678" />
            </div>
            <div class="form-group">
              <label for="cust-address">Full Delivery Address</label>
              <textarea
                id="cust-address"
                class="textarea"
                rows="3"
                required
                placeholder="Street, Apartment/Suite, City, State, Postal Code"
              ></textarea>
            </div>
            <div class="alert alert-info">
              <strong>Payment Method:</strong> Cash on Delivery (COD) &mdash; Pay in cash when your order arrives.
            </div>
            <button id="place-order-btn" type="submit" class="btn btn-primary btn-lg btn-full">
              Place Order (${formatMoney(total)})
            </button>
          </form>
        </section>

        <aside class="card">
          <h2 style="margin-top: 0;">Order Summary (${itemCount} items)</h2>
          <div style="display: grid; gap: 12px; margin-bottom: 16px;">
            ${items
              .map(
                (item) => `
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <img
                        src="${escapeHtml(item.image)}"
                        alt="${escapeHtml(item.name)}"
                        style="width: 48px; height: 38px; border-radius: 6px; object-fit: cover;"
                      />
                      <div>
                        <div style="font-weight: 600; font-size: 0.92rem;">${escapeHtml(item.name)}</div>
                        <div style="font-size: 0.82rem; color: var(--text-subtle);">
                          Qty: ${item.quantity} &times; ${formatMoney(item.price)}
                        </div>
                      </div>
                    </div>
                    <strong>${formatMoney(item.price * item.quantity)}</strong>
                  </div>
                `
              )
              .join('')}
          </div>
          <div class="summary-line"><span>Shipping</span><span style="color: var(--success); font-weight: 600;">FREE</span></div>
          <div class="summary-line"><span>Payment</span><span>Cash on Delivery</span></div>
          <div class="summary-total"><span>Total Payable</span><span>${formatMoney(total)}</span></div>
        </aside>
      </div>
    `;

    const form = document.getElementById('checkout-form');
    const errorBox = document.getElementById('checkout-error');
    const submitBtn = document.getElementById('place-order-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.style.display = 'none';

      const customerName = document.getElementById('cust-name').value.trim();
      const phone = document.getElementById('cust-phone').value.trim();
      const shippingAddress = document.getElementById('cust-address').value.trim();

      if (customerName.length < 2) {
        errorBox.textContent = 'Please enter your full name.';
        errorBox.style.display = 'block';
        return;
      }
      if (!/^[+\d\s()-]{7,20}$/.test(phone)) {
        errorBox.textContent = 'Please enter a valid phone number.';
        errorBox.style.display = 'block';
        return;
      }
      if (shippingAddress.length < 8) {
        errorBox.textContent = 'Please enter a complete delivery address.';
        errorBox.style.display = 'block';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Placing Order...';

      try {
        const payload = {
          customerName,
          phone,
          shippingAddress,
          products: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity
          }))
        };

        const { order } = await apiRequest('/api/orders', {
          method: 'POST',
          body: JSON.stringify(payload)
        });

        clearCart();
        showToast('Order placed successfully!');
        window.location.href = `/order-success.html?orderId=${encodeURIComponent(order.orderId)}`;
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.style.display = 'block';
        submitBtn.disabled = false;
        submitBtn.textContent = `Place Order (${formatMoney(total)})`;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initPage('/checkout.html');

    if (!getToken()) {
      window.location.href = '/login.html?next=/checkout.html';
      return;
    }

    try {
      const data = await apiRequest('/api/auth/me');
      renderCheckout(data.user || getUser());
    } catch {
      window.location.href = '/login.html?next=/checkout.html';
    }
  });
})();
