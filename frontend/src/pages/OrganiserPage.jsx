import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatTime } from '../utils/format';
import { EASE_OUT_EXPO } from '../utils/motion';

export function OrganiserPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    try {
      const data = await api.getOrganiserOverview();
      setOverview(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load organiser telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    const timer = setInterval(loadOverview, 5000);
    return () => clearInterval(timer);
  }, []);

  const exportCsv = () => {
    if (!overview) return;
    const header = [
      'Stall',
      'Category',
      'Status',
      'ActiveQueue',
      'MaxCapacity',
      'EstWaitMin',
      'TotalOrders',
      'CompletedOrders',
      'CancelledOrders',
      'GMV_INR',
      'Bottleneck',
    ];
    const rows = overview.stallMetrics.map((s) => [
      `"${s.name}"`,
      `"${s.category}"`,
      s.status,
      s.activeQueueCount,
      s.maxCapacity,
      s.estimatedWaitMinutes,
      s.totalOrders,
      s.completedOrders,
      s.cancelledOrders,
      s.gmv,
      s.bottleneck ? 'YES' : 'NO',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swiggy-campus-events-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-3xl bg-white" />
        <div className="h-64 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
        className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
              Swiggy Campus Events • Organiser Command Center
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-zinc-900">
              Live Event Activity &amp; Bottleneck Monitor
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
              Real-time stall demand, fulfilment SLA tracking (≥90% pilot target), and performance export.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              disabled={!overview}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV Report
            </button>
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </motion.section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {overview && (
        <>
          {/* Top KPI strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-[#ECE4D9] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Event GMV</span>
                <IndianRupee className="h-4 w-4 text-[#FC8019]" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-zinc-900 tabular-nums">
                {formatCurrency(overview.totalGmv)}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 tabular-nums">
                {overview.totalOrders} total orders • {overview.upiPrepaySharePct}% UPI pre-pay
              </div>
            </div>

            <div className="rounded-3xl border border-[#ECE4D9] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Fulfilment Rate</span>
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-700 tabular-nums">
                {overview.fulfilmentRatePct}%
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 tabular-nums">
                Pilot target ≥90% ({overview.completedOrders} collected / {overview.cancelledOrders} rejected)
              </div>
            </div>

            <div className="rounded-3xl border border-[#ECE4D9] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Live Backlog</span>
                <Activity className="h-4 w-4 text-[#FC8019]" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-[#FC8019] tabular-nums">
                {overview.activeOrders + overview.readyOrders}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 tabular-nums">
                {overview.activeOrders} in kitchen • {overview.readyOrders} ready for QR pickup
              </div>
            </div>

            <div className="rounded-3xl border border-[#ECE4D9] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                <span>Avg Est. Wait</span>
                <Clock className="h-4 w-4 text-sky-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-zinc-900 tabular-nums">
                {overview.avgEstimatedWaitMinutes} min
              </div>
              <div className="mt-1 text-[11px] text-emerald-700 font-semibold">
                vs 19m campus dead-wait baseline
              </div>
            </div>
          </div>

          {/* Bottleneck Spotter */}
          <section className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`h-5 w-5 ${
                  overview.bottlenecks.length > 0 ? 'text-amber-600' : 'text-emerald-600'
                }`}
              />
              <h2 className="text-base font-extrabold text-zinc-900">
                Bottleneck Detection ({overview.bottlenecks.length})
              </h2>
            </div>

            {overview.bottlenecks.length === 0 ? (
              <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                All stalls are operating smoothly within healthy queue &amp; capacity thresholds.
              </div>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {overview.bottlenecks.map((alert) => (
                  <div
                    key={alert.stallId}
                    className={`rounded-2xl border p-4 ${
                      alert.severity === 'HIGH'
                        ? 'border-red-200 bg-red-50/70 text-red-900'
                        : 'border-amber-200 bg-amber-50/70 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span>
                        {alert.stallEmoji} {alert.stallName}
                      </span>
                      <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px]">
                        {alert.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-xs">{alert.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Stall-wise Demand & Capacity */}
          <section className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#FC8019]" />
                <h2 className="text-base font-extrabold text-zinc-900">
                  Stall-wise Demand &amp; Kitchen Capacity
                </h2>
              </div>
              <span className="text-xs text-zinc-400">Auto-refreshes every 5s</span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <th className="py-2.5 pr-4">Stall</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Queue / Capacity</th>
                    <th className="py-2.5 pr-4">Wait</th>
                    <th className="py-2.5 pr-4">Orders</th>
                    <th className="py-2.5 text-right">GMV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 tabular-nums">
                  {overview.stallMetrics.map((stall) => (
                    <tr key={stall.stallId} className="hover:bg-zinc-50/70">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5 font-bold text-zinc-900">
                          <span className="text-lg">{stall.emoji}</span>
                          <div>
                            <div>{stall.name}</div>
                            <div className="text-[11px] font-normal text-zinc-400">
                              {stall.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            stall.status === 'OPEN'
                              ? 'bg-emerald-50 text-emerald-700'
                              : stall.status === 'BUSY' || stall.status === 'PAUSED'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {stall.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className={`h-full rounded-full ${
                                stall.capacityPct >= 80
                                  ? 'bg-red-500'
                                  : stall.capacityPct >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${stall.capacityPct}%` }}
                            />
                          </div>
                          <span className="font-semibold text-zinc-700">
                            {stall.activeQueueCount}/{stall.maxCapacity}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-zinc-700">
                        ~{stall.estimatedWaitMinutes}m
                      </td>
                      <td className="py-3 pr-4 font-semibold text-zinc-700">
                        {stall.totalOrders}{' '}
                        <span className="text-zinc-400">({stall.completedOrders} done)</span>
                      </td>
                      <td className="py-3 text-right font-extrabold text-zinc-900">
                        {formatCurrency(stall.gmv)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Live Recent Orders Across Event */}
          <section className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-zinc-900">
              Recent Event Orders ({overview.recentOrders.length})
            </h2>

            {overview.recentOrders.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-500">
                No orders placed yet in this session.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-zinc-100">
                {overview.recentOrders.map((order) => (
                  <Link
                    key={order.id}
                    to={`/orders/${order.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 transition hover:bg-zinc-50/80"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{order.stallEmoji}</span>
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 tabular-nums">
                          <span className="font-mono text-[#FC8019]">#{order.queueNumber}</span>
                          <span>{order.stallName}</span>
                          <span className="font-mono text-zinc-400">{order.orderCode}</span>
                        </div>
                        <div className="text-[11px] text-zinc-500 tabular-nums">
                          {order.customerName} • {formatTime(order.createdAt)} •{' '}
                          {order.paymentMethod === 'COUNTER_FALLBACK'
                            ? 'Pay at Counter'
                            : 'UPI Pre-Pay'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-extrabold text-zinc-900 tabular-nums">
                        {formatCurrency(order.totalAmount)}
                      </span>
                      <StatusBadge status={order.orderStatus} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
