import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';
import { VegBadge } from './VegBadge';

export function CartDrawer({ open, onClose }) {
  const { cart, totals, updateQuantity, clearCart } = useCart();

  return (
    <AnimatePresence>
      {open && cart.stall && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-zinc-950/45 backdrop-blur-xs"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_SNAPPY}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-xl">
                  {cart.stall.emoji}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-zinc-900">{cart.stall.name}</h3>
                  <p className="text-xs text-zinc-500">
                    {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'} in cart
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
              {cart.items.length === 0 ? (
                <div className="py-16 text-center text-sm text-zinc-500">
                  <ShoppingBag className="mx-auto h-8 w-8 text-zinc-300" />
                  <p className="mt-2 font-semibold">Your cart is empty</p>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div
                    key={item.lineKey}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-zinc-100 bg-zinc-50/70 p-3.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <VegBadge veg={item.veg} />
                        <span className="text-sm font-bold text-zinc-900">{item.name}</span>
                      </div>
                      {item.customizationsSummary && (
                        <p className="text-xs text-zinc-500">{item.customizationsSummary}</p>
                      )}
                      {item.dietaryNotes && (
                        <p className="text-xs font-medium text-amber-700">
                          Note: {item.dietaryNotes}
                        </p>
                      )}
                      <div className="text-xs font-bold text-zinc-700 tabular-nums">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-xl border border-orange-200 bg-white px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.lineKey, -1)}
                        className="rounded-lg p-1 text-[#FC8019] hover:bg-orange-50"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-5 text-center text-xs font-extrabold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.lineKey, 1)}
                        className="rounded-lg p-1 text-[#FC8019] hover:bg-orange-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.items.length > 0 && (
              <div className="space-y-3 border-t border-zinc-100 bg-zinc-50/80 px-6 py-4">
                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      clearCart();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear cart
                  </button>
                  <div className="text-base font-extrabold text-zinc-900 tabular-nums">
                    Subtotal: {formatCurrency(totals.subtotal)}
                  </div>
                </div>

                <Link
                  to="/checkout"
                  onClick={onClose}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FC8019] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-orange-200 transition hover:bg-orange-600"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
