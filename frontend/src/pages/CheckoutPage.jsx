import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, CreditCard, Minus, Plus, ShieldCheck, ShoppingBag, Smartphone, Store } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { VegBadge } from '../components/VegBadge';
import { useCart } from '../context/CartContext';
import { formatCurrency, saveRecentOrderSummary } from '../utils/format';

export function CheckoutPage() {
  const { cart, totals, updateQuantity, clearCart } = useCart();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI_PREPAY');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Stable idempotency key per checkout attempt prevents duplicate orders on retries/double-clicks
  const idempotencyKey = useMemo(
    () => `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    [cart.items.length, cart.stall?.id]
  );

  if (!cart.stall || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[#ECE4D9] bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-zinc-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Browse the university food court stalls and add something delicious.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-600"
        >
          Explore Food Court
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        stallId: cart.stall.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        notes: notes.trim() || null,
        paymentMethod,
        idempotencyKey,
        items: cart.items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          customizations: item.customizations || {},
          dietaryNotes: item.dietaryNotes || null,
        })),
      };

      const order = await api.placeOrder(payload);
      saveRecentOrderSummary(order);
      clearCart();
      navigate(`/orders/${order.id}`);
    } catch (err) {
      setError(err.message || 'Could not place order. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to={`/stalls/${cart.stall.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {cart.stall.name}
      </Link>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-3">
          <div className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{cart.stall.emoji}</span>
                <div>
                  <h1 className="text-lg font-extrabold text-zinc-900">{cart.stall.name}</h1>
                  <p className="text-xs text-zinc-500">{cart.stall.location}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-zinc-400 hover:text-red-600"
              >
                Clear Cart
              </button>
            </div>

            <div className="divide-y divide-zinc-100">
              {cart.items.map((item) => (
                <div key={item.lineKey} className="flex items-start justify-between gap-4 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <VegBadge veg={item.veg} />
                      <span className="text-sm font-bold text-zinc-900">{item.name}</span>
                    </div>
                    {item.customizationsSummary && (
                      <p className="text-xs text-zinc-500">{item.customizationsSummary}</p>
                    )}
                    {item.dietaryNotes && (
                      <p className="text-xs font-medium text-amber-700">Note: {item.dietaryNotes}</p>
                    )}
                    <div className="text-xs font-semibold text-zinc-700">
                      {formatCurrency(item.unitPrice)} each
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.lineKey, -1)}
                        className="rounded-lg p-1 text-zinc-600 hover:bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-4 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.lineKey, 1)}
                        className="rounded-lg p-1 text-zinc-600 hover:bg-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-zinc-900">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-2">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs"
          >
            <div>
              <h2 className="text-lg font-extrabold text-zinc-900">Guest Pickup Details</h2>
              <p className="mt-1 text-xs text-zinc-500">
                No account required. Your name helps the vendor verify your order at pickup.
              </p>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-zinc-700">Your Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Ananya Verma"
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g., 9876543210"
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700">
                  Kitchen Note <span className="font-normal text-zinc-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Extra tissues"
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-zinc-700">Payment Mode</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('UPI_PREPAY')}
                  className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition ${
                    paymentMethod === 'UPI_PREPAY'
                      ? 'border-[#FC8019] bg-orange-50/70 text-zinc-900'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold">
                    <Smartphone className="h-3.5 w-3.5 text-[#FC8019]" />
                    UPI Pre-Pay
                  </div>
                  <span className="text-[11px] text-zinc-500">Instant verified token</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('COUNTER_FALLBACK')}
                  className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition ${
                    paymentMethod === 'COUNTER_FALLBACK'
                      ? 'border-[#FC8019] bg-orange-50/70 text-zinc-900'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold">
                    <Store className="h-3.5 w-3.5 text-zinc-700" />
                    Pay at Counter
                  </div>
                  <span className="text-[11px] text-zinc-500">Fallback cash / UPI</span>
                </button>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
                <div className="flex items-start gap-2">
                  <CreditCard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <div className="text-[11px] leading-relaxed text-amber-900">
                    {paymentMethod === 'UPI_PREPAY' ? (
                      <>
                        <span className="font-bold">Simulated UPI Pre-Pay:</span> Marks payment
                        confirmed for prototype testing. Razorpay Test Mode integrates in Phase 4.
                      </>
                    ) : (
                      <>
                        <span className="font-bold">Counter Fallback:</span> Joins the queue now;
                        vendor collects payment when verifying your pickup QR.
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-100 pt-4 text-sm">
              <div className="flex justify-between text-zinc-500">
                <span>Items Subtotal</span>
                <span>{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>Platform Fee</span>
                <span className="font-semibold text-emerald-600">FREE</span>
              </div>
              <div className="flex justify-between border-t border-zinc-100 pt-2 text-base font-extrabold text-zinc-900">
                <span>Total Payable</span>
                <span>{formatCurrency(totals.subtotal)}</span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FC8019] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-orange-200 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? 'Placing Order...'
                : paymentMethod === 'UPI_PREPAY'
                ? `Pay & Join Queue • ${formatCurrency(totals.subtotal)}`
                : `Reserve & Pay at Counter • ${formatCurrency(totals.subtotal)}`}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Backend-verified pricing &amp; atomic queue assignment
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
