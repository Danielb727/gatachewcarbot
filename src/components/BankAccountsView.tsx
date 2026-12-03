import { useEffect, useState } from 'react';
import { Landmark, Plus, Trash2, Save, CheckCircle2 } from 'lucide-react';
import type { PaymentAccount } from '../types';
import { saveAdminPaymentAccounts } from '../api';

interface BankAccountsViewProps {
  token: string;
  accounts: PaymentAccount[];
  onSaved: () => void;
}

export function BankAccountsView({ token, accounts, onSaved }: BankAccountsViewProps) {
  const [drafts, setDrafts] = useState<PaymentAccount[]>(() => accounts.map((a) => ({ ...a })));
  const [newBank, setNewBank] = useState('');
  const [newHolder, setNewHolder] = useState('');
  const [newAcct, setNewAcct] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDrafts(accounts.map((a) => ({ ...a })));
  }, [accounts]);

  function updateField(idx: number, field: keyof PaymentAccount, val: string | boolean) {
    setDrafts((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    );
    setSavedNotice(false);
  }

  function removeAccount(idx: number) {
    setDrafts((prev) => prev.filter((_, i) => i !== idx));
    setSavedNotice(false);
  }

  function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!newBank.trim() || !newHolder.trim() || !newAcct.trim()) {
      setError('Enter bank/provider name, account holder name, and account number.');
      return;
    }
    const created: PaymentAccount = {
      id: `acct-${Date.now()}`,
      bank: newBank.trim(),
      holder: newHolder.trim(),
      acct: newAcct.trim(),
      enabled: true,
    };
    setDrafts((prev) => [...prev, created]);
    setNewBank('');
    setNewHolder('');
    setNewAcct('');
    setSavedNotice(false);
  }

  async function handleSaveAll() {
    setError(null);
    setSavedNotice(false);
    const complete = drafts.filter((a) => a.bank.trim() && a.holder.trim() && a.acct.trim());
    if (complete.length === 0) {
      setError('At least one complete payment account is required.');
      return;
    }

    setSaving(true);
    try {
      await saveAdminPaymentAccounts(token, complete);
      setSavedNotice(true);
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Existing Bank Accounts Editor */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Landmark className="w-4 h-4 text-sky-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Checkout Payment &amp; Bank Accounts
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Accounts enabled here appear live to buyers in Step 2 of the Mini App checkout.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>

        {error && (
          <div className="mx-5 mt-4 px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {error}
          </div>
        )}

        {savedNotice && (
          <div className="mx-5 mt-4 px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Payment accounts saved and updated live in the Mini App checkout.</span>
          </div>
        )}

        <div className="p-5 space-y-3">
          {drafts.map((acct, idx) => (
            <div
              key={acct.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
            >
              <div className="md:col-span-4 space-y-1">
                <label className="text-[11px] font-medium text-slate-600">
                  Bank / Wallet Name
                </label>
                <input
                  type="text"
                  value={acct.bank}
                  onChange={(e) => updateField(idx, 'bank', e.target.value)}
                  placeholder="e.g. Commercial Bank of Ethiopia"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-medium text-slate-600">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  value={acct.holder}
                  onChange={(e) => updateField(idx, 'holder', e.target.value)}
                  placeholder="e.g. Getachew Fikadu Jirata"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-medium text-slate-600">
                  Account / Phone Number
                </label>
                <input
                  type="text"
                  value={acct.acct}
                  onChange={(e) => updateField(idx, 'acct', e.target.value)}
                  placeholder="e.g. 1000528139489"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="md:col-span-2 flex items-center justify-between gap-2 pb-1">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acct.enabled}
                    onChange={(e) => updateField(idx, 'enabled', e.target.checked)}
                    className="rounded border-slate-300 text-sky-600"
                  />
                  <span>Active</span>
                </label>

                <button
                  type="button"
                  onClick={() => removeAccount(idx)}
                  disabled={drafts.length <= 1}
                  title="Remove account"
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add New Payment Account */}
      <form
        onSubmit={handleAddAccount}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Plus className="w-4 h-4 text-sky-600" />
          <span>Add Another Payment Account</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-600">Bank / Wallet Name</label>
            <input
              type="text"
              value={newBank}
              onChange={(e) => setNewBank(e.target.value)}
              placeholder="e.g. Awash Bank"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-600">Account Holder</label>
            <input
              type="text"
              value={newHolder}
              onChange={(e) => setNewHolder(e.target.value)}
              placeholder="Getachew Fikadu"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-600">Account Number</label>
            <input
              type="text"
              value={newAcct}
              onChange={(e) => setNewAcct(e.target.value)}
              placeholder="01320..."
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
          >
            + Add to List (Then Save)
          </button>
        </div>
      </form>
    </div>
  );
}
