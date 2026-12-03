import { useState } from 'react';
import { Search, CheckCircle2, Ban, Clock } from 'lucide-react';
import type { LanguageCode, UserRecord } from '../types';
import { languageLabel } from './StatusText';

interface SubscribersViewProps {
  users: UserRecord[];
}

export function SubscribersView({ users }: SubscribersViewProps) {
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | LanguageCode>('all');

  const filtered = users.filter((u) => {
    if (langFilter !== 'all' && u.language !== langFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.telegramId.toLowerCase().includes(q) ||
      u.firstName.toLowerCase().includes(q) ||
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.phoneNumber || '').toLowerCase().includes(q)
    );
  });

  const totalReferrals = users.reduce((sum, u) => sum + u.referralCount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(['all', 'or', 'am', 'en'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setLangFilter(lang)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                langFilter === lang
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'all' ? 'All Languages' : languageLabel(lang)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {totalReferrals} total referrals tracked
          </span>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, ID..."
              className="pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 w-56"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No subscribers found</p>
            <p className="text-xs text-slate-500 mt-1">
              Test `/start` in the Bot Simulator to register a new subscriber.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Telegram ID</th>
                  <th className="py-3 px-4">Subscriber</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Referred By</th>
                  <th className="py-3 px-4 text-right">Referrals</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((u) => (
                  <tr key={u.telegramId} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {u.telegramId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {u.fullName || u.firstName || 'Telegram User'}
                      </div>
                      {u.username && (
                        <div className="text-xs text-slate-500 font-mono">@{u.username}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {u.phoneNumber || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {languageLabel(u.language)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                      {u.referredBy || 'Direct'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {u.referralCount}
                    </td>
                    <td className="py-3 px-5 whitespace-nowrap">
                      {u.isBlocked ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <Ban className="w-3.5 h-3.5" />
                          <span>Blocked Bot</span>
                        </span>
                      ) : u.isRegistered ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Phone Pending</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
