import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Flame, MapPin, QrCode, Search, Sparkles, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { ActiveOrderBar } from '../components/ActiveOrderBar';
import { EventQrModal } from '../components/EventQrModal';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';
import { EASE_OUT_EXPO, SPRING_SNAPPY, fadeUpItem, staggerContainer } from '../utils/motion';

function getQueueBadge(stall) {
  if (stall.status === 'CLOSED') {
    return { label: 'Closed', dot: 'bg-red-500', pill: 'bg-red-50 text-red-700' };
  }
  if (stall.status === 'PAUSED') {
    return { label: 'Paused', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800' };
  }
  if (stall.activeQueueCount === 0) {
    return { label: 'No wait', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700' };
  }
  if (stall.activeQueueCount <= 3) {
    return { label: 'Short wait', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800' };
  }
  return { label: 'Busy counter', dot: 'bg-orange-500', pill: 'bg-orange-50 text-orange-800' };
}

export function HomePage() {
  const { totals } = useCart();
  const [stalls, setStalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [eventQrOpen, setEventQrOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadStalls = async () => {
      try {
        const data = await api.getStalls();
        if (active) {
          setStalls(data);
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load food stalls');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStalls();
    const timer = setInterval(loadStalls, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(stalls.map((s) => s.category)));
    return [
      { key: 'ALL', label: 'All Stalls' },
      { key: 'FASTEST', label: 'Fastest (< 7m)' },
      ...unique.map((c) => ({ key: c, label: c })),
    ];
  }, [stalls]);

  const filtered = stalls.filter((s) => {
    if (activeFilter === 'FASTEST' && (s.status === 'CLOSED' || s.estimatedWaitMinutes > 7)) {
      return false;
    }
    if (activeFilter !== 'ALL' && activeFilter !== 'FASTEST' && s.category !== activeFilter) {
      return false;
    }

    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      (s.highlightItems || []).some((item) => item.toLowerCase().includes(q))
    );
  });

  const totalWaiting = stalls.reduce((sum, s) => sum + (s.activeQueueCount || 0), 0);

  return (
    <div className="space-y-6 pb-20">
      {/* Compact hero so participating stalls stay visible above the fold */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
        className="relative overflow-hidden rounded-3xl border border-[#EFE7DC] bg-gradient-to-br from-white via-[#FFF9F3] to-orange-50/75 p-5 shadow-xs sm:p-6"
      >
        <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#FC8019]/10 blur-3xl" />

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold text-[#E56800]">
              <Sparkles className="h-3.5 w-3.5" />
              Swiggy Campus Events • Live Food Court
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
              Skip the counter line. Order ahead &amp; track live.
            </h1>
            <p className="text-sm text-zinc-600">
              Pick a stall, customize your meal, and walk up only when your QR pickup ticket flashes ready.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-center">
            <div className="rounded-2xl border border-[#EAE2D6] bg-white px-4 py-2.5 shadow-xs">
              <div className="text-[11px] font-semibold text-zinc-500">Stalls</div>
              <div className="text-xl font-extrabold text-zinc-900 tabular-nums">{stalls.length}</div>
            </div>
            <div className="rounded-2xl border border-[#EAE2D6] bg-white px-4 py-2.5 shadow-xs">
              <div className="text-[11px] font-semibold text-zinc-500">In Queue</div>
              <div className="flex items-center gap-1.5 text-xl font-extrabold text-[#FC8019] tabular-nums">
                <motion.span
                  key={totalWaiting}
                  initial={{ scale: 1.25 }}
                  animate={{ scale: 1 }}
                  transition={SPRING_SNAPPY}
                >
                  {totalWaiting}
                </motion.span>
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-live-dot" />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search burgers, dosa, paneer roll, cold coffee..."
              className="w-full rounded-2xl border border-[#E6DDD0] bg-white py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-[#FC8019] focus:ring-2 focus:ring-orange-100"
            />
          </div>
          <button
            type="button"
            onClick={() => setEventQrOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-xs font-bold text-[#E56800] transition hover:bg-orange-100 sm:text-sm"
          >
            <QrCode className="h-4 w-4" />
            Event QR
          </button>
          <Link
            to="/vendor"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-bold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 sm:text-sm"
          >
            Vendor Portal
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </motion.section>

      {/* Quick category filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => {
          const active = activeFilter === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveFilter(cat.key)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'border border-[#E8DFD3] bg-white text-zinc-600 hover:border-orange-300 hover:text-zinc-900'
              }`}
            >
              {cat.key === 'FASTEST' && <Zap className="h-3.5 w-3.5 text-[#FC8019]" />}
              {cat.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight text-zinc-900 sm:text-xl">
            Participating Stalls
          </h2>
          <span className="text-xs font-medium text-zinc-500">
            Guest checkout • Live queue estimates
          </span>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-60 animate-pulse rounded-3xl border border-[#EDE6DC] bg-white p-6"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
            No stalls matched your filter. Try clearing the search or selecting All Stalls.
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((stall) => {
              const isOpen = stall.status !== 'CLOSED';
              const queueBadge = getQueueBadge(stall);
              return (
                <motion.div
                  key={stall.id}
                  variants={fadeUpItem}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_SNAPPY}
                >
                  <Link
                    to={`/stalls/${stall.id}`}
                    className="group flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#ECE4D9] bg-white shadow-xs transition-shadow duration-200 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-950/5"
                  >
                    {/* Subtle stall accent banner strip */}
                    <div
                      className="flex items-center justify-between px-5 py-3.5"
                      style={{
                        background: `linear-gradient(120deg, ${stall.accentColor}1C, ${stall.accentColor}06)`,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                          {stall.emoji}
                        </div>
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#E56800]">
                            {stall.category}
                          </div>
                          <h3 className="text-base font-extrabold text-zinc-900 transition-colors group-hover:text-[#FC8019]">
                            {stall.name}
                          </h3>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          stall.status === 'OPEN'
                            ? 'bg-emerald-100/80 text-emerald-800'
                            : stall.status === 'BUSY' || stall.status === 'PAUSED'
                            ? 'bg-amber-100/80 text-amber-800'
                            : 'bg-red-100/80 text-red-800'
                        }`}
                      >
                        {stall.status}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5 pt-3.5">
                      <div className="space-y-3">
                        <p className="line-clamp-2 text-sm text-zinc-500">{stall.description}</p>

                        {(stall.highlightItems || []).length > 0 && (
                          <div className="flex items-center gap-1.5 truncate text-xs text-zinc-600">
                            <Flame className="h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
                            <span className="truncate font-medium">
                              {stall.highlightItems.join(' • ')}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 space-y-2.5 border-t border-zinc-100 pt-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${queueBadge.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${queueBadge.dot}`} />
                            {queueBadge.label} ({stall.activeQueueCount})
                          </span>

                          <span className="inline-flex items-center gap-1 text-zinc-700">
                            <Clock className="h-3.5 w-3.5 text-zinc-400" />
                            {isOpen ? `~${stall.estimatedWaitMinutes} min` : 'Closed'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {stall.location}
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-[#FC8019] tabular-nums">
                            {stall.startingPrice != null
                              ? `From ${formatCurrency(stall.startingPrice)}`
                              : 'View Menu'}
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </section>

      <ActiveOrderBar hasCartBar={totals.itemCount > 0} />
      <EventQrModal open={eventQrOpen} onClose={() => setEventQrOpen(false)} />
    </div>
  );
}
