import { useState, useMemo, useEffect } from 'react';
import WebApp from '@twa-dev/sdk';
import {
  ArrowLeft,
  Star,
  Zap,
  Minus,
  Plus,
  Upload,
  CheckCircle2,
  Copy,
  Check,
  Car,
  X,
  User,
  Phone,
  Landmark,
} from 'lucide-react';
import type { LotteryRecord, PaymentAccount, TicketRecord } from '../types';
import type { MiniCopy } from './miniI18n';
import { CountdownTimer } from './CountdownTimer';
import { NumberPickerModal } from './NumberPickerModal';
import { createTicketOrder, fetchPublicPaymentAccounts } from '../api';

interface LotteryDetailModalProps {
  lottery: LotteryRecord;
  copy: MiniCopy;
  userTelegramId: string;
  userName: string;
  userPhone: string;
  onClose: () => void;
  onOrderCreated: (
    ticket: TicketRecord,
    buyer?: { fullName: string; phoneNumber: string },
  ) => void;
}

const DEFAULT_BANK_ACCOUNTS: PaymentAccount[] = [
  { id: 'telebirr', bank: 'Tele Birr', holder: 'Getachew Fikadu Jirata', acct: '0900835633', enabled: true },
  {
    id: 'cbe',
    bank: 'CBE',
    holder: 'Getachew Fikadu Jirata',
    acct: '1000817808305',
    enabled: true,
  },
  { id: 'boa', bank: 'BOA', holder: 'Getachew Fikadu Jirata', acct: '269980524', enabled: true },
];

const MAX_PREVIEW_CHIPS = 60;

function pickRandomFree(lot: LotteryRecord, count: number): number[] {
  const blocked = new Set([...(lot.takenNumbers || []), ...(lot.pendingNumbers || [])]);
  const free: number[] = [];
  for (let n = 1; n <= lot.totalNumbers; n++) {
    if (!blocked.has(n)) free.push(n);
  }
  const target = Math.min(Math.max(0, count), free.length);
  for (let i = 0; i < target; i++) {
    const j = i + Math.floor(Math.random() * (free.length - i));
    const tmp = free[i];
    free[i] = free[j];
    free[j] = tmp;
  }
  return free.slice(0, target).sort((a, b) => a - b);
}

export function LotteryDetailModal({
  lottery,
  copy,
  userTelegramId,
  userName,
  userPhone,
  onClose,
  onOrderCreated,
}: LotteryDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [mode, setMode] = useState<'quick' | 'select'>('select');
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);

  const [fullName, setFullName] = useState(userName || '');
  const [phoneNumber, setPhoneNumber] = useState(
    userPhone ? userPhone.replace(/^\+/, '') : '',
  );
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [bankAccounts, setBankAccounts] = useState<PaymentAccount[]>(DEFAULT_BANK_ACCOUNTS);
  const [senderAccount, setSenderAccount] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<TicketRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedBank, setCopiedBank] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const isTelegramEnv = Boolean(typeof window !== 'undefined' && WebApp.initData);

  useEffect(() => {
    if (!receiptFile) {
      setReceiptPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(receiptFile);
    setReceiptPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [receiptFile]);

  useEffect(() => {
    try {
      if (WebApp.initData && WebApp.BackButton) {
        WebApp.BackButton.show();
        WebApp.BackButton.onClick(onClose);
        return () => {
          WebApp.BackButton.offClick(onClose);
          WebApp.BackButton.hide();
        };
      }
    } catch {
      // Ignore outside Telegram
    }
  }, [onClose]);

  useEffect(() => {
    fetchPublicPaymentAccounts()
      .then((res) => {
        if (res.accounts && res.accounts.length > 0) {
          setBankAccounts(res.accounts);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (userName) {
      setFullName((prev) => prev || userName);
    }
  }, [userName]);

  useEffect(() => {
    if (userPhone) {
      setPhoneNumber(userPhone.replace(/^\+/, ''));
    }
  }, [userPhone]);

  const pendingNumbers = useMemo(() => lottery.pendingNumbers || [], [lottery.pendingNumbers]);
  const unavailableCount = useMemo(() => {
    const s = new Set([...lottery.takenNumbers, ...pendingNumbers]);
    return s.size;
  }, [lottery.takenNumbers, pendingNumbers]);

  const remaining = Math.max(0, lottery.totalNumbers - lottery.soldTickets);
  const availableToPick = Math.max(0, lottery.totalNumbers - unavailableCount);

  const activeCount = selectedNumbers.length > 0 ? selectedNumbers.length : quantity;
  const displayedTotalBirr = activeCount * lottery.ticketPrice;
  const totalPrice = (selectedNumbers.length > 0 ? selectedNumbers.length : quantity) * lottery.ticketPrice;
  const pctFilled =
    lottery.totalNumbers > 0
      ? Math.min(100, Math.round((lottery.soldTickets / lottery.totalNumbers) * 100))
      : 0;

  function applyQuantity(desired: number) {
    const cap = Math.max(1, availableToPick || 1);
    const next = Math.max(1, Math.min(cap, Math.floor(desired) || 1));
    setQuantity(next);
    if (selectedNumbers.length === 0) return;
    if (mode === 'quick') {
      setSelectedNumbers(pickRandomFree(lottery, next));
    } else if (selectedNumbers.length > next) {
      setSelectedNumbers(selectedNumbers.slice(0, next));
    } else if (selectedNumbers.length < next) {
      const blocked = new Set([
        ...(lottery.takenNumbers || []),
        ...(lottery.pendingNumbers || []),
        ...selectedNumbers,
      ]);
      const extra: number[] = [];
      for (let n = 1; n <= lottery.totalNumbers && selectedNumbers.length + extra.length < next; n++) {
        if (!blocked.has(n)) extra.push(n);
      }
      setSelectedNumbers([...selectedNumbers, ...extra].sort((a, b) => a - b));
    }
  }

  function handleQtyChange(delta: number) {
    applyQuantity(quantity + delta);
  }

  function handleQuickPick() {
    setMode('quick');
    setSelectedNumbers(pickRandomFree(lottery, Math.max(1, quantity)));
  }

  function handleOpenNumberPicker() {
    setMode('select');
    setPickerOpen(true);
  }

  function handleOpenPurchase() {
    if (selectedNumbers.length === 0) {
      handleOpenNumberPicker();
      return;
    }
    setError(null);
    setCheckoutStep(1);
    setPurchaseOpen(true);
  }

  async function handleSelectBank(id: string, acct: string) {
    setSelectedPaymentId(id);
    await navigator.clipboard.writeText(acct);
    setCopiedBank(acct);
    setTimeout(() => setCopiedBank(null), 1500);
  }

  function handleStep1Continue() {
    setError(null);
    const cleanName = fullName.trim();
    const cleanDigits = phoneNumber.replace(/\D/g, '');
    if (cleanName.length < 2 || cleanDigits.length < 9) {
      setError('Please enter your real full name and a valid phone number.');
      return;
    }
    setCheckoutStep(2);
  }

  function handleStep2Continue() {
    setError(null);
    if (!receiptFile) {
      setError(copy.receiptRequiredError);
      return;
    }
    setCheckoutStep(3);
  }

  async function handleSubmitOrder() {
    setError(null);
    if (selectedNumbers.length === 0) {
      setError('Select at least one lucky number.');
      return;
    }
    if (!fullName.trim() || !phoneNumber.trim()) {
      setError('Full name and phone number are required.');
      return;
    }
    if (!receiptFile) {
      setError(copy.receiptRequiredError);
      return;
    }

    const chosenBank = bankAccounts.find((b) => b.id === selectedPaymentId);

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('lotteryId', lottery.id);
      fd.append('telegramId', userTelegramId);
      fd.append('fullName', fullName.trim());
      fd.append('phoneNumber', phoneNumber.trim());
      fd.append('selectedNumbers', JSON.stringify(selectedNumbers));
      fd.append('isQuickPick', String(mode === 'quick'));
      fd.append('ticketCount', String(selectedNumbers.length));
      fd.append('totalPrice', String(totalPrice));
      if (chosenBank) {
        fd.append('paymentMethod', chosenBank.bank);
      }
      if (senderAccount.trim()) {
        fd.append('senderAccount', senderAccount.trim());
      }
      if (receiptFile) {
        fd.append('receipt', receiptFile);
      }

      const res = await createTicketOrder(fd);
      setPurchaseOpen(false);
      setSubmittedTicket(res.ticket);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 pb-16">
      {/* Top Full-Bleed Vehicle Hero (clean match to screenshot 21-54-13) */}
      <div className="relative h-72 sm:h-80 sm:rounded-3xl overflow-hidden bg-slate-200 dark:bg-[#111211]">
        {lottery.imageUrl && !imgFailed ? (
          <img
            src={lottery.imageUrl}
            alt={lottery.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            <Car className="w-12 h-12" />
          </div>
        )}

        {/* Bottom fade into dark canvas */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-50 dark:from-[#090909] to-transparent pointer-events-none" />

        {/* Back button only in web preview outside Telegram (Telegram uses native BackButton) */}
        {!isTelegramEnv && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="absolute top-3 left-3 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        {/* Bottom-right Rating Pill */}
        <div className="absolute bottom-4 right-4 px-2.5 py-1 rounded-lg bg-black/80 border border-white/10 text-white text-xs font-semibold flex items-center gap-1 font-mono tabular-nums">
          <div className="flex items-center gap-0.5 text-[#F5B71A]">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="w-3 h-3 fill-[#F5B71A]" />
            ))}
          </div>
          <span className="ml-1">{(lottery.rating ?? 5).toFixed(1)}</span>
        </div>
      </div>

      {/* Title & Countdown + Ticket Card (exact match to screenshot 21-54-13) */}
      <div className="px-4 sm:px-0 space-y-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {lottery.title}
          </h2>
          <p className="text-sm font-medium text-emerald-700 dark:text-[#2EE086] mt-0.5">
            {lottery.carModel}
          </p>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-3xl bg-emerald-50/80 dark:bg-[#082217] border border-emerald-200/80 dark:border-[#10422D]">
            <CountdownTimer endDate={lottery.endDate} copy={copy} compact showFlame />
          </div>

          <div className="p-5 rounded-3xl border border-slate-200 dark:border-[#242422] bg-white dark:bg-[#141413] shadow-2xl space-y-4">
            {/* Sold & Filled Header Row with clean divider */}
            <div className="pb-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-slate-600 dark:text-[#9CA3AF]">
                {lottery.soldTickets.toLocaleString()} {copy.sold}
              </span>
              <span className="font-semibold text-amber-600 dark:text-[#F5B71A]">
                {pctFilled}% {copy.filled}
              </span>
            </div>

            {/* Price & Quantity Stepper (Birr scales dynamically with lucky number count) */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold tracking-wider text-slate-500 dark:text-[#8E8E8A]">
                  {copy.ticketPrice}
                </div>
                <div className="text-2xl font-bold text-amber-600 dark:text-[#F5B71A] font-mono tabular-nums">
                  {displayedTotalBirr.toLocaleString()} {copy.birr}
                </div>
                {activeCount > 1 && (
                  <div className="text-[11px] font-mono text-slate-500 dark:text-[#9CA3AF] tabular-nums mt-0.5">
                    {activeCount} × {lottery.ticketPrice.toLocaleString()} {copy.birr}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleQtyChange(-1)}
                  className="w-10 h-10 rounded-full bg-slate-100 dark:bg-[#232528] border border-slate-200 dark:border-[#323438] flex items-center justify-center text-slate-800 dark:text-white cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={Math.max(1, availableToPick || 1)}
                  value={quantity}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) {
                      applyQuantity(parsed);
                    }
                  }}
                  aria-label="Ticket quantity"
                  className="w-16 text-center text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white bg-transparent border border-transparent focus:border-[#F5B71A] rounded-lg py-0.5 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => handleQtyChange(1)}
                  className="w-10 h-10 rounded-xl bg-[#F5B71A] hover:bg-[#F7C234] text-[#090909] flex items-center justify-center font-bold cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Selected Numbers Row with Gold Chips (appears after Quick Pick or Number Picker confirm) */}
            {selectedNumbers.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5 max-h-40 overflow-y-auto">
                <span className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">
                  {copy.selectedNumbersLabel}
                </span>
                {selectedNumbers.slice(0, MAX_PREVIEW_CHIPS).map((num) => (
                  <span
                    key={num}
                    className="px-3 py-1 rounded-lg bg-[#F5B71A] text-[#090909] text-xs font-bold font-mono tabular-nums"
                  >
                    {num}
                  </span>
                ))}
                {selectedNumbers.length > MAX_PREVIEW_CHIPS && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 dark:bg-[#2B220B] border border-amber-500/40 text-amber-700 dark:text-[#F5B71A] text-xs font-semibold font-mono tabular-nums">
                    +{(selectedNumbers.length - MAX_PREVIEW_CHIPS).toLocaleString()} more
                  </span>
                )}
              </div>
            )}

            {/* Choose Your Lucky Numbers Glowing Gold-Bordered Button */}
            <button
              type="button"
              onClick={handleOpenNumberPicker}
              className="w-full p-3.5 rounded-2xl border border-amber-500/60 dark:border-[#8A6719] bg-amber-50/70 dark:bg-[#221A08] hover:bg-amber-100/80 dark:hover:bg-[#2B210B] flex items-center justify-center gap-3 transition-colors cursor-pointer shadow-[0_0_24px_rgba(245,183,26,0.16)]"
            >
              <span className="min-w-7 h-7 px-1.5 rounded-full bg-slate-900 dark:bg-[#090909] text-[#F5B71A] text-xs font-bold font-mono flex items-center justify-center shrink-0 tabular-nums">
                {selectedNumbers.length > 0 ? selectedNumbers.length : quantity}
              </span>
              <span className="text-sm font-semibold text-amber-700 dark:text-[#F5B71A]">
                {copy.chooseLucky}
              </span>
            </button>

            {/* Quick Pick & Select / Buy Ticket 2-Column CTA */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleQuickPick}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#F5B71A] hover:bg-[#F7C234] text-[#090909] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_6px_20px_-4px_rgba(245,183,26,0.45)]"
              >
                <Zap className="w-4 h-4" />
                <span>{copy.quickPick}</span>
              </button>

              {selectedNumbers.length > 0 ? (
                <button
                  type="button"
                  disabled={remaining === 0}
                  onClick={handleOpenPurchase}
                  className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#10B981] hover:bg-[#14C98C] text-[#090909] text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40 transition-colors cursor-pointer shadow-[0_6px_20px_-4px_rgba(16,185,129,0.35)]"
                >
                  <span className="min-w-6 h-6 px-1.5 rounded-full bg-[#090909] text-[#10B981] text-xs font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {selectedNumbers.length}
                  </span>
                  <span>{copy.buyTicket}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={remaining === 0}
                  onClick={handleOpenNumberPicker}
                  className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-200 dark:bg-[#1C1E22] hover:bg-slate-300 dark:hover:bg-[#25282D] text-slate-600 dark:text-[#6B7280] text-sm font-bold flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                >
                  <span>{copy.select}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Choose Your Numbers Modal (1 to 40,000) */}
      {pickerOpen && (
        <NumberPickerModal
          totalNumbers={lottery.totalNumbers}
          takenNumbers={lottery.takenNumbers}
          pendingNumbers={pendingNumbers}
          quantity={quantity}
          initialSelected={selectedNumbers}
          copy={copy}
          onConfirm={(nums) => {
            setSelectedNumbers(nums);
            setQuantity(Math.max(1, nums.length));
            setMode('select');
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {/* 3-Step Purchase Bottom Sheet Modal (matches screenshot 22-12-32) */}
      {purchaseOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.completePurchase}
        >
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0D1710] border border-slate-200 dark:border-[#1B2B20] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  {checkoutStep === 2
                    ? copy.paymentTitle
                    : checkoutStep === 3
                      ? copy.reviewOrder
                      : copy.completePurchase}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E9E93] mt-0.5">
                  {copy.stepLabel} {checkoutStep} {copy.ofTotalSteps}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPurchaseOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B261E] hover:bg-slate-200 dark:hover:bg-[#243228] text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Segment Progress Stepper */}
            <div className="px-5 pb-4 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1 rounded-full transition-colors ${
                    s <= checkoutStep ? 'bg-[#F59E0B]' : 'bg-slate-200 dark:bg-[#26322A]'
                  }`}
                />
              ))}
            </div>

            {/* Modal Body */}
            <div className="px-5 pb-5 overflow-y-auto flex-1 space-y-4">
              {checkoutStep === 1 && (
                <>
                  {/* Order Summary Box */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#1A1A18] border border-slate-200 dark:border-[#2B2B27] space-y-2.5">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {lottery.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-[#9CA3AF] mt-0.5 font-mono tabular-nums">
                        {selectedNumbers.length} {copy.ticketsWord} ×{' '}
                        {lottery.ticketPrice.toLocaleString()} {copy.birr}
                      </div>
                    </div>
                    <div className="text-xl font-bold text-amber-600 dark:text-[#F5B71A] font-mono tabular-nums">
                      {totalPrice.toLocaleString()} {copy.birr}
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                      {selectedNumbers.slice(0, MAX_PREVIEW_CHIPS).map((num) => (
                        <span
                          key={num}
                          className="px-2.5 py-0.5 rounded-md bg-amber-500/15 dark:bg-[#2B220B] border border-amber-500/30 dark:border-[#523F14] text-amber-700 dark:text-[#F5B71A] text-xs font-mono font-semibold tabular-nums"
                        >
                          #{num}
                        </span>
                      ))}
                      {selectedNumbers.length > MAX_PREVIEW_CHIPS && (
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-700 dark:text-[#F5B71A] text-xs font-mono font-semibold tabular-nums">
                          +{(selectedNumbers.length - MAX_PREVIEW_CHIPS).toLocaleString()} more
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Full Name Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {copy.fullNameLabel}
                    </label>
                    <div className="relative flex items-center">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={copy.enterFullName}
                        className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#191917] border border-slate-200 dark:border-[#2E2E2A] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#6E6E6A] focus:outline-none focus:border-[#F5B71A]"
                      />
                    </div>
                  </div>

                  {/* Phone Number Input (locked to saved first shared phone when available) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {copy.phoneNumberLabel}
                      </label>
                      {userPhone && (
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-[#2EE086] flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          <span>Saved</span>
                        </span>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        readOnly={Boolean(userPhone)}
                        value={phoneNumber}
                        onChange={(e) => {
                          if (!userPhone) setPhoneNumber(e.target.value);
                        }}
                        placeholder="2519..."
                        className={`w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#191917] border border-slate-200 dark:border-[#2E2E2A] text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-[#F5B71A] ${
                          userPhone ? 'opacity-85 cursor-not-allowed' : ''
                        }`}
                      />
                    </div>
                  </div>
                </>
              )}

              {checkoutStep === 2 && (
                <>
                  {/* Bank / Payment Accounts List (matches screenshot 22-12-32) */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-200">
                      {copy.paymentAccountsHint}
                    </div>
                    {bankAccounts.map((b) => {
                      const active = selectedPaymentId === b.id;
                      const copied = copiedBank === b.acct;
                      return (
                        <div
                          key={b.id}
                          onClick={() => handleSelectBank(b.id, b.acct)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectBank(b.id, b.acct);
                            }
                          }}
                          className={`w-full px-3.5 py-3 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-500/10 dark:bg-[#16271C] border-emerald-500/50 dark:border-[#2C563A]'
                              : 'bg-slate-50 dark:bg-[#131E16] border-slate-200 dark:border-[#1E2E22] hover:border-emerald-500/35'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 dark:bg-[#0E2B1D] text-emerald-600 dark:text-[#10B981] flex items-center justify-center shrink-0">
                              <Landmark className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                                {b.bank}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-[#8E9E93] leading-tight">
                                {b.holder}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                              {b.acct}
                            </span>
                            <span className="px-2.5 py-1.5 rounded-xl bg-slate-200/80 dark:bg-[#1B261E] border border-slate-300/60 dark:border-white/10 text-[11px] font-medium text-slate-800 dark:text-white inline-flex items-center gap-1">
                              {copied ? (
                                <>
                                  <Check className="w-3 h-3 text-[#10B981]" />
                                  <span className="text-[#10B981]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3 text-slate-400" />
                                  <span>Copy</span>
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Proof of Payment Dropzone with Image Preview (matches screenshot 22-12-32) */}
                  <div className="space-y-1.5">
                    <label className="block p-5 rounded-2xl border-2 border-dashed border-amber-500/50 dark:border-[#6B5416] bg-amber-50/30 dark:bg-[#141D11] hover:border-[#F5B71A] text-center cursor-pointer transition-colors">
                      {receiptPreviewUrl ? (
                        <div className="space-y-2.5">
                          <img
                            src={receiptPreviewUrl}
                            alt="Uploaded payment receipt"
                            className="max-h-36 mx-auto rounded-xl border border-white/10 shadow-lg object-contain"
                          />
                          <div className="text-xs font-semibold text-emerald-600 dark:text-[#10B981] flex items-center justify-center gap-1.5">
                            <Check className="w-3.5 h-3.5" />
                            <span>{copy.receiptAttached}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 dark:bg-[#2B220B] text-amber-600 dark:text-[#F5B71A] flex items-center justify-center mx-auto">
                            <Upload className="w-5 h-5" />
                          </div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white truncate px-2">
                            {copy.uploadReceipt} <span className="text-red-500">*</span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-[#8E8E8A]">
                            {copy.receiptFileLimit}
                          </div>
                        </div>
                      )}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setReceiptFile(file);
                          if (file) setError(null);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Sender Account Number (Optional) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-200">
                      {copy.senderAccountOptional}
                    </label>
                    <input
                      type="text"
                      value={senderAccount}
                      onChange={(e) => setSenderAccount(e.target.value)}
                      placeholder={copy.senderAccountPlaceholder}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#131E16] border border-slate-200 dark:border-[#1E2E22] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#68786D] focus:outline-none focus:border-[#F59E0B]"
                    />
                  </div>
                </>
              )}

              {checkoutStep === 3 && (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#1A1A18] border border-slate-200 dark:border-[#2B2B27] space-y-3 text-xs">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {copy.reviewOrder}
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-[#9CA3AF]">
                      <span>Lottery</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {lottery.title}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 text-slate-500 dark:text-[#9CA3AF]">
                      <span className="shrink-0">Numbers ({selectedNumbers.length.toLocaleString()})</span>
                      <span className="font-mono font-semibold text-amber-600 dark:text-[#F5B71A] text-right">
                        {selectedNumbers.length <= MAX_PREVIEW_CHIPS
                          ? selectedNumbers.map((n) => `#${n}`).join(', ')
                          : `${selectedNumbers
                              .slice(0, MAX_PREVIEW_CHIPS)
                              .map((n) => `#${n}`)
                              .join(', ')} (+${(
                              selectedNumbers.length - MAX_PREVIEW_CHIPS
                            ).toLocaleString()} more)`}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-[#9CA3AF]">
                      <span>{copy.fullNameLabel}</span>
                      <span className="font-medium text-slate-900 dark:text-white">{fullName}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-[#9CA3AF]">
                      <span>{copy.phoneNumberLabel}</span>
                      <span className="font-mono text-slate-900 dark:text-white">{phoneNumber}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-[#9CA3AF]">
                      <span>{copy.proofOfPayment}</span>
                      <span className="text-emerald-600 dark:text-[#2EE086] font-medium truncate max-w-[180px]">
                        {receiptFile ? receiptFile.name : senderAccount}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 dark:border-[#2B2B27] flex justify-between items-center">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">Total</span>
                      <span className="text-lg font-bold font-mono tabular-nums text-amber-600 dark:text-[#F5B71A]">
                        {totalPrice.toLocaleString()} {copy.birr}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}
            </div>

            {/* Sticky Bottom Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-[#1B2B20] bg-slate-50/90 dark:bg-[#0D1710]">
              {checkoutStep === 1 ? (
                <button
                  type="button"
                  onClick={handleStep1Continue}
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#F59E0B] hover:bg-[#F7A81B] text-[#090909] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{copy.continueBtn}</span>
                </button>
              ) : checkoutStep === 2 ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setCheckoutStep(1);
                    }}
                    className="min-h-[48px] px-4 py-3 rounded-2xl bg-slate-200 dark:bg-[#1B261E] border border-slate-300 dark:border-[#243429] text-slate-800 dark:text-white font-semibold text-sm cursor-pointer"
                  >
                    {copy.backBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleStep2Continue}
                    className="min-h-[48px] px-4 py-3 rounded-2xl bg-[#F59E0B] hover:bg-[#F7A81B] text-[#090909] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{copy.continueBtn}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setError(null);
                      setCheckoutStep(2);
                    }}
                    className="min-h-[48px] px-4 py-3 rounded-2xl bg-slate-200 dark:bg-[#1B261E] border border-slate-300 dark:border-[#243429] text-slate-800 dark:text-white font-semibold text-sm cursor-pointer disabled:opacity-50"
                  >
                    {copy.backBtn}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitOrder}
                    className="min-h-[48px] px-4 py-3 rounded-2xl bg-[#10B981] hover:bg-[#14C98C] text-[#090909] font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? 'Submitting...' : copy.submitOrder}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Order Sent! Confirmation Bottom Sheet (matches screenshot 21-54-36) */}
      {submittedTicket && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.orderSentTitle}
        >
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0B1710] border border-emerald-200 dark:border-[#13261A] p-6 pt-10 pb-6 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-[#10B981] text-white flex items-center justify-center mx-auto shadow-[0_8px_24px_-4px_rgba(16,185,129,0.45)]">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {copy.orderSentTitle}
              </h3>
              <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
                {copy.orderSentDescPrefix}{' '}
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  #{submittedTicket.orderId}
                </span>{' '}
                {copy.orderSentDescSuffix}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const ticket = submittedTicket;
                setSubmittedTicket(null);
                onOrderCreated(ticket, {
                  fullName: fullName.trim(),
                  phoneNumber: phoneNumber.trim(),
                });
              }}
              className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#CBE84C] hover:bg-[#D7F065] text-[#090909] font-bold text-sm transition-colors cursor-pointer"
            >
              {copy.viewMyTicketsBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
