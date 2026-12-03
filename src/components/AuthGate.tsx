import { useState } from 'react';
import { Lock, ShieldCheck, ArrowRight } from 'lucide-react';
import { claimPasscode, loginPasscode, type AuthStatus } from '../api';

interface AuthGateProps {
  authStatus: AuthStatus;
  onAuthenticated: (token: string) => void;
}

export function AuthGate({ authStatus, onAuthenticated }: AuthGateProps) {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isClaim = authStatus.needsClaim;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isClaim && passcode.length < 6) {
      setError('Passcode must be at least 6 characters.');
      return;
    }
    if (isClaim && passcode !== confirmPasscode) {
      setError('Passcodes do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = isClaim
        ? await claimPasscode(passcode)
        : await loginPasscode(passcode);
      onAuthenticated(res.token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
            {isClaim ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              {isClaim ? 'Initialize Console Passcode' : 'Car Ekub Bot Studio'}
            </h1>
            <p className="text-sm text-slate-500">
              {isClaim
                ? 'First-run setup for your operations console'
                : 'Sign in with your administrator passcode'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {isClaim ? 'Create Admin Passcode' : 'Admin Passcode'}
            </label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={isClaim ? 'Minimum 6 characters' : 'Enter passcode'}
              autoFocus
              required
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          {isClaim && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Confirm Passcode
              </label>
              <input
                type="password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Re-enter passcode"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
              />
            </div>
          )}

          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{submitting ? 'Verifying...' : isClaim ? 'Claim & Open Console' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-5 text-xs text-slate-500 leading-relaxed">
          {isClaim
            ? 'You can also set ADMIN_PASSCODE in Settings → Secrets at any time to override this local passcode.'
            : 'Sessions are verified on the server and kept strictly in memory.'}
        </p>
      </div>
    </div>
  );
}
