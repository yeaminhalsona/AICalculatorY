export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'MASTER_ADMIN';
  emailVerified: boolean;
  plan: 'free' | 'pro' | 'pro_plus';
  planName: string;
  historyLimit: number;
  planExpiresAt: number | null;
  suspended: boolean;
  createdAt: number;
}

export interface PlanInfo {
  id: 'free' | 'pro' | 'pro_plus';
  name: string;
  priceInr: number;
  historyLimit: number;
  durationDays: number | null;
  paidEnabled: boolean;
  features: string[];
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userEmail: string;
  planId: 'pro' | 'pro_plus';
  planName: string;
  amount: number;
  utr: string;
  paymentDate: string;
  status: 'pending' | 'approved' | 'rejected' | 'resubmit_requested';
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: number | null;
  createdAt: number;
}

const TOKEN_KEY = 'ai_calc_y_session_token';

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data;
}
