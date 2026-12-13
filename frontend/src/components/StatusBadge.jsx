import { ORDER_STATUS_META } from '../utils/format';

export function StatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status,
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    dotClass: 'bg-zinc-400',
  };

  const isLive = status === 'PLACED' || status === 'ACCEPTED' || status === 'PREPARING' || status === 'READY';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass} ${isLive ? 'animate-live-dot' : ''}`}
      />
      {meta.label}
    </span>
  );
}
