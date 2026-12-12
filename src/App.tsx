import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  Ticket,
  Car,
  Megaphone,
  Users,
  Code2,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Landmark,
} from 'lucide-react';
import {
  approveTicketOrder,
  fetchAuthStatus,
  fetchOverview,
  rejectTicketOrder,
  type AuthStatus,
} from './api';
import type { OverviewResponse } from './types';
import { AuthGate } from './components/AuthGate';
import { OverviewView } from './components/OverviewView';
import { SimulatorView } from './components/SimulatorView';
import { TicketsView } from './components/TicketsView';
import { LotteriesView } from './components/LotteriesView';
import { BroadcastsView } from './components/BroadcastsView';
import { SubscribersView } from './components/SubscribersView';
import { BotCodeView } from './components/BotCodeView';
import { BankAccountsView } from './components/BankAccountsView';

import { MiniAppShell } from './miniapp/MiniAppShell';

type NavTab =
  | 'overview'
  | 'simulator'
  | 'tickets'
  | 'lotteries'
  | 'accounts'
  | 'broadcasts'
  | 'subscribers'
  | 'upgrades';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'simulator', label: 'Bot Simulator', icon: MessageSquare },
  { id: 'tickets', label: 'Ticket Approvals', icon: Ticket },
  { id: 'lotteries', label: 'Car Lotteries', icon: Car },
  { id: 'accounts', label: 'Bank Accounts', icon: Landmark },
  { id: 'broadcasts', label: 'Broadcasts', icon: Megaphone },
  { id: 'subscribers', label: 'Subscribers', icon: Users },
  { id: 'upgrades', label: 'Upgrades & Setup', icon: Code2 },
];

export default function App() {
  const [appMode, setAppMode] = useState<'miniapp' | 'studio'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'admin' ? 'studio' : 'miniapp';
  });
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadAuthStatus = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const status = await fetchAuthStatus();
      setAuthStatus(status);
    } catch (err) {
      setLoadError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthStatus();
  }, [loadAuthStatus]);

  const loadOverview = useCallback(async (activeToken: string) => {
    setRefreshing(true);
    setLoadError(null);
    try {
      const data = await fetchOverview(activeToken);
      setOverview(data);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.toLowerCase().includes('session') || msg.toLowerCase().includes('authentication')) {
        setToken(null);
      } else {
        setLoadError(msg);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadOverview(token);
    }
  }, [token, loadOverview]);

  async function handleApprove(orderId: string, note?: string) {
    if (!token) return;
    await approveTicketOrder(token, orderId, note);
    await loadOverview(token);
  }

  async function handleReject(orderId: string, note?: string) {
    if (!token) return;
    await rejectTicketOrder(token, orderId, note);
    await loadOverview(token);
  }

  function handleSignOut() {
    setToken(null);
    setOverview(null);
    fetchAuthStatus().then(setAuthStatus).catch(() => {});
  }

  if (appMode === 'miniapp') {
    return (
      <MiniAppShell
        adminToken={token}
        onOpenAdminStudio={() => {
          document.documentElement.classList.remove('dark');
          setAppMode('studio');
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-4">
          <div className="h-5 w-40 bg-slate-200 rounded animate-pulse" />
          <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!token && !authStatus) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-center">
          <p className="text-sm font-medium text-slate-900">Connection interrupted</p>
          <p className="text-xs text-slate-600">{loadError || 'Unable to reach the server.'}</p>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setAppMode('miniapp')}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ← Back to Mini App
            </button>
            <button
              onClick={() => loadAuthStatus()}
              className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!token && authStatus) {
    return (
      <div className="relative">
        <div className="fixed top-4 left-4 z-10">
          <button
            onClick={() => setAppMode('miniapp')}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            ← Back to Mini App
          </button>
        </div>
        <AuthGate
          authStatus={authStatus}
          onAuthenticated={(newToken) => setToken(newToken)}
        />
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const pendingCount =
    overview?.tickets.filter((t) => t.status === 'PENDING REVIEW').length ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 shrink-0 bg-white border-r border-slate-200">
        <div className="h-14 px-5 flex items-center border-b border-slate-200">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Car Ekub Studio
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'tickets' && pendingCount > 0 && (
                  <span className="font-mono text-xs text-amber-700 font-semibold tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1">
          <button
            onClick={() => setAppMode('miniapp')}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-sky-700 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
          >
            <Car className="w-4 h-4 shrink-0" />
            <span>View Mini App</span>
          </button>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold text-slate-900">Car Ekub Studio</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg ${
                      isActive
                        ? 'bg-sky-50 text-sky-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'tickets' && pendingCount > 0 && (
                      <span className="font-mono text-xs text-amber-700 tabular-nums">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Single-row breadcrumb + 1 primary action */}
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">Getachew Fikadu Bot</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{activeNav.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'simulator' ? (
              <button
                onClick={() => setActiveTab('simulator')}
                className="px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Bot Simulator
              </button>
            ) : (
              <button
                onClick={() => token && loadOverview(token)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Sync Data</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {loadError && (
            <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {loadError}
            </div>
          )}

          {!overview ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && token && (
                <OverviewView
                  token={token}
                  data={overview}
                  onApprove={(id) => handleApprove(id)}
                  onReject={(id) => handleReject(id)}
                  onNavigate={(tab) => setActiveTab(tab as NavTab)}
                />
              )}
              {activeTab === 'simulator' && token && (
                <SimulatorView
                  token={token}
                  onDataMutated={() => loadOverview(token)}
                />
              )}
              {activeTab === 'tickets' && token && (
                <TicketsView
                  token={token}
                  tickets={overview.tickets}
                  lotteries={overview.lotteries}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onCreated={() => loadOverview(token)}
                />
              )}
              {activeTab === 'lotteries' && token && (
                <LotteriesView
                  token={token}
                  lotteries={overview.lotteries}
                  onMutated={() => loadOverview(token)}
                />
              )}
              {activeTab === 'accounts' && token && (
                <BankAccountsView
                  token={token}
                  accounts={overview.paymentAccounts || []}
                  onSaved={() => loadOverview(token)}
                />
              )}
              {activeTab === 'broadcasts' && token && (
                <BroadcastsView
                  token={token}
                  users={overview.users}
                  lotteries={overview.lotteries}
                  broadcasts={overview.broadcasts}
                  onSent={() => loadOverview(token)}
                />
              )}
              {activeTab === 'subscribers' && (
                <SubscribersView users={overview.users} />
              )}
              {activeTab === 'upgrades' && (
                <BotCodeView
                  botConfig={overview.bot}
                  storageMode={overview.storage}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
