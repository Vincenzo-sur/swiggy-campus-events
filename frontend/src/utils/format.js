export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildCustomizationKey(customizations = {}, dietaryNotes = '') {
  const sorted = Object.keys(customizations)
    .sort()
    .reduce((acc, key) => {
      const vals = [...(customizations[key] || [])].sort();
      if (vals.length > 0) acc[key] = vals;
      return acc;
    }, {});
  return JSON.stringify({ c: sorted, d: (dietaryNotes || '').trim() });
}

export function summarizeCustomizations(customizations = {}) {
  const parts = Object.entries(customizations)
    .filter(([, vals]) => vals && vals.length > 0)
    .map(([group, vals]) => `${group}: ${vals.join(', ')}`);
  return parts.join(' • ');
}

export const ORDER_STATUS_META = {
  PLACED: {
    label: 'Order Placed',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    description: 'Confirmed in stall queue. Waiting for kitchen to start.',
  },
  ACCEPTED: {
    label: 'Accepted',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500',
    description: 'Vendor accepted your order and queued it at the counter.',
  },
  PREPARING: {
    label: 'Preparing',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    dotClass: 'bg-orange-500',
    description: 'Kitchen is freshly preparing your food right now.',
  },
  READY: {
    label: 'Ready for Pickup',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
    description: 'Your food is hot and ready at the stall counter!',
  },
  COLLECTED: {
    label: 'Collected',
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    dotClass: 'bg-zinc-500',
    description: 'Order picked up. Enjoy your meal!',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    dotClass: 'bg-red-500',
    description: 'This order was cancelled.',
  },
};

export const RECENT_ORDERS_STORAGE_KEY = 'swiggyevents_recent_orders';

export function saveRecentOrderSummary(order) {
  try {
    const existing = getRecentOrders();
    const filtered = existing.filter((o) => o.id !== order.id);
    const updated = [
      {
        id: order.id,
        orderCode: order.orderCode,
        stallName: order.stallName,
        stallEmoji: order.stallEmoji,
        queueNumber: order.queueNumber,
        totalAmount: order.totalAmount,
        orderStatus: order.orderStatus,
        createdAt: order.createdAt,
      },
      ...filtered,
    ].slice(0, 15);
    localStorage.setItem(RECENT_ORDERS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore localStorage failures
  }
}

export function getRecentOrders() {
  try {
    const raw = localStorage.getItem(RECENT_ORDERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
