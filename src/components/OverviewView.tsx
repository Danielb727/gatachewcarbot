import { useState } from 'react';
import { Car, Check, X, ArrowUpRight, AlertCircle, Eye } from 'lucide-react';
import type { OverviewResponse, TicketRecord } from '../types';
import { TicketStatusText, LotteryStatusText, languageLabel } from './StatusText';
import { ReceiptViewerModal } from './ReceiptViewerModal';

interface OverviewViewProps {
  token: string;
  data: OverviewResponse;
  onApprove: (orderId: string) => Promise<void>;
  onReject: (orderId: string) => Promise<void>;
  onNavigate: (tab: string) => void;
}

function VehicleThumb({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="w-full h-36 bg-slate-100 border-b border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-1.5">
        <Car className="w-6 h-6" />
        <span className="text-xs font-medium text-slate-500 px-3 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-36 object-cover border-b border-slate-200"
    />
  );
}

export function OverviewView({
  token,
  data,
  onApprove,
  onReject,
  onNavigate,
}: OverviewViewProps) {
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [receiptTicket, setReceiptTicket] = useState<TicketRecord | null>(null);

  const activeLotteries = data.lotteries.filter((l) => l.status === 'ACTIVE');
  const pendingTickets = data.tickets.filter((t) => t.status === 'PENDING REVIEW');
  const approvedTickets = data.tickets.filter((t) => t.status === 'APPROVED');
  const registeredUsers = data.users.filter((u) => u.isRegistered && !u.isBlocked);
  const approvedRevenue = approvedTickets.reduce((sum, t) => sum + t.totalPrice, 0);

  async function handleQuickAction(ticket: TicketRecord, type: 'approve' | 'reject') {
    setBusyOrder(ticket.orderId);
    setActionError(null);
    try {
      if (type === 'approve') {
        await onApprove(ticket.orderId);
      } else {
        await onReject(ticket.orderId);
      }
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyOrder(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Active Car Lotteries</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {activeLotteries.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {data.lotteries.length} total draws
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Pending Receipt Queue</div>
          <div className="mt-2 text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {pendingTickets.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Awaiting verification
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Verified Subscribers</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {registeredUsers.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {data.users.length} total bot contacts
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Approved Revenue</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {approvedRevenue.toLocaleString()} ETB
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {approvedTickets.length} verified orders
          </div>
        </div>
      </div>

      {/* All Users Tickets Summary (Active, Pending, Total) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('tickets')}
          className="text-left bg-white border border-slate-200 hover:border-emerald-300 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500">Active Tickets (All Users)</div>
          <div className="mt-1.5 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {approvedTickets.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Approved across all buyers</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tickets')}
          className="text-left bg-white border border-slate-200 hover:border-amber-300 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500">Pending Tickets (All Users)</div>
          <div className="mt-1.5 text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {pendingTickets.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Waiting for approval</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tickets')}
          className="text-left bg-white border border-slate-200 hover:border-sky-300 rounded-xl p-5 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500">Total Tickets (All Users)</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {data.tickets.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">All user ticket orders</div>
        </button>
      </div>

      {actionError && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Pending Approvals Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pending Receipt Verifications
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Approving locks numbers atomically and sends an instant Telegram DM in the buyer&apos;s language.
            </p>
          </div>
          <button
            onClick={() => onNavigate('tickets')}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View All Orders</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {pendingTickets.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">All caught up</p>
            <p className="text-xs text-slate-500 mt-1">
              No pending ticket orders require verification right now.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Order ID</th>
                  <th className="py-3 px-4">Subscriber</th>
                  <th className="py-3 px-4">Lottery</th>
                  <th className="py-3 px-4">Numbers</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {pendingTickets.map((ticket) => {
                  const sub = data.users.find((u) => u.telegramId === ticket.telegramId);
                  return (
                    <tr key={ticket.orderId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                        {ticket.orderId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{ticket.fullName}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {ticket.phoneNumber} · {sub ? languageLabel(sub.language) : 'English'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{ticket.lotteryTitle}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-800 tabular-nums">
                        {ticket.selectedNumbers.slice(0, 20).map((n) => `#${n}`).join(', ')}
                        {ticket.selectedNumbers.length > 20
                          ? ` (+${(ticket.selectedNumbers.length - 20).toLocaleString()} more)`
                          : ''}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {ticket.totalPrice.toLocaleString()} ETB
                      </td>
                      <td className="py-3 px-4">
                        <TicketStatusText status={ticket.status} />
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => setReceiptTicket(ticket)}
                            title="Inspect receipt"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Receipt</span>
                          </button>
                          <button
                            onClick={() => handleQuickAction(ticket, 'approve')}
                            disabled={busyOrder === ticket.orderId}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => handleQuickAction(ticket, 'reject')}
                            disabled={busyOrder === ticket.orderId}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-white border border-slate-300 rounded-md hover:bg-red-50 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active Lotteries Snapshot */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Active Car Ekub Draws</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live progress synced with `/lotteries` bot command and Mini App
            </p>
          </div>
          <button
            onClick={() => onNavigate('lotteries')}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Manage Lotteries</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.lotteries.slice(0, 4).map((lot) => {
            const pct =
              lot.totalNumbers > 0
                ? Math.min(100, Math.round((lot.soldTickets / lot.totalNumbers) * 100))
                : 0;
            return (
              <div
                key={lot.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <VehicleThumb src={lot.imageUrl} alt={lot.carModel} />
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{lot.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{lot.carModel}</p>
                    </div>
                    <LotteryStatusText status={lot.status} />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
                    <span>{lot.ticketPrice.toLocaleString()} ETB / ticket</span>
                    <span>
                      {lot.soldTickets} / {lot.totalNumbers} sold ({pct}%)
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {receiptTicket && (
        <ReceiptViewerModal
          token={token}
          ticket={receiptTicket}
          busy={busyOrder === receiptTicket.orderId}
          onClose={() => setReceiptTicket(null)}
          onApprove={(orderId) => handleQuickAction({ ...receiptTicket, orderId }, 'approve')}
          onReject={(orderId) => handleQuickAction({ ...receiptTicket, orderId }, 'reject')}
        />
      )}
    </div>
  );
}
