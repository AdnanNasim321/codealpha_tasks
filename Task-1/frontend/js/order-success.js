(function () {
  const { escapeHtml, formatMoney, getToken, apiRequest, initPage } = window.ShopEase;

  function renderOrderConfirmation(order) {
    const root = document.getElementById('order-success-root');
    root.innerHTML = `
      <div class="card" style="max-width: 720px; margin: 16px auto;">
        <div class="alert alert-success">
          <strong>Order Placed Successfully!</strong> Your order has been saved and will be delivered via Cash on Delivery.
        </div>

        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 14px; margin-bottom: 20px;">
          <div>
            <div style="font-size: 0.84rem; color: var(--text-subtle);">Unique Order ID</div>
            <div style="font-size: 1.35rem; font-weight: 800;">${escapeHtml(order.orderId)}</div>
          </div>
          <div>
            <div style="font-size: 0.84rem; color: var(--text-subtle);">Order Status</div>
            <span class="status-pill status-${escapeHtml(order.orderStatus.toLowerCase())}">
              ${escapeHtml(order.orderStatus)}
            </span>
          </div>
          <div>
            <div style="font-size: 0.84rem; color: var(--text-subtle);">Payment</div>
            <strong>${escapeHtml(order.paymentMethod)} (Cash on Delivery)</strong>
          </div>
        </div>

        <h3 style="margin-bottom: 10px;">Items Ordered</h3>
        <div style="border-top: 1px solid var(--border); padding-top: 12px; margin-bottom: 16px; display: grid; gap: 10px;">
          ${order.products
            .map(
              (item) => `
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                  <div style="display: flex; align-items: center; gap: 10px;">
                    <img
                      src="${escapeHtml(item.image)}"
                      alt="${escapeHtml(item.name)}"
                      style="width: 48px; height: 38px; border-radius: 6px; object-fit: cover;"
                    />
                    <span>${escapeHtml(item.name)} &times; ${item.quantity}</span>
                  </div>
                  <strong>${formatMoney(item.price * item.quantity)}</strong>
                </div>
              `
            )
            .join('')}
        </div>

        <div class="summary-total">
          <span>Total Amount (Payable on Delivery)</span>
          <span>${formatMoney(order.totalAmount)}</span>
        </div>

        <div style="margin-top: 16px; font-size: 0.9rem; color: var(--text-muted);">
          <div><strong>Recipient:</strong> ${escapeHtml(order.customerName)}</div>
          <div><strong>Phone:</strong> ${escapeHtml(order.phone)}</div>
          <div><strong>Delivery Address:</strong> ${escapeHtml(order.shippingAddress)}</div>
        </div>

        <div style="margin-top: 24px; display: flex; gap: 12px; flex-wrap: wrap;">
          <a href="/my-orders.html" class="btn btn-primary">View My Orders</a>
          <a href="/products.html" class="btn btn-secondary">Continue Shopping</a>
        </div>
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initPage('/order-success.html');
    const root = document.getElementById('order-success-root');
    const orderId = new URLSearchParams(window.location.search).get('orderId');

    if (!getToken()) {
      window.location.href = '/login.html';
      return;
    }

    if (!orderId) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>Order ID missing</h2>
          <a href="/my-orders.html" class="btn btn-primary">View My Orders</a>
        </div>
      `;
      return;
    }

    try {
      const { order } = await apiRequest(`/api/orders/${encodeURIComponent(orderId)}`);
      renderOrderConfirmation(order);
    } catch (err) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>Unable to load order</h2>
          <p>${escapeHtml(err.message)}</p>
          <a href="/my-orders.html" class="btn btn-primary">Go to My Orders</a>
        </div>
      `;
    }
  });
})();
