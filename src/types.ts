export type LanguageCode = 'or' | 'am' | 'en';

export type TicketStatus = 'PENDING REVIEW' | 'APPROVED' | 'REJECTED';

export type LotteryStatus = 'ACTIVE' | 'CLOSED' | 'DRAWN';

export interface UserRecord {
  telegramId: string;
  firstName: string;
  fullName?: string;
  username?: string;
  phoneNumber?: string;
  language: LanguageCode;
  isRegistered: boolean;
  isBlocked: boolean;
  referredBy?: string;
  referralCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LotteryRecord {
  id: string;
  title: string;
  carModel: string;
  ticketPrice: number;
  totalNumbers: number;
  soldTickets: number;
  takenNumbers: number[];
  pendingNumbers?: number[];
  durationDays: number;
  endDate: string;
  status: LotteryStatus;
  winningNumber?: number;
  winnerTelegramId?: string;
  winnerName?: string;
  imageUrl: string;
  featured?: boolean;
  rating?: number;
  category?: 'popular' | 'new';
  createdAt: string;
}

export interface TicketRecord {
  orderId: string;
  lotteryId: string;
  lotteryTitle: string;
  telegramId: string;
  fullName: string;
  phoneNumber: string;
  selectedNumbers: number[];
  isQuickPick: boolean;
  ticketCount: number;
  totalPrice: number;
  senderAccount: string;
  receiptUrl: string | null;
  status: TicketStatus;
  reviewNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface BroadcastLog {
  id: string;
  message: string;
  languageFilter: 'all' | LanguageCode;
  imageUrl?: string | null;
  totalTargets: number;
  delivered: number;
  failed: number;
  blocked: number;
  sentBy: string;
  createdAt: string;
}

export interface BotConfigStatus {
  tokenConfigured: boolean;
  liveConnected: boolean;
  botUsername: string;
  adminIdConfigured: boolean;
  miniAppUrl: string;
}

export interface PaymentAccount {
  id: string;
  bank: string;
  holder: string;
  acct: string;
  enabled: boolean;
}

export interface OverviewResponse {
  success: boolean;
  bot: BotConfigStatus;
  storage: 'mongodb' | 'local';
  users: UserRecord[];
  lotteries: LotteryRecord[];
  tickets: TicketRecord[];
  broadcasts: BroadcastLog[];
  paymentAccounts: PaymentAccount[];
}

export interface InlineButton {
  text: string;
  callbackData?: string;
  url?: string;
  webAppUrl?: string;
}

export interface SimulatorBotMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  stickerUrl?: string;
  parseMode?: 'Markdown';
  inlineKeyboard?: InlineButton[][];
  replyKeyboard?: { text: string; requestContact?: boolean }[][];
  removeReplyKeyboard?: boolean;
  timestamp: string;
}
