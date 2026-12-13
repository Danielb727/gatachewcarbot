import fs from 'node:fs';
import path from 'node:path';
import { Bot, InlineKeyboard, InputFile, Keyboard } from 'grammy';
import {
  handleBotCallbackAction,
  handleBotContactShare,
  handleBotTextCommand,
  type BotActorContext,
  type BotReplyOptions,
  type BotTransport,
} from './botEngine.ts';

let activeBot: Bot | null = null;
let botUsernameCache = 'GetachewFikaduCarBot';
let cachedCarStickerFileId: string | null = null;
const cachedBroadcastPhotoIds = new Map<string, string>();
const CAR_STICKER_PATH = path.resolve(process.cwd(), 'server', 'assets', 'car_sticker.webp');

function toGrammyReplyMarkup(options?: BotReplyOptions) {
  if (!options) return undefined;

  if (options.removeReplyKeyboard) {
    return { remove_keyboard: true as const };
  }

  if (options.inlineKeyboard && options.inlineKeyboard.length > 0) {
    const kb = new InlineKeyboard();
    options.inlineKeyboard.forEach((row, idx) => {
      for (const btn of row) {
        if (btn.webAppUrl) {
          kb.webApp(btn.text, btn.webAppUrl);
        } else if (btn.url) {
          kb.url(btn.text, btn.url);
        } else if (btn.callbackData) {
          kb.text(btn.text, btn.callbackData);
        }
      }
      if (idx < options.inlineKeyboard!.length - 1) {
        kb.row();
      }
    });
    return kb;
  }

  if (options.replyKeyboard && options.replyKeyboard.length > 0) {
    const kb = new Keyboard();
    options.replyKeyboard.forEach((row, idx) => {
      for (const btn of row) {
        if (btn.requestContact) {
          kb.requestContact(btn.text);
        } else {
          kb.text(btn.text);
        }
      }
      if (idx < options.replyKeyboard!.length - 1) {
        kb.row();
      }
    });
    return kb.resized().oneTime();
  }

  return undefined;
}

export function getLiveBotTransport(): BotTransport {
  return {
    async sendMessage(chatId, text, options) {
      if (!activeBot) {
        // When bot token is not configured in preview, acknowledge gracefully
        return { ok: true };
      }
      const replyMarkup = toGrammyReplyMarkup(options);
      try {
        await activeBot.api.sendMessage(chatId, text, {
          parse_mode: 'Markdown',
          reply_markup: replyMarkup,
        });
        return { ok: true };
      } catch (err: unknown) {
        const errorObj = err as { error_code?: number; description?: string; parameters?: { retry_after?: number } };
        if (errorObj?.error_code === 400 && errorObj.description?.toLowerCase().includes('parse')) {
          try {
            await activeBot.api.sendMessage(chatId, text, {
              reply_markup: replyMarkup,
            });
            return { ok: true };
          } catch {
            return { ok: false };
          }
        }
        if (errorObj?.error_code === 429 && errorObj.parameters?.retry_after) {
          const waitMs = (errorObj.parameters.retry_after + 1) * 1000;
          await new Promise((r) => setTimeout(r, waitMs));
          try {
            await activeBot.api.sendMessage(chatId, text, {
              parse_mode: 'Markdown',
              reply_markup: replyMarkup,
            });
            return { ok: true };
          } catch {
            return { ok: false };
          }
        }
        if (errorObj?.error_code === 403) {
          return { ok: false, blocked: true };
        }
        return { ok: false };
      }
    },

    async sendCarSticker(chatId) {
      if (!activeBot) {
        return { ok: true };
      }
      if (!cachedCarStickerFileId && !fs.existsSync(CAR_STICKER_PATH)) {
        return { ok: false };
      }

      const dispatchSticker = async (useCached: boolean) => {
        const source =
          useCached && cachedCarStickerFileId
            ? cachedCarStickerFileId
            : new InputFile(CAR_STICKER_PATH);
        const sent = await activeBot!.api.sendSticker(chatId, source);
        if (sent.sticker?.file_id) {
          cachedCarStickerFileId = sent.sticker.file_id;
        }
      };

      try {
        await dispatchSticker(true);
        return { ok: true };
      } catch (err: unknown) {
        const errorObj = err as { error_code?: number; parameters?: { retry_after?: number } };
        if (errorObj?.error_code === 400 && cachedCarStickerFileId && fs.existsSync(CAR_STICKER_PATH)) {
          cachedCarStickerFileId = null;
          try {
            await dispatchSticker(false);
            return { ok: true };
          } catch {
            return { ok: false };
          }
        }
        if (errorObj?.error_code === 429 && errorObj.parameters?.retry_after) {
          const waitMs = (errorObj.parameters.retry_after + 1) * 1000;
          await new Promise((r) => setTimeout(r, waitMs));
          try {
            await dispatchSticker(true);
            return { ok: true };
          } catch {
            return { ok: false };
          }
        }
        if (errorObj?.error_code === 403) {
          return { ok: false, blocked: true };
        }
        return { ok: false };
      }
    },

    async sendPhoto(chatId, photoPath, caption, options) {
      if (!activeBot) {
        return { ok: true };
      }
      const cachedId = cachedBroadcastPhotoIds.get(photoPath);
      if (!cachedId && !fs.existsSync(photoPath)) {
        return { ok: false };
      }
      const replyMarkup = toGrammyReplyMarkup(options);

      const dispatchPhoto = async (useCached: boolean, useMarkdown: boolean) => {
        const currentCached = useCached ? cachedBroadcastPhotoIds.get(photoPath) : undefined;
        const source = currentCached || new InputFile(photoPath);
        const sent = await activeBot!.api.sendPhoto(chatId, source, {
          ...(caption ? { caption } : {}),
          ...(caption && useMarkdown ? { parse_mode: 'Markdown' as const } : {}),
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        });
        const bestPhoto = sent.photo?.[sent.photo.length - 1];
        if (bestPhoto?.file_id) {
          cachedBroadcastPhotoIds.set(photoPath, bestPhoto.file_id);
        }
      };

      try {
        await dispatchPhoto(true, true);
        return { ok: true };
      } catch (err: unknown) {
        const errorObj = err as { error_code?: number; description?: string; parameters?: { retry_after?: number } };
        if (errorObj?.error_code === 400) {
          const desc = (errorObj.description || '').toLowerCase();
          if (desc.includes('parse') || desc.includes('entities') || desc.includes('can\'t find end')) {
            try {
              await dispatchPhoto(true, false);
              return { ok: true };
            } catch {
              return { ok: false };
            }
          }
          if (cachedBroadcastPhotoIds.has(photoPath) && fs.existsSync(photoPath)) {
            cachedBroadcastPhotoIds.delete(photoPath);
            try {
              await dispatchPhoto(false, true);
              return { ok: true };
            } catch {
              try {
                await dispatchPhoto(false, false);
                return { ok: true };
              } catch {
                // Fall through to sendDocument fallback below
              }
            }
          }
          if (fs.existsSync(photoPath)) {
            try {
              await activeBot.api.sendDocument(chatId, new InputFile(photoPath), {
                ...(caption ? { caption } : {}),
                ...(caption ? { parse_mode: 'Markdown' as const } : {}),
                ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
              });
              return { ok: true };
            } catch {
              try {
                await activeBot.api.sendDocument(chatId, new InputFile(photoPath), {
                  ...(caption ? { caption } : {}),
                  ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
                });
                return { ok: true };
              } catch (docErr) {
                console.warn('Telegram sendPhoto and sendDocument fallback failed:', (docErr as Error).message);
                return { ok: false };
              }
            }
          }
          console.warn('Telegram sendPhoto failed:', errorObj.description);
          return { ok: false };
        }
        if (errorObj?.error_code === 429 && errorObj.parameters?.retry_after) {
          const waitMs = (errorObj.parameters.retry_after + 1) * 1000;
          await new Promise((r) => setTimeout(r, waitMs));
          try {
            await dispatchPhoto(true, true);
            return { ok: true };
          } catch {
            return { ok: false };
          }
        }
        if (errorObj?.error_code === 403) {
          return { ok: false, blocked: true };
        }
        console.warn('Telegram sendPhoto error:', errorObj?.error_code, errorObj?.description);
        return { ok: false };
      }
    },
  };
}

function normalizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function resolveMiniAppUrl(): string {
  const explicit = process.env.MINI_APP_URL?.trim();
  if (explicit) return normalizeHttpsUrl(explicit);

  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (railwayDomain) return normalizeHttpsUrl(railwayDomain);

  const appUrl = process.env.APP_URL?.trim();
  if (!appUrl || appUrl === 'MY_APP_URL') return 'https://example.com';

  // ais-dev-* URLs require Google AI Studio session auth and return 403 inside Telegram WebView.
  // Convert to the public Shared App URL (ais-pre-*) automatically when MINI_APP_URL is unset.
  if (appUrl.startsWith('https://ais-dev-')) {
    return appUrl.replace('https://ais-dev-', 'https://ais-pre-').replace(/\/+$/, '');
  }
  return normalizeHttpsUrl(appUrl);
}

export function getBotConfigStatus() {
  const tokenConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN &&
      process.env.TELEGRAM_BOT_TOKEN !== 'your_telegram_bot_token_here',
  );
  return {
    tokenConfigured,
    liveConnected: Boolean(activeBot),
    botUsername: botUsernameCache,
    adminIdConfigured: Boolean(process.env.ADMIN_TELEGRAM_ID?.trim()),
    miniAppUrl: resolveMiniAppUrl(),
  };
}

let stopRequested = false;
let shutdownHooksRegistered = false;

function registerShutdownHooks() {
  if (shutdownHooksRegistered) return;
  shutdownHooksRegistered = true;
  const cleanup = () => {
    stopRequested = true;
    if (activeBot) {
      activeBot.stop().catch(() => {});
    }
  };
  process.once('SIGINT', cleanup);
  process.once('SIGTERM', cleanup);
}

async function runPollingLoop(bot: Bot) {
  let retryDelayMs = 4000;
  while (!stopRequested && activeBot === bot) {
    try {
      await bot.start({
        drop_pending_updates: false,
        onStart: (botInfo) => {
          botUsernameCache = botInfo.username || botUsernameCache;
          retryDelayMs = 4000;
          console.log(`Telegram bot @${botUsernameCache} active.`);
        },
      });
      break;
    } catch (err: unknown) {
      if (stopRequested || activeBot !== bot) break;
      const errObj = err as { error_code?: number; message?: string };
      const msg = errObj?.message || String(err);
      if (errObj?.error_code === 409 || msg.includes('409')) {
        console.warn(
          `Telegram polling conflict detected (another instance active); retrying in ${Math.round(retryDelayMs / 1000)}s...`,
        );
        await new Promise((r) => setTimeout(r, retryDelayMs));
        retryDelayMs = Math.min(20000, retryDelayMs + 3000);
        continue;
      }
      console.warn('Telegram polling stopped:', msg);
      break;
    }
  }
}

export async function startTelegramBotIfConfigured(): Promise<void> {
  const isAiStudioPreview = Boolean(process.env.APP_URL?.trim().startsWith('https://ais-dev-'));
  if (process.env.DISABLE_BOT_POLLING === 'true' || isAiStudioPreview) {
    if (activeBot) {
      await activeBot.stop().catch(() => {});
      activeBot = null;
    }
    console.log('Telegram bot polling paused in AI Studio preview for local testing.');
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || token === 'your_telegram_bot_token_here') {
    console.log('TELEGRAM_BOT_TOKEN not set; running with interactive Simulator mode.');
    return;
  }

  if (activeBot) {
    await activeBot.stop().catch(() => {});
    activeBot = null;
  }
  stopRequested = false;
  registerShutdownHooks();

  const bot = new Bot(token);
  activeBot = bot;
  const miniAppUrl = resolveMiniAppUrl();
  const adminTelegramId = process.env.ADMIN_TELEGRAM_ID?.trim();
  const transport = getLiveBotTransport();

  if (process.env.APP_URL?.startsWith('https://ais-dev-') && !process.env.MINI_APP_URL?.trim()) {
    console.log(
      `Telegram Mini App URL using Shared App URL (${miniAppUrl}). Make sure the app is shared/deployed in AI Studio so Telegram does not get 403.`,
    );
  }

  bot.catch((err) => {
    console.error('Telegram Bot Error:', err.error);
  });

  bot.on('message:text', async (ctx) => {
    const actor: BotActorContext = {
      telegramId: String(ctx.from.id),
      firstName: ctx.from.first_name || '',
      lastName: ctx.from.last_name,
      username: ctx.from.username,
      botUsername: ctx.me.username || botUsernameCache,
      miniAppUrl,
      adminTelegramId,
    };
    await handleBotTextCommand(actor, ctx.message.text, transport);
  });

  bot.on('callback_query:data', async (ctx) => {
    const actor: BotActorContext = {
      telegramId: String(ctx.from.id),
      firstName: ctx.from.first_name || '',
      lastName: ctx.from.last_name,
      username: ctx.from.username,
      botUsername: ctx.me.username || botUsernameCache,
      miniAppUrl,
      adminTelegramId,
    };
    const data = ctx.callbackQuery.data;
    const notice = await handleBotCallbackAction(actor, data, transport);
    await ctx.answerCallbackQuery({ text: notice }).catch(() => {});

    if (
      (data.startsWith('admin_approve_') || data.startsWith('admin_reject_')) &&
      notice !== 'Unauthorized' &&
      notice !== 'Conflict detected'
    ) {
      await ctx
        .editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } })
        .catch(() => {});
    }
  });

  bot.on('message:contact', async (ctx) => {
    const contact = ctx.message.contact;
    const actor: BotActorContext = {
      telegramId: String(ctx.from.id),
      firstName: contact.first_name || ctx.from.first_name || '',
      lastName: contact.last_name || ctx.from.last_name,
      username: ctx.from.username,
      botUsername: ctx.me.username || botUsernameCache,
      miniAppUrl,
      adminTelegramId,
    };
    await handleBotContactShare(actor, contact.phone_number, transport);
  });

  try {
    const me = await bot.api.getMe();
    botUsernameCache = me.username || botUsernameCache;
    await bot.api.deleteWebhook({ drop_pending_updates: false }).catch(() => {});
    await bot.api
      .setMyDescription(
        `🚗 Getachew Fikadu Jirata\n\n` +
          `Baga gara Bot keenyaa dhuftan.\n` +
          `ወደ Bot'ችን እንኳን በደህና መጡ።\n` +
          `Welcome to our Bot.`,
      )
      .catch(() => {});
    await bot.api
      .setMyShortDescription('🚗 Getachew Fikadu Jirata — Car Ekub & Lottery Bot')
      .catch(() => {});
    await bot.api
      .setMyCommands([
        { command: 'start', description: 'Start bot & choose language' },
        { command: 'lotteries', description: 'Browse active car lotteries' },
        { command: 'my_tickets', description: 'Check your ticket orders' },
        { command: 'referral', description: 'Get your invite link' },
        { command: 'language', description: 'Switch Afaan Oromo / Amharic / English' },
        { command: 'help', description: 'Bot usage guide' },
      ])
      .catch(() => {});
    if (adminTelegramId && /^\d+$/.test(adminTelegramId)) {
      await bot.api
        .setMyCommands(
          [
            { command: 'start', description: 'Start bot & choose language' },
            { command: 'lotteries', description: 'Browse active car lotteries' },
            { command: 'my_tickets', description: 'Check your own tickets' },
            { command: 'stats', description: 'Admin: Active, Pending & Total (all users)' },
            { command: 'pending', description: 'Admin: Review pending ticket orders' },
            { command: 'referral', description: 'Get your invite link' },
            { command: 'language', description: 'Switch Afaan Oromo / Amharic / English' },
            { command: 'help', description: 'Bot usage guide' },
          ],
          { scope: { type: 'chat', chat_id: Number(adminTelegramId) } },
        )
        .catch(() => {});
    }
    void runPollingLoop(bot);
  } catch (err) {
    console.warn('Could not start live Telegram bot:', (err as Error).message);
    activeBot = null;
  }
}
