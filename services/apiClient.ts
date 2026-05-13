import { BuddyMessage, BuddyProfile, TastingNote, UserProfile } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 15000);
const TOKEN_KEY = 'polyu_wine_token';

type AuthResponse = {
  token: string;
  user: UserProfile;
};

const request = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  if (import.meta.env.PROD && !API_BASE_URL) {
    throw new Error('Production API URL is not configured. Set VITE_API_BASE_URL before building this app.');
  }
  const token = localStorage.getItem(TOKEN_KEY);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('The server took too long to respond. Please try again.');
    }
    throw new Error('Could not reach the PolyWine server. Please check your connection and try again.');
  } finally {
    window.clearTimeout(timeout);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
};

export const authApi = {
  tokenKey: TOKEN_KEY,
  async login(email: string, password: string) {
    const data = await request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem(TOKEN_KEY, data.token);
    return data.user;
  },
  async register(profile: Partial<UserProfile> & { email: string; password: string; legalDrinkingAgeAccepted: boolean }) {
    const data = await request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(profile)
    });
    localStorage.setItem(TOKEN_KEY, data.token);
    return data.user;
  },
  async me() {
    const data = await request<{ user: UserProfile }>('/api/me');
    return data.user;
  },
  async updateProfile(profile: Partial<UserProfile>) {
    const data = await request<{ user: UserProfile }>('/api/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(profile)
    });
    return data.user;
  },
  async deleteAccount() {
    await request<{ ok: true }>('/api/me', {
      method: 'DELETE'
    });
    localStorage.removeItem(TOKEN_KEY);
  },
  logout() {
    localStorage.removeItem(TOKEN_KEY);
  }
};

export const communityApi = {
  async buddies() {
    const data = await request<{ users: BuddyProfile[] }>('/api/buddies');
    return data.users;
  },
  async feed() {
    const data = await request<{ items: TastingNote[] }>('/api/feed');
    return data.items;
  },
  async connect(buddyId: string) {
    const data = await request<{ status: BuddyProfile['connectionStatus'] }>(`/api/buddies/${buddyId}/connect`, {
      method: 'POST'
    });
    return data.status;
  },
  async messages(buddyId: string) {
    const data = await request<{ messages: BuddyMessage[] }>(`/api/buddies/${buddyId}/messages`);
    return data.messages;
  },
  async sendMessage(buddyId: string, body: string) {
    const data = await request<{ message: BuddyMessage }>(`/api/buddies/${buddyId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body })
    });
    return data.message;
  },
  async blockUser(blockedUserId: string) {
    const data = await request<{ block: { blockedUserId: string } }>('/api/blocks', {
      method: 'POST',
      body: JSON.stringify({ blockedUserId })
    });
    return data.block;
  },
  async unblockUser(blockedUserId: string) {
    await request<{ ok: true }>(`/api/blocks/${encodeURIComponent(blockedUserId)}`, {
      method: 'DELETE'
    });
  }
};

export const tastingApi = {
  async list() {
    const data = await request<{ notes: TastingNote[] }>('/api/tasting-notes');
    return data.notes;
  },
  async create(note: Omit<TastingNote, 'id' | 'timestamp'>) {
    const data = await request<{ note: TastingNote }>('/api/tasting-notes', {
      method: 'POST',
      body: JSON.stringify(note)
    });
    return data.note;
  }
};

export type ReportReason =
  | 'spam'
  | 'harassment'
  | 'hate_abuse'
  | 'sexual_inappropriate'
  | 'underage_alcohol'
  | 'other';

export const safetyApi = {
  async report(targetType: 'user' | 'tasting_note' | 'message', targetId: string, reason: ReportReason, details = '') {
    const data = await request<{ report: { id: string; status: string } }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify({ targetType, targetId, reason, details })
    });
    return data.report;
  }
};
