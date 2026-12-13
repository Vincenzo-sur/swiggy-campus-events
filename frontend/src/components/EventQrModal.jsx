import { AnimatePresence, motion } from 'framer-motion';
import { QrCode, Sparkles, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { SPRING_SNAPPY } from '../utils/motion';

export function EventQrModal({ open, onClose }) {
  const eventUrl = typeof window !== 'undefined' ? `${window.location.origin}/?event=campus-fest` : 'http://localhost:5173/';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={SPRING_SNAPPY}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#FC8019] to-orange-600 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-white/80">
                    Step 01 • Event Entry
                  </div>
                  <h3 className="text-base font-extrabold">Swiggy Campus Events QR</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center p-6 text-center">
              <div className="rounded-2xl border border-[#EDE3D6] bg-[#FAF8F5] p-4 shadow-inner">
                <QRCodeSVG value={eventUrl} size={180} level="M" bgColor="#FAF8F5" fgColor="#18181B" />
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#E56800]">
                <Sparkles className="h-3.5 w-3.5" />
                No App Download Required
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                Students scan this standee QR at the campus food court to browse live queues, order
                across stalls, and receive digital pickup tokens.
              </p>
              <div className="mt-3 w-full truncate rounded-xl bg-zinc-100 px-3 py-2 font-mono text-[11px] text-zinc-600">
                {eventUrl}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
