import { useEffect, useMemo, useRef, useState } from 'react';
import { Shuffle, X } from 'lucide-react';
import type { MiniCopy } from './miniI18n';

interface NumberPickerModalProps {
  totalNumbers: number;
  takenNumbers: number[];
  pendingNumbers: number[];
  quantity: number;
  initialSelected: number[];
  copy: MiniCopy;
  onConfirm: (numbers: number[]) => void;
  onClose: () => void;
}

const COLS = 7;
const ROW_HEIGHT = 48; // 42px button + 6px vertical gap
const OVERSCAN_ROWS = 6;
const MAX_SELECTABLE_CAP = 100;

function formatTicketNum(n: number, totalNumbers: number): string {
  const digits = totalNumbers >= 1000 ? 4 : 3;
  return String(n).padStart(digits, '0');
}

export function NumberPickerModal({
  totalNumbers,
  takenNumbers,
  pendingNumbers,
  quantity,
  initialSelected,
  copy,
  onConfirm,
  onClose,
}: NumberPickerModalProps) {
  const takenSet = useMemo(() => new Set(takenNumbers), [takenNumbers]);
  const pendingSet = useMemo(() => new Set(pendingNumbers), [pendingNumbers]);

  const maxAvailable = Math.max(0, totalNumbers - takenSet.size - pendingSet.size);
  const maxSelectable = Math.min(maxAvailable, MAX_SELECTABLE_CAP);

  const [initialState] = useState<number[]>(() => {
    return initialSelected
      .filter((n) => n >= 1 && n <= totalNumbers && !takenSet.has(n) && !pendingSet.has(n))
      .slice(0, Math.max(1, maxSelectable));
  });

  const [draft, setDraft] = useState<number[]>(initialState);
  const [highlightedNum, setHighlightedNum] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(440);

  const totalRows = Math.max(1, Math.ceil(totalNumbers / COLS));
  const totalHeight = totalRows * ROW_HEIGHT;
  const startRow = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN_ROWS);
  const endRow = Math.min(
    totalRows - 1,
    Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + OVERSCAN_ROWS,
  );

  // Measure viewport and scroll near existing selection or first open number (without selecting it)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    setViewportHeight(el.clientHeight || 440);

    let focusNum: number | null = initialState.length > 0 ? initialState[0] : null;
    if (focusNum === null) {
      for (let n = 1; n <= totalNumbers; n++) {
        if (!takenSet.has(n) && !pendingSet.has(n)) {
          focusNum = n;
          break;
        }
      }
    }

    if (focusNum !== null) {
      const targetRow = Math.floor((focusNum - 1) / COLS);
      if (targetRow > 3) {
        const nextTop = Math.max(0, targetRow * ROW_HEIGHT - ROW_HEIGHT * 2);
        el.scrollTop = nextTop;
        setScrollTop(nextTop);
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (scrollRef.current) {
          setViewportHeight(scrollRef.current.clientHeight || 440);
        }
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [initialState, totalNumbers, takenSet, pendingSet]);

  useEffect(() => {
    if (highlightedNum === null) return;
    const t = setTimeout(() => setHighlightedNum(null), 1600);
    return () => clearTimeout(t);
  }, [highlightedNum]);

  function handleToggle(num: number) {
    if (takenSet.has(num) || pendingSet.has(num)) return;
    if (draft.includes(num)) {
      setDraft(draft.filter((x) => x !== num));
      return;
    }
    if (maxSelectable <= 0) return;
    if (draft.length >= maxSelectable) {
      setDraft([...draft.slice(1), num].sort((a, b) => a - b));
    } else {
      setDraft([...draft, num].sort((a, b) => a - b));
    }
  }

  function handleShuffle() {
    const picked = new Set<number>();
    let attempts = 0;
    const target = Math.min(maxSelectable, Math.max(1, draft.length || quantity));

    if (totalNumbers <= 5000) {
      const free: number[] = [];
      for (let n = 1; n <= totalNumbers; n++) {
        if (!takenSet.has(n) && !pendingSet.has(n)) free.push(n);
      }
      while (picked.size < target && free.length > 0) {
        const idx = Math.floor(Math.random() * free.length);
        picked.add(free.splice(idx, 1)[0]);
      }
    } else {
      while (picked.size < target && attempts < target * 40 + 500) {
        attempts++;
        const candidate = 1 + Math.floor(Math.random() * totalNumbers);
        if (!takenSet.has(candidate) && !pendingSet.has(candidate) && !picked.has(candidate)) {
          picked.add(candidate);
        }
      }
      if (picked.size < target) {
        for (let n = 1; n <= totalNumbers && picked.size < target; n++) {
          if (!takenSet.has(n) && !pendingSet.has(n)) picked.add(n);
        }
      }
    }

    const sorted = Array.from(picked).sort((a, b) => a - b);
    setDraft(sorted);
    if (sorted.length > 0) {
      setHighlightedNum(sorted[0]);
      const el = scrollRef.current;
      if (el) {
        const targetRow = Math.floor((sorted[0] - 1) / COLS);
        const nextTop = Math.max(0, targetRow * ROW_HEIGHT - 96);
        el.scrollTo({ top: nextTop, behavior: 'smooth' });
      }
    }
  }

  const targetSummary = Math.max(quantity, draft.length);
  const remainingToPick = Math.max(0, 1 - draft.length);
  const canConfirm = draft.length >= 1;
  const textSizeClass = totalNumbers >= 10000 ? 'text-[10px]' : 'text-xs';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.chooseNumbersTitle}
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0D1A12] border border-emerald-200 dark:border-[#1B3324] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header (matches screenshot 22-11-48) */}
        <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              {copy.chooseNumbersTitle}
            </h2>
            <p className="text-xs font-semibold text-amber-600 dark:text-[#F5B71A] mt-0.5 tabular-nums">
              {draft.length} of {targetSummary} numbers selected
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShuffle}
              title={copy.quickPick}
              aria-label={copy.quickPick}
              className="w-9 h-9 rounded-full bg-amber-500/15 dark:bg-[#19281E] border border-amber-500/35 dark:border-[#2B4333] text-amber-600 dark:text-[#F5B71A] hover:bg-amber-500/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1C2A21] text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#26382C] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Legend (Selected + Taken / Sold, plus Pending if active) */}
        <div className="px-5 pb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium shrink-0">
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <span className="w-3 h-3 rounded-full bg-[#F7C61D] shrink-0" />
            <span>{copy.legendSelected}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <span className="w-3 h-3 rounded-full bg-[#D91616] shrink-0" />
            <span>{copy.legendSold}</span>
          </div>
          {pendingSet.size > 0 && (
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-[#F59E0B]">
              <span className="w-3 h-3 rounded-full bg-[#F59E0B] shrink-0" />
              <span>{copy.legendPending}</span>
            </div>
          )}
        </div>

        {/* Continuous Virtualized 7-Column Scrollable Grid (0001 to 4,000+) */}
        <div
          ref={scrollRef}
          onScroll={(e) => {
            setScrollTop(e.currentTarget.scrollTop);
            if (e.currentTarget.clientHeight !== viewportHeight) {
              setViewportHeight(e.currentTarget.clientHeight);
            }
          }}
          className="px-4 pb-3 overflow-y-auto flex-1 min-h-0 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#F5B71A]"
        >
          <div className="relative w-full" style={{ height: totalHeight }}>
            <div
              className="absolute inset-x-0 top-0 space-y-1.5"
              style={{ transform: `translateY(${startRow * ROW_HEIGHT}px)` }}
            >
              {Array.from({ length: endRow - startRow + 1 }, (_, rIdx) => {
                const rowIndex = startRow + rIdx;
                const rowStart = rowIndex * COLS + 1;
                return (
                  <div key={rowIndex} className="grid grid-cols-7 gap-1.5 h-[42px]">
                    {Array.from({ length: COLS }, (_, cIdx) => {
                      const num = rowStart + cIdx;
                      if (num > totalNumbers) {
                        return <div key={`empty-${cIdx}`} />;
                      }

                      const isSold = takenSet.has(num);
                      const isPending = !isSold && pendingSet.has(num);
                      const isPicked = !isSold && !isPending && draft.includes(num);
                      const isJumped = highlightedNum === num;

                      let cellClass =
                        'bg-slate-100 dark:bg-[#15221B] border-slate-200 dark:border-[#213429] text-slate-800 dark:text-slate-100 hover:border-[#F7C61D] cursor-pointer';
                      if (isSold) {
                        cellClass =
                          'bg-[#D91616] border-[#EF4444]/40 text-white cursor-not-allowed';
                      } else if (isPending) {
                        cellClass =
                          'bg-[#4A3208] border-[#F59E0B]/60 text-[#FCD34D] cursor-not-allowed';
                      } else if (isPicked) {
                        cellClass =
                          'bg-[#F7C61D] border-[#FDE047] text-[#090909] font-bold cursor-pointer shadow-[0_0_12px_rgba(247,198,29,0.35)]';
                      }

                      return (
                        <button
                          key={num}
                          type="button"
                          disabled={isSold || isPending}
                          onClick={() => handleToggle(num)}
                          className={`h-[42px] rounded-xl border font-mono ${textSizeClass} font-semibold tabular-nums transition-colors flex items-center justify-center ${cellClass} ${
                            isJumped ? 'ring-2 ring-white' : ''
                          }`}
                        >
                          {formatTicketNum(num, totalNumbers)}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Emerald Done Button (matches screenshot 22-11-48) */}
        <div className="p-4 pt-2 border-t border-slate-200 dark:border-[#192A20] bg-slate-50/80 dark:bg-[#0D1A12] shrink-0">
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => canConfirm && onConfirm(draft)}
            className={`w-full min-h-[50px] px-5 py-3 rounded-2xl text-base font-bold transition-colors ${
              canConfirm
                ? 'bg-[#17C97E] hover:bg-[#1ED889] text-white cursor-pointer shadow-[0_6px_22px_-4px_rgba(23,201,126,0.4)]'
                : 'bg-slate-200 dark:bg-[#1D2126] text-slate-500 dark:text-[#7A8490] cursor-not-allowed'
            }`}
          >
            {canConfirm
              ? (copy.doneBtn || 'Done ✓')
              : `${copy.selectMorePrefix} ${remainingToPick} ${
                  remainingToPick === 1 ? copy.moreNumberSingle : copy.moreNumberPlural
                }`}
          </button>
        </div>
      </div>
    </div>
  );
}
