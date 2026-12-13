import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Ban,
  Check,
  ChefHat,
  Clock,
  Minus,
  PackageCheck,
  Plus,
  QrCode,
  RefreshCw,
  SlidersHorizontal,
  Utensils,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { QrScannerModal } from '../components/QrScannerModal';
import { StatusBadge } from '../components/StatusBadge';
import { VegBadge } from '../components/VegBadge';
import { formatCurrency, formatTime } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';

function getOrderAgeInfo(createdAt, nowMs) {
  if (!createdAt) return null;
  const mins = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 60000));
  if (mins >= 10) {
    return { label: `${mins}m waiting`, cls: 'bg-red-50 text-red-700 border-red-200' };
  }
  if (mins >= 5) {
    return { label: `${mins}m waiting`, cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  return { label: mins === 0 ? 'Just now' : `${mins}m ago`, cls: 'bg-zinc-100 text-zinc-600 border-zinc-200' };
}

function VendorOrderCard({ order, busy, nowMs, showAge, onTransition, onReject, onOpenScanner }) {
  const age = showAge ? getOrderAgeInfo(order.createdAt, nowMs) : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: -8 }}
      transition={SPRING_SNAPPY}
      className="flex flex-col justify-between rounded-3xl border border-[#ECE4D9] bg-white p-4 shadow-xs"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2 border-b border-zinc-100 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xl font-extrabold text-[#FC8019] tabular-nums">
                #{order.queueNumber}
              </span>
              <span className="font-mono text-[11px] font-semibold text-zinc-400">
                {order.orderCode}
              </span>
              {age && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums ${age.cls}`}
                >
                  {age.label}
                </span>
              )}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-zinc-700 tabular-nums">
              {order.customerName} • {formatTime(order.createdAt)}
            </div>
          </div>
          <StatusBadge status={order.orderStatus} />
        </div>

        <div className="space-y-2">
          {order.items.map((item) => (
            <div key={item.id} className="rounded-xl bg-zinc-50 px-3 py-2">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-900 sm:text-sm">
                <span>
                  {item.quantity} × {item.name}
                </span>
                <span className="tabular-nums">{formatCurrency(item.lineTotal)}</span>
              </div>
              {item.customizationsSummary && (
                <div className="mt-0.5 text-[11px] font-semibold text-[#E56800]">
                  {item.customizationsSummary}
                </div>
              )}
              {item.dietaryNotes && (
                <div className="mt-0.5 text-[11px] font-semibold text-red-600">
                  Dietary: {item.dietaryNotes}
                </div>
              )}
            </div>
          ))}
        </div>

        {order.notes && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
            Note: {order.notes}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold text-zinc-900 tabular-nums">
            {formatCurrency(order.totalAmount)}
          </span>
          {order.paymentStatus === 'COUNTER_DUE' && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
              Collect at Counter
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(order.orderStatus === 'PLACED' || order.orderStatus === 'ACCEPTED') && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onReject(order.id)}
              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              title="Reject order"
            >
              <Ban className="h-3.5 w-3.5" />
              Reject
            </button>
          )}
          {order.orderStatus === 'PLACED' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onTransition(order.id, 'ACCEPTED')}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 transition hover:bg-sky-100 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                Accept
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onTransition(order.id, 'PREPARING')}
                className="inline-flex items-center gap-1 rounded-xl bg-[#FC8019] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-600 disabled:opacity-50"
              >
                <ChefHat className="h-3.5 w-3.5" />
                Start Preparing
              </button>
            </>
          )}

          {order.orderStatus === 'ACCEPTED' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onTransition(order.id, 'PREPARING')}
              className="inline-flex items-center gap-1 rounded-xl bg-[#FC8019] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-600 disabled:opacity-50"
            >
              <ChefHat className="h-3.5 w-3.5" />
              Start Preparing
            </button>
          )}

          {order.orderStatus === 'PREPARING' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onTransition(order.id, 'READY')}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <Utensils className="h-3.5 w-3.5" />
              Mark Ready
            </button>
          )}

          {order.orderStatus === 'READY' && (
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-zinc-800"
            >
              <QrCode className="h-3.5 w-3.5" />
              Verify QR
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function VendorDashboardPage() {
  const [stalls, setStalls] = useState([]);
  const [selectedStallId, setSelectedStallId] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [activeTab, setActiveTab] = useState('ACTIVE');
  const [showCompletedDesktop, setShowCompletedDesktop] = useState(false);
  const [stockDrawerOpen, setStockDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [updatingStallStatus, setUpdatingStallStatus] = useState(false);
  const [togglingItemId, setTogglingItemId] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [error, setError] = useState('');

  useEffect(() => {
    const clock = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    let active = true;
    const loadStalls = async () => {
      try {
        const data = await api.getStalls();
        if (active) {
          setStalls(data);
          if (data.length > 0 && !selectedStallId) {
            setSelectedStallId(data[0].id);
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load stalls');
      }
    };
    loadStalls();
    return () => {
      active = false;
    };
  }, []);

  const loadOrders = async (stallId = selectedStallId) => {
    if (!stallId) return;
    try {
      const data = await api.getVendorOrders(stallId);
      setOrders(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const loadMenuStock = async (stallId = selectedStallId) => {
    if (!stallId) return;
    try {
      const data = await api.getStallMenu(stallId);
      setMenuItems(data.items || []);
    } catch {
      // ignore menu stock fetch failure
    }
  };

  useEffect(() => {
    if (!selectedStallId) return;
    setLoading(true);
    loadOrders(selectedStallId);
    loadMenuStock(selectedStallId);
    const timer = setInterval(() => loadOrders(selectedStallId), 3000);
    return () => clearInterval(timer);
  }, [selectedStallId]);

  const handleTransition = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    setError('');
    try {
      const updated = await api.updateVendorOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } catch (err) {
      setError(err.message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStallStatusChange = async (status) => {
    if (!selectedStallId) return;
    setUpdatingStallStatus(true);
    try {
      const updatedStall = await api.updateVendorStallStatus(selectedStallId, status);
      setStalls((prev) => prev.map((s) => (s.id === selectedStallId ? updatedStall : s)));
    } catch (err) {
      setError(err.message || 'Unable to update stall status');
    } finally {
      setUpdatingStallStatus(false);
    }
  };

  const handleRejectOrder = async (orderId) => {
    setUpdatingId(orderId);
    setError('');
    try {
      const updated = await api.rejectVendorOrder(orderId, 'Counter rush / item unavailable');
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } catch (err) {
      setError(err.message || 'Failed to reject order');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCapacityAdjust = async (delta) => {
    if (!selectedStall) return;
    const nextCap = Math.min(100, Math.max(1, (selectedStall.maxCapacity || 15) + delta));
    setUpdatingStallStatus(true);
    try {
      const updatedStall = await api.updateVendorStallCapacity(selectedStall.id, nextCap);
      setStalls((prev) => prev.map((s) => (s.id === selectedStall.id ? updatedStall : s)));
    } catch (err) {
      setError(err.message || 'Unable to update capacity');
    } finally {
      setUpdatingStallStatus(false);
    }
  };

  const handleToggleItemAvailability = async (item) => {
    setTogglingItemId(item.id);
    try {
      const updated = await api.updateMenuItemAvailability(item.id, !item.available);
      setMenuItems((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
    } catch (err) {
      setError(err.message || 'Unable to update item stock');
    } finally {
      setTogglingItemId(null);
    }
  };

  const newOrders = orders.filter((o) => ['PLACED', 'ACCEPTED'].includes(o.orderStatus));
  const preparingOrders = orders.filter((o) => o.orderStatus === 'PREPARING');
  const activeOrders = [...newOrders, ...preparingOrders];
  const readyOrders = orders.filter((o) => o.orderStatus === 'READY');
  const completedOrders = orders.filter((o) =>
    ['COLLECTED', 'CANCELLED'].includes(o.orderStatus)
  );

  const visibleMobileOrders =
    activeTab === 'ACTIVE'
      ? activeOrders
      : activeTab === 'READY'
      ? readyOrders
      : completedOrders;

  const selectedStall = stalls.find((s) => s.id === selectedStallId);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#ECE4D9] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
              Vendor Kitchen Console • Live Counter Board
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-zinc-900">
              {selectedStall ? `${selectedStall.emoji} ${selectedStall.name}` : 'Vendor Portal'}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
              3-column kitchen workflow with 3s auto-sync, stall status controls, and QR pickup verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedStall && (
              <>
                <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-zinc-50 p-1">
                  {['OPEN', 'BUSY', 'PAUSED', 'CLOSED'].map((st) => {
                    const isCurrent = selectedStall.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingStallStatus}
                        onClick={() => handleStallStatusChange(st)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                          isCurrent
                            ? st === 'OPEN'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : st === 'BUSY' || st === 'PAUSED'
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'bg-red-600 text-white shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-900'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-bold text-zinc-700 tabular-nums"
                  title="Active order intake capacity limit"
                >
                  <span className="text-zinc-500">Cap</span>
                  <button
                    type="button"
                    disabled={updatingStallStatus}
                    onClick={() => handleCapacityAdjust(-1)}
                    className="rounded-md bg-white p-0.5 text-zinc-600 hover:bg-zinc-200"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span>
                    {activeOrders.length}/{selectedStall.maxCapacity || 15}
                  </span>
                  <button
                    type="button"
                    disabled={updatingStallStatus}
                    onClick={() => handleCapacityAdjust(1)}
                    className="rounded-md bg-white p-0.5 text-zinc-600 hover:bg-zinc-200"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </>
            )}

            <button
              type="button"
              disabled={!selectedStall}
              onClick={() => setStockDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Menu Stock
            </button>

            <button
              type="button"
              disabled={!selectedStall}
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FC8019] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-orange-600 disabled:opacity-50"
            >
              <QrCode className="h-3.5 w-3.5" />
              Scan / Verify Pickup QR
            </button>

            <button
              type="button"
              onClick={() => loadOrders()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {stalls.map((stall) => {
            const isSelected = stall.id === selectedStallId;
            return (
              <button
                key={stall.id}
                type="button"
                onClick={() => setSelectedStallId(stall.id)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
                  isSelected
                    ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-white'
                }`}
              >
                <span>{stall.emoji}</span>
                <span>{stall.name}</span>
                {stall.activeQueueCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      isSelected ? 'bg-[#FC8019] text-white' : 'bg-orange-100 text-orange-700'
                    }`}
                  >
                    {stall.activeQueueCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Mobile / Tablet tab switcher (< lg) */}
      <div className="flex flex-wrap gap-2 lg:hidden">
        {[
          { key: 'ACTIVE', label: 'Incoming & Preparing', count: activeOrders.length },
          { key: 'READY', label: 'Ready at Counter', count: readyOrders.length },
          { key: 'COMPLETED', label: 'Completed', count: completedOrders.length },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition-colors ${
                isActive
                  ? 'text-white'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="vendor-tab-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-2xl bg-[#FC8019] shadow-xs"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
              <span
                className={`relative z-10 rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  isActive ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-3xl bg-white" />
          ))}
        </div>
      ) : (
        <>
          {/* Desktop 3-Column Kanban Kitchen Board */}
          <div className="hidden gap-5 lg:grid lg:grid-cols-3">
            {[
              {
                key: 'NEW',
                title: 'New Orders',
                subtitle: 'Accept or start cooking',
                badgeCls: 'bg-amber-100 text-amber-800',
                list: newOrders,
                showAge: true,
              },
              {
                key: 'PREP',
                title: 'Preparing',
                subtitle: 'Currently on the stove',
                badgeCls: 'bg-orange-100 text-[#E56800]',
                list: preparingOrders,
                showAge: true,
              },
              {
                key: 'READY',
                title: 'Ready at Counter',
                subtitle: 'Awaiting QR scan handover',
                badgeCls: 'bg-emerald-100 text-emerald-800',
                list: readyOrders,
                showAge: true,
              },
            ].map((col) => (
              <section
                key={col.key}
                className="flex flex-col rounded-3xl border border-[#EAE2D6] bg-[#F5F1EB]/70 p-4"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div>
                    <h2 className="text-sm font-extrabold text-zinc-900">{col.title}</h2>
                    <p className="text-[11px] text-zinc-500">{col.subtitle}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${col.badgeCls}`}
                  >
                    {col.list.length}
                  </span>
                </div>

                {col.list.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300/80 bg-white/60 px-4 py-10 text-center">
                    <Clock className="h-6 w-6 text-zinc-300" />
                    <p className="mt-2 text-xs font-semibold text-zinc-400">
                      No orders in {col.title.toLowerCase()}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <AnimatePresence mode="popLayout">
                      {col.list.map((order) => (
                        <VendorOrderCard
                          key={order.id}
                          order={order}
                          busy={updatingId === order.id}
                          nowMs={nowMs}
                          showAge={col.showAge}
                          onTransition={handleTransition}
                          onReject={handleRejectOrder}
                          onOpenScanner={() => setScannerOpen(true)}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Desktop collapsible Completed Orders strip */}
          <div className="hidden lg:block">
            <button
              type="button"
              onClick={() => setShowCompletedDesktop((s) => !s)}
              className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
            >
              <PackageCheck className="h-4 w-4 text-emerald-600" />
              {showCompletedDesktop ? 'Hide' : 'Show'} Completed Orders ({completedOrders.length})
            </button>

            <AnimatePresence>
              {showCompletedDesktop && completedOrders.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 grid gap-4 overflow-hidden md:grid-cols-2 lg:grid-cols-3"
                >
                  {completedOrders.map((order) => (
                    <VendorOrderCard
                      key={order.id}
                      order={order}
                      busy={false}
                      nowMs={nowMs}
                      showAge={false}
                      onTransition={handleTransition}
                      onReject={handleRejectOrder}
                      onOpenScanner={() => setScannerOpen(true)}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile / Tablet grid (< lg) */}
          <div className="lg:hidden">
            {visibleMobileOrders.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-12 text-center">
                <Clock className="mx-auto h-8 w-8 text-zinc-300" />
                <p className="mt-3 text-sm font-semibold text-zinc-600">
                  No orders in this section right now.
                </p>
              </div>
            ) : (
              <motion.div layout className="grid gap-4 md:grid-cols-2">
                <AnimatePresence mode="popLayout">
                  {visibleMobileOrders.map((order) => (
                    <VendorOrderCard
                      key={order.id}
                      order={order}
                      busy={updatingId === order.id}
                      nowMs={nowMs}
                      showAge={activeTab !== 'COMPLETED'}
                      onTransition={handleTransition}
                      onReject={handleRejectOrder}
                      onOpenScanner={() => setScannerOpen(true)}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        </>
      )}

      {/* Quick Menu Stock (Sold Out / Available) Drawer */}
      <AnimatePresence>
        {stockDrawerOpen && selectedStall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setStockDrawerOpen(false)}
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
                <div>
                  <h3 className="text-base font-extrabold text-zinc-900">
                    {selectedStall.emoji} {selectedStall.name} — Stock
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Toggle sold-out items instantly during busy hours.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStockDrawerOpen(false)}
                  className="rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 divide-y divide-zinc-100 overflow-y-auto px-6 py-3">
                {menuItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <VegBadge veg={item.veg} />
                        <span className="truncate text-sm font-bold text-zinc-900">
                          {item.name}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                        {item.category} • {formatCurrency(item.price)}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={togglingItemId === item.id}
                      onClick={() => handleToggleItemAvailability(item)}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold transition disabled:opacity-50 ${
                        item.available
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      {item.available ? 'In Stock' : 'Sold Out'}
                    </button>
                  </div>
                ))}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <QrScannerModal
        stall={selectedStall}
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onOrderCollected={(updatedOrder) => {
          setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
        }}
      />
    </div>
  );
}
