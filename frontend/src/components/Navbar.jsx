import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, ChefHat, ClipboardList, ShoppingBag, Store, UtensilsCrossed } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';

const NAV_ITEMS = [
  { to: '/', label: 'Food Court', icon: Store, match: (p) => p === '/' || p.startsWith('/stalls') },
  { to: '/orders', label: 'Orders', icon: ClipboardList, match: (p) => p.startsWith('/orders') },
  { to: '/vendor', label: 'Vendor', icon: ChefHat, match: (p) => p.startsWith('/vendor') },
  { to: '/organiser', label: 'Organiser', icon: BarChart3, match: (p) => p.startsWith('/organiser') },
];

export function Navbar() {
  const { cart, totals } = useCart();
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAE4DC] bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5">
          <motion.div
            whileHover={{ rotate: -6, scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_SNAPPY}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FC8019] to-orange-600 text-white shadow-sm shadow-orange-200"
          >
            <UtensilsCrossed className="h-5 w-5" />
          </motion.div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-zinc-900">
              Swiggy<span className="text-[#FC8019]">Events</span>
            </div>
            <div className="hidden text-[11px] font-medium text-zinc-500 xl:block">
              Campus Events Food Court
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors lg:px-3.5 lg:text-sm ${
                  isActive ? 'text-white' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl bg-zinc-900 shadow-xs"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10 hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}

          <AnimatePresence>
            {totals.itemCount > 0 && cart.stall && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, x: 10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.85, x: 10 }}
                transition={SPRING_SNAPPY}
              >
                <Link
                  to="/checkout"
                  className="ml-1 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FC8019] px-3 py-2 text-xs font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600 active:scale-95 md:px-3.5 md:text-sm"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <motion.span
                    key={totals.itemCount}
                    initial={{ scale: 1.3 }}
                    animate={{ scale: 1 }}
                    transition={SPRING_SNAPPY}
                  >
                    {totals.itemCount}
                  </motion.span>
                  <span className="hidden lg:inline">• {formatCurrency(totals.subtotal)}</span>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </div>
    </header>
  );
}
