import { useState } from 'react';
import { Copy, Check, ShieldCheck } from 'lucide-react';
import type { BotConfigStatus } from '../types';

interface BotCodeViewProps {
  botConfig: BotConfigStatus;
  storageMode: 'mongodb' | 'local';
}

const ENV_TEMPLATE = `PORT=3000
TELEGRAM_BOT_TOKEN=
ADMIN_TELEGRAM_ID=
MINI_APP_URL=
MONGO_URI=
ADMIN_PASSCODE=`;

const UPGRADES_LIST = [
  {
    title: '01. Referral Attribution & DM Notifications',
    before: 'Invite links appended ?start=ref_<id>, but /start ignored ctx.match completely.',
    after: 'Parses ref_<id> on /start, prevents self-referrals, increments referralCount, and sends a localized congratulations DM to the referrer.',
  },
  {
    title: '02. Atomic Number Conflict Prevention',
    before: 'Approving tickets pushed selectedNumbers directly with $push without checking if another order already took those numbers.',
    after: 'Checks takenNumbers atomically before approval, blocks duplicate number locks with clear conflict details, and notifies buyers via Telegram DM on approve or reject.',
  },
  {
    title: '03. Full Trilingual Command Suite & Native Menu',
    before: 'Only /start and /post existed; language was only applied during onboarding.',
    after: 'Registers /start, /lotteries, /my_tickets, /referral, /language, and /help in Telegram setMyCommands with full Afaan Oromo, Amharic, and English translations.',
  },
  {
    title: '04. Admin Telegram Queue (/stats, /pending, /post:lang)',
    before: 'Admins had to leave Telegram to review orders or send unthrottled /post broadcasts.',
    after: 'Adds /stats KPIs, /pending with inline Approve/Reject buttons, and rate-limited /post broadcasts (25 msg/sec, 429 retry-after, blocked-user detection).',
  },
  {
    title: '05. Security Hardening & Mini App Verification',
    before: 'Hardcoded admin ID fallback, unauthenticated /api/admin/* routes, unrestricted file uploads, and secrets in .env.',
    after: 'Enforces server-side Bearer authentication, receipt MIME/extension allowlists with UUID filenames, Telegram initData HMAC-SHA256 verification, and environment-only secrets.',
  },
];

export function BotCodeView({ botConfig, storageMode }: BotCodeViewProps) {
  const [copiedEnv, setCopiedEnv] = useState(false);

  async function copyEnv() {
    await navigator.clipboard.writeText(ENV_TEMPLATE);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Live Runtime Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div>
          <div className="text-slate-500">Telegram Bot Token</div>
          <div className="mt-1 font-medium text-slate-900">
            {botConfig.tokenConfigured
              ? `Configured (@${botConfig.botUsername})`
              : 'Not configured (Simulator active)'}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Admin Telegram ID</div>
          <div className="mt-1 font-medium text-slate-900">
            {botConfig.adminIdConfigured ? 'Configured via Secrets' : 'Not set in environment'}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Database Persistence</div>
          <div className="mt-1 font-medium text-slate-900">
            {storageMode === 'mongodb' ? 'MongoDB (Mongoose)' : 'Local JSON Store (.data/store.json)'}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Mini App Target URL</div>
          <div className="mt-1 font-mono text-slate-700 truncate">{botConfig.miniAppUrl}</div>
        </div>
      </div>

      {/* Telegram WebView Public URL Note */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 space-y-1">
        <div className="font-semibold">Opening the Mini App inside Telegram (Avoiding Google 403)</div>
        <p className="text-amber-800">
          Private development preview URLs (<span className="font-mono">ais-dev-*</span>) require Google login and return{' '}
          <strong>403</strong> inside Telegram&apos;s browser. Click <strong>Share / Publish App</strong> to enable the public Shared URL (
          <span className="font-mono">ais-pre-*</span>) and ensure <span className="font-mono">MINI_APP_URL</span> is set to that public HTTPS URL in Secrets.
        </p>
      </div>

      {/* Key Architectural Upgrades */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        <div className="px-5 py-4 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-sky-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Upgrades Applied Over Original Bot
          </h2>
        </div>

        {UPGRADES_LIST.map((item) => (
          <div key={item.title} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            <div className="lg:col-span-4 font-semibold text-slate-900 text-sm">{item.title}</div>
            <div className="lg:col-span-4 text-slate-500">
              <span className="font-medium text-slate-700">Previous: </span>
              {item.before}
            </div>
            <div className="lg:col-span-4 text-slate-700">
              <span className="font-medium text-green-700">Improved: </span>
              {item.after}
            </div>
          </div>
        ))}
      </div>

      {/* Environment Secrets Template */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Required Environment Secrets (.env.example)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Set these in Settings → Secrets to connect your live Telegram Bot and MongoDB cluster.
            </p>
          </div>
          <button
            onClick={copyEnv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedEnv ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedEnv ? 'Copied' : 'Copy Template'}</span>
          </button>
        </div>
        <pre className="p-5 bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
          {ENV_TEMPLATE}
        </pre>
      </div>
    </div>
  );
}
