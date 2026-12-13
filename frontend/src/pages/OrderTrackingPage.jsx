import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BellRing,
  Clock,
  MapPin,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { AnimatedQrTicket } from '../components/AnimatedQrTicket';
import { OrderStatusStepper } from '../components/OrderStatusStepper';
import { StatusBadge } from '../components/StatusBadge';
import { ORDER_STATUS_META, formatCurrency, formatTime, saveRecentOrderSummary } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';

function playReadyChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880]; // D5 -> A5 gentle alert
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.36);
    });
  } catch {
    // ignore audio autoplay restrictions
  }
}

export function OrderTrackingPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const prevStatusRef = useRef(null);

  const fetchOrder = async () => {
    try {
      const data = await api.getOrder(orderId);
      if (
        soundEnabled &&
        prevStatusRef.current &&
        prevStatusRef.current !== 'READY' &&
        data.orderStatus === 'READY'
      ) {
        playReadyChime();
      }
      prevStatusRef.current = data.orderStatus;
      setOrder(data);
      saveRecentOrderSummary(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load order');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    prevStatusRef.current = null;
    setLoading(true);
    fetchOrder();
    const timer = setInterval(fetchOrder, 3000);
    return () => clearInterval(timer);
  }, [orderId]);

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-3xl bg-white lg:col-span-7" />
        <div className="h-96 animate-pulse rounded-3xl bg-white lg:col-span-5" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-600">
          <ArrowLeft className="h-4 w-4" />
          Back to Food Court
        </Link>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-medium text-red-700">
          {error || 'Order not found'}
        </div>
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.orderStatus] || {};
  const isReady = order.orderStatus === 'READY';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Food Court
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              soundEnabled
                ? 'border-orange-200 bg-orange-50 text-[#E56800]'
                : 'border-zinc-200 bg-white text-zinc-500'
            }`}
            title="Play chime when order becomes ready"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundEnabled ? 'Ready Chime On' : 'Muted'}
          </button>

          <button
            type="button"
            onClick={fetchOrder}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <AnimatePresence>
        {order.orderStatus === 'CANCELLED' && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-900 shadow-xs"
          >
            <div className="text-sm font-extrabold">Order #{order.queueNumber} Cancelled</div>
            <div className="mt-0.5 text-xs text-red-800">
              {order.rejectionReason || 'This order was cancelled by the stall counter.'}{' '}
              {order.paymentStatus === 'REFUNDED' ? '• Payment refunded.' : ''}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isReady && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SPRING_SNAPPY}
            className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 text-emerald-900 shadow-xs"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tabular-nums">
                Your order #{order.queueNumber} is READY!
              </div>
              <div className="text-xs text-emerald-800">
                Head to {order.stallName} ({order.stallLocation}) and show your QR ticket.
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side-by-side layout on desktop so status & QR ticket sit together above the fold */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="overflow-hidden rounded-3xl border border-[#ECE4D9] bg-white shadow-xs">
            <div className="flex flex-col justify-between gap-5 border-b border-zinc-100 bg-gradient-to-r from-white to-orange-50/60 p-6 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold tracking-wider text-zinc-500">
                    {order.orderCode}
                  </span>
                  <StatusBadge status={order.orderStatus} />
                </div>
                <h1 className="flex items-center gap-2 text-2xl font-extrabold text-zinc-900">
                  <span>{order.stallEmoji}</span>
                  <span>{order.stallName}</span>
                </h1>
                <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 tabular-nums">
                  <MapPin className="h-3.5 w-3.5" />
                  {order.stallLocation} • Placed at {formatTime(order.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-orange-200 bg-white px-5 py-3.5 shadow-xs tabular-nums">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Queue Token
                  </div>
                  <div className="font-mono text-3xl font-extrabold text-[#FC8019]">
                    #{order.queueNumber}
                  </div>
                </div>
                <div className="h-10 w-px bg-zinc-100" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Est. Wait
                  </div>
                  <div className="flex items-center gap-1 text-base font-extrabold text-zinc-900">
                    <Clock className="h-4 w-4 text-[#FC8019]" />
                    {order.orderStatus === 'READY' || order.orderStatus === 'COLLECTED'
                      ? '0 min'
                      : `${order.estimatedWaitMinutes} min`}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <p className="mb-4 text-sm font-medium text-zinc-600">{meta.description}</p>
                <OrderStatusStepper order={order} />
              </div>

              <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 px-4 py-3 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700">
                  <Sparkles className="h-3.5 w-3.5 text-[#FC8019]" />
                  Coming in Phase 3:
                </span>{' '}
                Live pickup countdown timer and automatic smart reallocation protection if uncollected.
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="text-base font-extrabold text-zinc-900">Order Summary</h2>
              <span className="text-xs font-semibold text-zinc-500">
                Guest: {order.customerName} ({order.customerPhone})
              </span>
            </div>

            <div className="divide-y divide-zinc-100">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div>
                    <div className="text-sm font-bold text-zinc-900">
                      {item.quantity} × {item.name}
                    </div>
                    {item.customizationsSummary && (
                      <div className="mt-0.5 text-xs text-zinc-500">{item.customizationsSummary}</div>
                    )}
                    {item.dietaryNotes && (
                      <div className="mt-0.5 text-xs font-medium text-amber-700">
                        Dietary: {item.dietaryNotes}
                      </div>
                    )}
                  </div>
                  <div className="text-sm font-bold text-zinc-900 tabular-nums">
                    {formatCurrency(item.lineTotal)}
                  </div>
                </div>
              ))}
            </div>

            {order.notes && (
              <div className="mt-2 rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600">
                <span className="font-bold">Kitchen Note:</span> {order.notes}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-4">
              <span
                className={`text-xs font-semibold ${
                  order.paymentStatus === 'COUNTER_DUE'
                    ? 'text-amber-700'
                    : order.paymentStatus === 'REFUNDED'
                    ? 'text-red-700'
                    : 'text-emerald-700'
                }`}
              >
                Payment: {order.paymentStatus === 'COUNTER_DUE' ? 'Pay at Counter on Pickup' : order.paymentStatus}
              </span>
              <div className="text-base font-extrabold text-zinc-900 tabular-nums">
                Total: {formatCurrency(order.totalAmount)}
              </div>
            </div>
          </section>
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <AnimatedQrTicket order={order} />
        </div>
      </div>
    </div>
  );
}
