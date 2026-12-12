import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  FileImage,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { TicketRecord } from '../types';
import { fetchReceiptBlobUrl } from '../api';

interface ReceiptViewerModalProps {
  token: string;
  ticket: TicketRecord;
  conflicts?: number[];
  busy?: boolean;
  onClose: () => void;
  onApprove?: (orderId: string) => Promise<void>;
  onReject?: (orderId: string) => Promise<void>;
}

const ZOOM_STEPS = [
  { label: 'Fit', imgClass: 'max-w-full max-h-[82vh] w-auto h-auto object-contain' },
  { label: '100%', imgClass: 'w-auto max-w-none h-auto' },
  { label: '150%', imgClass: 'w-[150%] max-w-none h-auto' },
  { label: '200%', imgClass: 'w-[200%] max-w-none h-auto' },
] as const;

const MAX_DISPLAY_NUMBERS = 60;

export function ReceiptViewerModal({
  token,
  ticket,
  conflicts = [],
  busy = false,
  onClose,
  onApprove,
  onReject,
}: ReceiptViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(ticket.receiptUrl));
  const [fullScreen, setFullScreen] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;

    if (!ticket.receiptUrl) {
      setBlobUrl(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setBlobUrl(null);
    fetchReceiptBlobUrl(token, ticket.receiptUrl)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setBlobUrl(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [token, ticket.receiptUrl]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (fullScreen) {
          setFullScreen(false);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullScreen, onClose]);

  const shownNumbers = ticket.selectedNumbers.slice(0, MAX_DISPLAY_NUMBERS).map((n) => `#${n}`).join(', ');
  const remainingCount = Math.max(0, ticket.selectedNumbers.length - MAX_DISPLAY_NUMBERS);
  const currentZoom = ZOOM_STEPS[zoomIndex];

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xl max-h-[92vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 truncate">
                Order {ticket.orderId}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {ticket.fullName} · {ticket.phoneNumber} · {ticket.senderAccount}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt modal"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4 overflow-y-auto">
            {loading ? (
              <div className="h-72 bg-slate-100 rounded-lg animate-pulse" />
            ) : blobUrl ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Click the image to expand full screen
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setZoomIndex(0);
                      setFullScreen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>View Full Receipt Image</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setZoomIndex(0);
                    setFullScreen(true);
                  }}
                  title="Click to view full receipt image"
                  className="group relative w-full rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <img
                    src={blobUrl}
                    alt="Uploaded payment receipt"
                    className="w-full max-h-[52vh] object-contain"
                  />
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-white bg-slate-900/75 rounded-md opacity-90 group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="w-3 h-3" />
                    <span>Full Receipt</span>
                  </span>
                </button>
              </div>
            ) : (
              <div className="h-44 bg-slate-50 border border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-500 gap-2">
                <FileImage className="w-6 h-6 text-slate-400" />
                <span className="text-xs">No image attachment stored for this order</span>
              </div>
            )}

            <div className="text-xs text-slate-600 space-y-1.5 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <div>
                <span className="font-medium text-slate-800">Car Lottery: </span>
                <span>{ticket.lotteryTitle}</span>
              </div>
              <div>
                <span className="font-medium text-slate-800">
                  Selected Numbers ({ticket.selectedNumbers.length.toLocaleString()}):{' '}
                </span>
                <span className="font-mono break-all">
                  {shownNumbers}
                  {remainingCount > 0 ? ` (+${remainingCount.toLocaleString()} more)` : ''}
                </span>
              </div>
              <div>
                <span className="font-medium text-slate-800">Total Amount: </span>
                <span className="font-mono font-semibold text-slate-900">
                  {ticket.totalPrice.toLocaleString()} ETB
                </span>
              </div>
              {conflicts.length > 0 && (
                <div className="flex items-center gap-1.5 text-red-700 pt-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Number conflict detected: {conflicts.slice(0, 20).map((n) => `#${n}`).join(', ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {ticket.status === 'PENDING REVIEW' && (onApprove || onReject) && (
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2">
              {onReject && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await onReject(ticket.orderId);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-slate-300 rounded-lg hover:bg-red-50 disabled:opacity-40 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              )}
              {onApprove && (
                <button
                  type="button"
                  disabled={busy || conflicts.length > 0}
                  onClick={async () => {
                    await onApprove(ticket.orderId);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve Order</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Zoomable Receipt Lightbox */}
      {fullScreen && blobUrl && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/95 flex flex-col"
          onClick={() => setFullScreen(false)}
        >
          <div
            className="px-4 py-3 border-b border-white/10 bg-slate-950/90 flex flex-wrap items-center justify-between gap-3 text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">
                {ticket.orderId} · {ticket.fullName}
              </div>
              <div className="text-xs text-slate-300 truncate">
                {ticket.totalPrice.toLocaleString()} ETB · {ticket.senderAccount}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1 bg-white/10 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
                  disabled={zoomIndex === 0}
                  aria-label="Zoom out"
                  className="p-1.5 text-white hover:bg-white/10 rounded disabled:opacity-35 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums min-w-[3.2rem] text-center">
                  {currentZoom.label}
                </span>
                <button
                  type="button"
                  onClick={() => setZoomIndex((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))}
                  disabled={zoomIndex === ZOOM_STEPS.length - 1}
                  aria-label="Zoom in"
                  className="p-1.5 text-white hover:bg-white/10 rounded disabled:opacity-35 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                {zoomIndex !== 0 && (
                  <button
                    type="button"
                    onClick={() => setZoomIndex(0)}
                    aria-label="Reset zoom"
                    className="p-1.5 text-white hover:bg-white/10 rounded cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {ticket.status === 'PENDING REVIEW' && onReject && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await onReject(ticket.orderId);
                    setFullScreen(false);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-200 bg-red-950/70 border border-red-500/40 rounded-lg hover:bg-red-900/70 disabled:opacity-40 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              )}
              {ticket.status === 'PENDING REVIEW' && onApprove && (
                <button
                  type="button"
                  disabled={busy || conflicts.length > 0}
                  onClick={async () => {
                    await onApprove(ticket.orderId);
                    setFullScreen(false);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setFullScreen(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div
            className={`flex-1 overflow-auto p-4 flex ${
              zoomIndex === 0 ? 'items-center justify-center' : 'items-start justify-center'
            }`}
          >
            <img
              src={blobUrl}
              alt="Full payment receipt"
              onClick={(e) => e.stopPropagation()}
              className={`${currentZoom.imgClass} rounded shadow-2xl select-none`}
            />
          </div>
        </div>
      )}
    </>
  );
}
