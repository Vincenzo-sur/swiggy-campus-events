import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { ActiveOrderBar } from '../components/ActiveOrderBar';
import { CartDrawer } from '../components/CartDrawer';
import { CustomizationModal } from '../components/CustomizationModal';
import { VegBadge } from '../components/VegBadge';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';
import { SPRING_SNAPPY, fadeUpItem, staggerContainer } from '../utils/motion';

export function StallMenuPage() {
  const { stallId } = useParams();
  const { cart, totals, addToCart, updateQuantity } = useCart();

  const [stall, setStall] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [activeItem, setActiveItem] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadMenu = async () => {
      try {
        const data = await api.getStallMenu(stallId);
        if (active) {
          setStall(data.stall);
          setItems(data.items || []);
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load stall menu');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMenu();
    return () => {
      active = false;
    };
  }, [stallId]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.category || 'Menu')));
    return ['ALL', ...unique];
  }, [items]);

  const groupedItems = useMemo(() => {
    const filtered = items.filter((i) => {
      if (vegOnly && !i.veg) return false;
      if (selectedCategory !== 'ALL' && (i.category || 'Menu') !== selectedCategory) return false;
      return true;
    });

    return filtered.reduce((acc, item) => {
      const cat = item.category || 'Menu';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {});
  }, [items, vegOnly, selectedCategory]);

  const getCartLinesForItem = (menuItemId) => {
    if (!cart.stall || cart.stall.id !== Number(stallId)) return [];
    return cart.items.filter((i) => i.menuItemId === menuItemId);
  };

  const handleQuickAdd = (item) => {
    if ((item.customizationGroups || []).length > 0) {
      setActiveItem(item);
      return;
    }
    addToCart(stall, item, 1, {}, '', Number(item.price));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-3xl bg-white" />
        <div className="h-64 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (error || !stall) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to stalls
        </Link>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-700">
          {error || 'Stall not found'}
        </div>
      </div>
    );
  }

  const hasCartBar = totals.itemCount > 0 && Boolean(cart.stall);

  return (
    <div className="space-y-6 pb-32">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-600 transition hover:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        All Stalls
      </Link>

      <section className="overflow-hidden rounded-3xl border border-[#ECE4D9] bg-white shadow-xs">
        <div
          className="h-2 w-full"
          style={{ backgroundColor: stall.accentColor || '#FC8019' }}
        />
        <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl"
              style={{ backgroundColor: `${stall.accentColor}16` }}
            >
              {stall.emoji}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-zinc-900">{stall.name}</h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    stall.status === 'OPEN'
                      ? 'bg-emerald-50 text-emerald-700'
                      : stall.status === 'BUSY'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {stall.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-zinc-500">{stall.description}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs font-semibold text-zinc-600 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                  {stall.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#FC8019]" />
                  {stall.activeQueueCount} waiting in queue
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-zinc-400" />
                  ~{stall.estimatedWaitMinutes} min wait
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`inline-flex items-center gap-2 self-start rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              vegOnly
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <VegBadge veg />
            Veg Only
          </button>
        </div>
      </section>

      {/* Sticky category jump tabs */}
      <div className="sticky top-[65px] z-20 -mx-1 flex items-center gap-2 overflow-x-auto bg-[#FAF8F5]/95 px-1 py-2 backdrop-blur-xs">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'border border-[#E8DFD3] bg-white text-zinc-600 hover:border-orange-300'
              }`}
            >
              {cat === 'ALL' ? 'All Items' : cat}
            </button>
          );
        })}
      </div>

      <div className="space-y-8">
        {Object.entries(groupedItems).map(([category, catItems]) => (
          <section key={category} className="space-y-3">
            <h2 className="text-base font-extrabold tracking-tight text-zinc-900 sm:text-lg">
              {category}
            </h2>
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="grid gap-4 md:grid-cols-2"
            >
              {catItems.map((item) => {
                const lines = getCartLinesForItem(item.id);
                const totalQty = lines.reduce((sum, l) => sum + l.quantity, 0);
                const hasCustomizations = (item.customizationGroups || []).length > 0;

                return (
                  <motion.div
                    key={item.id}
                    variants={fadeUpItem}
                    whileHover={{ y: -2 }}
                    transition={SPRING_SNAPPY}
                    className={`flex justify-between gap-4 rounded-2xl border border-[#ECE4D9] bg-white p-5 shadow-xs transition-colors hover:border-orange-200 hover:shadow-md ${
                      !item.available ? 'opacity-70' : ''
                    }`}
                  >
                    {/* Left column: Veg badge, title, price, description */}
                    <div className="flex flex-1 flex-col justify-between space-y-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <VegBadge veg={item.veg} />
                          <span className="text-xs font-medium text-zinc-400 tabular-nums">
                            ~{item.prepMinutes} mins
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-zinc-900">{item.name}</h3>
                        <div className="mt-1 text-sm font-extrabold text-zinc-900 tabular-nums">
                          {formatCurrency(item.price)}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 sm:text-sm">
                          {item.description}
                        </p>
                      </div>

                      {hasCustomizations && (
                        <div className="flex items-center gap-2 pt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E56800]">
                            <SlidersHorizontal className="h-3 w-3" />
                            Customizable
                          </span>
                          {totalQty > 0 && (
                            <button
                              type="button"
                              onClick={() => setActiveItem(item)}
                              className="text-[11px] font-bold text-zinc-600 underline hover:text-zinc-900"
                            >
                              + Add variant
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right column: Swiggy-style dish emblem tile + floating ADD/qty control */}
                    <div className="flex w-28 shrink-0 flex-col items-center justify-between">
                      <div
                        className="relative flex h-24 w-24 items-center justify-center rounded-2xl text-4xl shadow-inner"
                        style={{
                          background: `linear-gradient(145deg, ${stall.accentColor}22, ${stall.accentColor}0A)`,
                        }}
                      >
                        <span>{stall.emoji}</span>
                      </div>

                      <div className="-mt-4 relative z-10 w-24">
                        {!item.available ? (
                          <div className="rounded-xl border border-zinc-200 bg-zinc-100 py-1.5 text-center text-[11px] font-bold text-zinc-500 shadow-xs">
                            Sold Out
                          </div>
                        ) : totalQty === 0 ? (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => handleQuickAdd(item)}
                            className="flex w-full items-center justify-center gap-1 rounded-xl border border-orange-200 bg-white py-1.5 text-xs font-extrabold text-[#FC8019] shadow-sm transition hover:bg-orange-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            ADD
                          </motion.button>
                        ) : (
                          <div className="flex w-full items-center justify-between rounded-xl bg-[#FC8019] px-1.5 py-1 text-white shadow-sm">
                            <button
                              type="button"
                              onClick={() => updateQuantity(lines[lines.length - 1].lineKey, -1)}
                              className="rounded-lg p-1 hover:bg-white/15"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-xs font-extrabold tabular-nums">{totalQty}</span>
                            <button
                              type="button"
                              onClick={() =>
                                hasCustomizations
                                  ? setActiveItem(item)
                                  : updateQuantity(lines[0].lineKey, 1)
                              }
                              className="rounded-lg p-1 hover:bg-white/15"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </section>
        ))}
      </div>

      <AnimatePresence>
        {hasCartBar && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={SPRING_SNAPPY}
            className="fixed right-0 bottom-4 left-0 z-30 mx-auto max-w-2xl px-4"
          >
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-zinc-900 px-4 py-3.5 text-white shadow-2xl">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex items-center gap-3 text-left transition hover:opacity-90"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold tabular-nums">
                    {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'} •{' '}
                    {formatCurrency(totals.subtotal)}
                  </div>
                  <div className="text-xs text-zinc-300 underline decoration-zinc-500">
                    Review cart • {cart.stall.name}
                  </div>
                </div>
              </button>

              <Link
                to="/checkout"
                className="rounded-xl bg-[#FC8019] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-orange-600"
              >
                Checkout →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ActiveOrderBar hasCartBar={hasCartBar} />

      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <CustomizationModal
        item={activeItem}
        onClose={() => setActiveItem(null)}
        onConfirm={({ quantity, customizations, dietaryNotes, unitPrice }) => {
          addToCart(stall, activeItem, quantity, customizations, dietaryNotes, unitPrice);
          setActiveItem(null);
        }}
      />
    </div>
  );
}
