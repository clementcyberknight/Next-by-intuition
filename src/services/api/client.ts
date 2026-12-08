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

function isFetchCanceledError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === 'AbortError') return true;
  const code = (err as { code?: string }).code;
  return code === 'ERR_FETCH_CANCELED' || err.message.includes('Fetch request has been canceled');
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
  const method = options.method ?? 'GET';
  const maxAttempts = method === 'GET' ? 2 : 1;
  const timeoutMs = options.timeoutMs ?? 25_000;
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

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method,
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
    } catch (err: unknown) {
      if (isFetchCanceledError(err)) {
        if (attempt < maxAttempts) {
          continue;
        }
        throw new ApiError(408, 'timeout', 'Request timed out. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new ApiError(408, 'timeout', 'Request timed out. Please try again.');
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
