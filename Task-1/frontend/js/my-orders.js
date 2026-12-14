(function () {
  const { escapeHtml, formatMoney, getToken, apiRequest, initPage } = window.ShopEase;

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function renderOrders(orders) {
    const root = document.getElementById('orders-root');

    if (!orders || orders.length === 0) {
      root.innerHTML = `
        <div class="empty-state">
          <h2>No orders yet</h2>
          <p>You haven't placed any orders yet. Start exploring our catalog!</p>
          <a href="/products.html" class="btn btn-primary">Shop Products</a>
        </div>
      `;
      return;
    }

    root.innerHTML = orders
      .map(
        (order) => `
          <article class="order-card">
            <div class="order-header">
              <div>
                <div style="font-size: 0.8rem; color: var(--text-subtle);">Order ID</div>
                <strong>${escapeHtml(order.orderId)}</strong>
              </div>
              <div>
                <div style="font-size: 0.8rem; color: var(--text-subtle);">Date</div>
                <span>${escapeHtml(formatDate(order.createdAt))}</span>
              </div>
              <div>
                <div style="font-size: 0.8rem; color: var(--text-subtle);">Total</div>
                <strong>${formatMoney(order.totalAmount)}</strong>
              </div>
              <div>
                <div style="font-size: 0.8rem; color: var(--text-subtle);">Payment</div>
                <span>${escapeHtml(order.paymentMethod)}</span>
              </div>
              <div>
                <span class="status-pill status-${escapeHtml(order.orderStatus.toLowerCase())}">
                  ${escapeHtml(order.orderStatus)}
                </span>
              </div>
            </div>

            <div style="display: grid; gap: 10px; margin-bottom: 14px;">
              ${order.products
                .map(
                  (item) => `
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                      <div style="display: flex; align-items: center; gap: 12px;">
                        <img
                          src="${escapeHtml(item.image)}"
                          alt="${escapeHtml(item.name)}"
                          style="width: 48px; height: 38px; border-radius: 6px; object-fit: cover;"
                        />
                        <div>
                          <a href="/product-details.html?id=${encodeURIComponent(item.product)}" style="font-weight: 600;">
                            ${escapeHtml(item.name)}
                          </a>
                          <div style="font-size: 0.84rem; color: var(--text-subtle);">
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

            <div style="font-size: 0.86rem; color: var(--text-subtle); border-top: 1px solid var(--border); padding-top: 10px;">
              <strong>Deliver to:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.phone)}) &mdash;
              ${escapeHtml(order.shippingAddress)}
            </div>
          </article>
        `
      )
      .join('');
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initPage('/my-orders.html');

    const root = document.getElementById('orders-root');
    if (!getToken()) {
      window.location.href = '/login.html?next=/my-orders.html';
      return;
    }

    try {
      const data = await apiRequest('/api/orders/my-orders');
      renderOrders(data.orders);
    } catch (err) {
      root.innerHTML = `
        <div class="alert alert-error">
          Failed to load orders: ${escapeHtml(err.message)}
        </div>
      `;
    }
  });
})();
