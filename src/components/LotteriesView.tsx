import { useEffect, useState } from 'react';
import { Car, Plus, Trophy, Trash2, Edit3, X, Upload, Check } from 'lucide-react';
import type { LotteryRecord } from '../types';
import {
  createLottery,
  deleteLottery,
  drawLotteryWinner,
  updateLottery,
} from '../api';
import { LotteryStatusText } from './StatusText';

interface LotteriesViewProps {
  token: string;
  lotteries: LotteryRecord[];
  onMutated: () => Promise<void>;
}

export function LotteriesView({ token, lotteries, onMutated }: LotteriesViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<LotteryRecord | null>(null);
  const [title, setTitle] = useState('');
  const [carModel, setCarModel] = useState('');
  const [ticketPrice, setTicketPrice] = useState('1500');
  const [totalNumbers, setTotalNumbers] = useState('500');
  const [durationDays, setDurationDays] = useState('14');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [featured, setFeatured] = useState(false);
  const [category, setCategory] = useState<'popular' | 'new'>('new');
  const [status, setStatus] = useState<'ACTIVE' | 'CLOSED'>('ACTIVE');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!imageFile) return;
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [imageFile]);

  function openCreate() {
    setEditing(null);
    setTitle('');
    setCarModel('');
    setTicketPrice('1500');
    setTotalNumbers('4000');
    setDurationDays('14');
    setImageFile(null);
    setImagePreviewUrl(null);
    setFeatured(false);
    setCategory('new');
    setStatus('ACTIVE');
    setError(null);
    setShowCreate(true);
  }

  function openEdit(lot: LotteryRecord) {
    setEditing(lot);
    setTitle(lot.title);
    setCarModel(lot.carModel);
    setTicketPrice(String(lot.ticketPrice));
    setTotalNumbers(String(lot.totalNumbers));
    setDurationDays(String(lot.durationDays));
    setImageFile(null);
    setImagePreviewUrl(lot.imageUrl || null);
    setFeatured(Boolean(lot.featured));
    setCategory(lot.category === 'popular' ? 'popular' : 'new');
    setStatus(lot.status === 'CLOSED' ? 'CLOSED' : 'ACTIVE');
    setError(null);
    setShowCreate(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedPool = Number(totalNumbers);
    if (!Number.isInteger(parsedPool) || parsedPool < 10 || parsedPool > 40000) {
      setError('Number pool size must be between 10 and 40,000.');
      return;
    }

    if (!editing && !imageFile) {
      setError('Please select a car photo from your phone gallery.');
      return;
    }

    setBusyId(editing ? editing.id : 'create');
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('carModel', carModel.trim());
      fd.append('ticketPrice', String(Number(ticketPrice)));
      fd.append('totalNumbers', String(parsedPool));
      fd.append('durationDays', String(Number(durationDays)));
      fd.append('featured', featured ? 'true' : 'false');
      fd.append('category', category);
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (editing) {
        if (editing.status !== 'DRAWN') {
          fd.append('status', status);
        }
        await updateLottery(token, editing.id, fd);
      } else {
        await createLottery(token, fd);
      }
      await onMutated();
      setShowCreate(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDraw(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await drawLotteryWinner(token, id);
      await onMutated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await deleteLottery(token, id);
      await onMutated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Car Ekub Draws</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create draws (1–40,000 numbers), adjust duration/pricing/pool size, and run verifiable random number selection.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Car Lottery</span>
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {lotteries.map((lot) => {
          const pct =
            lot.totalNumbers > 0
              ? Math.min(100, Math.round((lot.soldTickets / lot.totalNumbers) * 100))
              : 0;
          const endsAt = new Date(lot.endDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });

          return (
            <div
              key={lot.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="relative h-44 bg-slate-100 border-b border-slate-200">
                {lot.imageUrl ? (
                  <img
                    src={lot.imageUrl}
                    alt={lot.carModel}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <Car className="w-8 h-8" />
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {lot.title}
                        {lot.featured && (
                          <span className="ml-2 text-[11px] font-medium text-amber-700">
                            · Featured
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lot.carModel} · Ends {endsAt}
                      </p>
                    </div>
                    <LotteryStatusText status={lot.status} />
                  </div>

                  <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-200 text-xs">
                    <div>
                      <div className="text-slate-500">Ticket Price</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {lot.ticketPrice.toLocaleString()} ETB
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Sold / Pool (1–{lot.totalNumbers.toLocaleString()})</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {lot.soldTickets.toLocaleString()} / {lot.totalNumbers.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Completion</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {pct}%
                      </div>
                    </div>
                  </div>

                  {lot.status === 'DRAWN' && lot.winningNumber !== undefined ? (
                    <div className="px-3.5 py-2.5 bg-sky-50 border border-sky-200 rounded-lg text-xs text-sky-900">
                      <span className="font-semibold">Winning Number #{lot.winningNumber}</span>
                      {' · '}
                      <span>Holder: {lot.winnerName || 'Verified Subscriber'}</span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">
                      Locked / Pending:{' '}
                      <span className="font-mono text-slate-700">
                        {lot.takenNumbers.length} sold · {(lot.pendingNumbers || []).length} pending
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEdit(lot)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    {lot.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleDraw(lot.id)}
                        disabled={busyId === lot.id || lot.takenNumbers.length === 0}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Draw Winner</span>
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(lot.id)}
                    disabled={busyId === lot.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                {editing ? 'Edit Car Lottery' : 'Create Car Lottery'}
              </h3>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Draw Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Dongfeng Luxury Car"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Model / Color</label>
                <input
                  type="text"
                  required
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  placeholder="e.g. Black Color (2025)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Price (ETB)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={ticketPrice}
                    onChange={(e) => setTicketPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Numbers (1–40k)
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={40000}
                    value={totalNumbers}
                    onChange={(e) => setTotalNumbers(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Days</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Quick Pool Presets (up to 40,000) */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">Quick pool size:</span>
                <div className="flex items-center gap-1.5">
                  {[500, 4000, 10000, 40000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTotalNumbers(String(preset))}
                      className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                        Number(totalNumbers) === preset
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as 'popular' | 'new')}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="popular">Popular</option>
                    <option value="new">New</option>
                  </select>
                </div>
                {editing && editing.status !== 'DRAWN' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'CLOSED')}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>
                ) : (
                  <div className="flex items-end pb-1.5">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={featured}
                        onChange={(e) => setFeatured(e.target.checked)}
                        className="rounded border-slate-300 text-sky-600"
                      />
                      <span>Feature on Home</span>
                    </label>
                  </div>
                )}
              </div>

              {editing && editing.status !== 'DRAWN' && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600"
                  />
                  <span>Feature on Home Hero Card</span>
                </label>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Car Photo from Phone Gallery {editing ? '(optional to replace)' : '*'}
                </label>
                <label className="block cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const picked = e.target.files?.[0] || null;
                      setImageFile(picked);
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  {imagePreviewUrl ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-300 bg-slate-50">
                      <img
                        src={imagePreviewUrl}
                        alt="Car preview"
                        className="w-full h-40 object-cover"
                      />
                      <div className="px-3 py-2 bg-white/95 border-t border-slate-200 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 truncate">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {imageFile ? imageFile.name : 'Current car photo'}
                          </span>
                        </span>
                        <span className="text-sky-600 font-semibold whitespace-nowrap ml-2">
                          Change Photo
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 px-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-500 bg-slate-50 text-center space-y-1.5 transition-colors">
                      <Upload className="w-6 h-6 text-slate-400 mx-auto" />
                      <div className="text-xs font-semibold text-slate-700">
                        Tap to choose car photo from phone gallery
                      </div>
                      <div className="text-[11px] text-slate-500">
                        PNG, JPG, WEBP up to 10MB (Required)
                      </div>
                    </div>
                  )}
                </label>
              </div>

              {error && (
                <div className="px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId !== null}
                  className="px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                >
                  {busyId ? 'Saving...' : editing ? 'Save Changes' : 'Create Lottery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
