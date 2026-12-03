import type {
  LanguageCode,
  LotteryRecord,
  OverviewResponse,
  PaymentAccount,
  SimulatorBotMessage,
  TicketRecord,
} from './types';

export interface AuthStatus {
  configured: boolean;
  needsClaim: boolean;
  source: 'env' | 'claimed' | 'none';
}

async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 3 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fetch(input, init);
    } catch (err) {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 700 * attempt));
        continue;
      }
      const msg = (err as Error)?.message || '';
      if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
        throw new Error('Could not reach the server. Please wait a second and try again.');
      }
      throw err;
    }
  }
  throw new Error('Could not reach the server. Please try again.');
}

async function parseJson<T>(res: Response): Promise<T & { success: boolean; message?: string }> {
  const data = await res.json().catch(() => ({ success: false, message: 'Invalid server response' }));
  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  const res = await apiFetch('/api/auth/status');
  return parseJson<AuthStatus>(res);
}

export async function fetchMiniAppRole(params: {
  telegramId?: string;
  initData?: string;
}): Promise<{ isAdmin: boolean }> {
  const qs = new URLSearchParams();
  if (params.telegramId) qs.set('telegramId', params.telegramId);
  const res = await apiFetch(`/api/auth/miniapp-role?${qs.toString()}`, {
    headers: params.initData ? { 'X-Telegram-Init-Data': params.initData } : undefined,
  });
  return parseJson<{ isAdmin: boolean }>(res);
}

export async function fetchPublicLotteries(): Promise<{ lotteries: LotteryRecord[] }> {
  const res = await apiFetch('/api/lotteries');
  return parseJson<{ lotteries: LotteryRecord[] }>(res);
}

export async function fetchPublicPaymentAccounts(): Promise<{ accounts: PaymentAccount[] }> {
  const res = await apiFetch('/api/payment-accounts');
  return parseJson<{ accounts: PaymentAccount[] }>(res);
}

export async function saveAdminPaymentAccounts(
  token: string,
  accounts: PaymentAccount[],
): Promise<{ accounts: PaymentAccount[] }> {
  const res = await apiFetch('/api/admin/payment-accounts', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ accounts }),
  });
  return parseJson<{ accounts: PaymentAccount[] }>(res);
}

export async function fetchUserProfile(telegramId: string): Promise<{ user: OverviewResponse['users'][number] }> {
  const res = await apiFetch(`/api/users/${encodeURIComponent(telegramId)}`);
  return parseJson<{ user: OverviewResponse['users'][number] }>(res);
}

export async function updateUserProfile(
  telegramId: string,
  payload: {
    phoneNumber?: string;
    fullName?: string;
    firstName?: string;
    username?: string;
    language?: LanguageCode;
  },
  initData?: string,
): Promise<{ user: OverviewResponse['users'][number] }> {
  const res = await apiFetch(`/api/users/${encodeURIComponent(telegramId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(initData ? { 'X-Telegram-Init-Data': initData } : {}),
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ user: OverviewResponse['users'][number] }>(res);
}

export async function fetchUserTickets(params: {
  telegramId?: string;
  initData?: string;
}): Promise<{ tickets: TicketRecord[] }> {
  const qs = new URLSearchParams();
  if (params.telegramId) qs.set('telegramId', params.telegramId);
  const res = await apiFetch(`/api/tickets/user-tickets?${qs.toString()}`, {
    headers: params.initData ? { 'X-Telegram-Init-Data': params.initData } : undefined,
  });
  return parseJson<{ tickets: TicketRecord[] }>(res);
}

export async function fetchMiniAppAdminTickets(params: {
  telegramId?: string;
  initData?: string;
  adminToken?: string | null;
}): Promise<{ tickets: TicketRecord[] }> {
  const qs = new URLSearchParams();
  if (params.telegramId) qs.set('telegramId', params.telegramId);
  const headers: Record<string, string> = {};
  if (params.initData) headers['X-Telegram-Init-Data'] = params.initData;
  if (params.adminToken) headers.Authorization = `Bearer ${params.adminToken}`;
  const res = await apiFetch(`/api/miniapp/admin-tickets?${qs.toString()}`, {
    headers: Object.keys(headers).length > 0 ? headers : undefined,
  });
  return parseJson<{ tickets: TicketRecord[] }>(res);
}

export async function claimPasscode(passcode: string): Promise<{ token: string }> {
  const res = await apiFetch('/api/auth/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJson<{ token: string }>(res);
}

export async function loginPasscode(passcode: string): Promise<{ token: string }> {
  const res = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJson<{ token: string }>(res);
}

export async function fetchOverview(token: string): Promise<OverviewResponse> {
  const res = await apiFetch('/api/admin/overview', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<OverviewResponse>(res);
}

export async function approveTicketOrder(
  token: string,
  orderId: string,
  reviewNote?: string,
): Promise<{ ticket: TicketRecord; notified: boolean }> {
  const res = await apiFetch(`/api/admin/tickets/${encodeURIComponent(orderId)}/approve`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ reviewNote }),
  });
  return parseJson<{ ticket: TicketRecord; notified: boolean }>(res);
}

export async function rejectTicketOrder(
  token: string,
  orderId: string,
  reviewNote?: string,
): Promise<{ ticket: TicketRecord; notified: boolean }> {
  const res = await apiFetch(`/api/admin/tickets/${encodeURIComponent(orderId)}/reject`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ reviewNote }),
  });
  return parseJson<{ ticket: TicketRecord; notified: boolean }>(res);
}

export async function createTicketOrder(formData: FormData): Promise<{ ticket: TicketRecord }> {
  const res = await apiFetch('/api/tickets/order', {
    method: 'POST',
    body: formData,
  });
  return parseJson<{ ticket: TicketRecord }>(res);
}

export async function fetchReceiptBlobUrl(token: string, receiptUrl: string): Promise<string> {
  const res = await apiFetch(receiptUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Could not load receipt image.');
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function createLottery(
  token: string,
  payload:
    | FormData
    | {
        title: string;
        carModel: string;
        ticketPrice: number;
        totalNumbers: number;
        durationDays: number;
        imageUrl?: string;
        featured?: boolean;
        category?: 'popular' | 'new';
      },
): Promise<{ lottery: LotteryRecord }> {
  const isFormData = payload instanceof FormData;
  const res = await apiFetch('/api/lotteries', {
    method: 'POST',
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
    },
    body: isFormData ? payload : JSON.stringify(payload),
  });
  return parseJson<{ lottery: LotteryRecord }>(res);
}

export async function updateLottery(
  token: string,
  id: string,
  payload:
    | FormData
    | Partial<{
        title: string;
        carModel: string;
        ticketPrice: number;
        totalNumbers: number;
        durationDays: number;
        imageUrl: string;
        featured: boolean;
        category: 'popular' | 'new';
        status: 'ACTIVE' | 'CLOSED';
      }>,
): Promise<{ lottery: LotteryRecord }> {
  const isFormData = payload instanceof FormData;
  const res = await apiFetch(`/api/lotteries/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
    },
    body: isFormData ? payload : JSON.stringify(payload),
  });
  return parseJson<{ lottery: LotteryRecord }>(res);
}

export async function drawLotteryWinner(
  token: string,
  id: string,
): Promise<{ lottery: LotteryRecord }> {
  const res = await apiFetch(`/api/lotteries/${encodeURIComponent(id)}/draw`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<{ lottery: LotteryRecord }>(res);
}

export async function deleteLottery(token: string, id: string): Promise<void> {
  const res = await apiFetch(`/api/lotteries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function sendBroadcast(
  token: string,
  payload: FormData | { message: string; languageFilter: 'all' | LanguageCode },
) {
  const isFormData = payload instanceof FormData;
  const res = await apiFetch('/api/admin/broadcast', {
    method: 'POST',
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
    },
    body: isFormData ? payload : JSON.stringify(payload),
  });
  return parseJson<{ log: OverviewResponse['broadcasts'][number] }>(res);
}

export async function dispatchSimulator(
  token: string,
  payload: {
    action: 'text' | 'callback' | 'contact';
    telegramId: string;
    firstName: string;
    username?: string;
    asAdmin?: boolean;
    text?: string;
    callbackData?: string;
    phoneNumber?: string;
  },
): Promise<{ messages: SimulatorBotMessage[]; toast?: string }> {
  const res = await apiFetch('/api/simulator/dispatch', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<{ messages: SimulatorBotMessage[]; toast?: string }>(res);
}
