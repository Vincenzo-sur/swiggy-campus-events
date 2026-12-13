import { motion } from 'framer-motion';
import { Check, ChefHat, Clock, PackageCheck, Utensils } from 'lucide-react';
import { formatTime } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';

const STEPS = [
  { key: 'PLACED', label: 'Placed', icon: Clock },
  { key: 'ACCEPTED', label: 'Accepted', icon: Check },
  { key: 'PREPARING', label: 'Preparing', icon: ChefHat },
  { key: 'READY', label: 'Ready', icon: Utensils },
  { key: 'COLLECTED', label: 'Collected', icon: PackageCheck },
];

const ORDER_INDEX = {
  PLACED: 0,
  ACCEPTED: 1,
  PREPARING: 2,
  READY: 3,
  COLLECTED: 4,
};

export function OrderStatusStepper({ order }) {
  const currentIndex = ORDER_INDEX[order.orderStatus] ?? 0;

  const timeByStep = {
    PLACED: order.createdAt,
    ACCEPTED: order.acceptedAt,
    PREPARING: order.preparingAt,
    READY: order.readyAt,
    COLLECTED: order.collectedAt,
  };

  return (
    <div className="w-full py-2">
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          const completed = index < currentIndex;
          const active = index === currentIndex;
          const isReadyHighlight = active && step.key === 'READY';

          return (
            <div key={step.key} className="relative flex flex-col items-center text-center">
              {index > 0 && (
                <div className="absolute top-4 -left-1/2 h-0.5 w-full overflow-hidden bg-zinc-200">
                  <motion.div
                    initial={false}
                    animate={{ width: index <= currentIndex ? '100%' : '0%' }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className="h-full bg-[#FC8019]"
                  />
                </div>
              )}

              <motion.div
                initial={false}
                animate={{ scale: active ? 1.1 : 1 }}
                transition={SPRING_SNAPPY}
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
                  isReadyHighlight
                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-200'
                    : completed
                    ? 'border-[#FC8019] bg-[#FC8019] text-white'
                    : active
                    ? 'border-[#FC8019] bg-orange-50 text-[#FC8019] ring-4 ring-orange-100'
                    : 'border-zinc-200 bg-white text-zinc-400'
                }`}
              >
                {active && (
                  <span
                    className={`absolute inset-0 rounded-full animate-ping opacity-30 ${
                      isReadyHighlight ? 'bg-emerald-400' : 'bg-[#FC8019]'
                    }`}
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
              </motion.div>

              <span
                className={`mt-2 text-[11px] font-semibold sm:text-xs ${
                  isReadyHighlight
                    ? 'text-emerald-700'
                    : active || completed
                    ? 'text-zinc-900'
                    : 'text-zinc-400'
                }`}
              >
                {step.label}
              </span>
              <span className="mt-0.5 text-[10px] text-zinc-400">
                {timeByStep[step.key] ? formatTime(timeByStep[step.key]) : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
