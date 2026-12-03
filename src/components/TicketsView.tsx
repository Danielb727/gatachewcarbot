import { useState, useEffect } from 'react';
import {
  Search,
  Check,
  X,
  Eye,
  Plus,
  AlertTriangle,
  FileImage,
} from 'lucide-react';
import type { LotteryRecord, TicketRecord, TicketStatus } from '../types';
import { createTicketOrder, fetchReceiptBlobUrl } from '../api';
import { TicketStatusText } from './StatusText';

interface TicketsViewProps {
  token: string;
  tickets: TicketRecord[];
  lotteries: LotteryRecord[];
  onApprove: (orderId: string, note?: string) => Promise<void>;
  onReject: (orderId: string, note?: string) => Promise<void>;
  onCreated: () => Promise<void>;
}

export function TicketsView({
  token,
  tickets,
  lotteries,
  onApprove,
  onReject,
  onCreated,
}: TicketsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | TicketStatus>('ALL');
  const [search, setSearch] = useState('');
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receiptModal, setReceiptModal] = useState<{
    ticket: TicketRecord;
    blobUrl: string | null;
    loading: boolean;
  } | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newLotteryId, setNewLotteryId] = useState(lotteries[0]?.id || '');
  const [newTgId, setNewTgId] = useState('9001122334');
  const [newFullName, setNewFullName] = useState('Hanna Tesfaye');
  const [newPhone, setNewPhone] = useState('+251911554433');
  const [newNumbers, setNewNumbers] = useState('31, 32');
  const [newSender, setNewSender] = useState('CBE 100045120984');
  const [newFile, setNewFile] = useState<File | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    if (!newLotteryId && lotteries.length > 0) {
      setNewLotteryId(lotteries[0].id);
    }
  }, [lotteries, newLotteryId]);

  useEffect(() => {
    return () => {
      if (receiptModal?.blobUrl) {
        URL.revokeObjectURL(receiptModal.blobUrl);
      }
    };
  }, [receiptModal]);

  const filtered = tickets.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.orderId.toLowerCase().includes(q) ||
      t.fullName.toLowerCase().includes(q) ||
      t.phoneNumber.toLowerCase().includes(q) ||
      t.telegramId.toLowerCase().includes(q) ||
      t.lotteryTitle.toLowerCase().includes(q)
    );
  });

  function getConflictingNumbers(ticket: TicketRecord): number[] {
    if (ticket.status !== 'PENDING REVIEW') return [];
    const lot = lotteries.find((l) => l.id === ticket.lotteryId);
    if (!lot) return [];
    const taken = new Set(lot.takenNumbers);
    return ticket.selectedNumbers.filter((n) => taken.has(n));
  }

  async function handleAction(orderId: string, action: 'approve' | 'reject') {
    setBusyOrder(orderId);
    setErrorMsg(null);
    try {
      if (action === 'approve') {
        await onApprove(orderId);
      } else {
        await onReject(orderId, 'Receipt verification failed');
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setBusyOrder(null);
    }
  }

  async function openReceipt(ticket: TicketRecord) {
    if (!ticket.receiptUrl) {
      setReceiptModal({ ticket, blobUrl: null, loading: false });
      return;
    }
    setReceiptModal({ ticket, blobUrl: null, loading: true });
    try {
      const url = await fetchReceiptBlobUrl(token, ticket.receiptUrl);
      setReceiptModal({ ticket, blobUrl: url, loading: false });
    } catch {
      setReceiptModal({ ticket, blobUrl: null, loading: false });
    }
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const parsedNums = newNumbers
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    if (parsedNums.length === 0) {
      setErrorMsg('Enter at least one valid positive ticket number.');
      return;
    }

    setSubmittingOrder(true);
    try {
      const fd = new FormData();
      fd.append('lotteryId', newLotteryId);
      fd.append('telegramId', newTgId);
      fd.append('fullName', newFullName);
      fd.append('phoneNumber', newPhone);
      fd.append('selectedNumbers', JSON.stringify(parsedNums));
      fd.append('isQuickPick', 'false');
      fd.append('senderAccount', newSender);
      if (newFile) {
        fd.append('receipt', newFile);
      }
      await createTicketOrder(fd);
      await onCreated();
      setShowCreateModal(false);
      setNewFile(null);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSubmittingOrder(false);
    }
  }

  const activeCount = tickets.filter((t) => t.status === 'APPROVED').length;
  const pendingCount = tickets.filter((t) => t.status === 'PENDING REVIEW').length;
  const rejectedCount = tickets.filter((t) => t.status === 'REJECTED').length;

  return (
    <div className="space-y-4">
      {/* Admin-only all-users summary strip: Active, Pending, and Total */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'APPROVED' ? 'ALL' : 'APPROVED')}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            statusFilter === 'APPROVED'
              ? 'bg-emerald-50 border-emerald-300'
              : 'bg-white border-slate-200 hover:border-emerald-200'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Active Tickets (All Users)</div>
          <div className="mt-1.5 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {activeCount}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Approved &amp; locked entries</div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(statusFilter === 'PENDING REVIEW' ? 'ALL' : 'PENDING REVIEW')
          }
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            statusFilter === 'PENDING REVIEW'
              ? 'bg-amber-50 border-amber-300'
              : 'bg-white border-slate-200 hover:border-amber-200'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Pending Tickets (All Users)</div>
          <div className="mt-1.5 text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {pendingCount}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Awaiting receipt verification</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-sky-50/70 border-sky-300'
              : 'bg-white border-slate-200 hover:border-sky-200'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Total Tickets (All Users)</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {tickets.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            All buyers ({rejectedCount} rejected)
          </div>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(['ALL', 'PENDING REVIEW', 'APPROVED', 'REJECTED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL'
                ? 'All'
                : tab === 'PENDING REVIEW'
                  ? 'Pending Review'
                  : tab === 'APPROVED'
                    ? 'Approved'
                    : 'Rejected'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, phone, name..."
              className="pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 w-60"
            />
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Submit Test Order</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-slate-700">No matching ticket orders</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search filter or submit a test order to verify the receipt approval flow.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Order ID</th>
                  <th className="py-3 px-4">Buyer</th>
                  <th className="py-3 px-4">Lottery</th>
                  <th className="py-3 px-4">Numbers</th>
                  <th className="py-3 px-4">Payment Sender</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((t) => {
                  const conflicts = getConflictingNumbers(t);
                  return (
                    <tr key={t.orderId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                        {t.orderId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{t.fullName}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {t.phoneNumber} · ID {t.telegramId}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{t.lotteryTitle}</td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs text-slate-800 tabular-nums">
                          {t.selectedNumbers.map((n) => `#${n}`).join(', ')}
                        </div>
                        {conflicts.length > 0 && (
                          <div className="inline-flex items-center gap-1 text-xs text-red-700 mt-0.5">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Conflict: {conflicts.map((n) => `#${n}`).join(', ')}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[180px] truncate">
                        {t.senderAccount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {t.totalPrice.toLocaleString()} ETB
                      </td>
                      <td className="py-3 px-4">
                        <TicketStatusText status={t.status} />
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openReceipt(t)}
                            title="Inspect receipt"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Receipt</span>
                          </button>
                          {t.status === 'PENDING REVIEW' && (
                            <>
                              <button
                                onClick={() => handleAction(t.orderId, 'approve')}
                                disabled={busyOrder === t.orderId || conflicts.length > 0}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-40 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => handleAction(t.orderId, 'reject')}
                                disabled={busyOrder === t.orderId}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-white border border-slate-300 rounded-md hover:bg-red-50 disabled:opacity-40 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Receipt Inspection Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Order {receiptModal.ticket.orderId}
                </h3>
                <p className="text-xs text-slate-500">
                  {receiptModal.ticket.fullName} · {receiptModal.ticket.senderAccount}
                </p>
              </div>
              <button
                onClick={() => setReceiptModal(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {receiptModal.loading ? (
                <div className="h-56 bg-slate-100 rounded-lg animate-pulse" />
              ) : receiptModal.blobUrl ? (
                <img
                  src={receiptModal.blobUrl}
                  alt="Uploaded payment receipt"
                  className="w-full max-h-80 object-contain rounded-lg border border-slate-200 bg-slate-50"
                />
              ) : (
                <div className="h-44 bg-slate-50 border border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-500 gap-2">
                  <FileImage className="w-6 h-6 text-slate-400" />
                  <span className="text-xs">No image attachment stored for this order</span>
                </div>
              )}

              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  <span className="font-medium text-slate-800">Selected Numbers: </span>
                  <span className="font-mono">
                    {receiptModal.ticket.selectedNumbers.map((n) => `#${n}`).join(', ')}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-slate-800">Total Amount: </span>
                  <span className="font-mono">
                    {receiptModal.ticket.totalPrice.toLocaleString()} ETB
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submit Test Order Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Submit Test Ticket Order</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitOrder} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Car Lottery</label>
                <select
                  value={newLotteryId}
                  onChange={(e) => setNewLotteryId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {lotteries
                    .filter((l) => l.status === 'ACTIVE')
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} ({l.ticketPrice} ETB)
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Telegram ID</label>
                  <input
                    type="text"
                    required
                    value={newTgId}
                    onChange={(e) => setNewTgId(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Numbers (comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    value={newNumbers}
                    onChange={(e) => setNewNumbers(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sender Bank / Telebirr Account
                </label>
                <input
                  type="text"
                  required
                  value={newSender}
                  onChange={(e) => setNewSender(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Receipt Image (JPG/PNG/WEBP, optional)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) => setNewFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                >
                  {submittingOrder ? 'Submitting...' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
