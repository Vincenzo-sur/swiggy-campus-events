import { useEffect, useState } from 'react';
import { ArrowRight, Search, Ticket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatTime, getRecentOrders, saveRecentOrderSummary } from '../utils/format';

export function OrderHistoryPage() {
  const navigate = useNavigate();
  const [recentOrders, setRecentOrders] = useState(getRecentOrders);
  const [orderCode, setOrderCode] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let active = true;
    const initial = getRecentOrders();
    if (initial.length === 0) return;

    Promise.allSettled(initial.map((o) => api.getOrder(o.id))).then((results) => {
      if (!active) return;
      const refreshed = initial.map((cached, idx) => {
        const res = results[idx];
        if (res.status === 'fulfilled' && res.value) {
          saveRecentOrderSummary(res.value);
          return {
            ...cached,
            orderStatus: res.value.orderStatus,
            queueNumber: res.value.queueNumber,
            totalAmount: res.value.totalAmount,
          };
        }
        return cached;
      });
      setRecentOrders(refreshed);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!orderCode.trim()) return;
    setLookupError('');
    setSearching(true);
    try {
      const order = await api.getOrderByCode(orderCode.trim());
      navigate(`/orders/${order.id}`);
    } catch (err) {
      setLookupError(err.message || 'Order code not found');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs">
        <h1 className="text-xl font-extrabold text-zinc-900">My Orders &amp; Live Lookup</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Track recent guest orders placed from this device or look up any order by its code.
        </p>

        <form onSubmit={handleLookup} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              placeholder="Enter order code (e.g., FC-9X2K7P)"
              className="w-full rounded-xl border border-zinc-200 py-2.5 pr-4 pl-10 font-mono text-sm uppercase outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {searching ? 'Finding...' : 'Track Order'}
          </button>
        </form>

        {lookupError && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
            {lookupError}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Recent Orders on This Device</h2>

        {recentOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-10 text-center">
            <Ticket className="mx-auto h-8 w-8 text-zinc-300" />
            <p className="mt-3 text-sm font-semibold text-zinc-600">No recent orders yet</p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white"
            >
              Browse Stalls
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((order) => (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#ECE4D9] bg-white p-4 shadow-xs transition hover:border-orange-300"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-2xl">
                    {order.stallEmoji || '🍽️'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-zinc-900">{order.stallName}</span>
                      <span className="font-mono text-xs font-bold text-orange-600">
                        #{order.queueNumber}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      <span className="font-mono">{order.orderCode}</span> •{' '}
                      {formatTime(order.createdAt)} • {formatCurrency(order.totalAmount)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <StatusBadge status={order.orderStatus} />
                  <ArrowRight className="h-4 w-4 text-zinc-400" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
