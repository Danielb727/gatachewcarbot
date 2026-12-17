import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  hashPasscode,
  requireAdmin,
  signSessionToken,
  timingSafeStringMatch,
  verifyHashedPasscode,
  verifySessionToken,
  verifyTelegramInitData,
} from './server/auth.ts';
import {
  createSimulatorTransport,
  handleBotCallbackAction,
  handleBotContactShare,
  handleBotTextCommand,
  notifyAdminNewTicketOrder,
  notifyTicketDecision,
  sendRateLimitedBroadcast,
  type BotActorContext,
} from './server/botEngine.ts';
import {
  getBotConfigStatus,
  getLiveBotTransport,
  startTelegramBotIfConfigured,
} from './server/bot.ts';
import { store } from './server/store.ts';
import type { LanguageCode } from './server/types.ts';

const app = express();
app.use(express.json({ limit: '5mb' }));

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'receipts');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const LOTTERY_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'lotteries');
if (!fs.existsSync(LOTTERY_UPLOAD_DIR)) {
  fs.mkdirSync(LOTTERY_UPLOAD_DIR, { recursive: true });
}

const BROADCAST_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'broadcasts');
if (!fs.existsSync(BROADCAST_UPLOAD_DIR)) {
  fs.mkdirSync(BROADCAST_UPLOAD_DIR, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_LOTTERY_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.jfif',
  '.heic',
  '.heif',
]);

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024, fieldSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WEBP receipt images up to 10MB are allowed.'));
      return;
    }
    cb(null, true);
  },
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
});

const handleReceiptUpload: express.RequestHandler = (req, res, next) => {
  upload.single('receipt')(req, res, (err: unknown) => {
    if (err) {
      res.status(400).json({
        success: false,
        message: (err as Error).message || 'Invalid receipt image file.',
      });
      return;
    }
    next();
  });
};

const lotteryUpload = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = file.mimetype.startsWith('image/');
    if (!mimeOk || (ext && !ALLOWED_LOTTERY_EXTENSIONS.has(ext))) {
      cb(new Error('Please choose a valid car image from your phone gallery (up to 10MB).'));
      return;
    }
    cb(null, true);
  },
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, LOTTERY_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const rawExt = path.extname(file.originalname).toLowerCase();
      const ext = ALLOWED_LOTTERY_EXTENSIONS.has(rawExt) ? rawExt : '.jpg';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
});

const handleLotteryImageUpload: express.RequestHandler = (req, res, next) => {
  lotteryUpload.single('image')(req, res, (err: unknown) => {
    if (err) {
      res.status(400).json({
        success: false,
        message: (err as Error).message || 'Invalid car image file.',
      });
      return;
    }
    next();
  });
};

const broadcastUpload = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = file.mimetype.startsWith('image/');
    if (!mimeOk || (ext && !ALLOWED_LOTTERY_EXTENSIONS.has(ext))) {
      cb(new Error('Please choose a valid announcement image from your phone gallery (up to 10MB).'));
      return;
    }
    cb(null, true);
  },
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, BROADCAST_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const rawExt = path.extname(file.originalname).toLowerCase();
      const ext = ALLOWED_LOTTERY_EXTENSIONS.has(rawExt) ? rawExt : '.jpg';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
});

const handleBroadcastImageUpload: express.RequestHandler = (req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    next();
    return;
  }
  broadcastUpload.single('image')(req, res, (err: unknown) => {
    if (err) {
      res.status(400).json({
        success: false,
        message: (err as Error).message || 'Invalid broadcast image file.',
      });
      return;
    }
    next();
  });
};

function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    storage: store.isMongoActive() ? 'mongodb' : 'local',
    bot: getBotConfigStatus(),
  });
});

// Authentication & first-run bootstrap
app.get('/api/auth/status', async (_req, res) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    res.json({ success: true, configured: true, needsClaim: false, source: 'env' });
    return;
  }
  const storedHash = await store.getAdminHash();
  res.json({
    success: true,
    configured: Boolean(storedHash),
    needsClaim: !storedHash,
    source: storedHash ? 'claimed' : 'none',
  });
});

app.post('/api/auth/claim', async (req, res) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    res.status(409).json({
      success: false,
      message: 'Admin passcode is configured via environment secret.',
    });
    return;
  }

  const passcode = asNonEmptyString(req.body?.passcode);
  if (!passcode || passcode.length < 6) {
    res.status(400).json({
      success: false,
      message: 'Choose an admin passcode of at least 6 characters.',
    });
    return;
  }

  const hashed = hashPasscode(passcode);
  const claimed = await store.setAdminHashIfEmpty(hashed);
  if (!claimed) {
    res.status(409).json({
      success: false,
      message: 'Admin passcode has already been claimed. Please sign in.',
    });
    return;
  }

  const token = signSessionToken();
  res.status(201).json({ success: true, token });
});

app.post('/api/auth/login', async (req, res) => {
  const passcode = asNonEmptyString(req.body?.passcode);
  if (!passcode) {
    res.status(400).json({ success: false, message: 'Passcode is required.' });
    return;
  }

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    if (!timingSafeStringMatch(passcode, envPasscode)) {
      res.status(401).json({ success: false, message: 'Invalid admin passcode.' });
      return;
    }
    res.json({ success: true, token: signSessionToken() });
    return;
  }

  const storedHash = await store.getAdminHash();
  if (!storedHash) {
    res.status(409).json({
      success: false,
      message: 'Admin passcode has not been claimed yet.',
    });
    return;
  }

  if (!verifyHashedPasscode(passcode, storedHash)) {
    res.status(401).json({ success: false, message: 'Invalid admin passcode.' });
    return;
  }

  res.json({ success: true, token: signSessionToken() });
});

function isConfiguredAdminTelegramId(telegramId: string): boolean {
  const raw = process.env.ADMIN_TELEGRAM_ID?.trim();
  if (!raw) return false;
  const adminIds = raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  return adminIds.includes(String(telegramId).trim());
}

// Check whether the current Telegram Mini App user is the configured Telegram bot admin
app.get('/api/auth/miniapp-role', (req, res) => {
  const adminRaw = process.env.ADMIN_TELEGRAM_ID?.trim();
  if (!adminRaw) {
    res.json({ success: true, isAdmin: false });
    return;
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const initData = req.headers['x-telegram-init-data'];
  if (botToken && typeof initData === 'string' && initData.length > 0) {
    const check = verifyTelegramInitData(initData, botToken);
    if (check.valid && check.user) {
      res.json({ success: true, isAdmin: isConfiguredAdminTelegramId(String(check.user.id)) });
      return;
    }
    res.json({ success: true, isAdmin: false });
    return;
  }

  const requestedTgId = asNonEmptyString(req.query?.telegramId);
  res.json({
    success: true,
    isAdmin: Boolean(requestedTgId && isConfiguredAdminTelegramId(requestedTgId)),
  });
});

// Public / Mini App read lotteries
app.get('/api/lotteries', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const lotteries = await store.listLotteries();
  res.json({ success: true, lotteries });
});

// Public / Mini App read enabled payment accounts
app.get('/api/payment-accounts', async (_req, res) => {
  const all = await store.listPaymentAccounts();
  res.json({ success: true, accounts: all.filter((a) => a.enabled) });
});

// Mini App ticket order submission (validated)
app.post('/api/tickets/order', handleReceiptUpload, async (req, res) => {
  try {
    const lotteryId = asNonEmptyString(req.body?.lotteryId);
    const telegramId = asNonEmptyString(req.body?.telegramId);
    const fullName = asNonEmptyString(req.body?.fullName);
    const phoneNumber = asNonEmptyString(req.body?.phoneNumber);
    const senderAccountRaw = asNonEmptyString(req.body?.senderAccount);
    const paymentMethod = asNonEmptyString(req.body?.paymentMethod);
    const isQuickPick = req.body?.isQuickPick === 'true' || req.body?.isQuickPick === true;

    if (!lotteryId || !telegramId || !fullName || !phoneNumber) {
      res.status(400).json({
        success: false,
        message: 'lotteryId, telegramId, fullName, and phoneNumber are required.',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'Payment receipt image is required. Please upload your receipt screenshot.',
      });
      return;
    }

    const senderAccount =
      senderAccountRaw ||
      (paymentMethod ? `${paymentMethod} (Receipt attached)` : 'Receipt attached');

    let parsedNumbers: number[] = [];
    try {
      const rawNums =
        typeof req.body?.selectedNumbers === 'string'
          ? JSON.parse(req.body.selectedNumbers)
          : req.body?.selectedNumbers;
      if (!Array.isArray(rawNums)) {
        res.status(400).json({ success: false, message: 'selectedNumbers must be an array.' });
        return;
      }
      parsedNumbers = rawNums.map((n) => Number(n));
    } catch {
      res.status(400).json({ success: false, message: 'Invalid selectedNumbers format.' });
      return;
    }

    const existingUser = await store.getUser(telegramId);
    const effectivePhone = existingUser?.phoneNumber?.trim() || phoneNumber;

    const receiptUrl = req.file ? `/api/admin/receipts/${req.file.filename}` : null;
    if (req.file && receiptUrl) {
      await store.saveMediaFile(receiptUrl, req.file.path, req.file.mimetype);
    }
    const result = await store.createTicketOrder({
      lotteryId,
      telegramId,
      fullName,
      phoneNumber: effectivePhone,
      selectedNumbers: parsedNumbers,
      isQuickPick,
      senderAccount,
      receiptUrl,
    });

    if (!result.ok) {
      res.status(400).json({ success: false, message: result.message });
      return;
    }

    // Save individual buyer info onto user profile if not yet saved
    await store.upsertUser(telegramId, {
      fullName,
      ...(!existingUser?.phoneNumber ? { phoneNumber: effectivePhone } : {}),
      isRegistered: Boolean(existingUser?.username || fullName),
    });

    let adminNotified = false;
    try {
      adminNotified = await notifyAdminNewTicketOrder(
        getLiveBotTransport(),
        result.ticket!,
        process.env.ADMIN_TELEGRAM_ID,
        getBotConfigStatus().miniAppUrl,
      );
    } catch {
      adminNotified = false;
    }

    res.status(201).json({
      success: true,
      orderId: result.ticket!.orderId,
      ticket: result.ticket,
      adminNotified,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: (err as Error).message });
  }
});

// Public / Mini App user profile lookup and phone/language linking
app.get('/api/users/:telegramId', async (req, res) => {
  const telegramId = asNonEmptyString(req.params.telegramId);
  if (!telegramId || !/^[a-zA-Z0-9_-]{3,48}$/.test(telegramId)) {
    res.status(400).json({ success: false, message: 'Valid user telegramId required.' });
    return;
  }
  const user = await store.getUser(telegramId);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }
  res.json({ success: true, user });
});

app.patch('/api/users/:telegramId', async (req, res) => {
  const telegramId = asNonEmptyString(req.params.telegramId);
  if (!telegramId || !/^[a-zA-Z0-9_-]{3,48}$/.test(telegramId)) {
    res.status(400).json({ success: false, message: 'Valid user telegramId required.' });
    return;
  }

  const initData = req.headers['x-telegram-init-data'];
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (botToken && typeof initData === 'string' && initData.length > 0) {
    const check = verifyTelegramInitData(initData, botToken);
    if (!check.valid || String(check.user?.id) !== telegramId) {
      res.status(401).json({ success: false, message: 'Invalid Telegram WebApp signature.' });
      return;
    }
  }

  const phoneNumber = asNonEmptyString(req.body?.phoneNumber);
  const fullName = asNonEmptyString(req.body?.fullName);
  const firstName = asNonEmptyString(req.body?.firstName);
  const username = asNonEmptyString(req.body?.username);
  const language = req.body?.language;

  const existing = await store.getUser(telegramId);
  const patch: Record<string, unknown> = {};
  if (phoneNumber && !existing?.phoneNumber) {
    patch.phoneNumber = phoneNumber;
  }
  if (fullName) {
    patch.fullName = fullName;
    if (!firstName) patch.firstName = fullName.split(' ')[0];
  }
  if (firstName) {
    patch.firstName = firstName;
  }
  if (username) {
    patch.username = username.replace(/^@+/, '');
  }
  if (language === 'or' || language === 'am' || language === 'en') {
    patch.language = language;
  }

  const nextPhone = existing?.phoneNumber || phoneNumber || '';
  const nextFull = fullName || existing?.fullName || '';
  if (nextPhone.trim() && nextFull.trim().length >= 2) {
    patch.isRegistered = true;
  }

  const { user } = await store.upsertUser(telegramId, patch);
  res.json({ success: true, user });
});

// Scoped Mini App user tickets lookup (strictly own telegramId for users; Admin token required for cross-user queries)
app.get('/api/tickets/user-tickets', async (req, res) => {
  const initData = req.headers['x-telegram-init-data'];
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const requestedTgId = asNonEmptyString(req.query?.telegramId);
  const requestedPhone = asNonEmptyString(req.query?.phoneNumber);

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return requireAdmin(req, res, async () => {
      const tickets = await store.listTickets({
        ...(requestedTgId ? { telegramId: requestedTgId } : {}),
        ...(requestedPhone ? { phoneNumber: requestedPhone } : {}),
      });
      res.json({ success: true, tickets });
    });
  }

  if (botToken && typeof initData === 'string' && initData.length > 0) {
    const check = verifyTelegramInitData(initData, botToken);
    if (!check.valid || !check.user) {
      res.status(401).json({ success: false, message: 'Invalid Telegram WebApp signature.' });
      return;
    }
    const tickets = await store.listTickets({ telegramId: String(check.user.id) });
    res.json({ success: true, tickets });
    return;
  }

  if (!requestedTgId || !/^[a-zA-Z0-9_-]{3,48}$/.test(requestedTgId)) {
    res.status(400).json({ success: false, message: 'Valid telegramId is required.' });
    return;
  }

  const tickets = await store.listTickets({ telegramId: requestedTgId });
  res.json({ success: true, tickets });
});

// Admin-only all-users tickets endpoint for the Mini App
app.get('/api/miniapp/admin-tickets', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const payload = verifySessionToken(authHeader.slice(7).trim());
    if (payload) {
      const tickets = await store.listTickets();
      res.json({ success: true, tickets });
      return;
    }
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const initData = req.headers['x-telegram-init-data'];
  if (botToken && typeof initData === 'string' && initData.length > 0) {
    const check = verifyTelegramInitData(initData, botToken);
    if (check.valid && check.user && isConfiguredAdminTelegramId(String(check.user.id))) {
      const tickets = await store.listTickets();
      res.json({ success: true, tickets });
      return;
    }
    res.status(403).json({ success: false, message: 'Admin Telegram account required.' });
    return;
  }

  const requestedTgId = asNonEmptyString(req.query?.telegramId);
  if (requestedTgId && isConfiguredAdminTelegramId(requestedTgId)) {
    const tickets = await store.listTickets();
    res.json({ success: true, tickets });
    return;
  }

  res.status(401).json({ success: false, message: 'Admin authentication required.' });
});

// ---------------- PROTECTED ADMIN ROUTES ----------------

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  const [users, lotteries, tickets, broadcasts, paymentAccounts] = await Promise.all([
    store.listUsers(),
    store.listLotteries(),
    store.listTickets(),
    store.listBroadcasts(),
    store.listPaymentAccounts(),
  ]);

  res.json({
    success: true,
    bot: getBotConfigStatus(),
    storage: store.isMongoActive() ? 'mongodb' : 'local',
    users,
    lotteries,
    tickets,
    broadcasts,
    paymentAccounts,
  });
});

app.put('/api/admin/payment-accounts', requireAdmin, async (req, res) => {
  const raw = req.body?.accounts;
  if (!Array.isArray(raw)) {
    res.status(400).json({ success: false, message: 'accounts array is required.' });
    return;
  }

  const valid = raw
    .map((item: unknown) => {
      const obj = (item || {}) as Record<string, unknown>;
      return {
        id: typeof obj.id === 'string' ? obj.id.trim() : '',
        bank: typeof obj.bank === 'string' ? obj.bank.trim() : '',
        holder: typeof obj.holder === 'string' ? obj.holder.trim() : '',
        acct: typeof obj.acct === 'string' ? obj.acct.trim() : '',
        enabled: obj.enabled !== false,
      };
    })
    .filter((a) => a.bank && a.holder && a.acct);

  if (valid.length === 0) {
    res.status(400).json({
      success: false,
      message: 'At least one complete bank account (bank, holder, acct) is required.',
    });
    return;
  }

  const saved = await store.savePaymentAccounts(valid);
  res.json({ success: true, accounts: saved });
});

app.get('/api/admin/receipts/:filename', requireAdmin, async (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(404).json({ success: false, message: 'Receipt not found.' });
    return;
  }
  const available = await store.ensureMediaOnDisk(`/api/admin/receipts/${filename}`, resolved);
  if (!available) {
    res.status(404).json({ success: false, message: 'Receipt not found.' });
    return;
  }
  res.sendFile(resolved);
});

app.get('/api/lottery-images/:filename', async (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(LOTTERY_UPLOAD_DIR, filename);
  if (!resolved.startsWith(LOTTERY_UPLOAD_DIR + path.sep)) {
    res.status(404).json({ success: false, message: 'Lottery image not found.' });
    return;
  }
  const available = await store.ensureMediaOnDisk(`/api/lottery-images/${filename}`, resolved);
  if (!available) {
    res.status(404).json({ success: false, message: 'Lottery image not found.' });
    return;
  }
  res.sendFile(resolved);
});

app.get('/api/broadcast-images/:filename', async (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(BROADCAST_UPLOAD_DIR, filename);
  if (!resolved.startsWith(BROADCAST_UPLOAD_DIR + path.sep)) {
    res.status(404).json({ success: false, message: 'Broadcast image not found.' });
    return;
  }
  const available = await store.ensureMediaOnDisk(`/api/broadcast-images/${filename}`, resolved);
  if (!available) {
    res.status(404).json({ success: false, message: 'Broadcast image not found.' });
    return;
  }
  res.sendFile(resolved);
});

app.post('/api/lotteries', requireAdmin, handleLotteryImageUpload, async (req, res) => {
  const title = asNonEmptyString(req.body?.title);
  const carModel = asNonEmptyString(req.body?.carModel);
  const ticketPrice = Number(req.body?.ticketPrice);
  const totalNumbers = Number(req.body?.totalNumbers);
  const durationDays = Number(req.body?.durationDays || 14);
  const uploadedImageUrl = req.file ? `/api/lottery-images/${req.file.filename}` : undefined;
  const fallbackImageUrl =
    typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()
      ? req.body.imageUrl.trim()
      : undefined;
  const imageUrl = uploadedImageUrl || fallbackImageUrl;
  const featured = req.body?.featured === true || req.body?.featured === 'true';
  const category = req.body?.category === 'popular' ? 'popular' : 'new';

  if (!imageUrl) {
    res.status(400).json({
      success: false,
      message: 'Please select a car photo from your phone gallery.',
    });
    return;
  }

  if (
    !title ||
    !carModel ||
    !Number.isFinite(ticketPrice) ||
    ticketPrice <= 0 ||
    !Number.isInteger(totalNumbers) ||
    totalNumbers < 10 ||
    totalNumbers > 40000
  ) {
    res.status(400).json({
      success: false,
      message: 'Valid title, carModel, ticketPrice (>0), and totalNumbers (10-40000) are required.',
    });
    return;
  }

  if (req.file && uploadedImageUrl) {
    await store.saveMediaFile(uploadedImageUrl, req.file.path, req.file.mimetype);
  }

  const lottery = await store.createLottery({
    title,
    carModel,
    ticketPrice,
    totalNumbers,
    durationDays: Number.isFinite(durationDays) && durationDays > 0 ? durationDays : 14,
    imageUrl,
    featured,
    category,
  });
  res.status(201).json({ success: true, lottery });
});

app.patch('/api/lotteries/:id', requireAdmin, handleLotteryImageUpload, async (req, res) => {
  const id = asNonEmptyString(req.params.id);
  if (!id) {
    res.status(400).json({ success: false, message: 'Invalid lottery ID.' });
    return;
  }

  const existing = await store.getLottery(id);
  if (!existing) {
    res.status(404).json({ success: false, message: 'Lottery not found.' });
    return;
  }

  const patch: Record<string, unknown> = {};
  if (typeof req.body?.title === 'string' && req.body.title.trim()) {
    patch.title = req.body.title.trim();
  }
  if (typeof req.body?.carModel === 'string' && req.body.carModel.trim()) {
    patch.carModel = req.body.carModel.trim();
  }
  if (req.body?.ticketPrice !== undefined) {
    const price = Number(req.body.ticketPrice);
    if (!Number.isFinite(price) || price <= 0) {
      res.status(400).json({ success: false, message: 'Invalid ticketPrice.' });
      return;
    }
    patch.ticketPrice = price;
  }
  if (req.body?.totalNumbers !== undefined) {
    const total = Number(req.body.totalNumbers);
    const highestUsed = Math.max(
      0,
      ...(existing.takenNumbers || []),
      ...(existing.pendingNumbers || []),
    );
    if (!Number.isInteger(total) || total < 10 || total > 40000) {
      res.status(400).json({
        success: false,
        message: 'Pool size (totalNumbers) must be an integer between 10 and 40,000.',
      });
      return;
    }
    if (total < highestUsed) {
      res.status(400).json({
        success: false,
        message: `Pool size cannot be reduced below #${highestUsed} (already sold or pending).`,
      });
      return;
    }
    patch.totalNumbers = total;
  }
  if (req.body?.durationDays !== undefined) {
    const days = Number(req.body.durationDays);
    if (!Number.isFinite(days) || days <= 0) {
      res.status(400).json({ success: false, message: 'Invalid durationDays.' });
      return;
    }
    patch.durationDays = days;
  }
  if (req.file) {
    const newImgUrl = `/api/lottery-images/${req.file.filename}`;
    await store.saveMediaFile(newImgUrl, req.file.path, req.file.mimetype);
    patch.imageUrl = newImgUrl;
  } else if (typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()) {
    patch.imageUrl = req.body.imageUrl.trim();
  }
  if (req.body?.featured !== undefined) {
    patch.featured = req.body.featured === true || req.body.featured === 'true';
  }
  if (req.body?.category === 'popular' || req.body?.category === 'new') {
    patch.category = req.body.category;
  }
  if (req.body?.status === 'ACTIVE' || req.body?.status === 'CLOSED') {
    patch.status = req.body.status;
  }

  const updated = await store.updateLottery(id, patch);
  if (!updated) {
    res.status(404).json({ success: false, message: 'Lottery not found.' });
    return;
  }
  res.json({ success: true, lottery: updated });
});

app.post('/api/lotteries/:id/draw', requireAdmin, async (req, res) => {
  const id = asNonEmptyString(req.params.id);
  if (!id) {
    res.status(400).json({ success: false, message: 'Invalid lottery ID.' });
    return;
  }
  const result = await store.drawWinner(id);
  if (!result.ok) {
    res.status(400).json({ success: false, message: result.message });
    return;
  }
  res.json({ success: true, lottery: result.lottery });
});

app.delete('/api/lotteries/:id', requireAdmin, async (req, res) => {
  const id = asNonEmptyString(req.params.id);
  if (!id) {
    res.status(400).json({ success: false, message: 'Invalid lottery ID.' });
    return;
  }
  const deleted = await store.deleteLottery(id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Lottery not found.' });
    return;
  }
  res.json({ success: true });
});

app.get('/api/admin/tickets', requireAdmin, async (_req, res) => {
  const tickets = await store.listTickets();
  res.json({ success: true, tickets });
});

app.patch('/api/admin/tickets/:orderId/approve', requireAdmin, async (req, res) => {
  const orderId = asNonEmptyString(req.params.orderId);
  if (!orderId) {
    res.status(400).json({ success: false, message: 'Invalid orderId.' });
    return;
  }
  const reviewNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote.trim() : undefined;
  const result = await store.approveTicket(orderId, reviewNote);
  if (!result.ok) {
    res.status(409).json({
      success: false,
      conflicts: result.conflicts,
      message: result.message,
    });
    return;
  }

  const notified = await notifyTicketDecision(getLiveBotTransport(), orderId, 'APPROVED');
  res.json({ success: true, ticket: result.ticket, notified });
});

app.patch('/api/admin/tickets/:orderId/reject', requireAdmin, async (req, res) => {
  const orderId = asNonEmptyString(req.params.orderId);
  if (!orderId) {
    res.status(400).json({ success: false, message: 'Invalid orderId.' });
    return;
  }
  const reviewNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote.trim() : undefined;
  const result = await store.rejectTicket(orderId, reviewNote);
  if (!result.ok) {
    res.status(404).json({ success: false, message: result.message });
    return;
  }

  const notified = await notifyTicketDecision(
    getLiveBotTransport(),
    orderId,
    'REJECTED',
    reviewNote,
  );
  res.json({ success: true, ticket: result.ticket, notified });
});

async function resolveLocalImagePath(imageUrl: string): Promise<string | undefined> {
  const clean = imageUrl.trim();
  if (clean.startsWith('/api/lottery-images/')) {
    const filename = path.basename(clean);
    const resolved = path.resolve(LOTTERY_UPLOAD_DIR, filename);
    if (
      resolved.startsWith(LOTTERY_UPLOAD_DIR + path.sep) &&
      (await store.ensureMediaOnDisk(clean, resolved))
    ) {
      return resolved;
    }
  }
  if (clean.startsWith('/api/broadcast-images/')) {
    const filename = path.basename(clean);
    const resolved = path.resolve(BROADCAST_UPLOAD_DIR, filename);
    if (
      resolved.startsWith(BROADCAST_UPLOAD_DIR + path.sep) &&
      (await store.ensureMediaOnDisk(clean, resolved))
    ) {
      return resolved;
    }
  }
  if (clean.startsWith('/src/assets/')) {
    const rel = clean.replace(/^\/+/, '');
    const direct = path.resolve(process.cwd(), rel);
    if (fs.existsSync(direct)) return direct;
    const distAsset = path.resolve(process.cwd(), 'dist', rel);
    if (fs.existsSync(distAsset)) return distAsset;
  }
  return undefined;
}

app.post('/api/admin/broadcast', requireAdmin, handleBroadcastImageUpload, async (req, res) => {
  const message = asNonEmptyString(req.body?.message);
  if (!message) {
    res.status(400).json({ success: false, message: 'Message content is required.' });
    return;
  }

  const rawMode = req.body?.imageMode;
  const imageMode = rawMode === 'lottery' ? 'lottery' : 'gallery';

  let imagePath: string | undefined = req.file ? req.file.path : undefined;
  let imageUrl: string | null = req.file ? `/api/broadcast-images/${req.file.filename}` : null;

  if (req.file && imageUrl) {
    await store.saveMediaFile(imageUrl, req.file.path, req.file.mimetype);
  }

  if (imageMode === 'gallery' && !imagePath) {
    res.status(400).json({
      success: false,
      message: 'Please select an announcement photo from your phone gallery.',
    });
    return;
  }

  if (imageMode === 'lottery') {
    const lotteryId = asNonEmptyString(req.body?.lotteryId);
    const lottery = lotteryId ? await store.getLottery(lotteryId) : null;
    if (!lottery) {
      res.status(400).json({ success: false, message: 'Please select a car lottery.' });
      return;
    }
    const resolved = lottery.imageUrl ? await resolveLocalImagePath(lottery.imageUrl) : undefined;
    if (!resolved) {
      res.status(400).json({
        success: false,
        message: 'That car photo file is not on disk yet. Please upload it from your phone gallery.',
      });
      return;
    }
    imagePath = resolved;
    imageUrl = lottery.imageUrl;
  }

  const rawFilter = req.body?.languageFilter;
  const languageFilter: 'all' | LanguageCode =
    rawFilter === 'or' || rawFilter === 'am' || rawFilter === 'en' ? rawFilter : 'all';

  const log = await sendRateLimitedBroadcast(getLiveBotTransport(), {
    message,
    languageFilter,
    sentBy: 'Web Operations Console',
    miniAppUrl: getBotConfigStatus().miniAppUrl,
    imagePath,
    imageUrl,
    runInBackground: true,
  });

  res.json({ success: true, log });
});

// Interactive Bot Simulator endpoint (uses exact shared botEngine logic)
app.post('/api/simulator/dispatch', requireAdmin, async (req, res) => {
  const action = asNonEmptyString(req.body?.action);
  const telegramId = asNonEmptyString(req.body?.telegramId) || '9001122334';
  const firstName = asNonEmptyString(req.body?.firstName) || 'Hanna';
  const username = asNonEmptyString(req.body?.username) || 'hanna_ekub';
  const asAdmin = Boolean(req.body?.asAdmin);

  const botConfig = getBotConfigStatus();
  const effectiveAdminId = asAdmin ? telegramId : process.env.ADMIN_TELEGRAM_ID?.trim() || '8341724792';

  const actor: BotActorContext = {
    telegramId,
    firstName,
    username,
    botUsername: botConfig.botUsername,
    miniAppUrl: botConfig.miniAppUrl,
    adminTelegramId: effectiveAdminId,
  };

  const { transport, messages } = createSimulatorTransport(telegramId);

  if (action === 'text') {
    const text = asNonEmptyString(req.body?.text);
    if (!text) {
      res.status(400).json({ success: false, message: 'Text is required.' });
      return;
    }
    await handleBotTextCommand(actor, text, transport);
    res.json({ success: true, messages });
    return;
  }

  if (action === 'callback') {
    const callbackData = asNonEmptyString(req.body?.callbackData);
    if (!callbackData) {
      res.status(400).json({ success: false, message: 'callbackData is required.' });
      return;
    }
    const toast = await handleBotCallbackAction(actor, callbackData, transport);
    res.json({ success: true, toast, messages });
    return;
  }

  if (action === 'contact') {
    const phoneNumber = asNonEmptyString(req.body?.phoneNumber) || '+251911554433';
    await handleBotContactShare(actor, phoneNumber, transport);
    res.json({ success: true, messages });
    return;
  }

  res.status(400).json({ success: false, message: 'Unknown simulator action.' });
});

// Boot Express + Vite
async function bootstrap() {
  await store.initMongoIfConfigured();

  const distPath = path.resolve(process.cwd(), 'dist');
  const hasDistBuild = fs.existsSync(path.join(distPath, 'index.html'));
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && hasDistBuild);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    void startTelegramBotIfConfigured().catch((err) => {
      console.warn('Telegram bot initialization warning:', (err as Error).message);
    });
  });
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
