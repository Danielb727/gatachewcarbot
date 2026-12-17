import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { store } from './store.ts';
import { I18N, LANG_LABELS } from './i18n.ts';
import type {
  InlineButton,
  LanguageCode,
  SimulatorBotMessage,
  TicketRecord,
  UserRecord,
} from './types.ts';

export interface BotReplyOptions {
  inlineKeyboard?: InlineButton[][];
  replyKeyboard?: { text: string; requestContact?: boolean }[][];
  removeReplyKeyboard?: boolean;
}

export interface BotTransport {
  sendMessage: (
    chatId: string,
    text: string,
    options?: BotReplyOptions,
  ) => Promise<{ ok: boolean; blocked?: boolean }>;
  sendCarSticker?: (
    chatId: string,
  ) => Promise<{ ok: boolean; blocked?: boolean }>;
  sendPhoto?: (
    chatId: string,
    photoPath: string,
    caption?: string,
    options?: BotReplyOptions,
  ) => Promise<{ ok: boolean; blocked?: boolean }>;
}

export interface BotActorContext {
  telegramId: string;
  firstName: string;
  lastName?: string;
  username?: string;
  botUsername: string;
  miniAppUrl: string;
  adminTelegramId?: string;
}

function buildUserMiniAppUrl(
  miniAppUrl: string,
  user: Pick<UserRecord, 'telegramId' | 'phoneNumber' | 'fullName' | 'firstName' | 'username' | 'language'>,
): string {
  try {
    const u = new URL(miniAppUrl);
    u.searchParams.set('tgId', user.telegramId);
    if (user.phoneNumber) u.searchParams.set('phone', user.phoneNumber);
    const displayName = (user.fullName || user.firstName || '').trim();
    if (displayName) u.searchParams.set('name', displayName);
    if (user.username) u.searchParams.set('username', user.username);
    if (user.language) u.searchParams.set('lang', user.language);
    return u.toString();
  } catch {
    return miniAppUrl;
  }
}

function buildMainMenuKeyboard(
  lang: LanguageCode,
  telegramId: string,
  botUsername: string,
  miniAppUrl: string,
  user?: Pick<UserRecord, 'telegramId' | 'phoneNumber' | 'fullName' | 'firstName' | 'username' | 'language'>,
  isAdmin = false,
): InlineButton[][] {
  const inviteUrl = `https://t.me/share/url?url=${encodeURIComponent(
    `https://t.me/${botUsername}?start=ref_${telegramId}`,
  )}&text=${encodeURIComponent('Join Getachew Fikadu Car Ekub!')}`;

  const appUrl = user
    ? buildUserMiniAppUrl(miniAppUrl, user)
    : buildUserMiniAppUrl(miniAppUrl, { telegramId, firstName: '', language: lang });

  const rows: InlineButton[][] = [
    [{ text: I18N.buttons.openApp[lang], webAppUrl: appUrl }],
    [{ text: I18N.buttons.referral[lang], url: inviteUrl }],
  ];
  if (isAdmin) {
    rows.push([{ text: '📊 Admin: All Users Tickets', callbackData: 'admin_stats' }]);
  }
  return rows;
}

function buildLanguageKeyboard(): InlineButton[][] {
  return [
    [{ text: '1️⃣ 🇪🇹 Afaan Oromo', callbackData: 'lang_or' }],
    [{ text: '1️⃣ 🇪🇹 አማርኛ', callbackData: 'lang_am' }],
    [{ text: '1️⃣ 🇬🇧 English', callbackData: 'lang_en' }],
  ];
}

function isAdminUser(telegramId: string, adminTelegramId?: string): boolean {
  if (!adminTelegramId) return false;
  const target = String(telegramId).trim();
  return adminTelegramId
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(target);
}

function escapeMarkdown(value: string): string {
  return String(value).replace(/([_*`\[])/g, '\\$1');
}

function normalizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function resolveBroadcastMiniAppUrl(explicit?: string): string {
  if (explicit && explicit.trim()) return normalizeHttpsUrl(explicit);
  const envMini = process.env.MINI_APP_URL?.trim();
  if (envMini) return normalizeHttpsUrl(envMini);
  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (railwayDomain) return normalizeHttpsUrl(railwayDomain);
  const appUrl = process.env.APP_URL?.trim();
  if (!appUrl || appUrl === 'MY_APP_URL') return 'https://example.com';
  if (appUrl.startsWith('https://ais-dev-')) {
    return appUrl.replace('https://ais-dev-', 'https://ais-pre-').replace(/\/+$/, '');
  }
  return normalizeHttpsUrl(appUrl);
}

export async function sendRateLimitedBroadcast(
  transport: BotTransport,
  params: {
    message: string;
    languageFilter: 'all' | LanguageCode;
    sentBy: string;
    miniAppUrl?: string;
    imagePath?: string;
    imageUrl?: string | null;
    runInBackground?: boolean;
  },
) {
  const allUsers = await store.listUsers();
  const targets = allUsers.filter((u) => {
    if (u.isBlocked) return false;
    if (params.languageFilter !== 'all' && u.language !== params.languageFilter) return false;
    return Boolean(u.telegramId);
  });

  const resolvedMiniAppUrl = resolveBroadcastMiniAppUrl(params.miniAppUrl);
  const CHUNK_SIZE = 25;

  let delivered = 0;
  let failed = 0;
  let blocked = 0;
  const blockedIds: string[] = [];

  const deliverToUser = async (user: UserRecord): Promise<boolean> => {
    const appUrl = buildUserMiniAppUrl(resolvedMiniAppUrl, user);
    const replyMarkup: BotReplyOptions = {
      inlineKeyboard: [[{ text: '🚗 Open App', webAppUrl: appUrl }]],
    };

    if (params.imagePath && transport.sendPhoto) {
      if (params.message.length <= 1024) {
        const photoRes = await transport.sendPhoto(
          user.telegramId,
          params.imagePath,
          params.message,
          replyMarkup,
        );
        if (photoRes.ok) {
          delivered += 1;
          return true;
        }
        if (photoRes.blocked) {
          blocked += 1;
          blockedIds.push(user.telegramId);
        } else {
          failed += 1;
        }
        return false;
      }

      const photoRes = await transport.sendPhoto(user.telegramId, params.imagePath);
      if (photoRes.blocked) {
        blocked += 1;
        blockedIds.push(user.telegramId);
        return false;
      }
      const textRes = await transport.sendMessage(user.telegramId, params.message, replyMarkup);
      if (textRes.ok) {
        delivered += 1;
        return photoRes.ok;
      }
      if (textRes.blocked) {
        blocked += 1;
        blockedIds.push(user.telegramId);
      } else {
        failed += 1;
      }
      return false;
    }

    if (transport.sendCarSticker) {
      const stickerRes = await transport.sendCarSticker(user.telegramId);
      if (stickerRes.blocked) {
        blocked += 1;
        blockedIds.push(user.telegramId);
        return false;
      }
    }

    const res = await transport.sendMessage(user.telegramId, params.message, replyMarkup);
    if (res.ok) {
      delivered += 1;
      return true;
    }
    if (res.blocked) {
      blocked += 1;
      blockedIds.push(user.telegramId);
    } else {
      failed += 1;
    }
    return false;
  };

  const executeDelivery = async (logId?: string) => {
    let startIdx = 0;
    // Warm Telegram file_id cache once before parallel chunks so photo isn't uploaded 25x simultaneously
    if (params.imagePath && transport.sendPhoto && targets.length > 1) {
      const maxWarmup = Math.min(3, targets.length);
      while (startIdx < maxWarmup) {
        const warmed = await deliverToUser(targets[startIdx]);
        startIdx += 1;
        if (warmed) break;
      }
    }

    let batchCount = 0;
    for (let i = startIdx; i < targets.length; i += CHUNK_SIZE) {
      const batchStart = Date.now();
      const batch = targets.slice(i, i + CHUNK_SIZE);
      await Promise.all(batch.map((user) => deliverToUser(user)));
      batchCount += 1;

      if (logId && batchCount % 3 === 0) {
        await store.updateBroadcast(logId, { delivered, failed, blocked });
      }

      if (i + CHUNK_SIZE < targets.length) {
        const elapsed = Date.now() - batchStart;
        if (elapsed < 1020) {
          await new Promise((r) => setTimeout(r, 1020 - elapsed));
        }
      }
    }

    if (blockedIds.length > 0) {
      await store.markUsersBlocked(blockedIds);
    }
    if (logId) {
      await store.updateBroadcast(logId, { delivered, failed, blocked });
    }
  };

  if (params.runInBackground && targets.length > CHUNK_SIZE) {
    const initialLog = await store.addBroadcast({
      message: params.message,
      languageFilter: params.languageFilter,
      imageUrl: params.imageUrl ?? null,
      totalTargets: targets.length,
      delivered: 0,
      failed: 0,
      blocked: 0,
      sentBy: params.sentBy,
    });

    void executeDelivery(initialLog.id).catch((err) => {
      console.error('Background broadcast delivery error:', err);
    });

    return initialLog;
  }

  await executeDelivery();

  const log = await store.addBroadcast({
    message: params.message,
    languageFilter: params.languageFilter,
    imageUrl: params.imageUrl ?? null,
    totalTargets: targets.length,
    delivered,
    failed,
    blocked,
    sentBy: params.sentBy,
  });

  return log;
}

async function resolveReceiptImagePath(
  receiptUrl: string | null | undefined,
): Promise<string | undefined> {
  if (!receiptUrl) return undefined;
  const clean = receiptUrl.trim();
  if (!clean.startsWith('/api/admin/receipts/')) return undefined;
  const filename = path.basename(clean);
  if (!filename) return undefined;
  const receiptsDir = path.resolve(process.cwd(), 'uploads', 'receipts');
  const resolved = path.resolve(receiptsDir, filename);
  if (!resolved.startsWith(receiptsDir + path.sep)) return undefined;
  const exists = await store.ensureMediaOnDisk(clean, resolved);
  return exists ? resolved : undefined;
}

async function sendTicketOrderToAdmin(
  transport: BotTransport,
  adminId: string,
  text: string,
  receiptPath: string | undefined,
  inlineKeyboard: InlineButton[][],
  shortPhotoCaption: string,
): Promise<boolean> {
  if (receiptPath && transport.sendPhoto) {
    if (text.length <= 1024) {
      const photoRes = await transport.sendPhoto(adminId, receiptPath, text, { inlineKeyboard });
      if (photoRes.ok) return true;
    } else {
      const photoRes = await transport.sendPhoto(adminId, receiptPath, shortPhotoCaption);
      if (photoRes.ok) {
        const msgRes = await transport.sendMessage(adminId, text, { inlineKeyboard });
        return msgRes.ok;
      }
    }
  }
  const res = await transport.sendMessage(adminId, text, { inlineKeyboard });
  return res.ok;
}

export async function notifyAdminNewTicketOrder(
  transport: BotTransport,
  ticket: TicketRecord,
  adminTelegramId: string | undefined,
  miniAppUrl?: string,
): Promise<boolean> {
  if (!adminTelegramId) return false;
  const adminIds = Array.from(
    new Set(
      adminTelegramId
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  );
  if (adminIds.length === 0) return false;

  const resolvedMiniAppUrl = resolveBroadcastMiniAppUrl(miniAppUrl);
  const shownNums = ticket.selectedNumbers.slice(0, 80).map((n) => `#${n}`).join(', ');
  const numsText =
    ticket.selectedNumbers.length > 80
      ? `${shownNums} (+${(ticket.selectedNumbers.length - 80).toLocaleString()} more, ${ticket.selectedNumbers.length.toLocaleString()} total)`
      : shownNums;
  const pickMode = ticket.isQuickPick ? 'Quick Pick' : 'Manual Pick';
  const receiptPath = await resolveReceiptImagePath(ticket.receiptUrl);
  const receiptNote = ticket.receiptUrl ? '📎 Receipt photo attached' : 'No receipt photo';

  const text =
    `🔔 *New Lucky Number Order!*\n\n` +
    `Order ID: \`${ticket.orderId}\`\n` +
    `Buyer: *${escapeMarkdown(ticket.fullName)}*\n` +
    `Phone: \`${escapeMarkdown(ticket.phoneNumber)}\`\n` +
    `Car Lottery: *${escapeMarkdown(ticket.lotteryTitle)}*\n` +
    `Lucky Number(s): *${numsText}* (${pickMode})\n` +
    `Amount: *${ticket.totalPrice.toLocaleString()} ETB*\n` +
    `Payment: ${escapeMarkdown(ticket.senderAccount)}\n` +
    `Receipt: ${receiptNote}`;

  let anySent = false;
  await Promise.all(
    adminIds.map(async (adminId) => {
      const appUrl = buildUserMiniAppUrl(resolvedMiniAppUrl, {
        telegramId: adminId,
        firstName: 'Admin',
        language: 'en',
      });
      const ok = await sendTicketOrderToAdmin(
        transport,
        adminId,
        text,
        receiptPath,
        [
          [
            { text: '✅ Approve', callbackData: `admin_approve_${ticket.orderId}` },
            { text: '❌ Reject', callbackData: `admin_reject_${ticket.orderId}` },
          ],
          [{ text: '🚗 Open App', webAppUrl: appUrl }],
        ],
        `📎 Receipt for Order \`${ticket.orderId}\` (${escapeMarkdown(ticket.fullName)})`,
      );
      if (ok) anySent = true;
    }),
  );

  return anySent;
}

export async function notifyTicketDecision(
  transport: BotTransport,
  ticketId: string,
  decision: 'APPROVED' | 'REJECTED',
  reason?: string,
): Promise<boolean> {
  const tickets = await store.listTickets();
  const ticket = tickets.find((t) => t.orderId === ticketId);
  if (!ticket) return false;

  const user = await store.getUser(ticket.telegramId);
  const lang: LanguageCode = user?.language ?? 'en';
  const msg =
    decision === 'APPROVED'
      ? I18N.ticketApprovedDm[lang](ticket)
      : I18N.ticketRejectedDm[lang](ticket, reason);

  const res = await transport.sendMessage(ticket.telegramId, msg);
  return res.ok;
}

async function sendLotteriesView(
  actor: BotActorContext,
  user: UserRecord,
  transport: BotTransport,
) {
  const lang = user.language;
  const lotteries = (await store.listLotteries()).filter((l) => l.status === 'ACTIVE');
  if (lotteries.length === 0) {
    await transport.sendMessage(actor.telegramId, I18N.noActiveLotteries[lang]);
    return;
  }

  const lines = lotteries.map((l) => I18N.formatLotteryLine(l, lang)).join('\n\n');
  await transport.sendMessage(
    actor.telegramId,
    `${I18N.lotteriesHeader[lang]}\n\n${lines}`,
    {
      inlineKeyboard: [
        [{ text: I18N.buttons.openApp[lang], webAppUrl: buildUserMiniAppUrl(actor.miniAppUrl, user) }],
      ],
    },
  );
}

async function sendMyTicketsView(
  actor: BotActorContext,
  user: UserRecord,
  transport: BotTransport,
) {
  const lang = user.language;
  const allMine = await store.listTickets({ telegramId: actor.telegramId });
  if (allMine.length === 0) {
    await transport.sendMessage(actor.telegramId, I18N.noTickets[lang], {
      inlineKeyboard: [
        [{ text: I18N.buttons.openApp[lang], webAppUrl: buildUserMiniAppUrl(actor.miniAppUrl, user) }],
      ],
    });
    return;
  }

  const activeCount = allMine.filter((t) => t.status === 'APPROVED').length;
  const pendingCount = allMine.filter((t) => t.status === 'PENDING REVIEW').length;
  const summaryByLang: Record<LanguageCode, string> = {
    en: `✅ Active: *${activeCount}* · ⏳ Pending: *${pendingCount}* · 🎟️ Total: *${allMine.length}*`,
    or: `✅ Mirkanaa’e: *${activeCount}* · ⏳ Eegamaa: *${pendingCount}* · 🎟️ Waliigala: *${allMine.length}*`,
    am: `✅ ንቁ: *${activeCount}* · ⏳ በመጠባበቅ ላይ: *${pendingCount}* · 🎟️ ጠቅላላ: *${allMine.length}*`,
  };

  const lines = allMine.slice(0, 5).map((t) => I18N.formatTicketLine(t, lang)).join('\n\n');
  await transport.sendMessage(
    actor.telegramId,
    `${I18N.myTicketsHeader[lang]}\n${summaryByLang[lang]}\n\n${lines}`,
    {
      inlineKeyboard: [
        [{ text: I18N.buttons.openApp[lang], webAppUrl: buildUserMiniAppUrl(actor.miniAppUrl, user) }],
      ],
    },
  );
}

async function sendReferralView(
  actor: BotActorContext,
  user: UserRecord,
  transport: BotTransport,
) {
  const lang = user.language;
  const personalLink = `https://t.me/${actor.botUsername}?start=ref_${actor.telegramId}`;
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(personalLink)}&text=${encodeURIComponent(
    'Join Getachew Fikadu Car Ekub!',
  )}`;

  await transport.sendMessage(
    actor.telegramId,
    I18N.referralInfo[lang](personalLink, user.referralCount),
    {
      inlineKeyboard: [[{ text: I18N.buttons.referral[lang], url: shareUrl }]],
    },
  );
}

async function sendPendingAdminQueue(
  actor: BotActorContext,
  transport: BotTransport,
) {
  const tickets = (await store.listTickets()).filter((t) => t.status === 'PENDING REVIEW');
  if (tickets.length === 0) {
    await transport.sendMessage(actor.telegramId, '✅ No pending ticket orders in the queue.');
    return;
  }

  for (const t of tickets.slice(0, 5)) {
    const shownNums = t.selectedNumbers.slice(0, 80).map((n) => `#${n}`).join(', ');
    const numsText =
      t.selectedNumbers.length > 80
        ? `${shownNums} (+${(t.selectedNumbers.length - 80).toLocaleString()} more, ${t.selectedNumbers.length.toLocaleString()} total)`
        : shownNums;
    const receiptPath = await resolveReceiptImagePath(t.receiptUrl);
    const text =
      `🧾 *Pending Ticket Order*\n` +
      `Order ID: \`${t.orderId}\`\n` +
      `Buyer: *${escapeMarkdown(t.fullName)}* (${escapeMarkdown(t.phoneNumber)})\n` +
      `Lottery: *${escapeMarkdown(t.lotteryTitle)}*\n` +
      `Numbers: *${numsText}*\n` +
      `Amount: *${t.totalPrice.toLocaleString()} ETB*\n` +
      `Account: ${escapeMarkdown(t.senderAccount)}`;

    await sendTicketOrderToAdmin(
      transport,
      actor.telegramId,
      text,
      receiptPath,
      [
        [
          { text: '✅ Approve', callbackData: `admin_approve_${t.orderId}` },
          { text: '❌ Reject', callbackData: `admin_reject_${t.orderId}` },
        ],
      ],
      `📎 Receipt for Order \`${t.orderId}\` (${escapeMarkdown(t.fullName)})`,
    );
  }
}

async function sendAdminAllUsersStats(
  actor: BotActorContext,
  transport: BotTransport,
) {
  const [users, lotteries, tickets] = await Promise.all([
    store.listUsers(),
    store.listLotteries(),
    store.listTickets(),
  ]);
  const pending = tickets.filter((t) => t.status === 'PENDING REVIEW');
  const approved = tickets.filter((t) => t.status === 'APPROVED');
  const revenue = approved.reduce((sum, t) => sum + t.totalPrice, 0);
  const activeUsers = users.filter((u) => !u.isBlocked).length;

  await transport.sendMessage(
    actor.telegramId,
    `📊 *Car Ekub Live Summary (Admin)*\n\n` +
      `Subscribers: *${users.length}* (${activeUsers} active)\n` +
      `Active Lotteries: *${lotteries.filter((l) => l.status === 'ACTIVE').length}*\n` +
      `Active Tickets (All Users): *${approved.length}*\n` +
      `Pending Tickets (All Users): *${pending.length}*\n` +
      `Total Tickets (All Users): *${tickets.length}*\n` +
      `Verified Revenue: *${revenue.toLocaleString()} ETB*`,
    {
      inlineKeyboard: [
        [{ text: '⏳ Pending Queue', callbackData: 'admin_pending' }],
      ],
    },
  );
}

export async function handleBotTextCommand(
  actor: BotActorContext,
  rawText: string,
  transport: BotTransport,
): Promise<void> {
  const text = rawText.trim();
  const combinedName = [actor.firstName, actor.lastName].filter(Boolean).join(' ').trim();
  const existingUser = await store.getUser(actor.telegramId);
  const { user, isNew } = await store.upsertUser(actor.telegramId, {
    firstName: actor.firstName,
    ...(!existingUser?.fullName && combinedName ? { fullName: combinedName } : {}),
    ...(!existingUser?.username && actor.username ? { username: actor.username } : {}),
    isBlocked: false,
  });

  const hasPhone = Boolean(user.phoneNumber && user.phoneNumber.trim());
  const hasFullName = Boolean(user.fullName && user.fullName.trim().length >= 2);
  const lower = text.toLowerCase();

  // /start [ref_xxx]
  if (lower.startsWith('/start')) {
    const parts = text.split(/\s+/);
    const payload = parts[1] || '';

    if (payload.startsWith('ref_') && isNew) {
      const refId = payload.slice(4).trim();
      if (refId && refId !== actor.telegramId && !user.referredBy) {
        const referrer = await store.incrementReferral(refId);
        if (referrer) {
          await store.upsertUser(actor.telegramId, { referredBy: refId });
          await transport.sendMessage(
            referrer.telegramId,
            I18N.referralJoinedNotify[referrer.language](
              actor.firstName || 'A friend',
              referrer.referralCount,
            ),
          );
        }
      }
    }

    if (hasPhone && hasFullName) {
      if (!user.isRegistered) {
        await store.upsertUser(actor.telegramId, { isRegistered: true });
      }
      await transport.sendMessage(actor.telegramId, I18N.mainMenuPrompt[user.language], {
        inlineKeyboard: buildMainMenuKeyboard(
          user.language,
          actor.telegramId,
          actor.botUsername,
          actor.miniAppUrl,
          user,
          isAdminUser(actor.telegramId, actor.adminTelegramId),
        ),
      });
      return;
    }

    if (hasPhone && !hasFullName) {
      await transport.sendMessage(actor.telegramId, I18N.askFullNamePrompt[user.language]);
      return;
    }

    await transport.sendMessage(actor.telegramId, I18N.welcomeSelectLang, {
      inlineKeyboard: buildLanguageKeyboard(),
    });
    return;
  }

  if (lower === '/language') {
    await transport.sendMessage(actor.telegramId, I18N.welcomeSelectLang, {
      inlineKeyboard: buildLanguageKeyboard(),
    });
    return;
  }

  if (lower === '/help') {
    await transport.sendMessage(actor.telegramId, I18N.helpText[user.language]);
    return;
  }

  if (lower === '/lotteries' || lower === '/my_tickets' || lower === '/referral') {
    if (!hasPhone) {
      await transport.sendMessage(actor.telegramId, I18N.sharePhonePrompt[user.language], {
        replyKeyboard: [[{ text: I18N.sharePhoneButton[user.language], requestContact: true }]],
      });
      return;
    }
    if (!hasFullName) {
      await transport.sendMessage(actor.telegramId, I18N.askFullNamePrompt[user.language]);
      return;
    }
  }

  if (lower === '/lotteries') {
    await sendLotteriesView(actor, user, transport);
    return;
  }

  if (lower === '/my_tickets') {
    await sendMyTicketsView(actor, user, transport);
    return;
  }

  if (lower === '/referral') {
    await sendReferralView(actor, user, transport);
    return;
  }

  // Admin commands
  if (lower === '/stats') {
    if (!isAdminUser(actor.telegramId, actor.adminTelegramId)) {
      await transport.sendMessage(actor.telegramId, '❌ Unauthorized: Admin command only.');
      return;
    }
    await sendAdminAllUsersStats(actor, transport);
    return;
  }

  if (lower === '/pending') {
    if (!isAdminUser(actor.telegramId, actor.adminTelegramId)) {
      await transport.sendMessage(actor.telegramId, '❌ Unauthorized: Admin command only.');
      return;
    }
    await sendPendingAdminQueue(actor, transport);
    return;
  }

  if (lower.startsWith('/post')) {
    if (!isAdminUser(actor.telegramId, actor.adminTelegramId)) {
      await transport.sendMessage(actor.telegramId, '❌ Unauthorized: Admin command only.');
      return;
    }
    const langMatch = text.match(/^\/post:(or|am|en)\s+([\s\S]+)$/i);
    let languageFilter: 'all' | LanguageCode = 'all';
    let body = '';

    if (langMatch) {
      languageFilter = langMatch[1].toLowerCase() as LanguageCode;
      body = langMatch[2].trim();
    } else {
      body = text.replace(/^\/post\s*/i, '').trim();
    }

    if (!body) {
      await transport.sendMessage(
        actor.telegramId,
        '⚠️ Usage: `/post <message>` or `/post:or <message>` (supports `:or`, `:am`, `:en`).',
      );
      return;
    }

    const log = await sendRateLimitedBroadcast(transport, {
      message: body,
      languageFilter,
      sentBy: `Telegram Admin (${actor.telegramId})`,
      miniAppUrl: actor.miniAppUrl,
    });

    await transport.sendMessage(
      actor.telegramId,
      `✅ *Broadcast Completed*\n` +
        `Filter: *${languageFilter === 'all' ? 'All Languages' : LANG_LABELS[languageFilter]}*\n` +
        `Delivered: *${log.delivered}* · Blocked: *${log.blocked}* · Failed: *${log.failed}*`,
    );
    return;
  }

  if (!text.startsWith('/')) {
    if (!hasPhone) {
      await transport.sendMessage(actor.telegramId, I18N.sharePhonePrompt[user.language], {
        replyKeyboard: [[{ text: I18N.sharePhoneButton[user.language], requestContact: true }]],
      });
      return;
    }
    if (!hasFullName) {
      const cleanedFullName = text.replace(/^@+/, '').trim();
      if (cleanedFullName.length < 2) {
        await transport.sendMessage(actor.telegramId, I18N.askFullNamePrompt[user.language]);
        return;
      }
      const nextFirstName = cleanedFullName.split(/\s+/)[0] || user.firstName;
      const saved = (
        await store.upsertUser(actor.telegramId, {
          fullName: cleanedFullName,
          firstName: nextFirstName,
          isRegistered: true,
        })
      ).user;
      await transport.sendMessage(actor.telegramId, I18N.usernameConfirmed[user.language]);
      await transport.sendMessage(actor.telegramId, I18N.mainMenuPrompt[user.language], {
        inlineKeyboard: buildMainMenuKeyboard(
          user.language,
          actor.telegramId,
          actor.botUsername,
          actor.miniAppUrl,
          saved,
          isAdminUser(actor.telegramId, actor.adminTelegramId),
        ),
      });
      return;
    }
  }

  // Fallback helper
  await transport.sendMessage(actor.telegramId, I18N.helpText[user.language], {
    inlineKeyboard: buildMainMenuKeyboard(
      user.language,
      actor.telegramId,
      actor.botUsername,
      actor.miniAppUrl,
      user,
      isAdminUser(actor.telegramId, actor.adminTelegramId),
    ),
  });
}

export async function handleBotCallbackAction(
  actor: BotActorContext,
  callbackData: string,
  transport: BotTransport,
): Promise<string> {
  const combinedName = [actor.firstName, actor.lastName].filter(Boolean).join(' ').trim();
  const existingUser = await store.getUser(actor.telegramId);
  const { user } = await store.upsertUser(actor.telegramId, {
    firstName: actor.firstName,
    ...(!existingUser?.fullName && combinedName ? { fullName: combinedName } : {}),
    ...(!existingUser?.username && actor.username ? { username: actor.username } : {}),
  });

  if (callbackData.startsWith('lang_')) {
    const lang = callbackData.slice(5) as LanguageCode;
    if (lang === 'or' || lang === 'am' || lang === 'en') {
      const updated = (await store.upsertUser(actor.telegramId, { language: lang })).user;
      const hasPhone = Boolean(updated.phoneNumber && updated.phoneNumber.trim());
      const hasFullName = Boolean(updated.fullName && updated.fullName.trim().length >= 2);
      if (!hasPhone) {
        await transport.sendMessage(actor.telegramId, I18N.sharePhonePrompt[lang], {
          replyKeyboard: [[{ text: I18N.sharePhoneButton[lang], requestContact: true }]],
        });
      } else if (!hasFullName) {
        await transport.sendMessage(actor.telegramId, I18N.askFullNamePrompt[lang]);
      } else {
        if (!updated.isRegistered) {
          await store.upsertUser(actor.telegramId, { isRegistered: true });
        }
        await transport.sendMessage(actor.telegramId, I18N.mainMenuPrompt[lang], {
          inlineKeyboard: buildMainMenuKeyboard(
            lang,
            actor.telegramId,
            actor.botUsername,
            actor.miniAppUrl,
            updated,
            isAdminUser(actor.telegramId, actor.adminTelegramId),
          ),
        });
      }
      return `Language set to ${LANG_LABELS[lang]}`;
    }
  }

  if (callbackData === 'admin_stats') {
    if (!isAdminUser(actor.telegramId, actor.adminTelegramId)) {
      return 'Unauthorized';
    }
    await sendAdminAllUsersStats(actor, transport);
    return 'Loaded admin stats';
  }

  if (callbackData === 'admin_pending') {
    if (!isAdminUser(actor.telegramId, actor.adminTelegramId)) {
      return 'Unauthorized';
    }
    await sendPendingAdminQueue(actor, transport);
    return 'Loaded pending queue';
  }

  if (
    callbackData === 'cmd_lotteries' ||
    callbackData === 'cmd_tickets' ||
    callbackData === 'cmd_referral'
  ) {
    const hasPhone = Boolean(user.phoneNumber && user.phoneNumber.trim());
    const hasFullName = Boolean(user.fullName && user.fullName.trim().length >= 2);
    if (!hasPhone) {
      await transport.sendMessage(actor.telegramId, I18N.sharePhonePrompt[user.language], {
        replyKeyboard: [[{ text: I18N.sharePhoneButton[user.language], requestContact: true }]],
      });
      return 'Share phone required';
    }
    if (!hasFullName) {
      await transport.sendMessage(actor.telegramId, I18N.askFullNamePrompt[user.language]);
      return 'Full name required';
    }
  }

  if (callbackData === 'cmd_lotteries') {
    await sendLotteriesView(actor, user, transport);
    return 'Loaded active lotteries';
  }

  if (callbackData === 'cmd_tickets') {
    await sendMyTicketsView(actor, user, transport);
    return 'Loaded your tickets';
  }

  if (callbackData === 'cmd_referral') {
    await sendReferralView(actor, user, transport);
    return 'Loaded referral link';
  }

  if (callbackData === 'cmd_language') {
    await transport.sendMessage(actor.telegramId, I18N.welcomeSelectLang, {
      inlineKeyboard: buildLanguageKeyboard(),
    });
    return 'Choose language';
  }

  if (callbackData.startsWith('admin_approve_')) {
    if (!isAdminUser(actor.telegramId, actor.adminTelegramId)) {
      return 'Unauthorized';
    }
    const orderId = callbackData.replace('admin_approve_', '');
    const res = await store.approveTicket(orderId, 'Approved via Telegram bot');
    if (!res.ok) {
      await transport.sendMessage(actor.telegramId, `⚠️ Cannot approve \`${orderId}\`: ${res.message}`);
      return res.conflicts && res.conflicts.length > 0 ? 'Conflict detected' : 'Already processed';
    }
    await notifyTicketDecision(transport, orderId, 'APPROVED');
    await transport.sendMessage(
      actor.telegramId,
      `✅ Approved order \`${orderId}\` and notified buyer in Telegram.`,
    );
    return `Approved ${orderId}`;
  }

  if (callbackData.startsWith('admin_reject_')) {
    if (!isAdminUser(actor.telegramId, actor.adminTelegramId)) {
      return 'Unauthorized';
    }
    const orderId = callbackData.replace('admin_reject_', '');
    const res = await store.rejectTicket(orderId, 'Rejected via Telegram bot');
    if (!res.ok) {
      await transport.sendMessage(actor.telegramId, `⚠️ ${res.message}`);
      return 'Already processed';
    }
    await notifyTicketDecision(transport, orderId, 'REJECTED', 'Rejected via Telegram review');
    await transport.sendMessage(
      actor.telegramId,
      `❌ Rejected order \`${orderId}\` and notified buyer.`,
    );
    return `Rejected ${orderId}`;
  }

  return 'OK';
}

export async function handleBotContactShare(
  actor: BotActorContext,
  phoneNumber: string,
  transport: BotTransport,
): Promise<void> {
  const combinedName = [actor.firstName, actor.lastName].filter(Boolean).join(' ').trim();
  const existingUser = await store.getUser(actor.telegramId);
  const normalizedPhone = phoneNumber.trim().startsWith('+')
    ? phoneNumber.trim()
    : `+${phoneNumber.trim()}`;
  const savedFirstPhone = existingUser?.phoneNumber?.trim() || normalizedPhone;

  const resolvedFullName = (existingUser?.fullName && existingUser.fullName.trim().length >= 2)
    ? existingUser.fullName.trim()
    : combinedName;
  const resolvedUsername = existingUser?.username || actor.username;
  const hasFullName = Boolean(resolvedFullName && resolvedFullName.length >= 2);

  const { user } = await store.upsertUser(actor.telegramId, {
    firstName: actor.firstName || resolvedFullName.split(' ')[0] || '',
    ...(hasFullName ? { fullName: resolvedFullName } : {}),
    ...(resolvedUsername ? { username: resolvedUsername } : {}),
    phoneNumber: savedFirstPhone,
    isRegistered: hasFullName,
  });

  const lang = user.language;
  await transport.sendMessage(actor.telegramId, I18N.phoneConfirmed[lang], {
    removeReplyKeyboard: true,
  });

  if (!hasFullName) {
    await transport.sendMessage(actor.telegramId, I18N.askFullNamePrompt[lang]);
    return;
  }

  await transport.sendMessage(actor.telegramId, I18N.mainMenuPrompt[lang], {
    inlineKeyboard: buildMainMenuKeyboard(
      lang,
      actor.telegramId,
      actor.botUsername,
      actor.miniAppUrl,
      user,
      isAdminUser(actor.telegramId, actor.adminTelegramId),
    ),
  });
}

export function createSimulatorTransport(
  targetUserId: string,
): { transport: BotTransport; messages: SimulatorBotMessage[] } {
  const messages: SimulatorBotMessage[] = [];
  const transport: BotTransport = {
    async sendMessage(chatId, text, options) {
      if (chatId === targetUserId) {
        messages.push({
          id: `sim-${crypto.randomBytes(4).toString('hex')}`,
          sender: 'bot',
          text,
          parseMode: 'Markdown',
          inlineKeyboard: options?.inlineKeyboard,
          replyKeyboard: options?.replyKeyboard,
          removeReplyKeyboard: options?.removeReplyKeyboard,
          timestamp: new Date().toISOString(),
        });
      }
      return { ok: true };
    },
    async sendCarSticker(chatId) {
      if (chatId === targetUserId) {
        messages.push({
          id: `sim-sticker-${crypto.randomBytes(4).toString('hex')}`,
          sender: 'bot',
          text: '🚗 Car Sticker',
          stickerUrl: '/assets/car_sticker.webp',
          timestamp: new Date().toISOString(),
        });
      }
      return { ok: true };
    },
  };
  return { transport, messages };
}
