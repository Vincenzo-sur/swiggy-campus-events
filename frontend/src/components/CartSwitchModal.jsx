import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { SPRING_SNAPPY } from '../utils/motion';

export function CartSwitchModal() {
  const { cart, pendingSwitch, confirmStallSwitch, cancelStallSwitch } = useCart();

  return (
    <AnimatePresence>
      {pendingSwitch && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={SPRING_SNAPPY}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-zinc-900">Replace cart items?</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Your cart currently has items from{' '}
              <span className="font-semibold text-zinc-900">{cart.stall?.name}</span>. Each stall
              manages its own queue, so starting an order at{' '}
              <span className="font-semibold text-zinc-900">{pendingSwitch.stall.name}</span> will
              clear your current cart.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={cancelStallSwitch}
                className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 active:scale-[0.98]"
              >
                Keep Existing
              </button>
              <button
                type="button"
                onClick={confirmStallSwitch}
                className="flex-1 rounded-xl bg-[#FC8019] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 active:scale-[0.98]"
              >
                Start New Cart
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
