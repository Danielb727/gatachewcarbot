import { useEffect, useState, useCallback } from 'react';
import WebApp from '@twa-dev/sdk';
import {
  Trophy,
  Globe,
  Bell,
  Sun,
  Moon,
  Home,
  Ticket,
  User,
  Star,
  Users,
  Search,
  Phone,
  Flame,
  TrendingUp,
  Sparkles,
  Copy,
  Check,
  Shield,
  Smartphone,
  X,
  Car,
} from 'lucide-react';
import type { LanguageCode, LotteryRecord, TicketRecord, TicketStatus } from '../types';
import {
  fetchMiniAppAdminTickets,
  fetchMiniAppRole,
  fetchPublicLotteries,
  fetchUserProfile,
  fetchUserTickets,
  updateUserProfile,
} from '../api';
import { MINI_I18N } from './miniI18n';
import { CountdownTimer, CompactCornerCountdown } from './CountdownTimer';
import { LotteryDetailModal } from './LotteryDetailModal';
import { TicketStatusText } from '../components/StatusText';

interface MiniAppShellProps {
  adminToken?: string | null;
  onOpenAdminStudio: () => void;
}

type MiniTab = 'home' | 'tickets' | 'profile';
type HomeFilter = 'all' | 'popular' | 'new';

function resolveInitialSession() {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const qTgId = params?.get('tgId')?.trim() || '';
  const qPhone = params?.get('phone')?.trim() || '';
  const qName = params?.get('name')?.trim() || '';
  const qUser = params?.get('username')?.trim() || '';
  const qLang = params?.get('lang')?.trim() || '';

  try {
    const tgUser = WebApp.initDataUnsafe?.user;
    if (tgUser?.id) {
      const full = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();
      return {
        telegramId: String(tgUser.id),
        firstName: tgUser.first_name || qName.split(' ')[0] || '',
        fullName: full || qName,
        username: tgUser.username || qUser,
        phoneNumber: qPhone,
        language: (qLang === 'or' || qLang === 'am' || qLang === 'en' ? qLang : 'en') as LanguageCode,
        initData: WebApp.initData || '',
      };
    }
  } catch {
    // Browser preview outside Telegram
  }

  if (qTgId) {
    return {
      telegramId: qTgId,
      firstName: qName.split(' ')[0] || '',
      fullName: qName,
      username: qUser,
      phoneNumber: qPhone,
      language: (qLang === 'or' || qLang === 'am' || qLang === 'en' ? qLang : 'en') as LanguageCode,
      initData: '',
    };
  }

  let guestId = '';
  try {
    guestId = localStorage.getItem('car_ekub_guest_id') || '';
    if (!guestId) {
      guestId = `web-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('car_ekub_guest_id', guestId);
    }
  } catch {
    guestId = `web-${Date.now()}`;
  }
  return {
    telegramId: guestId,
    firstName: '',
    fullName: '',
    username: '',
    phoneNumber: '',
    language: 'en' as LanguageCode,
    initData: '',
  };
}

export function MiniAppShell({ adminToken, onOpenAdminStudio }: MiniAppShellProps) {
  const [initialSession] = useState(resolveInitialSession);
  const [darkMode, setDarkMode] = useState(true);
  const [lang, setLang] = useState<LanguageCode>(initialSession.language || 'en');
  const [activeTab, setActiveTab] = useState<MiniTab>('home');
  const [filter, setFilter] = useState<HomeFilter>('all');

  const [lotteries, setLotteries] = useState<LotteryRecord[]>([]);
  const [loadingLotteries, setLoadingLotteries] = useState(true);
  const [selectedLottery, setSelectedLottery] = useState<LotteryRecord | null>(null);

  const [telegramId, setTelegramId] = useState(initialSession.telegramId);
  const [initData, setInitData] = useState(initialSession.initData);
  const [tgFirstName, setTgFirstName] = useState(initialSession.firstName);
  const [tgUsername, setTgUsername] = useState(initialSession.username);
  const [userUsername, setUserUsername] = useState(initialSession.username);
  const [userName, setUserName] = useState(initialSession.fullName);
  const [userPhone, setUserPhone] = useState(initialSession.phoneNumber);
  const [referralCount, setReferralCount] = useState(0);
  const [bannerDismissed, setBannerDismissed] = useState(
    Boolean(initialSession.phoneNumber && initialSession.fullName),
  );

  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [fullNameInput, setFullNameInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [profileFormError, setProfileFormError] = useState<string | null>(null);
  const [savingPhone, setSavingPhone] = useState(false);

  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'ALL' | TicketStatus>('ALL');
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [orderBanner, setOrderBanner] = useState<string | null>(null);

  const [showAlerts, setShowAlerts] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [isTelegramAdmin, setIsTelegramAdmin] = useState(false);
  const [adminAllTickets, setAdminAllTickets] = useState<TicketRecord[]>([]);
  const [ticketScope, setTicketScope] = useState<'all_users' | 'mine'>('all_users');
  const [featuredImgFailed, setFeaturedImgFailed] = useState(false);

  const copy = MINI_I18N[lang];

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    return () => {
      root.classList.remove('dark');
    };
  }, [darkMode]);

  // Initialize Telegram WebApp SDK if launched inside Telegram
  useEffect(() => {
    try {
      WebApp.ready();
      WebApp.expand();
      const tgUser = WebApp.initDataUnsafe?.user;
      if (tgUser?.id) {
        setTelegramId(String(tgUser.id));
        setTgFirstName(tgUser.first_name || '');
        if (tgUser.username) {
          setTgUsername(tgUser.username);
          setUserUsername((prev) => prev || tgUser.username || '');
        }
        const full = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();
        if (full) setUserName((prev) => prev || full);
      }
      if (WebApp.initData) {
        setInitData(WebApp.initData);
      }
    } catch {
      // Standard browser preview mode
    }
  }, []);

  const loadLotteries = useCallback(async () => {
    try {
      const res = await fetchPublicLotteries();
      setLotteries(res.lotteries);
    } catch {
      // Keep existing state on transient error
    } finally {
      setLoadingLotteries(false);
    }
  }, []);

  const loadTicketsForUser = useCallback(
    async (targetTelegramId: string) => {
      setLoadingTickets(true);
      try {
        const res = await fetchUserTickets({ telegramId: targetTelegramId, initData });
        setTickets(res.tickets);
      } catch {
        setTickets([]);
      } finally {
        setLoadingTickets(false);
      }
    },
    [initData],
  );

  useEffect(() => {
    loadLotteries();
  }, [loadLotteries]);

  useEffect(() => {
    let active = true;
    const effectiveInitData = initData || (typeof WebApp !== 'undefined' ? WebApp.initData || '' : '');
    fetchMiniAppRole({ telegramId, initData: effectiveInitData })
      .then((res) => {
        if (active) setIsTelegramAdmin(Boolean(res.isAdmin));
      })
      .catch(() => {
        if (active) setIsTelegramAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [telegramId, initData]);

  const showAdminFeatures = isTelegramAdmin || Boolean(adminToken);

  const loadAdminAllTickets = useCallback(async () => {
    if (!showAdminFeatures) {
      setAdminAllTickets([]);
      return;
    }
    const effectiveInitData = initData || (typeof WebApp !== 'undefined' ? WebApp.initData || '' : '');
    try {
      const res = await fetchMiniAppAdminTickets({
        telegramId,
        initData: effectiveInitData,
        adminToken,
      });
      setAdminAllTickets(res.tickets);
    } catch {
      setAdminAllTickets([]);
    }
  }, [showAdminFeatures, telegramId, initData, adminToken]);

  useEffect(() => {
    loadAdminAllTickets();
  }, [loadAdminAllTickets]);

  useEffect(() => {
    fetchUserProfile(telegramId)
      .then((res) => {
        if (res.user) {
          setLang(res.user.language || initialSession.language || 'en');
          const resolvedName = res.user.fullName || res.user.firstName || initialSession.fullName;
          if (resolvedName) setUserName(resolvedName);
          if (res.user.username) setUserUsername(res.user.username);
          setReferralCount(res.user.referralCount || 0);
          const resolvedPhone = res.user.phoneNumber || initialSession.phoneNumber;
          if (resolvedPhone) {
            setUserPhone(resolvedPhone);
            if (resolvedName && resolvedName.trim().length >= 2) {
              setBannerDismissed(true);
            }
            if (!res.user.phoneNumber && initialSession.phoneNumber) {
              updateUserProfile(
                telegramId,
                {
                  phoneNumber: initialSession.phoneNumber,
                  fullName: resolvedName || undefined,
                },
                initData,
              ).catch(() => {});
            }
          }
        }
        loadTicketsForUser(telegramId);
      })
      .catch(() => {
        // First time Mini App user not yet in DB: save their Telegram/shared identity right away
        if (tgFirstName || tgUsername || initialSession.phoneNumber || userName) {
          updateUserProfile(
            telegramId,
            {
              firstName: tgFirstName || userName.split(' ')[0] || '',
              fullName: userName || tgFirstName,
              username: tgUsername || undefined,
              phoneNumber: initialSession.phoneNumber || undefined,
            },
            initData,
          ).catch(() => {});
        }
        loadTicketsForUser(telegramId);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [telegramId, loadTicketsForUser]);

  async function handleLanguageChange(nextLang: LanguageCode) {
    setLang(nextLang);
    try {
      await updateUserProfile(telegramId, { language: nextLang }, initData);
    } catch {
      // Local UI still updates immediately
    }
  }

  function openProfileModal(prefillPhone?: string, prefillName?: string, prefillUser?: string) {
    setProfileFormError(null);
    setFullNameInput(prefillName ?? userName ?? '');
    setUsernameInput(prefillUser ?? (userUsername || tgUsername || ''));
    setPhoneInput(prefillPhone ?? (userPhone || ''));
    setPhoneModalOpen(true);
  }

  function handleRequestPhone() {
    if (userPhone && !userName) {
      openProfileModal(userPhone, userName, userUsername || tgUsername);
      return;
    }
    try {
      if (typeof WebApp.requestContact === 'function' && WebApp.initData) {
        WebApp.requestContact((sent, event) => {
          if (!sent) return;
          const contact = (
            event as
              | {
                  responseUnsafe?: {
                    contact?: {
                      phone_number?: string;
                      first_name?: string;
                      last_name?: string;
                    };
                  };
                }
              | undefined
          )?.responseUnsafe?.contact;

          if (contact?.phone_number) {
            const contactFull = [contact.first_name, contact.last_name]
              .filter(Boolean)
              .join(' ')
              .trim();
            const resolvedName = userName || contactFull || tgFirstName;
            const resolvedUsername = userUsername || tgUsername;
            updateUserProfile(
              telegramId,
              {
                phoneNumber: contact.phone_number,
                firstName: contact.first_name || tgFirstName,
                fullName: resolvedName || undefined,
                username: resolvedUsername || undefined,
              },
              initData,
            )
              .then((res) => {
                const savedPhone = res.user.phoneNumber || contact.phone_number!;
                setUserPhone(savedPhone);
                const finalName = res.user.fullName || resolvedName || '';
                if (finalName) setUserName(finalName);
                if (res.user.username) setUserUsername(res.user.username);

                if (finalName.trim().length >= 2) {
                  setBannerDismissed(true);
                } else {
                  openProfileModal(savedPhone, finalName, res.user.username || '');
                }
                loadTicketsForUser(telegramId);
              })
              .catch(() => {});
            return;
          }

          const pollSavedContact = (attempt = 0) => {
            fetchUserProfile(telegramId)
              .then((res) => {
                if (res.user.phoneNumber) {
                  setUserPhone(res.user.phoneNumber);
                  const finalName = res.user.fullName || res.user.firstName || '';
                  if (finalName) setUserName(finalName);
                  if (res.user.username) setUserUsername(res.user.username);
                  if (finalName.trim().length >= 2) {
                    setBannerDismissed(true);
                  } else {
                    openProfileModal(res.user.phoneNumber, finalName, res.user.username || '');
                  }
                  loadTicketsForUser(telegramId);
                } else if (attempt < 3) {
                  setTimeout(() => pollSavedContact(attempt + 1), 1100);
                }
              })
              .catch(() => {
                if (attempt < 3) {
                  setTimeout(() => pollSavedContact(attempt + 1), 1100);
                }
              });
          };
          setTimeout(() => pollSavedContact(0), 900);
        });
        return;
      }
    } catch {
      // Fallback to inline modal in web preview
    }
    openProfileModal();
  }

  async function handleSavePhone(e: React.FormEvent) {
    e.preventDefault();
    setProfileFormError(null);
    const cleanFullName = fullNameInput.trim();
    const cleanedUsername = usernameInput.replace(/^@+/, '').trim();
    const cleanPhone = phoneInput.trim();
    const digits = cleanPhone.replace(/\D/g, '');

    if (cleanFullName.length < 2) {
      setProfileFormError('Please enter your real full name.');
      return;
    }
    if (digits.length < 9) {
      setProfileFormError('Please enter a valid phone number (e.g. +2519...).');
      return;
    }
    const finalUsername = cleanedUsername ? cleanedUsername.replace(/\s+/g, '_') : '';
    const finalPhone = userPhone || cleanPhone;

    setSavingPhone(true);
    try {
      const res = await updateUserProfile(
        telegramId,
        {
          ...(!userPhone ? { phoneNumber: finalPhone } : {}),
          fullName: cleanFullName,
          firstName: tgFirstName || cleanFullName.split(/\s+/)[0],
          username: finalUsername,
        },
        initData,
      );
      const savedPhone = res.user.phoneNumber || cleanPhone;
      setUserPhone(savedPhone);
      setUserName(res.user.fullName || cleanFullName);
      setUserUsername(res.user.username || finalUsername);
      setBannerDismissed(true);
      setPhoneModalOpen(false);
      await loadTicketsForUser(telegramId);
    } catch (err) {
      setProfileFormError((err as Error).message || 'Could not save profile.');
    } finally {
      setSavingPhone(false);
    }
  }

  const featuredLottery =
    lotteries.find((l) => l.featured && l.status === 'ACTIVE') ||
    lotteries.find((l) => l.status === 'ACTIVE') ||
    lotteries[0];

  useEffect(() => {
    setFeaturedImgFailed(false);
  }, [featuredLottery?.imageUrl]);

  const listLotteries = lotteries.filter((l) => {
    if (l.status !== 'ACTIVE') return false;
    if (featuredLottery && l.id === featuredLottery.id) return false;
    if (filter === 'popular') return l.category === 'popular' || l.featured;
    if (filter === 'new') return l.category === 'new';
    return true;
  });

  const activeScopeIsAdminAll = showAdminFeatures && ticketScope === 'all_users';
  const sourceTickets = activeScopeIsAdminAll ? adminAllTickets : tickets;

  const activeTicketCount = sourceTickets.filter((t) => t.status === 'APPROVED').length;
  const pendingTicketCount = sourceTickets.filter((t) => t.status === 'PENDING REVIEW').length;
  const rejectedTicketCount = sourceTickets.filter((t) => t.status === 'REJECTED').length;

  const displayedTickets = sourceTickets.filter((t) => {
    if (ticketStatusFilter !== 'ALL' && t.status !== ticketStatusFilter) return false;
    const q = ticketSearch.trim().toLowerCase();
    if (!q) return true;
    const numStr = t.selectedNumbers.map((n) => `#${n}`).join(' ');
    return (
      t.orderId.toLowerCase().includes(q) ||
      t.lotteryTitle.toLowerCase().includes(q) ||
      numStr.toLowerCase().includes(q) ||
      (activeScopeIsAdminAll &&
        (t.fullName.toLowerCase().includes(q) || t.phoneNumber.toLowerCase().includes(q)))
    );
  });
  const referralLink = `https://t.me/GetachewFikaduCarBot?start=ref_${telegramId}`;

  async function copyReferral() {
    await navigator.clipboard.writeText(referralLink);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090909] text-slate-900 dark:text-white transition-colors">
      {/* Compact Sticky Top App Bar (56px height, matches screenshot) */}
      {!selectedLottery && (
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1E1E1B]">
          <div className="max-w-3xl mx-auto h-full px-4 flex items-center justify-between gap-3">
            {/* Left: Brand Lockup (2-line stacked gold brand matching screenshot) */}
            <button
              type="button"
              onClick={() => {
                setSelectedLottery(null);
                setActiveTab('home');
              }}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-[#F5B71A] text-[#090909] flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,183,26,0.28)]">
                <Trophy className="w-5 h-5" />
              </div>
              <span className="font-bold text-xs sm:text-sm leading-tight tracking-tight text-amber-600 dark:text-[#F5B71A]">
                {copy.brand.split(' ').slice(0, 1).join(' ')}
                <br />
                {copy.brand.split(' ').slice(1).join(' ') || 'Car Ekub'}
              </span>
            </button>

            {/* Right Controls: Language, Bell (with red dot), Sun */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative flex items-center">
                <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 pointer-events-none" />
                <select
                  value={lang}
                  onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                  aria-label="Language"
                  className="pl-7 pr-6 py-1.5 min-h-[36px] text-xs font-medium rounded-xl bg-slate-100 dark:bg-[#171715] border border-slate-200 dark:border-[#2C2C28] text-slate-800 dark:text-slate-100 cursor-pointer focus:outline-none"
                >
                  <option value="en">English</option>
                  <option value="or">Afaan Oromo</option>
                  <option value="am">አማርኛ</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowAlerts(!showAlerts)}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1A160C] border border-slate-200 dark:border-[#3A2E12] flex items-center justify-center text-amber-600 dark:text-[#F5B71A] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
              </button>

              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                aria-label="Toggle Light/Dark theme"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1A160C] border border-slate-200 dark:border-[#3A2E12] flex items-center justify-center text-amber-600 dark:text-[#F5B71A] cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Real Notifications Popover */}
      {showAlerts && !selectedLottery && (
        <div className="max-w-3xl mx-auto px-4 pt-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#141413] border border-slate-200 dark:border-[#2A2A26] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Recent Updates
              </span>
              <button
                type="button"
                onClick={() => setShowAlerts(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              {lotteries.slice(0, 2).map((l) => (
                <div key={l.id}>
                  · {l.title} ({Math.max(0, l.totalNumbers - l.soldTickets)} tickets remaining)
                </div>
              ))}
              {tickets.length > 0 && (
                <div>
                  · Latest ticket {tickets[0].orderId}: {tickets[0].status}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main
        className={`max-w-3xl mx-auto ${
          selectedLottery ? 'px-0 sm:px-4 pt-0 sm:pt-4' : 'px-4 pt-4'
        } pb-28 space-y-5`}
      >
        {/* Phone & Full Name Prompt Banner */}
        {!selectedLottery && (!userPhone || !userName) && !bannerDismissed && (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#161614] border border-slate-200 dark:border-[#2A2A26] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                {userPhone
                  ? 'Please enter your full name to finish registration.'
                  : copy.shareBanner}
              </span>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleRequestPhone}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F5B71A] hover:bg-[#F7C234] text-[#090909] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>{userPhone ? 'Complete Profile' : copy.shareBtn}</span>
            </button>
          </div>
        )}

        {orderBanner && (
          <div className="mx-4 sm:mx-0 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3">
            <span>{orderBanner}</span>
            <button
              type="button"
              onClick={() => setOrderBanner(null)}
              className="p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {selectedLottery ? (
          <LotteryDetailModal
            lottery={selectedLottery}
            copy={copy}
            userTelegramId={telegramId}
            userName={userName}
            userPhone={userPhone}
            onClose={() => setSelectedLottery(null)}
            onOrderCreated={(ticket, buyer) => {
              if (buyer?.fullName) {
                setUserName(buyer.fullName);
              }
              const confirmedPhone = ticket.phoneNumber || buyer?.phoneNumber;
              if (confirmedPhone) {
                setUserPhone(confirmedPhone);
                setBannerDismissed(true);
              }
              setSelectedLottery(null);
              setOrderBanner(
                `Order ${ticket.orderId} submitted for review! You will receive a Telegram DM once verified.`,
              );
              setTickets((prev) => [ticket, ...prev]);
              loadLotteries();
              loadAdminAllTickets();
              setActiveTab('tickets');
            }}
          />
        ) : activeTab === 'home' ? (
          <div className="space-y-6">
            {/* Featured Car Ekub Hero Card (vertical stacked photo + vivid emerald body) */}
            {loadingLotteries ? (
              <div className="h-96 rounded-3xl bg-white dark:bg-[#121211] border border-slate-200 dark:border-[#242421] animate-pulse" />
            ) : (
              featuredLottery && (
                <section className="rounded-3xl overflow-hidden border border-emerald-200 dark:border-[#125C3E] bg-gradient-to-b from-white via-emerald-50/40 to-emerald-100/50 dark:from-[#095C3B] dark:via-[#063E28] dark:to-[#032015]">
                  {/* Vehicle Photo */}
                  <div className="relative h-60 sm:h-72 bg-slate-200 dark:bg-[#0D110F]">
                    {featuredLottery.imageUrl && !featuredImgFailed ? (
                      <img
                        src={featuredLottery.imageUrl}
                        alt={featuredLottery.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFeaturedImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Car className="w-12 h-12" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white dark:from-[#095C3B] to-transparent pointer-events-none" />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#4A3B16]/80 backdrop-blur-xs border border-[#F5B71A]/40 text-[#F5B71A] text-xs font-semibold flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      <span>{copy.featured}</span>
                    </div>
                    <div className="absolute top-3 right-3 flex items-center gap-0.5 text-[#F5B71A] drop-shadow">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5 fill-[#F5B71A]" />
                      ))}
                    </div>
                  </div>

                  {/* Featured Details */}
                  <div className="p-5 sm:p-6 space-y-5">
                    <div className="space-y-4">
                      <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                          {featuredLottery.title}
                        </h1>
                        <p className="text-sm font-medium text-emerald-700 dark:text-[#2EE086] mt-0.5">
                          {featuredLottery.carModel}
                        </p>
                      </div>

                      <CountdownTimer endDate={featuredLottery.endDate} copy={copy} />

                      {/* Progress */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-slate-700 dark:text-slate-100">
                            {featuredLottery.soldTickets.toLocaleString()} {copy.sold}
                          </span>
                          <span className="font-semibold text-amber-600 dark:text-[#F5B71A]">
                            {Math.round(
                              (featuredLottery.soldTickets / featuredLottery.totalNumbers) * 100,
                            )}
                            % {copy.filled}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#042317] overflow-hidden">
                          <div
                            className="h-full bg-[#F5B71A] rounded-full"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (featuredLottery.soldTickets / featuredLottery.totalNumbers) * 100,
                                ),
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="text-xs text-slate-600 dark:text-[#8FB9A4] font-mono tabular-nums">
                          {Math.max(
                            0,
                            featuredLottery.totalNumbers - featuredLottery.soldTickets,
                          ).toLocaleString()}{' '}
                          {copy.remainingSuffix}
                        </div>
                      </div>
                    </div>

                    {/* Footer Participants + Buy Ticket Button */}
                    <div className="flex items-center justify-between gap-4 pt-1">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/80 dark:bg-[#05291B] border border-slate-200 dark:border-[#11553A] flex items-center justify-center text-slate-600 dark:text-[#8FB9A4]">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold tracking-wider text-slate-500 dark:text-[#8FB9A4]">
                            {copy.participants}
                          </div>
                          <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                            {featuredLottery.soldTickets.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedLottery(featuredLottery)}
                        className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#F5B71A] hover:bg-[#F7C234] text-[#090909] font-bold text-sm flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_6px_22px_-4px_rgba(245,183,26,0.45)]"
                      >
                        <span className="w-6 h-6 rounded-full bg-[#090909] text-[#F5B71A] text-xs font-mono font-bold flex items-center justify-center">
                          4
                        </span>
                        <span>{copy.buyTicket}</span>
                      </button>
                    </div>
                  </div>
                </section>
              )
            )}

            {/* Filter Controls */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'all'
                    ? 'bg-[#F5B71A] text-[#090909]'
                    : 'bg-white dark:bg-[#141413] border border-slate-200 dark:border-[#262623] text-slate-700 dark:text-slate-300'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{copy.filterAll}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilter('popular')}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'popular'
                    ? 'bg-[#F5B71A] text-[#090909]'
                    : 'bg-white dark:bg-[#141413] border border-slate-200 dark:border-[#262623] text-slate-700 dark:text-slate-300'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{copy.filterPopular}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilter('new')}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'new'
                    ? 'bg-[#F5B71A] text-[#090909]'
                    : 'bg-white dark:bg-[#141413] border border-slate-200 dark:border-[#262623] text-slate-700 dark:text-slate-300'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{copy.filterNew}</span>
              </button>
            </div>

            {/* Active Lotteries List / Empty State (matches screenshot #2) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {copy.activeLotteries}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {listLotteries.length} {copy.available}
                </span>
              </div>

              {listLotteries.length === 0 ? (
                <div className="py-10 px-6 text-center space-y-2">
                  <div className="w-11 h-11 rounded-2xl bg-slate-200/70 dark:bg-[#16191D] text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto">
                    <Ticket className="w-5 h-5" />
                  </div>
                  <div className="text-sm font-medium text-slate-700 dark:text-slate-300 pt-1">
                    {copy.noOtherLotteries}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-500">
                    {copy.checkBackLater}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {listLotteries.map((lot) => {
                    const pct = Math.round((lot.soldTickets / lot.totalNumbers) * 100);
                    return (
                      <div
                        key={lot.id}
                        className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#242421] bg-white dark:bg-[#121211] flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-44 bg-slate-100 dark:bg-[#191917]">
                            {lot.imageUrl ? (
                              <img
                                src={lot.imageUrl}
                                alt={lot.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <Car className="w-8 h-8" />
                              </div>
                            )}
                            <div className="absolute top-2.5 right-2.5">
                              <CompactCornerCountdown endDate={lot.endDate} copy={copy} />
                            </div>
                          </div>
                          <div className="p-4 space-y-2.5">
                            <div>
                              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                {lot.title}
                              </h3>
                              <p className="text-xs text-emerald-700 dark:text-[#2EE086]">
                                {lot.carModel}
                              </p>
                            </div>

                            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              <span className="text-amber-600 dark:text-[#F5B71A] font-semibold">
                                {lot.ticketPrice.toLocaleString()} {copy.birr}
                              </span>
                              <span>
                                {lot.soldTickets.toLocaleString()}/{lot.totalNumbers.toLocaleString()} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#232320] overflow-hidden">
                              <div
                                className="h-full bg-[#F5B71A] rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="px-4 pb-4">
                          <button
                            type="button"
                            onClick={() => setSelectedLottery(lot)}
                            className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#F5B71A] hover:bg-[#F7C234] text-[#090909] font-bold text-sm transition-colors cursor-pointer"
                          >
                            {copy.buyTicket}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : activeTab === 'tickets' ? (
          /* TICKETS TAB (Users see ONLY their own Active, Pending, Total; Admin can also view All Users) */
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {activeScopeIsAdminAll ? 'All Users Tickets' : copy.myTickets}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeScopeIsAdminAll
                    ? 'Active, pending, and total tickets across all users'
                    : copy.trackEntries}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {showAdminFeatures && (
                  <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-[#1A1A17] border border-slate-200 dark:border-[#2B2B26]">
                    <button
                      type="button"
                      onClick={() => {
                        setTicketScope('all_users');
                        setTicketStatusFilter('ALL');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        ticketScope === 'all_users'
                          ? 'bg-[#F5B71A] text-[#090909]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      All Users
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTicketScope('mine');
                        setTicketStatusFilter('ALL');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        ticketScope === 'mine'
                          ? 'bg-[#F5B71A] text-[#090909]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {copy.myTickets}
                    </button>
                  </div>
                )}
                {ticketStatusFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setTicketStatusFilter('ALL')}
                    className="px-3 py-1.5 rounded-xl bg-slate-200/80 dark:bg-[#1E1E1B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-300/80 dark:hover:bg-[#2A2A26] cursor-pointer whitespace-nowrap"
                  >
                    {copy.allMine}
                  </button>
                )}
              </div>
            </div>

            {sourceTickets.length > 0 && (
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  placeholder={
                    activeScopeIsAdminAll
                      ? 'Search buyer, phone, order ID, #number...'
                      : copy.searchMyTicketsPlaceholder
                  }
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-2xl bg-white dark:bg-[#141413] border border-slate-200 dark:border-[#262623] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F5B71A]"
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() =>
                  setTicketStatusFilter(ticketStatusFilter === 'APPROVED' ? 'ALL' : 'APPROVED')
                }
                className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                  ticketStatusFilter === 'APPROVED'
                    ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/30'
                    : 'border-emerald-200 dark:border-[#0E4A32] bg-emerald-50/50 dark:bg-[#061D14] hover:border-emerald-400'
                }`}
              >
                <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-[#10B981]">
                  {activeTicketCount}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {copy.active}
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setTicketStatusFilter(
                    ticketStatusFilter === 'PENDING REVIEW' ? 'ALL' : 'PENDING REVIEW',
                  )
                }
                className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                  ticketStatusFilter === 'PENDING REVIEW'
                    ? 'border-[#F5B71A] bg-amber-500/15 ring-2 ring-[#F5B71A]/30'
                    : 'border-amber-200 dark:border-[#4A3B14] bg-amber-50/50 dark:bg-[#1D180A] hover:border-amber-400'
                }`}
              >
                <div className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-[#F5B71A]">
                  {pendingTicketCount}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {copy.pending}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTicketStatusFilter('ALL')}
                className={`p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                  ticketStatusFilter === 'ALL'
                    ? 'border-[#F5B71A] bg-amber-500/10 ring-2 ring-[#F5B71A]/25'
                    : 'border-slate-200 dark:border-[#3F3214] bg-white dark:bg-[#1B160B] hover:border-amber-400'
                }`}
              >
                <div className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-[#F5B71A]">
                  {sourceTickets.length}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {copy.total}
                </div>
              </button>
            </div>

            {rejectedTicketCount > 0 && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setTicketStatusFilter(ticketStatusFilter === 'REJECTED' ? 'ALL' : 'REJECTED')
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    ticketStatusFilter === 'REJECTED'
                      ? 'border-red-500 bg-red-500/15 text-red-600 dark:text-red-400'
                      : 'border-red-200 dark:border-[#4A1818] bg-red-50/40 dark:bg-[#1D0B0B] text-red-600 dark:text-red-400 hover:border-red-400'
                  }`}
                >
                  {copy.rejected}: {rejectedTicketCount}
                </button>
              </div>
            )}

            {loadingTickets ? (
              <div className="h-44 rounded-2xl bg-white dark:bg-[#121211] border border-slate-200 dark:border-[#242421] animate-pulse" />
            ) : displayedTickets.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-2.5">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 dark:bg-[#1B160B] border border-amber-500/20 dark:border-[#332912] text-amber-600 dark:text-[#F5B71A] flex items-center justify-center mx-auto">
                  <Ticket className="w-6 h-6" />
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-white pt-1">
                  {copy.noTicketsTitle}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{copy.noTicketsSub}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {displayedTickets.map((t) => (
                  <div
                    key={t.orderId}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-[#242421] bg-white dark:bg-[#121211] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <span>{t.orderId}</span>
                        <span>·</span>
                        <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                      </div>
                      {activeScopeIsAdminAll && (
                        <div className="text-xs font-semibold text-emerald-700 dark:text-[#2EE086]">
                          {t.fullName} · {t.phoneNumber}
                        </div>
                      )}
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {t.lotteryTitle}
                      </div>
                      <div className="text-xs font-mono text-amber-600 dark:text-[#F5B71A] tabular-nums">
                        {t.selectedNumbers.map((n) => `#${n}`).join(', ')} ·{' '}
                        {t.totalPrice.toLocaleString()} {copy.birr}
                      </div>
                      {t.status === 'REJECTED' && t.reviewNote && (
                        <div className="text-xs text-red-600 dark:text-red-400 pt-0.5">
                          {t.reviewNote}
                        </div>
                      )}
                    </div>
                    <TicketStatusText status={t.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* PROFILE TAB (Matches Screenshot 8) */
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Emerald User Identity & Phone Card */}
            <div className="p-6 rounded-3xl border border-emerald-200 dark:border-[#126243] bg-gradient-to-r from-emerald-50 to-emerald-100/80 dark:from-[#095C3B] dark:to-[#042D1D] flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-[#F5B71A] text-[#090909] flex items-center justify-center shrink-0">
                  <Phone className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {userName || copy.notLinked}
                    {userUsername && (
                      <span className="ml-1.5 text-xs font-mono font-medium text-emerald-700 dark:text-[#2EE086]">
                        @{userUsername}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-[#A9CEBE] mt-0.5">
                    {copy.userPhoneLabel}
                  </div>
                  <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white truncate">
                    {userPhone ? userPhone.replace(/^\+/, '') : copy.notLinked}
                  </div>
                </div>
              </div>

              {!userPhone || !userName ? (
                <button
                  type="button"
                  onClick={handleRequestPhone}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F5B71A] hover:bg-[#F7C234] text-[#090909] font-semibold text-xs whitespace-nowrap cursor-pointer shrink-0"
                >
                  {userPhone ? 'Complete Profile' : copy.linkPhoneNow}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-[#2EE086] shrink-0">
                  <Check className="w-4 h-4" />
                  <span>Saved</span>
                </span>
              )}
            </div>

            {/* Referral Program Card */}
            <div className="p-5 rounded-3xl border border-slate-200 dark:border-[#242421] bg-white dark:bg-[#121211] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {copy.referralTitle}
                </div>
                <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-[#F5B71A] font-semibold">
                  {referralCount} joined
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={referralLink}
                  className="flex-1 px-3.5 py-2.5 text-xs font-mono rounded-xl bg-slate-50 dark:bg-[#191917] border border-slate-200 dark:border-[#2A2A26] text-slate-700 dark:text-slate-300"
                />
                <button
                  type="button"
                  onClick={copyReferral}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F5B71A] hover:bg-[#F7C234] text-[#090909] font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRef ? copy.copied : copy.copyLink}</span>
                </button>
              </div>
            </div>

            {/* Admin & Bot Studio Entry (Shown strictly to the Telegram bot admin user) */}
            {isTelegramAdmin && (
              <div className="p-5 rounded-3xl border border-slate-200 dark:border-[#242421] bg-white dark:bg-[#121211] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {copy.openStudio}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Review receipt uploads, manage car draws, send /post broadcasts, and test the Telegram Bot Simulator.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAdminStudio}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#1E1E1B] hover:bg-slate-800 dark:hover:bg-[#2A2A26] border border-transparent dark:border-[#34342F] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Shield className="w-4 h-4 text-[#F5B71A]" />
                  <span>Open Studio</span>
                </button>
              </div>
            )}

            <footer className="pt-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div>© 2026 Getachew Fikadu Jirata. All Rights Reserved. |</div>
              <div>
                Designed &amp; Developed by{' '}
                <span className="font-semibold text-amber-600 dark:text-[#F5B71A]">Qaroo Soft</span>
              </div>
            </footer>
          </div>
        )}
      </main>

      {/* Floating Bottom Tab Navigation Dock (matches screenshots 5, 7, 8) */}
      {!selectedLottery && (
        <nav className="fixed bottom-2 left-3 right-3 z-40">
          <div className="max-w-md mx-auto h-16 rounded-2xl bg-white/95 dark:bg-[#141413]/95 backdrop-blur-md border border-slate-200 dark:border-[#2A2A26] shadow-2xl grid grid-cols-3 items-center px-2 gap-1">
            {(
              [
                { id: 'home', label: copy.navHome, icon: Home },
                { id: 'tickets', label: copy.navTickets, icon: Ticket },
                { id: 'profile', label: copy.navProfile, icon: User },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedLottery(null);
                    setActiveTab(item.id);
                  }}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                    active
                      ? 'text-amber-600 dark:text-[#F5B71A] bg-amber-500/10 dark:bg-[#241E0F] border border-amber-500/30 dark:border-[#6E5317] shadow-[0_0_16px_-4px_rgba(245,183,26,0.3)]'
                      : 'text-slate-500 dark:text-[#8E8E8A] hover:text-slate-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Required Full Name, Username & Phone Registration Modal */}
      {phoneModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Complete your registration
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Your full name and phone number are required to buy tickets and receive notifications.
              </p>
            </div>
            <form onSubmit={handleSavePhone} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {copy.fullNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder={copy.enterFullName}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {copy.usernameLabel}
                </label>
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="@username (optional)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {copy.phoneNumberLabel}
                  </label>
                  {userPhone && (
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-[#2EE086]">
                      Saved from first share
                    </span>
                  )}
                </div>
                <input
                  type="tel"
                  required
                  readOnly={Boolean(userPhone)}
                  value={phoneInput}
                  onChange={(e) => {
                    if (!userPhone) setPhoneInput(e.target.value);
                  }}
                  placeholder="+2519..."
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 font-mono text-sm text-slate-900 dark:text-white ${
                    userPhone ? 'opacity-80 cursor-not-allowed' : ''
                  }`}
                />
              </div>
              {profileFormError && (
                <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
                  {profileFormError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPhoneModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPhone}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  {savingPhone ? 'Saving...' : 'Save & Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
