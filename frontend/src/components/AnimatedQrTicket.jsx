import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Copy, Lock, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatCurrency, formatTime } from '../utils/format';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motion';

const PROGRESS_BY_STATUS = {
  PLACED: { pct: 20, label: 'Queued in Kitchen', ringColor: '#F59E0B' },
  ACCEPTED: { pct: 40, label: 'Accepted by Stall', ringColor: '#0EA5E9' },
  PREPARING: { pct: 70, label: 'Preparing Your Food', ringColor: '#F97316' },
  READY: { pct: 100, label: 'Ready — Scan at Counter', ringColor: '#10B981' },
  COLLECTED: { pct: 100, label: 'Verified & Collected', ringColor: '#16A34A' },
  CANCELLED: { pct: 0, label: 'Ticket Cancelled', ringColor: '#EF4444' },
};

export function AnimatedQrTicket({ order }) {
  const [copied, setCopied] = useState(false);

  if (!order?.qrTicket) return null;

  const ticket = order.qrTicket;
  const accent = order.stallAccentColor || '#F97316';
  const progress = PROGRESS_BY_STATUS[order.orderStatus] || PROGRESS_BY_STATUS.PLACED;
  const isReady = order.orderStatus === 'READY';
  const isCollected = order.orderStatus === 'COLLECTED' || ticket.status === 'VERIFIED';
  const isActiveLive = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY'].includes(order.orderStatus);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ticket.qrPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[#E9E0D4] bg-white shadow-sm">
      {/* Stall-branded ticket header */}
      <div
        className="relative px-6 py-5 text-white"
        style={{
          background: `linear-gradient(135deg, ${accent}, #18181B 135%)`,
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl backdrop-blur-xs">
              {order.stallEmoji}
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/80">
                <QrCode className="h-3.5 w-3.5" />
                Digital Pickup Ticket
              </div>
              <h2 className="text-lg font-extrabold tracking-tight">{order.stallName}</h2>
              <p className="text-xs text-white/80">{order.stallLocation}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white/15 px-3.5 py-2 text-right backdrop-blur-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/75">
              Queue
            </div>
            <div className="font-mono text-2xl font-extrabold leading-none">
              #{order.queueNumber}
            </div>
          </div>
        </div>

        {/* Animated preparation progress strip */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {progress.label}
            </span>
            <span className="font-mono text-[11px]">{order.orderCode}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/20">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress.pct}%` }}
              transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
              className="h-full rounded-full bg-white"
            />
          </div>
        </div>
      </div>

      {/* Perforated ticket divider */}
      <div className="relative flex items-center justify-between px-4">
        <span className="-ml-6 h-5 w-5 rounded-full border border-[#E9E0D4] bg-[#FAF8F5]" />
        <div className="w-full border-t-2 border-dashed border-zinc-200" />
        <span className="-mr-6 h-5 w-5 rounded-full border border-[#E9E0D4] bg-[#FAF8F5]" />
      </div>

      {/* QR Code & Animated Visual Ring */}
      <div className="flex flex-col items-center px-6 pt-3 pb-6 text-center">
        <div className="relative flex items-center justify-center p-2">
          {/* Animated conic border around QR code */}
          <div
            className={`absolute inset-0 rounded-[28px] ${
              isActiveLive ? 'animate-qr-ring' : ''
            }`}
            style={{
              background: isCollected
                ? 'conic-gradient(from 0deg, #16A34A, #22C55E, #16A34A)'
                : isReady
                ? 'conic-gradient(from 0deg, #10B981, #F97316, #34D399, #10B981)'
                : `conic-gradient(from 0deg, ${progress.ringColor}, #FDE68A, ${progress.ringColor})`,
              opacity: isCollected ? 0.9 : 0.85,
            }}
          />

          <div className="relative z-10 overflow-hidden rounded-[22px] bg-white p-4 shadow-sm">
            <QRCodeSVG
              value={ticket.qrPayload}
              size={184}
              level="M"
              includeMargin={false}
              bgColor="#FFFFFF"
              fgColor={isCollected ? '#52525B' : '#18181B'}
            />

            {/* Subtle visual scan beam when READY */}
            {isReady && (
              <div className="pointer-events-none absolute inset-x-3 top-3 bottom-3 overflow-hidden">
                <div className="animate-qr-sweep h-0.5 w-full bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_8px_#10B981]" />
              </div>
            )}

            {/* Verified stamp overlay when COLLECTED */}
            {isCollected && (
              <motion.div
                initial={{ opacity: 0, scale: 1.18 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-[1px]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <span className="mt-2 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-800">
                  VERIFIED &amp; COLLECTED
                </span>
                {ticket.verifiedAt && (
                  <span className="mt-1 text-[11px] font-medium text-zinc-500">
                    at {formatTime(ticket.verifiedAt)}
                  </span>
                )}
              </motion.div>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              isCollected
                ? 'bg-emerald-50 text-emerald-700'
                : isReady
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-50 text-amber-800'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {isCollected
              ? 'Ticket Redeemed'
              : isReady
              ? 'Valid for Pickup Now'
              : 'Activates When Order is Ready'}
          </span>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 transition hover:bg-zinc-100"
            title="Copy QR ticket payload for counter verification"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied QR Payload' : ticket.token}
          </button>
        </div>

        <p className="mt-2 flex items-center gap-1 text-[11px] text-zinc-400">
          <Lock className="h-3 w-3" />
          Backend-verified single-use token • Cannot be reused after collection
        </p>

        {/* Compact order items summary inside ticket */}
        <div className="mt-4 w-full rounded-2xl border border-zinc-100 bg-zinc-50/80 p-3.5 text-left">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-700">
            <span>{order.customerName}</span>
            <span>{formatCurrency(order.totalAmount)}</span>
          </div>
          <ul className="mt-2 space-y-1 text-xs text-zinc-600">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.quantity} × {item.name}
                  {item.customizationsSummary ? ` (${item.customizationsSummary})` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
