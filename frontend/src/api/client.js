const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const fieldMsg = data?.fieldErrors
      ? Object.values(data.fieldErrors).join(', ')
      : null;
    throw new Error(fieldMsg || data?.message || `Request failed (${response.status})`);
  }

  return data;
}

export const api = {
  getStalls: () => request('/stalls'),
  getStallMenu: (stallId) => request(`/stalls/${stallId}/menu`),
  placeOrder: (payload) =>
    request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getOrder: (orderId) => request(`/orders/${orderId}`),
  getOrderByCode: (orderCode) => request(`/orders/code/${encodeURIComponent(orderCode)}`),
  getVendorOrders: (stallId) => request(`/vendor/stalls/${stallId}/orders`),
  updateVendorOrderStatus: (orderId, status) =>
    request(`/vendor/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  rejectVendorOrder: (orderId, reason) =>
    request(`/vendor/orders/${orderId}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),
  inspectPickupQr: (stallId, qrInput) =>
    request(`/vendor/stalls/${stallId}/pickup/inspect`, {
      method: 'POST',
      body: JSON.stringify({ qrInput }),
    }),
  verifyPickupQr: (stallId, qrInput) =>
    request(`/vendor/stalls/${stallId}/pickup/verify`, {
      method: 'POST',
      body: JSON.stringify({ qrInput }),
    }),
  updateVendorStallStatus: (stallId, status) =>
    request(`/vendor/stalls/${stallId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  updateVendorStallCapacity: (stallId, maxCapacity) =>
    request(`/vendor/stalls/${stallId}/capacity`, {
      method: 'PATCH',
      body: JSON.stringify({ maxCapacity }),
    }),
  updateMenuItemAvailability: (itemId, available) =>
    request(`/vendor/menu-items/${itemId}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ available }),
    }),
  getOrganiserOverview: () => request('/organiser/overview'),
};
