import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import type {
  UserRecord,
  LotteryRecord,
  TicketRecord,
  BroadcastLog,
  LanguageCode,
  PaymentAccount,
} from './types.ts';

export const DEFAULT_PAYMENT_ACCOUNTS: PaymentAccount[] = [
  { id: 'telebirr', bank: 'Tele Birr', holder: 'Getachew Fikadu Jirata', acct: '0900835633', enabled: true },
  {
    id: 'cbe',
    bank: 'CBE',
    holder: 'Getachew Fikadu Jirata',
    acct: '1000817808305',
    enabled: true,
  },
  { id: 'boa', bank: 'BOA', holder: 'Getachew Fikadu Jirata', acct: '269980524', enabled: true },
];

interface StoreData {
  adminHash: string | null;
  paymentAccounts?: PaymentAccount[];
  users: UserRecord[];
  lotteries: LotteryRecord[];
  tickets: TicketRecord[];
  broadcasts: BroadcastLog[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function createSeedData(): StoreData {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();

  return {
    adminHash: null,
    paymentAccounts: DEFAULT_PAYMENT_ACCOUNTS.map((a) => ({ ...a })),
    users: [
      {
        telegramId: '8252809538',
        firstName: 'Getachew',
        fullName: 'Getachew Fikadu',
        username: 'gecho_ekub_admin',
        phoneNumber: '+251911204410',
        language: 'or',
        isRegistered: true,
        isBlocked: false,
        referralCount: 3,
        createdAt: iso(-14 * 86400000),
        updatedAt: iso(-86400000),
      },
      {
        telegramId: '5019283741',
        firstName: 'Chaltu',
        fullName: 'Chaltu Tadesse',
        username: 'chaltu_t',
        phoneNumber: '+251922819034',
        language: 'or',
        isRegistered: true,
        isBlocked: false,
        referredBy: '8252809538',
        referralCount: 1,
        createdAt: iso(-10 * 86400000),
        updatedAt: iso(-2 * 86400000),
      },
      {
        telegramId: '5091827364',
        firstName: 'Dawit',
        fullName: 'Dawit Mekonnen',
        username: 'dawit_m',
        phoneNumber: '+251911675209',
        language: 'am',
        isRegistered: true,
        isBlocked: false,
        referredBy: '8252809538',
        referralCount: 2,
        createdAt: iso(-8 * 86400000),
        updatedAt: iso(-1 * 86400000),
      },
      {
        telegramId: '5077123498',
        firstName: 'Abel',
        fullName: 'Abel Bekele',
        username: 'abel_b',
        phoneNumber: '+251933410982',
        language: 'en',
        isRegistered: true,
        isBlocked: false,
        referredBy: '5019283741',
        referralCount: 0,
        createdAt: iso(-5 * 86400000),
        updatedAt: iso(-43200000),
      },
      {
        telegramId: '5044881122',
        firstName: 'Bontu',
        fullName: 'Bontu Gemechu',
        username: 'bontu_g',
        phoneNumber: '+251918442290',
        language: 'or',
        isRegistered: true,
        isBlocked: false,
        referredBy: '8252809538',
        referralCount: 0,
        createdAt: iso(-2 * 86400000),
        updatedAt: iso(-7200000),
      },
    ],
    lotteries: [
      {
        id: 'lot-dongfeng-2026',
        title: 'Dongfeng Luxury Car',
        carModel: 'Black Color',
        ticketPrice: 7000,
        totalNumbers: 4000,
        soldTickets: 445,
        takenNumbers: Array.from({ length: 445 }, (_, i) => i + 1),
        durationDays: 3,
        endDate: iso(2 * 86400000 + 13 * 3600000 + 4 * 60000),
        status: 'ACTIVE',
        featured: true,
        rating: 5.0,
        category: 'popular',
        imageUrl: '/src/assets/images/car_byd_electric_1796134319753.jpg',
        createdAt: iso(-5 * 86400000),
      },
      {
        id: 'lot-corolla-2026',
        title: 'Corolla Cross Hybrid Ekub #12',
        carModel: 'Pearl White · 1.8L Hybrid (2025)',
        ticketPrice: 1500,
        totalNumbers: 200,
        soldTickets: 142,
        takenNumbers: Array.from({ length: 142 }, (_, i) => i + 1),
        durationDays: 14,
        endDate: iso(11 * 86400000),
        status: 'ACTIVE',
        featured: false,
        rating: 5.0,
        category: 'popular',
        imageUrl: '/src/assets/images/car_toyota_corolla_1796134319388.jpg',
        createdAt: iso(-3 * 86400000),
      },
      {
        id: 'lot-byd-ev-2026',
        title: 'BYD Yuan Plus EV Executive',
        carModel: 'Metallic Silver · Electric SUV (2025)',
        ticketPrice: 2000,
        totalNumbers: 150,
        soldTickets: 36,
        takenNumbers: Array.from({ length: 36 }, (_, i) => i + 1),
        durationDays: 21,
        endDate: iso(18 * 86400000),
        status: 'ACTIVE',
        featured: false,
        rating: 4.9,
        category: 'new',
        imageUrl: '/src/assets/images/car_byd_electric_1796134319753.jpg',
        createdAt: iso(-1 * 86400000),
      },
    ],
    tickets: [
      {
        orderId: 'swCX94A2kJT',
        lotteryId: 'lot-corolla-2026',
        lotteryTitle: 'Corolla Cross Hybrid Ekub #12',
        telegramId: '5019283741',
        fullName: 'Chaltu Tadesse',
        phoneNumber: '+251922819034',
        selectedNumbers: [24, 67],
        isQuickPick: false,
        ticketCount: 2,
        totalPrice: 3000,
        senderAccount: 'CBE 1000294811209 (Chaltu T.)',
        receiptUrl: null,
        status: 'PENDING REVIEW',
        createdAt: iso(-3600000 * 3),
      },
      {
        orderId: 'swCX31M8pJT',
        lotteryId: 'lot-byd-ev-2026',
        lotteryTitle: 'Yuan Plus EV Ekub #08',
        telegramId: '5091827364',
        fullName: 'Dawit Mekonnen',
        phoneNumber: '+251911675209',
        selectedNumbers: [48, 72, 99],
        isQuickPick: true,
        ticketCount: 3,
        totalPrice: 6000,
        senderAccount: 'Telebirr +251911675209',
        receiptUrl: null,
        status: 'PENDING REVIEW',
        createdAt: iso(-3600000 * 1),
      },
      {
        orderId: 'swCX77Q1zJT',
        lotteryId: 'lot-corolla-2026',
        lotteryTitle: 'Corolla Cross Hybrid Ekub #12',
        telegramId: '5077123498',
        fullName: 'Abel Bekele',
        phoneNumber: '+251933410982',
        selectedNumbers: [14, 42, 88],
        isQuickPick: false,
        ticketCount: 3,
        totalPrice: 4500,
        senderAccount: 'CBE 1000881244501 (Abel B.)',
        receiptUrl: null,
        status: 'APPROVED',
        createdAt: iso(-86400000),
        reviewedAt: iso(-82800000),
      },
      {
        orderId: 'swCX12B5vJT',
        lotteryId: 'lot-corolla-2026',
        lotteryTitle: 'Corolla Cross Hybrid Ekub #12',
        telegramId: '5044881122',
        fullName: 'Bontu Gemechu',
        phoneNumber: '+251918442290',
        selectedNumbers: [105],
        isQuickPick: false,
        ticketCount: 1,
        totalPrice: 1500,
        senderAccount: 'Awash Bank 0132098412',
        receiptUrl: null,
        status: 'REJECTED',
        reviewNote: 'Receipt reference could not be verified on bank statement.',
        createdAt: iso(-172800000),
        reviewedAt: iso(-165600000),
      },
    ],
    broadcasts: [
      {
        id: 'bc-init-01',
        message: '🚨 Corolla Cross Hybrid Ekub #12 is open! Select your lucky numbers directly in the Mini App.',
        languageFilter: 'all',
        totalTargets: 5,
        delivered: 5,
        failed: 0,
        blocked: 0,
        sentBy: 'Admin Console',
        createdAt: iso(-86400000 * 2),
      },
    ],
  };
}

// Optional Mongoose models when MONGO_URI is provided
const UserSchema = new mongoose.Schema<UserRecord>(
  {
    telegramId: { type: String, required: true, unique: true, index: true },
    firstName: { type: String, default: '' },
    fullName: String,
    username: String,
    phoneNumber: String,
    language: { type: String, enum: ['or', 'am', 'en'], default: 'en' },
    isRegistered: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    referredBy: String,
    referralCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const LotterySchema = new mongoose.Schema<LotteryRecord>(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    carModel: { type: String, required: true },
    ticketPrice: { type: Number, required: true },
    totalNumbers: { type: Number, required: true },
    soldTickets: { type: Number, default: 0 },
    takenNumbers: { type: [Number], default: [] },
    durationDays: { type: Number, default: 14 },
    endDate: { type: String, required: true },
    status: { type: String, enum: ['ACTIVE', 'CLOSED', 'DRAWN'], default: 'ACTIVE' },
    winningNumber: Number,
    winnerTelegramId: String,
    winnerName: String,
    imageUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    rating: { type: Number, default: 5.0 },
    category: { type: String, enum: ['popular', 'new'], default: 'new' },
  },
  { timestamps: true },
);

const TicketSchema = new mongoose.Schema<TicketRecord>(
  {
    orderId: { type: String, required: true, unique: true },
    lotteryId: { type: String, required: true },
    lotteryTitle: { type: String, required: true },
    telegramId: { type: String, required: true, index: true },
    fullName: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    selectedNumbers: { type: [Number], required: true },
    isQuickPick: { type: Boolean, default: false },
    ticketCount: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    senderAccount: { type: String, required: true },
    receiptUrl: { type: String, default: null },
    status: {
      type: String,
      enum: ['PENDING REVIEW', 'APPROVED', 'REJECTED'],
      default: 'PENDING REVIEW',
    },
    reviewNote: String,
    reviewedAt: String,
  },
  { timestamps: true },
);

const BroadcastSchema = new mongoose.Schema<BroadcastLog>(
  {
    id: { type: String, required: true, unique: true },
    message: { type: String, required: true },
    languageFilter: { type: String, default: 'all' },
    imageUrl: { type: String, default: null },
    totalTargets: Number,
    delivered: Number,
    failed: Number,
    blocked: Number,
    sentBy: String,
  },
  { timestamps: true },
);

const AdminConfigSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: String, required: true },
});

const MediaSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    mimeType: { type: String, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true },
);

const MongoUser = mongoose.models.User || mongoose.model('User', UserSchema);
const MongoLottery = mongoose.models.Lottery || mongoose.model('Lottery', LotterySchema);
const MongoTicket = mongoose.models.Ticket || mongoose.model('Ticket', TicketSchema);
const MongoBroadcast = mongoose.models.Broadcast || mongoose.model('Broadcast', BroadcastSchema);
const MongoAdminConfig =
  mongoose.models.AdminConfig || mongoose.model('AdminConfig', AdminConfigSchema);
const MongoMedia = mongoose.models.Media || mongoose.model('Media', MediaSchema);

class StoreManager {
  private data: StoreData;
  private usingMongo = false;

  constructor() {
    this.data = this.loadLocal();
  }

  private loadLocal(): StoreData {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf8');
        return JSON.parse(raw) as StoreData;
      }
    } catch {
      // Fallback to seed data if local store cannot be parsed
    }
    const seed = createSeedData();
    this.saveLocal(seed);
    return seed;
  }

  private saveLocal(nextData: StoreData): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmp = `${STORE_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(nextData, null, 2), 'utf8');
      fs.renameSync(tmp, STORE_FILE);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  async initMongoIfConfigured(): Promise<boolean> {
    const uri = process.env.MONGO_URI?.trim();
    if (!uri) return false;
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      this.usingMongo = true;
      // Seed lotteries if MongoDB is completely empty
      const count = await MongoLottery.countDocuments();
      if (count === 0) {
        const seed = createSeedData();
        await MongoLottery.insertMany(seed.lotteries);
      }
      console.log('Connected to MongoDB storage.');
      return true;
    } catch (err) {
      console.warn('MongoDB connection unavailable, using local file storage:', (err as Error).message);
      this.usingMongo = false;
      return false;
    }
  }

  isMongoActive(): boolean {
    return this.usingMongo;
  }

  async saveMediaFile(key: string, filePath: string, mimeType: string): Promise<void> {
    if (!this.usingMongo) return;
    try {
      const data = await fs.promises.readFile(filePath);
      await MongoMedia.updateOne(
        { key },
        { $set: { key, mimeType: mimeType || 'image/jpeg', data } },
        { upsert: true },
      );
    } catch (err) {
      console.warn('Failed to persist media in MongoDB:', (err as Error).message);
    }
  }

  async ensureMediaOnDisk(key: string, diskPath: string): Promise<boolean> {
    if (fs.existsSync(diskPath)) return true;
    if (!this.usingMongo) return false;
    try {
      const doc = await MongoMedia.findOne({ key }).lean();
      if (!doc || !doc.data) return false;
      const raw = doc.data as unknown as { buffer?: Buffer } | Buffer;
      const buf = Buffer.isBuffer(raw) ? raw : Buffer.from((raw as { buffer: Uint8Array }).buffer);
      await fs.promises.mkdir(path.dirname(diskPath), { recursive: true });
      await fs.promises.writeFile(diskPath, buf);
      return true;
    } catch (err) {
      console.warn('Failed to restore media from MongoDB:', (err as Error).message);
      return false;
    }
  }

  async getAdminHash(): Promise<string | null> {
    if (this.usingMongo) {
      const doc = await MongoAdminConfig.findOne({ key: 'admin_passcode_hash' }).lean();
      return doc ? String(doc.value) : null;
    }
    return this.data.adminHash;
  }

  async setAdminHashIfEmpty(hash: string): Promise<boolean> {
    if (this.usingMongo) {
      const existing = await MongoAdminConfig.findOne({ key: 'admin_passcode_hash' });
      if (existing) return false;
      await MongoAdminConfig.create({ key: 'admin_passcode_hash', value: hash });
      return true;
    }
    if (this.data.adminHash) return false;
    this.data.adminHash = hash;
    this.saveLocal(this.data);
    return true;
  }

  async listUsers(): Promise<UserRecord[]> {
    if (this.usingMongo) {
      const docs = await MongoUser.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => ({
        telegramId: d.telegramId,
        firstName: d.firstName || '',
        fullName: d.fullName,
        username: d.username,
        phoneNumber: d.phoneNumber,
        language: (d.language as LanguageCode) || 'en',
        isRegistered: Boolean(d.isRegistered),
        isBlocked: Boolean(d.isBlocked),
        referredBy: d.referredBy,
        referralCount: Number(d.referralCount || 0),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      }));
    }
    return [...this.data.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getUser(telegramId: string): Promise<UserRecord | null> {
    if (this.usingMongo) {
      const d = await MongoUser.findOne({ telegramId: String(telegramId) }).lean();
      if (!d) return null;
      return {
        telegramId: d.telegramId,
        firstName: d.firstName || '',
        fullName: d.fullName,
        username: d.username,
        phoneNumber: d.phoneNumber,
        language: (d.language as LanguageCode) || 'en',
        isRegistered: Boolean(d.isRegistered),
        isBlocked: Boolean(d.isBlocked),
        referredBy: d.referredBy,
        referralCount: Number(d.referralCount || 0),
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      };
    }
    return this.data.users.find((u) => u.telegramId === String(telegramId)) ?? null;
  }

  async upsertUser(
    telegramId: string,
    patch: Partial<UserRecord>,
  ): Promise<{ user: UserRecord; isNew: boolean }> {
    const id = String(telegramId);
    const now = new Date().toISOString();

    const cleanPatch: Partial<UserRecord> = {};
    for (const [k, v] of Object.entries(patch)) {
      if (v !== undefined && v !== '') {
        (cleanPatch as Record<string, unknown>)[k] = v;
      }
    }

    if (this.usingMongo) {
      const existing = await MongoUser.findOne({ telegramId: id }).lean();
      const isNew = !existing;
      // Preserve first saved phoneNumber and fullName once recorded
      if (existing?.fullName && !cleanPatch.fullName) {
        delete cleanPatch.fullName;
      }
      if (existing?.phoneNumber) {
        delete cleanPatch.phoneNumber;
      }
      const setPayload: Record<string, unknown> = { ...cleanPatch, telegramId: id };
      const setOnInsertDefaults: Record<string, unknown> = {
        language: 'en',
        referralCount: 0,
        isBlocked: false,
        isRegistered: false,
      };
      for (const key of Object.keys(setPayload)) {
        delete setOnInsertDefaults[key];
      }

      const updateQuery: Record<string, unknown> = { $set: setPayload };
      if (Object.keys(setOnInsertDefaults).length > 0) {
        updateQuery.$setOnInsert = setOnInsertDefaults;
      }

      const doc = await MongoUser.findOneAndUpdate(
        { telegramId: id },
        updateQuery,
        { upsert: true, returnDocument: 'after' },
      ).lean();

      return {
        isNew,
        user: {
          telegramId: doc!.telegramId,
          firstName: doc!.firstName || '',
          fullName: doc!.fullName,
          username: doc!.username,
          phoneNumber: doc!.phoneNumber,
          language: (doc!.language as LanguageCode) || 'en',
          isRegistered: Boolean(doc!.isRegistered),
          isBlocked: Boolean(doc!.isBlocked),
          referredBy: doc!.referredBy,
          referralCount: Number(doc!.referralCount || 0),
          createdAt: doc!.createdAt ? new Date(doc!.createdAt).toISOString() : now,
          updatedAt: doc!.updatedAt ? new Date(doc!.updatedAt).toISOString() : now,
        },
      };
    }

    const idx = this.data.users.findIndex((u) => u.telegramId === id);
    if (idx === -1) {
      const created: UserRecord = {
        telegramId: id,
        firstName: cleanPatch.firstName || '',
        fullName: cleanPatch.fullName,
        username: cleanPatch.username,
        phoneNumber: cleanPatch.phoneNumber,
        language: cleanPatch.language ?? 'en',
        isRegistered: Boolean(cleanPatch.isRegistered),
        isBlocked: Boolean(cleanPatch.isBlocked),
        referredBy: cleanPatch.referredBy,
        referralCount: cleanPatch.referralCount ?? 0,
        createdAt: now,
        updatedAt: now,
      };
      this.data.users.unshift(created);
      this.saveLocal(this.data);
      return { user: created, isNew: true };
    }

    const existingLocal = this.data.users[idx];
    if (existingLocal.phoneNumber) {
      delete cleanPatch.phoneNumber;
    }
    const updated: UserRecord = {
      ...existingLocal,
      ...cleanPatch,
      telegramId: id,
      updatedAt: now,
    };
    this.data.users[idx] = updated;
    this.saveLocal(this.data);
    return { user: updated, isNew: false };
  }

  async incrementReferral(referrerTelegramId: string): Promise<UserRecord | null> {
    if (this.usingMongo) {
      const doc = await MongoUser.findOneAndUpdate(
        { telegramId: String(referrerTelegramId) },
        { $inc: { referralCount: 1 } },
        { returnDocument: 'after' },
      ).lean();
      if (!doc) return null;
      return {
        telegramId: doc.telegramId,
        firstName: doc.firstName || '',
        fullName: doc.fullName,
        username: doc.username,
        phoneNumber: doc.phoneNumber,
        language: (doc.language as LanguageCode) || 'en',
        isRegistered: Boolean(doc.isRegistered),
        isBlocked: Boolean(doc.isBlocked),
        referredBy: doc.referredBy,
        referralCount: Number(doc.referralCount || 0),
        createdAt: new Date(doc.createdAt).toISOString(),
        updatedAt: new Date(doc.updatedAt).toISOString(),
      };
    }
    const user = this.data.users.find((u) => u.telegramId === String(referrerTelegramId));
    if (!user) return null;
    user.referralCount += 1;
    user.updatedAt = new Date().toISOString();
    this.saveLocal(this.data);
    return user;
  }

  private computePendingMap(tickets: TicketRecord[]): Map<string, Set<number>> {
    const map = new Map<string, Set<number>>();
    for (const t of tickets) {
      if (t.status !== 'PENDING REVIEW') continue;
      let set = map.get(t.lotteryId);
      if (!set) {
        set = new Set<number>();
        map.set(t.lotteryId, set);
      }
      for (const n of t.selectedNumbers || []) {
        set.add(n);
      }
    }
    return map;
  }

  async listLotteries(): Promise<LotteryRecord[]> {
    if (this.usingMongo) {
      const [docs, pendingDocs] = await Promise.all([
        MongoLottery.find().sort({ createdAt: -1 }).lean(),
        MongoTicket.find({ status: 'PENDING REVIEW' }).lean(),
      ]);
      const pendingMap = this.computePendingMap(
        pendingDocs.map((d) => ({
          orderId: d.orderId,
          lotteryId: d.lotteryId,
          lotteryTitle: d.lotteryTitle,
          telegramId: d.telegramId,
          fullName: d.fullName,
          phoneNumber: d.phoneNumber,
          selectedNumbers: d.selectedNumbers || [],
          isQuickPick: Boolean(d.isQuickPick),
          ticketCount: d.ticketCount,
          totalPrice: d.totalPrice,
          senderAccount: d.senderAccount,
          receiptUrl: d.receiptUrl || null,
          status: d.status,
          createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        })),
      );

      return docs.map((d) => ({
        id: d.id,
        title: d.title,
        carModel: d.carModel,
        ticketPrice: d.ticketPrice,
        totalNumbers: d.totalNumbers,
        soldTickets: d.soldTickets,
        takenNumbers: d.takenNumbers || [],
        pendingNumbers: Array.from(pendingMap.get(d.id) || []).sort((a, b) => a - b),
        durationDays: d.durationDays,
        endDate: d.endDate,
        status: d.status,
        winningNumber: d.winningNumber,
        winnerTelegramId: d.winnerTelegramId,
        winnerName: d.winnerName,
        imageUrl: d.imageUrl || '',
        featured: Boolean(d.featured),
        rating: typeof d.rating === 'number' ? d.rating : 5.0,
        category: d.category === 'popular' || d.category === 'new' ? d.category : 'new',
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      }));
    }

    const pendingMap = this.computePendingMap(this.data.tickets);
    return [...this.data.lotteries]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((l) => ({
        ...l,
        pendingNumbers: Array.from(pendingMap.get(l.id) || []).sort((a, b) => a - b),
      }));
  }

  async getLottery(id: string): Promise<LotteryRecord | null> {
    if (this.usingMongo) {
      const [d, pendingDocs] = await Promise.all([
        MongoLottery.findOne({ id: String(id) }).lean(),
        MongoTicket.find({ lotteryId: String(id), status: 'PENDING REVIEW' }).lean(),
      ]);
      if (!d) return null;
      const pendingSet = new Set<number>();
      for (const p of pendingDocs) {
        for (const n of p.selectedNumbers || []) pendingSet.add(n);
      }
      return {
        id: d.id,
        title: d.title,
        carModel: d.carModel,
        ticketPrice: d.ticketPrice,
        totalNumbers: d.totalNumbers,
        soldTickets: d.soldTickets,
        takenNumbers: d.takenNumbers || [],
        pendingNumbers: Array.from(pendingSet).sort((a, b) => a - b),
        durationDays: d.durationDays,
        endDate: d.endDate,
        status: d.status,
        winningNumber: d.winningNumber,
        winnerTelegramId: d.winnerTelegramId,
        winnerName: d.winnerName,
        imageUrl: d.imageUrl || '',
        featured: Boolean(d.featured),
        rating: typeof d.rating === 'number' ? d.rating : 5.0,
        category: d.category === 'popular' || d.category === 'new' ? d.category : 'new',
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      };
    }
    const found = this.data.lotteries.find((l) => l.id === String(id)) ?? null;
    if (!found) return null;
    const pendingMap = this.computePendingMap(this.data.tickets);
    return {
      ...found,
      pendingNumbers: Array.from(pendingMap.get(found.id) || []).sort((a, b) => a - b),
    };
  }

  async createLottery(input: {
    title: string;
    carModel: string;
    ticketPrice: number;
    totalNumbers: number;
    durationDays: number;
    imageUrl?: string;
    featured?: boolean;
    category?: 'popular' | 'new';
  }): Promise<LotteryRecord> {
    const now = new Date();
    const record: LotteryRecord = {
      id: `lot-${crypto.randomBytes(4).toString('hex')}`,
      title: input.title,
      carModel: input.carModel,
      ticketPrice: input.ticketPrice,
      totalNumbers: input.totalNumbers,
      soldTickets: 0,
      takenNumbers: [],
      pendingNumbers: [],
      durationDays: input.durationDays,
      endDate: new Date(now.getTime() + input.durationDays * 86400000).toISOString(),
      status: 'ACTIVE',
      featured: Boolean(input.featured),
      rating: 5.0,
      category: input.category === 'popular' ? 'popular' : 'new',
      imageUrl: input.imageUrl || '/src/assets/images/car_toyota_corolla_1796134319388.jpg',
      createdAt: now.toISOString(),
    };
    if (this.usingMongo) {
      await MongoLottery.create(record);
      return record;
    }
    this.data.lotteries.unshift(record);
    this.saveLocal(this.data);
    return record;
  }

  async updateLottery(id: string, patch: Partial<LotteryRecord>): Promise<LotteryRecord | null> {
    const safePatch: Partial<LotteryRecord> = { ...patch };
    delete safePatch.pendingNumbers;
    if (typeof safePatch.durationDays === 'number' && safePatch.durationDays > 0) {
      safePatch.endDate = new Date(
        Date.now() + safePatch.durationDays * 86400000,
      ).toISOString();
    }

    if (this.usingMongo) {
      const updated = await MongoLottery.findOneAndUpdate(
        { id: String(id) },
        { $set: safePatch },
        { returnDocument: 'after' },
      ).lean();
      if (!updated) return null;
      return this.getLottery(updated.id);
    }

    const idx = this.data.lotteries.findIndex((l) => l.id === String(id));
    if (idx === -1) return null;
    this.data.lotteries[idx] = { ...this.data.lotteries[idx], ...safePatch, id: String(id) };
    this.saveLocal(this.data);
    return this.getLottery(String(id));
  }

  async deleteLottery(id: string): Promise<boolean> {
    if (this.usingMongo) {
      const res = await MongoLottery.deleteOne({ id: String(id) });
      return res.deletedCount > 0;
    }
    const prev = this.data.lotteries.length;
    this.data.lotteries = this.data.lotteries.filter((l) => l.id !== String(id));
    if (this.data.lotteries.length === prev) return false;
    this.saveLocal(this.data);
    return true;
  }

  async drawWinner(lotteryId: string): Promise<{
    ok: boolean;
    message?: string;
    lottery?: LotteryRecord;
  }> {
    const lottery = await this.getLottery(lotteryId);
    if (!lottery) return { ok: false, message: 'Lottery not found.' };
    if (lottery.takenNumbers.length === 0) {
      return { ok: false, message: 'No approved numbers sold in this lottery yet.' };
    }

    const winnerIdx = crypto.randomInt(0, lottery.takenNumbers.length);
    const winningNumber = lottery.takenNumbers[winnerIdx];
    const tickets = await this.listTickets();
    const winningTicket = tickets.find(
      (t) =>
        t.lotteryId === lottery.id &&
        t.status === 'APPROVED' &&
        t.selectedNumbers.includes(winningNumber),
    );

    const updated = await this.updateLottery(lottery.id, {
      status: 'DRAWN',
      winningNumber,
      winnerTelegramId: winningTicket?.telegramId,
      winnerName: winningTicket?.fullName || 'Verified Ticket Holder',
    });

    return { ok: true, lottery: updated || lottery };
  }

  async listTickets(filter?: {
    telegramId?: string;
    phoneNumber?: string;
  }): Promise<TicketRecord[]> {
    if (this.usingMongo) {
      const q: Record<string, unknown> = {};
      if (filter?.telegramId) q.telegramId = String(filter.telegramId);
      if (filter?.phoneNumber) {
        const digits = String(filter.phoneNumber).replace(/\D/g, '');
        if (digits) {
          const tail = digits.slice(-9);
          q.phoneNumber = { $regex: `${tail}$` };
        }
      }
      const docs = await MongoTicket.find(q).sort({ createdAt: -1 }).lean();
      return docs.map((d) => ({
        orderId: d.orderId,
        lotteryId: d.lotteryId,
        lotteryTitle: d.lotteryTitle,
        telegramId: d.telegramId,
        fullName: d.fullName,
        phoneNumber: d.phoneNumber,
        selectedNumbers: d.selectedNumbers,
        isQuickPick: Boolean(d.isQuickPick),
        ticketCount: d.ticketCount,
        totalPrice: d.totalPrice,
        senderAccount: d.senderAccount,
        receiptUrl: d.receiptUrl || null,
        status: d.status,
        reviewNote: d.reviewNote,
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        reviewedAt: d.reviewedAt,
      }));
    }

    let list = [...this.data.tickets];
    if (filter?.telegramId) {
      list = list.filter((t) => t.telegramId === String(filter.telegramId));
    }
    if (filter?.phoneNumber) {
      const targetDigits = String(filter.phoneNumber).replace(/\D/g, '');
      list = list.filter((t) => {
        const ticketDigits = String(t.phoneNumber || '').replace(/\D/g, '');
        return ticketDigits === targetDigits || ticketDigits.endsWith(targetDigits);
      });
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createTicketOrder(input: {
    lotteryId: string;
    telegramId: string;
    fullName: string;
    phoneNumber: string;
    selectedNumbers: number[];
    isQuickPick: boolean;
    senderAccount: string;
    receiptUrl: string | null;
  }): Promise<{ ok: boolean; message?: string; ticket?: TicketRecord }> {
    const lottery = await this.getLottery(input.lotteryId);
    if (!lottery) return { ok: false, message: 'Lottery not found.' };
    if (lottery.status !== 'ACTIVE') {
      return { ok: false, message: 'This lottery is no longer accepting ticket orders.' };
    }

    const uniqueNums = Array.from(new Set(input.selectedNumbers));
    if (uniqueNums.length === 0) {
      return { ok: false, message: 'At least one valid ticket number must be selected.' };
    }
    const outOfRange = uniqueNums.filter((n) => !Number.isInteger(n) || n < 1 || n > lottery.totalNumbers);
    if (outOfRange.length > 0) {
      return {
        ok: false,
        message: `Numbers out of valid range (1-${lottery.totalNumbers}): ${outOfRange.join(', ')}`,
      };
    }

    const takenSet = new Set(lottery.takenNumbers);
    const pendingSet = new Set(lottery.pendingNumbers || []);
    const conflicts = uniqueNums.filter((n) => takenSet.has(n) || pendingSet.has(n));
    if (conflicts.length > 0) {
      return {
        ok: false,
        message: `Numbers already sold or pending review: ${conflicts.map((n) => `#${n}`).join(', ')}`,
      };
    }

    const orderId = `swCX${crypto.randomBytes(3).toString('hex').toUpperCase()}JT`;
    const ticket: TicketRecord = {
      orderId,
      lotteryId: lottery.id,
      lotteryTitle: lottery.title,
      telegramId: String(input.telegramId),
      fullName: input.fullName,
      phoneNumber: input.phoneNumber,
      selectedNumbers: uniqueNums.sort((a, b) => a - b),
      isQuickPick: input.isQuickPick,
      ticketCount: uniqueNums.length,
      totalPrice: uniqueNums.length * lottery.ticketPrice,
      senderAccount: input.senderAccount,
      receiptUrl: input.receiptUrl,
      status: 'PENDING REVIEW',
      createdAt: new Date().toISOString(),
    };

    if (this.usingMongo) {
      await MongoTicket.create(ticket);
      return { ok: true, ticket };
    }

    this.data.tickets.unshift(ticket);
    this.saveLocal(this.data);
    return { ok: true, ticket };
  }

  async approveTicket(
    orderId: string,
    reviewNote?: string,
  ): Promise<{
    ok: boolean;
    message?: string;
    conflicts?: number[];
    ticket?: TicketRecord;
  }> {
    if (this.usingMongo) {
      const ticket = await MongoTicket.findOne({ orderId: String(orderId) });
      if (!ticket) return { ok: false, message: 'Ticket order not found.' };
      if (ticket.status === 'APPROVED') {
        return { ok: false, message: 'This order was already approved.' };
      }
      if (ticket.status === 'REJECTED') {
        return { ok: false, message: 'This order was already rejected.' };
      }
      const lottery = await MongoLottery.findOne({ id: ticket.lotteryId });
      if (!lottery) return { ok: false, message: 'Associated lottery not found.' };

      const takenSet = new Set<number>(lottery.takenNumbers || []);
      const conflicts = (ticket.selectedNumbers as number[]).filter((n) => takenSet.has(n));
      if (conflicts.length > 0) {
        return {
          ok: false,
          conflicts,
          message: `Conflict: numbers ${conflicts.map((n) => `#${n}`).join(', ')} were already approved for another order.`,
        };
      }

      const atomicLottery = await MongoLottery.findOneAndUpdate(
        { id: lottery.id, takenNumbers: { $nin: ticket.selectedNumbers } },
        {
          $push: { takenNumbers: { $each: ticket.selectedNumbers } },
          $inc: { soldTickets: ticket.selectedNumbers.length },
        },
        { returnDocument: 'after' },
      );
      if (!atomicLottery) {
        return {
          ok: false,
          message: 'Concurrent conflict detected while locking numbers. Please refresh.',
        };
      }

      ticket.status = 'APPROVED';
      ticket.reviewedAt = new Date().toISOString();
      if (reviewNote) ticket.reviewNote = reviewNote;
      await ticket.save();
      return { ok: true, ticket: ticket.toObject() as TicketRecord };
    }

    const ticket = this.data.tickets.find((t) => t.orderId === String(orderId));
    if (!ticket) return { ok: false, message: 'Ticket order not found.' };
    if (ticket.status === 'APPROVED') {
      return { ok: false, message: 'This order was already approved.' };
    }
    if (ticket.status === 'REJECTED') {
      return { ok: false, message: 'This order was already rejected.' };
    }

    const lottery = this.data.lotteries.find((l) => l.id === ticket.lotteryId);
    if (!lottery) return { ok: false, message: 'Associated lottery not found.' };

    const takenSet = new Set(lottery.takenNumbers);
    const conflicts = ticket.selectedNumbers.filter((n) => takenSet.has(n));
    if (conflicts.length > 0) {
      return {
        ok: false,
        conflicts,
        message: `Conflict: numbers ${conflicts.map((n) => `#${n}`).join(', ')} are already locked by another approved ticket.`,
      };
    }

    lottery.takenNumbers = Array.from(
      new Set([...lottery.takenNumbers, ...ticket.selectedNumbers]),
    ).sort((a, b) => a - b);
    lottery.soldTickets = lottery.takenNumbers.length;

    ticket.status = 'APPROVED';
    ticket.reviewedAt = new Date().toISOString();
    if (reviewNote) ticket.reviewNote = reviewNote;
    this.saveLocal(this.data);
    return { ok: true, ticket };
  }

  async rejectTicket(
    orderId: string,
    reviewNote?: string,
  ): Promise<{ ok: boolean; message?: string; ticket?: TicketRecord }> {
    if (this.usingMongo) {
      const existing = await MongoTicket.findOne({ orderId: String(orderId) });
      if (!existing) return { ok: false, message: 'Ticket order not found.' };
      if (existing.status === 'APPROVED') {
        return { ok: false, message: 'This order was already approved and cannot be rejected.' };
      }
      if (existing.status === 'REJECTED') {
        return { ok: false, message: 'This order was already rejected.' };
      }
      const ticket = await MongoTicket.findOneAndUpdate(
        { orderId: String(orderId), status: 'PENDING REVIEW' },
        {
          $set: {
            status: 'REJECTED',
            reviewedAt: new Date().toISOString(),
            ...(reviewNote ? { reviewNote } : {}),
          },
        },
        { returnDocument: 'after' },
      ).lean();
      if (!ticket) return { ok: false, message: 'Ticket order could not be rejected.' };
      return { ok: true, ticket: ticket as unknown as TicketRecord };
    }

    const ticket = this.data.tickets.find((t) => t.orderId === String(orderId));
    if (!ticket) return { ok: false, message: 'Ticket order not found.' };
    if (ticket.status === 'APPROVED') {
      return { ok: false, message: 'This order was already approved and cannot be rejected.' };
    }
    if (ticket.status === 'REJECTED') {
      return { ok: false, message: 'This order was already rejected.' };
    }
    ticket.status = 'REJECTED';
    ticket.reviewedAt = new Date().toISOString();
    if (reviewNote) ticket.reviewNote = reviewNote;
    this.saveLocal(this.data);
    return { ok: true, ticket };
  }

  async listBroadcasts(): Promise<BroadcastLog[]> {
    if (this.usingMongo) {
      const docs = await MongoBroadcast.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => ({
        id: d.id,
        message: d.message,
        languageFilter: (d.languageFilter as 'all' | LanguageCode) || 'all',
        imageUrl: d.imageUrl || null,
        totalTargets: Number(d.totalTargets || 0),
        delivered: Number(d.delivered || 0),
        failed: Number(d.failed || 0),
        blocked: Number(d.blocked || 0),
        sentBy: d.sentBy || 'Admin',
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      }));
    }
    return [...this.data.broadcasts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async addBroadcast(entry: Omit<BroadcastLog, 'id' | 'createdAt'>): Promise<BroadcastLog> {
    const log: BroadcastLog = {
      ...entry,
      id: `bc-${crypto.randomBytes(4).toString('hex')}`,
      createdAt: new Date().toISOString(),
    };
    if (this.usingMongo) {
      await MongoBroadcast.create(log);
      return log;
    }
    this.data.broadcasts.unshift(log);
    this.saveLocal(this.data);
    return log;
  }

  async updateBroadcast(
    id: string,
    patch: Partial<Pick<BroadcastLog, 'delivered' | 'failed' | 'blocked' | 'totalTargets'>>,
  ): Promise<void> {
    if (this.usingMongo) {
      await MongoBroadcast.updateOne({ id }, { $set: patch });
      return;
    }
    const existing = this.data.broadcasts.find((b) => b.id === id);
    if (!existing) return;
    Object.assign(existing, patch);
    this.saveLocal(this.data);
  }

  async markUsersBlocked(telegramIds: string[]): Promise<void> {
    const uniqueIds = Array.from(
      new Set(telegramIds.map((id) => String(id).trim()).filter(Boolean)),
    );
    if (uniqueIds.length === 0) return;

    if (this.usingMongo) {
      await MongoUser.updateMany(
        { telegramId: { $in: uniqueIds } },
        { $set: { isBlocked: true } },
      );
      return;
    }

    const idSet = new Set(uniqueIds);
    let changed = false;
    const now = new Date().toISOString();
    for (const u of this.data.users) {
      if (idSet.has(u.telegramId) && !u.isBlocked) {
        u.isBlocked = true;
        u.updatedAt = now;
        changed = true;
      }
    }
    if (changed) {
      this.saveLocal(this.data);
    }
  }

  async listPaymentAccounts(): Promise<PaymentAccount[]> {
    if (this.usingMongo) {
      const doc = await MongoAdminConfig.findOne({ key: 'payment_accounts_json' }).lean();
      if (doc && typeof doc.value === 'string') {
        try {
          const parsed = JSON.parse(doc.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed as PaymentAccount[];
          }
        } catch {
          // Fall through to defaults
        }
      }
      return DEFAULT_PAYMENT_ACCOUNTS.map((a) => ({ ...a }));
    }
    if (Array.isArray(this.data.paymentAccounts) && this.data.paymentAccounts.length > 0) {
      return this.data.paymentAccounts;
    }
    return DEFAULT_PAYMENT_ACCOUNTS.map((a) => ({ ...a }));
  }

  async savePaymentAccounts(accounts: PaymentAccount[]): Promise<PaymentAccount[]> {
    const clean = accounts.map((a, idx) => ({
      id: a.id?.trim() || `acct-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`,
      bank: a.bank.trim(),
      holder: a.holder.trim(),
      acct: a.acct.trim(),
      enabled: a.enabled !== false,
    }));

    if (this.usingMongo) {
      await MongoAdminConfig.findOneAndUpdate(
        { key: 'payment_accounts_json' },
        { $set: { key: 'payment_accounts_json', value: JSON.stringify(clean) } },
        { upsert: true, returnDocument: 'after' },
      );
      return clean;
    }

    this.data.paymentAccounts = clean;
    this.saveLocal(this.data);
    return clean;
  }
}

export const store = new StoreManager();
