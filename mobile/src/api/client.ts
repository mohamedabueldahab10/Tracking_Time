import { File, UploadType } from 'expo-file-system';
import { NetworkError, toApiError } from './errors';
import type { ApiSession, Page, Shift, TimeEntry, Today, User, WorkDay } from './types';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
if (!BASE_URL) throw new Error('Set EXPO_PUBLIC_API_URL in .env. See .env.example');

// Long enough for a free server that has to wake up first.
const TIMEOUT_MS = 70_000;

type Options = { token?: string; method?: 'GET' | 'POST' | 'PATCH'; body?: unknown };

async function request<T>(path: string, { token, method = 'GET', body }: Options = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let status: number;
  let text: string;
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    status = response.status;
    text = await response.text();
  } catch {
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
  }
  if (status < 200 || status >= 300) throw toApiError(status, text);
  return JSON.parse(text) as T;
}

export const login = (email: string, password: string) =>
  request<ApiSession>('/auth/login', { method: 'POST', body: { email, password } });

export const register = (name: string, email: string, password: string) =>
  request<{ needs_confirmation: boolean; session: ApiSession | null }>('/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });

export const forgotPassword = (email: string) =>
  request<{ message: string }>('/auth/forgot-password', { method: 'POST', body: { email } });

export const getMe = (token: string) => request<User>('/auth/me', { token });

export const getToday = (token: string) => request<Today>('/time-entries/today', { token });

export const clockIn = (token: string) =>
  request<TimeEntry>('/time-entries/clock-in', { token, method: 'POST' });

export const clockOut = (token: string) =>
  request<TimeEntry>('/time-entries/clock-out', { token, method: 'POST' });

export const startBreak = (token: string, entryId: string) =>
  request<TimeEntry>(`/time-entries/${entryId}/breaks`, { token, method: 'POST' });

export const endBreak = (token: string, breakId: string) =>
  request<TimeEntry>(`/breaks/${breakId}/end`, { token, method: 'PATCH' });

export const getMyShifts = (token: string) => request<Shift[]>('/shifts/my', { token });

export const getMyEntries = (token: string, from: string, to: string) =>
  request<Page<TimeEntry>>(`/time-entries/my?from=${from}&to=${to}&limit=100`, { token });

export const getMyDays = (token: string, from: string, to: string) =>
  request<WorkDay[]>(`/time-entries/my/days?from=${from}&to=${to}`, { token });

export async function uploadAvatar(token: string, uri: string): Promise<{ avatar_url: string }> {
  const result = await new File(uri)
    .upload(`${BASE_URL}/employees/me/avatar`, {
      httpMethod: 'POST',
      uploadType: UploadType.MULTIPART,
      fieldName: 'image',
      mimeType: 'image/jpeg',
      headers: { Authorization: `Bearer ${token}` },
    })
    .catch(() => {
      throw new NetworkError();
    });
  if (result.status < 200 || result.status >= 300) throw toApiError(result.status, result.body);
  return JSON.parse(result.body) as { avatar_url: string };
}
