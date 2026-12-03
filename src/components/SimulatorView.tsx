import { useState, useRef, useEffect } from 'react';
import { Send, Smartphone, RotateCcw, Shield, User, Globe } from 'lucide-react';
import { dispatchSimulator } from '../api';
import type { LanguageCode, SimulatorBotMessage } from '../types';

interface SimulatorViewProps {
  token: string;
  onDataMutated: () => Promise<void>;
}

const PRESET_COMMANDS = [
  { label: '/start', cmd: '/start', desc: 'Language selection flow' },
  { label: '/start ref_8252809538', cmd: '/start ref_8252809538', desc: 'Test referral attribution' },
  { label: '/lotteries', cmd: '/lotteries', desc: 'Active Car Ekub draws' },
  { label: '/my_tickets', cmd: '/my_tickets', desc: 'Check user ticket status' },
  { label: '/referral', cmd: '/referral', desc: 'Personal invite link' },
  { label: '/language', cmd: '/language', desc: 'Switch language anytime' },
  { label: '/help', cmd: '/help', desc: 'Localized command guide' },
];

const ADMIN_PRESETS = [
  { label: '/stats', cmd: '/stats', desc: 'Live subscriber & revenue KPIs' },
  { label: '/pending', cmd: '/pending', desc: 'Inline Approve / Reject queue' },
  { label: '/post:or ...', cmd: '/post:or 🚨 Carraan haaraan banameera!', desc: 'Afaan Oromo broadcast' },
];

const SAMPLE_TRANSLATIONS: Record<LanguageCode, { title: string; welcome: string; approveDm: string }> = {
  or: {
    title: 'Afaan Oromo',
    welcome: 'Baga gara Bot keenyaa dhuftan. Maaloo Afaan filadhaa.',
    approveDm: '✅ Kaffaltiin Keessan Mirkanaa’eera! Carraa gaarii isiniif hawwina!',
  },
  am: {
    title: 'አማርኛ (Amharic)',
    welcome: "ወደ Bot'ችን እንኳን በደህና መጡ። እባክዎ ቋንቋ ይምረጡ።",
    approveDm: '✅ ክፍያዎ ተረጋግጧል! መልካም እድል እንመኛለን!',
  },
  en: {
    title: 'English',
    welcome: 'Welcome to our Car Ekub Bot. Please select your language.',
    approveDm: '✅ Ticket Approved! Good luck in the draw!',
  },
};

function formatTelegramText(text: string): string {
  return text.replace(/\\_/g, '_');
}

export function SimulatorView({ token, onDataMutated }: SimulatorViewProps) {
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [simId, setSimId] = useState('9001122334');
  const [simName, setSimName] = useState('Hanna');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeLangTab, setActiveLangTab] = useState<LanguageCode>('or');
  const [messages, setMessages] = useState<SimulatorBotMessage[]>([
    {
      id: 'init-hint',
      sender: 'bot',
      text: 'Tap `/start` or choose any command on the right to test the live trilingual bot engine.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [activeReplyKeyboard, setActiveReplyKeyboard] = useState<
    { text: string; requestContact?: boolean }[][] | null
  >(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function switchRole(nextRole: 'user' | 'admin') {
    setRole(nextRole);
    if (nextRole === 'admin') {
      setSimId('8341724792');
      setSimName('Getachew (Admin)');
    } else {
      setSimId('9001122334');
      setSimName('Hanna');
    }
  }

  async function runText(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: SimulatorBotMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setToast(null);

    try {
      const res = await dispatchSimulator(token, {
        action: 'text',
        telegramId: simId,
        firstName: simName,
        username: role === 'admin' ? 'gecho_ekub_admin' : 'hanna_ekub',
        asAdmin: role === 'admin',
        text: trimmed,
      });
      applyBotResponses(res.messages);
      await onDataMutated();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function runCallback(callbackData: string, label: string) {
    if (sending) return;
    setSending(true);
    setToast(null);
    try {
      const res = await dispatchSimulator(token, {
        action: 'callback',
        telegramId: simId,
        firstName: simName,
        asAdmin: role === 'admin',
        callbackData,
      });
      if (res.toast) setToast(`${label}: ${res.toast}`);
      applyBotResponses(res.messages);
      await onDataMutated();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function runSharePhone() {
    if (sending) return;
    setSending(true);
    setToast(null);
    const phone = '+251911554433';
    setMessages((prev) => [
      ...prev,
      {
        id: `u-contact-${Date.now()}`,
        sender: 'user',
        text: `📱 Shared contact: ${phone}`,
        timestamp: new Date().toISOString(),
      },
    ]);
    try {
      const res = await dispatchSimulator(token, {
        action: 'contact',
        telegramId: simId,
        firstName: simName,
        asAdmin: role === 'admin',
        phoneNumber: phone,
      });
      applyBotResponses(res.messages);
      await onDataMutated();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  function applyBotResponses(botMsgs: SimulatorBotMessage[]) {
    setMessages((prev) => [...prev, ...botMsgs]);
    for (const m of botMsgs) {
      if (m.removeReplyKeyboard) setActiveReplyKeyboard(null);
      if (m.replyKeyboard) setActiveReplyKeyboard(m.replyKeyboard);
    }
  }

  function resetConversation() {
    setActiveReplyKeyboard(null);
    setToast(null);
    setMessages([
      {
        id: `reset-${Date.now()}`,
        sender: 'bot',
        text: 'Conversation cleared. Send `/start` to begin.',
        timestamp: new Date().toISOString(),
      },
    ]);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Telegram Chat Simulator */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-[660px]">
        {/* Chat header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-sky-600 text-white flex items-center justify-center text-sm font-semibold shrink-0">
              GF
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate">
                Getachew Fikadu Car Ekub Bot
              </div>
              <div className="text-xs text-slate-500 truncate">
                Acting as {simName} · ID {simId}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg border border-slate-200">
              <button
                onClick={() => switchRole('user')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  role === 'user'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="w-3 h-3" />
                <span>User</span>
              </button>
              <button
                onClick={() => switchRole('admin')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  role === 'admin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Shield className="w-3 h-3" />
                <span>Admin</span>
              </button>
            </div>
            <button
              onClick={resetConversation}
              title="Reset chat"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toast bar */}
        {toast && (
          <div className="px-4 py-2 bg-sky-50 border-b border-sky-200 text-xs font-medium text-sky-800">
            {toast}
          </div>
        )}

        {/* Messages canvas */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              {msg.stickerUrl ? (
                <img
                  src={msg.stickerUrl}
                  alt={msg.text}
                  referrerPolicy="no-referrer"
                  className="w-32 h-32 object-contain"
                />
              ) : (
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-sky-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {formatTelegramText(msg.text)}
                </div>
              )}

              {msg.inlineKeyboard && msg.inlineKeyboard.length > 0 && (
                <div className="mt-1.5 w-full max-w-[85%] space-y-1.5">
                  {msg.inlineKeyboard.map((row, rIdx) => (
                    <div key={rIdx} className="flex gap-1.5">
                      {row.map((btn, bIdx) => (
                        <button
                          key={bIdx}
                          onClick={() => {
                            if (btn.callbackData) {
                              runCallback(btn.callbackData, btn.text);
                            } else if (btn.webAppUrl) {
                              setToast(`Mini App launch target: ${btn.webAppUrl}`);
                            } else if (btn.url) {
                              setToast(`Share link generated: ${btn.url}`);
                            }
                          }}
                          className="flex-1 px-3 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer truncate"
                        >
                          {btn.text}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Optional Telegram Contact Reply Keyboard */}
        {activeReplyKeyboard && (
          <div className="px-4 py-2.5 bg-slate-100 border-t border-slate-200 space-y-1.5">
            {activeReplyKeyboard.map((row, rIdx) => (
              <div key={rIdx} className="flex gap-2">
                {row.map((btn, bIdx) => (
                  <button
                    key={bIdx}
                    onClick={() => {
                      if (btn.requestContact) runSharePhone();
                      else runText(btn.text);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{btn.text}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runText(input);
          }}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a command like /start, /lotteries, /my_tickets..."
            className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* Right: Quick Command Triggers & Trilingual Inspector */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Quick Command Palette</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any command to execute it against the live bot backend.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-500 pb-1">Subscriber Commands</div>
            {PRESET_COMMANDS.map((item) => (
              <button
                key={item.cmd}
                onClick={() => runText(item.cmd)}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 text-left bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 rounded-lg transition-colors cursor-pointer"
              >
                <span className="font-mono text-xs font-medium text-sky-700">{item.label}</span>
                <span className="text-xs text-slate-500 truncate">{item.desc}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Admin Telegram Commands</span>
              {role !== 'admin' && (
                <button
                  onClick={() => switchRole('admin')}
                  className="text-xs font-medium text-sky-600 hover:text-sky-700 cursor-pointer"
                >
                  Switch to Admin
                </button>
              )}
            </div>
            {ADMIN_PRESETS.map((item) => (
              <button
                key={item.cmd}
                onClick={() => {
                  if (role !== 'admin') switchRole('admin');
                  runText(item.cmd);
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 text-left bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 rounded-lg transition-colors cursor-pointer"
              >
                <span className="font-mono text-xs font-medium text-slate-900">{item.label}</span>
                <span className="text-xs text-slate-500 truncate">{item.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">Trilingual Templates</h2>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(['or', 'am', 'en'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  onClick={() => setActiveLangTab(code)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    activeLangTab === code
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Language: <span className="font-medium text-slate-800">{SAMPLE_TRANSLATIONS[activeLangTab].title}</span>
          </div>
          <div className="space-y-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div>
              <span className="font-medium text-slate-900">Welcome: </span>
              {SAMPLE_TRANSLATIONS[activeLangTab].welcome}
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="font-medium text-slate-900">Approval DM: </span>
              {SAMPLE_TRANSLATIONS[activeLangTab].approveDm}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
