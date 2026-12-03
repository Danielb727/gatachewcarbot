import { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import type { BroadcastLog, LanguageCode, UserRecord } from '../types';
import { sendBroadcast } from '../api';
import { languageLabel } from './StatusText';

interface BroadcastsViewProps {
  token: string;
  users: UserRecord[];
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
  broadcasts,
  onSent,
}: BroadcastsViewProps) {
  const [message, setMessage] = useState(TEMPLATES.en);
  const [languageFilter, setLanguageFilter] = useState<'all' | LanguageCode>('all');
  const [sending, setSending] = useState(false);
  const [resultNotice, setResultNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const eligibleUsers = users.filter((u) => {
    if (u.isBlocked) return false;
    if (languageFilter !== 'all' && u.language !== languageFilter) return false;
    return true;
  });

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setError(null);
    setResultNotice(null);
    try {
      const res = await sendBroadcast(token, { message, languageFilter });
      setResultNotice(
        `Broadcast sent to ${res.log.delivered} subscribers (${res.log.blocked} blocked, ${res.log.failed} failed).`,
      );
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
              disabled={sending || !message.trim() || eligibleUsers.length === 0}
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
            <div className="flex justify-start">
              <img
                src="/assets/car_sticker.webp"
                alt="Car sticker"
                referrerPolicy="no-referrer"
                className="w-28 h-28 object-contain"
              />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {message || 'Your message preview appears here...'}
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
                  <th className="py-3 px-5">Message</th>
                  <th className="py-3 px-4">Audience</th>
                  <th className="py-3 px-4 text-right">Delivered</th>
                  <th className="py-3 px-4 text-right">Blocked</th>
                  <th className="py-3 px-4 text-right">Failed</th>
                  <th className="py-3 px-5">Sent By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {broadcasts.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 text-xs text-slate-800 max-w-md truncate">
                      {log.message}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {log.languageFilter === 'all' ? 'All' : languageLabel(log.languageFilter)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-green-700 tabular-nums">
                      {log.delivered}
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
