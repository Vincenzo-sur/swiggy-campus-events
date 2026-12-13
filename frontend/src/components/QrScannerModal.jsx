import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import jsQR from 'jsqr';
import { Camera, CameraOff, CheckCircle2, QrCode, ShieldAlert, X } from 'lucide-react';
import { api } from '../api/client';
import { formatCurrency } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';

export function QrScannerModal({ stall, open, initialInput = '', onClose, onOrderCollected }) {
  const [qrInput, setQrInput] = useState(initialInput);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [checking, setChecking] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [inspection, setInspection] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQrInput(initialInput || '');
      setInspection(null);
      setError('');
      setSuccessMsg('');
      setCameraError('');
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [open, initialInput]);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const runInspect = async (payloadText) => {
    const clean = (payloadText ?? qrInput).trim();
    if (!clean) {
      setError('Scan a QR code or paste a ticket token first.');
      return;
    }
    setChecking(true);
    setError('');
    setSuccessMsg('');
    setInspection(null);
    try {
      const res = await api.inspectPickupQr(stall.id, clean);
      setInspection(res);
    } catch (err) {
      setError(err.message || 'Ticket validation failed');
    } finally {
      setChecking(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable in this browser. Paste the QR token below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const tick = () => {
        if (!videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code?.data) {
            setQrInput(code.data);
            stopCamera();
            runInspect(code.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCameraError('Unable to access camera. You can still paste or type the QR token below.');
      stopCamera();
    }
  };

  const handleVerifyAndCollect = async () => {
    const clean = qrInput.trim();
    if (!clean) return;
    setVerifying(true);
    setError('');
    try {
      const res = await api.verifyPickupQr(stall.id, clean);
      setSuccessMsg(res.message);
      setInspection(res);
      if (res.order && onOrderCollected) {
        onOrderCollected(res.order);
      }
    } catch (err) {
      setError(err.message || 'Could not complete pickup verification');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AnimatePresence>
      {open && stall && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-zinc-900">Verify Customer Pickup QR</h3>
              <p className="text-xs text-zinc-500">
                {stall.emoji} {stall.name} • Backend State Validation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Camera preview box */}
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950">
            {cameraActive ? (
              <div className="relative">
                <video ref={videoRef} className="h-56 w-full object-cover" muted playsInline />
                <canvas ref={canvasRef} className="hidden" />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-36 w-36 rounded-2xl border-2 border-emerald-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                </div>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl bg-black/70 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Stop Camera
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center px-4 py-7 text-center text-white">
                <Camera className="h-7 w-7 text-zinc-400" />
                <p className="mt-2 text-xs text-zinc-300">
                  Scan customer&apos;s phone QR with your counter camera or paste the QR token below.
                </p>
                <button
                  type="button"
                  onClick={startCamera}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Open Camera Scanner
                </button>
                {cameraError && (
                  <p className="mt-2 text-[11px] text-amber-300">{cameraError}</p>
                )}
              </div>
            )}
          </div>

          {/* Manual / USB scanner input */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-zinc-700">
              Scanned QR Payload or Ticket Token
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={qrInput}
                onChange={(e) => {
                  setQrInput(e.target.value);
                  setError('');
                  setSuccessMsg('');
                }}
                placeholder="SWIGGYEVENTS:v1:FC-...:FCQR-... or FCQR-..."
                className="flex-1 rounded-xl border border-zinc-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
              <button
                type="button"
                disabled={checking}
                onClick={() => runInspect()}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
              >
                {checking ? 'Checking...' : 'Check'}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {inspection && (
            <div
              className={`rounded-2xl border p-4 ${
                inspection.valid
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : 'border-amber-200 bg-amber-50/70'
              }`}
            >
              {!successMsg && (
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-extrabold ${
                      inspection.valid ? 'text-emerald-800' : 'text-amber-900'
                    }`}
                  >
                    {inspection.message}
                  </span>
                  {inspection.order && (
                    <span className="font-mono text-sm font-extrabold text-zinc-900">
                      #{inspection.order.queueNumber}
                    </span>
                  )}
                </div>
              )}

              {inspection.order && (
                <div
                  className={`space-y-1 text-xs text-zinc-700 ${
                    successMsg ? '' : 'mt-3 border-t border-black/10 pt-2.5'
                  }`}
                >
                  <div className="flex justify-between font-bold">
                    <span>
                      {inspection.order.customerName} ({inspection.order.orderCode})
                    </span>
                    <span>{formatCurrency(inspection.order.totalAmount)}</span>
                  </div>
                  {inspection.order.items.map((item) => (
                    <div key={item.id}>
                      {item.quantity} × {item.name}
                      {item.customizationsSummary ? ` — ${item.customizationsSummary}` : ''}
                    </div>
                  ))}
                </div>
              )}

              {inspection.valid && inspection.order?.orderStatus === 'READY' && !successMsg && (
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleVerifyAndCollect}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {verifying ? 'Verifying...' : 'Confirm Handover & Mark Collected'}
                </button>
              )}
            </div>
          )}

          {!inspection && !successMsg && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              disabled={verifying || !qrInput.trim()}
              onClick={handleVerifyAndCollect}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {verifying ? 'Verifying...' : 'Verify QR & Complete Pickup'}
            </motion.button>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
