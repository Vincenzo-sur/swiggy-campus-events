import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BellRing, ChefHat, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { getRecentOrders, saveRecentOrderSummary } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';

const LIVE_STATUSES = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY'];

export function ActiveOrderBar({ hasCartBar = false }) {
  const [liveOrder, setLiveOrder] = useState(null);

  useEffect(() => {
    let active = true;
    const recent = getRecentOrders();
    const candidate = recent.find((o) => LIVE_STATUSES.includes(o.orderStatus));
    if (!candidate) {
      setLiveOrder(null);
      return;
    }

    const syncLatest = async () => {
      try {
        const fresh = await api.getOrder(candidate.id);
        if (!active) return;
        saveRecentOrderSummary(fresh);
        if (LIVE_STATUSES.includes(fresh.orderStatus)) {
          setLiveOrder(fresh);
        } else {
          setLiveOrder(null);
        }
      } catch {
        // silently ignore if order no longer exists
      }
    };

    syncLatest();
    const timer = setInterval(syncLatest, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const isReady = liveOrder?.orderStatus === 'READY';

  return (
    <AnimatePresence>
      {liveOrder && (
        <motion.div
          initial={{ y: 70, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 70, opacity: 0 }}
          transition={SPRING_SNAPPY}
          className={`fixed right-0 left-0 z-30 mx-auto max-w-xl px-4 transition-all ${
            hasCartBar ? 'bottom-22' : 'bottom-4'
          }`}
        >
          <Link
            to={`/orders/${liveOrder.id}`}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md transition hover:-translate-y-0.5 ${
              isReady
                ? 'border-emerald-300 bg-emerald-600 text-white shadow-emerald-900/20'
                : 'border-[#E6DDD0] bg-white/95 text-zinc-900 shadow-zinc-900/10'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isReady ? 'bg-white/20 text-white' : 'bg-orange-50 text-[#FC8019]'
                }`}
              >
                {isReady ? (
                  <BellRing className="h-4 w-4 animate-bounce" />
                ) : liveOrder.orderStatus === 'PREPARING' ? (
                  <ChefHat className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-extrabold tabular-nums">
                  <span>
                    {liveOrder.stallEmoji} #{liveOrder.queueNumber}
                  </span>
                  <span className="truncate">{liveOrder.stallName}</span>
                </div>
                <div
                  className={`truncate text-[11px] font-semibold ${
                    isReady ? 'text-emerald-50' : 'text-zinc-500'
                  }`}
                >
                  {isReady
                    ? 'Ready for pickup — open QR ticket!'
                    : `${liveOrder.orderStatus} • ~${liveOrder.estimatedWaitMinutes} min wait`}
                </div>
              </div>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                isReady ? 'bg-white text-emerald-700' : 'bg-zinc-900 text-white'
              }`}
            >
              View QR
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
