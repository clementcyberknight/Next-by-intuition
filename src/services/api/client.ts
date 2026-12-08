import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { signAuthMessage } from '@/services/wallet/walletService';

export const API_BASE_URL =
  (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getAuthToken(): string | null {
  return kv.getString(StorageKeys.authToken) ?? null;
}

export function clearAuthToken(): void {
  kv.remove(StorageKeys.authToken);
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string | null;
    timeoutMs?: number;
  } = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 12_000);
  const token = options.token === undefined ? getAuthToken() : options.token;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};

    if (!response.ok) {
      const errObj =
        typeof data.error === 'object' && data.error !== null
          ? (data.error as { code?: string; message?: string })
          : undefined;
      throw new ApiError(
        response.status,
        errObj?.code ?? 'request_failed',
        errObj?.message ?? `Request failed (${response.status})`,
      );
    }

    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Signs in with the user's on-device Solana wallet via SIWS challenge/verify.
 * Private key never leaves Expo SecureStore.
 */
export async function signInWithSolanaWallet(walletAddress: string): Promise<string> {
  const challenge = await apiRequest<{ nonce: string; message: string }>(
    '/auth/challenge',
    {
      method: 'POST',
      body: { walletAddress },
      token: null,
    },
  );

  const signature = await signAuthMessage(challenge.message);

  const session = await apiRequest<{ token: string }>('/auth/verify', {
    method: 'POST',
    body: {
      walletAddress,
      nonce: challenge.nonce,
      signature,
      encoding: 'base58',
    },
    token: null,
  });

  kv.set(StorageKeys.authToken, session.token);
  return session.token;
}
