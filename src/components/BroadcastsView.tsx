import { useEffect, useState } from 'react';
import { Send, CheckCircle2, Upload, Image as ImageIcon, X, Car } from 'lucide-react';
import type { BroadcastLog, LanguageCode, LotteryRecord, UserRecord } from '../types';
import { sendBroadcast } from '../api';
import { languageLabel } from './StatusText';

interface BroadcastsViewProps {
  token: string;
  users: UserRecord[];
  lotteries?: LotteryRecord[];
  broadcasts: BroadcastLog[];
  onSent: () => Promise<void>;
}

const TEMPLATES: Record<LanguageCode, string> = {
  or: '🚨 *Carraan Haaraan Banameera!*\nToyota Corolla Cross Hybrid #12 irratti lakkoofsa keessan filadhaa.',
  am: '🚨 *አዲስ የመኪና እቁብ ተከፍቷል!*\nመተግበሪያውን በመክፈት የእድል ቁጥርዎን አሁኑኑ ይምረጡ።',
  en: '🚨 *New Car Ekub Open!*\nOpen the Mini App now to lock your lucky numbers before slots fill up.',
};

export function BroadcastsView({
  token,
  users,
  lotteries = [],
  broadcasts,
  onSent,
}: BroadcastsViewProps) {
  const activeLotteries = lotteries.filter((l) => l.status === 'ACTIVE');
  const [message, setMessage] = useState(TEMPLATES.en);
  const [languageFilter, setLanguageFilter] = useState<'all' | LanguageCode>('all');
  const [imageMode, setImageMode] = useState<'gallery' | 'lottery'>('gallery');
  const [selectedLotteryId, setSelectedLotteryId] = useState<string>(activeLotteries[0]?.id || '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [activeBroadcastId, setActiveBroadcastId] = useState<string | null>(null);
  const [resultNotice, setResultNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedLotteryId && activeLotteries[0]?.id) {
      setSelectedLotteryId(activeLotteries[0].id);
    }
  }, [activeLotteries, selectedLotteryId]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [imageFile]);

  const hasRecentInProgress = broadcasts.some((b) => {
    const processed = b.delivered + b.failed + b.blocked;
    if (b.totalTargets <= 0 || processed >= b.totalTargets) return false;
    const ageMs = Date.now() - new Date(b.createdAt).getTime();
    return Number.isFinite(ageMs) && ageMs < 30 * 60 * 1000;
  });

  useEffect(() => {
    if (activeBroadcastId) {
      const tracked = broadcasts.find((b) => b.id === activeBroadcastId);
      if (tracked && tracked.delivered + tracked.failed + tracked.blocked >= tracked.totalTargets) {
        setResultNotice(
          `Broadcast completed: ${tracked.delivered} delivered (${tracked.blocked} blocked, ${tracked.failed} failed).`,
        );
        setActiveBroadcastId(null);
      }
    }
  }, [activeBroadcastId, broadcasts]);

  useEffect(() => {
    if (!activeBroadcastId && !hasRecentInProgress) return;
    const timer = window.setInterval(() => {
      void onSent().catch(() => {
        // Ignore transient polling failures
      });
    }, 2500);
    return () => {
      window.clearInterval(timer);
    };
  }, [activeBroadcastId, hasRecentInProgress, onSent]);

  const selectedLottery =
    activeLotteries.find((l) => l.id === selectedLotteryId) || activeLotteries[0] || null;

  const eligibleUsers = users.filter((u) => {
    if (u.isBlocked) return false;
    if (languageFilter !== 'all' && u.language !== languageFilter) return false;
    return true;
  });

  const activePreviewSrc =
    imageMode === 'gallery' ? imagePreviewUrl : selectedLottery?.imageUrl || null;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    if (imageMode === 'gallery' && !imageFile) {
      setError('Please choose a car photo from your phone gallery.');
      return;
    }
    if (imageMode === 'lottery' && !selectedLottery) {
      setError('Please select an active Home Page car.');
      return;
    }

    setSending(true);
    setError(null);
    setResultNotice(null);
    try {
      const fd = new FormData();
      fd.append('message', message.trim());
      fd.append('languageFilter', languageFilter);
      fd.append('imageMode', imageMode);
      if (imageMode === 'gallery' && imageFile) {
        fd.append('image', imageFile);
      } else if (imageMode === 'lottery' && selectedLottery) {
        fd.append('lotteryId', selectedLottery.id);
      }

      const res = await sendBroadcast(token, fd);
      const processed = res.log.delivered + res.log.failed + res.log.blocked;
      if (processed < res.log.totalTargets) {
        setActiveBroadcastId(res.log.id);
        setResultNotice(
          `Broadcast started for ${res.log.totalTargets} subscribers — delivering in background (~25/sec). Counts update below automatically.`,
        );
      } else {
        setActiveBroadcastId(null);
        setResultNotice(
          `Broadcast sent to ${res.log.delivered} subscribers (${res.log.blocked} blocked, ${res.log.failed} failed).`,
        );
      }
      if (imageMode === 'gallery') {
        setImageFile(null);
      }
      await onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Rate-Limited Broadcast Composer
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Batches 25 messages per second with flood-wait protection and automatic blocked-user tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'or', 'am', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguageFilter(lang)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    languageFilter === lang
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'all' ? 'All Subscribers' : languageLabel(lang)}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-600 font-mono tabular-nums">
              {eligibleUsers.length} eligible recipients
            </div>
          </div>

          {/* Required Car Image Source */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-700">
                Announcement Photo (Required)
              </label>
              {activeLotteries.length > 0 && (
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setImageMode('gallery');
                      setError(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      imageMode === 'gallery'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Phone Gallery
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImageMode('lottery');
                      setError(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      imageMode === 'lottery'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Home Page Car
                  </button>
                </div>
              )}
            </div>

            {imageMode === 'gallery' ? (
              <div className="border border-dashed border-slate-300 rounded-lg p-3 bg-slate-50/70">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {imagePreviewUrl ? (
                      <img
                        src={imagePreviewUrl}
                        alt="Selected announcement"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-800 truncate">
                        {imageFile ? imageFile.name : 'Select photo from phone gallery (Required)'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        JPG, PNG, or WEBP up to 10MB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {imageFile && (
                      <button
                        type="button"
                        onClick={() => setImageFile(null)}
                        title="Remove selected image"
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{imageFile ? 'Change Photo' : 'Choose Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setImageFile(file);
                          setError(null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                    <Car className="w-3.5 h-3.5 text-sky-600" />
                    <span>Pick Home Page Car Photo</span>
                  </span>
                  {selectedLottery && (
                    <button
                      type="button"
                      onClick={() =>
                        setMessage(
                          `🚨 *${selectedLottery.title}*\n${selectedLottery.carModel}\n🎟️ Ticket Price: ${selectedLottery.ticketPrice.toLocaleString()} ETB\n\nOpen the Mini App now to choose your lucky numbers!`,
                        )
                      }
                      className="text-[11px] font-medium text-sky-600 hover:text-sky-700 cursor-pointer"
                    >
                      Fill car text
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeLotteries.map((lot) => {
                    const active = lot.id === selectedLottery?.id;
                    return (
                      <button
                        key={lot.id}
                        type="button"
                        onClick={() => {
                          setSelectedLotteryId(lot.id);
                          setError(null);
                        }}
                        className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-400/40'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <img
                          src={lot.imageUrl}
                          alt={lot.title}
                          className="w-11 h-11 rounded-md object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {lot.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{lot.carModel}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Insert sample:</span>
            {(['or', 'am', 'en'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setMessage(TEMPLATES[code])}
                className="text-sky-600 hover:text-sky-700 font-medium cursor-pointer"
              >
                {languageLabel(code)}
              </button>
            ))}
          </div>

          <textarea
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your Telegram Markdown announcement..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
          />

          {error && (
            <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          {resultNotice && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 bg-green-50 border border-green-200 rounded-lg text-xs text-green-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{resultNotice}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={
                sending ||
                !message.trim() ||
                eligibleUsers.length === 0 ||
                (imageMode === 'gallery' && !imageFile) ||
                (imageMode === 'lottery' && !selectedLottery)
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Broadcasting...' : 'Send Broadcast'}</span>
            </button>
          </div>
        </form>

        {/* Preview */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Telegram Delivery Preview</h3>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {activePreviewSrc ? (
                <img
                  src={activePreviewSrc}
                  alt="Broadcast car preview"
                  className="w-full max-h-56 object-cover"
                />
              ) : (
                <div className="h-40 bg-slate-100 flex flex-col items-center justify-center gap-1.5 text-slate-400">
                  <ImageIcon className="w-6 h-6" />
                  <span className="text-xs">Select a photo from phone gallery</span>
                </div>
              )}
              <div className="p-3.5 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {message || 'Your message preview appears here...'}
              </div>
            </div>
            <div className="w-full py-2 px-3 bg-white border border-slate-300 rounded-lg text-center text-xs font-semibold text-slate-800">
              🚗 Open App
            </div>
            <div className="pt-1 text-xs text-slate-500">
              Target group:{' '}
              <span className="font-medium text-slate-700">
                {languageFilter === 'all' ? 'All Active Languages' : languageLabel(languageFilter)}
              </span>
              {' · '}
              <span className="font-mono tabular-nums">{message.length} chars</span>
            </div>
          </div>
        </div>
      </div>

      {/* History */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Broadcast Delivery Log</h3>
        </div>
        {broadcasts.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No broadcasts have been dispatched yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Image</th>
                  <th className="py-3 px-4">Message</th>
                  <th className="py-3 px-4">Audience</th>
                  <th className="py-3 px-4 text-right">Delivered</th>
                  <th className="py-3 px-4 text-right">Blocked</th>
                  <th className="py-3 px-4 text-right">Failed</th>
                  <th className="py-3 px-5">Sent By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {broadcasts.map((log) => {
                  const processed = log.delivered + log.failed + log.blocked;
                  const isSending =
                    log.totalTargets > 0 &&
                    processed < log.totalTargets &&
                    Date.now() - new Date(log.createdAt).getTime() < 30 * 60 * 1000;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        {log.imageUrl ? (
                          <img
                            src={log.imageUrl}
                            alt="Broadcast"
                            className="w-9 h-9 rounded-md object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-800 max-w-md truncate">
                        {log.message}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {log.languageFilter === 'all' ? 'All' : languageLabel(log.languageFilter)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-green-700 tabular-nums whitespace-nowrap">
                        {isSending ? `${log.delivered} / ${log.totalTargets}` : log.delivered}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-amber-700 tabular-nums">
                        {log.blocked}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-red-700 tabular-nums">
                        {log.failed}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-500 whitespace-nowrap">
                        {log.sentBy}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
