import type { WalletToken } from '@/features/wallet/data/tokens';

export const TOKEN_INFO_API_URL = (
  process.env.EXPO_PUBLIC_TOKEN_INFO_API_URL ?? 'http://localhost:3001'
).replace(/\/+$/, '');

export class TokenInfoApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'TokenInfoApiError';
  }
}

async function tokenInfoRequest<T>(path: string, timeoutMs = 12_000): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${TOKEN_INFO_API_URL}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    const text = await response.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};

    if (!response.ok) {
      const msg =
        typeof data.message === 'string'
          ? data.message
          : typeof data.error === 'string'
            ? data.error
            : `Token Info API error (${response.status})`;
      throw new TokenInfoApiError(response.status, msg);
    }

    return data as T;
  } catch (err: unknown) {
    if (err instanceof TokenInfoApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new TokenInfoApiError(408, 'Token Info API request timed out');
    }
    throw new TokenInfoApiError(
      0,
      err instanceof Error ? err.message : 'Unable to reach Token Info API',
    );
  } finally {
    clearTimeout(timeout);
  }
}

function resolveGlyph(symbol: string): WalletToken['glyph'] {
  const lower = symbol.toLowerCase();
  if (lower === 'sol') return 'sol';
  if (lower === 'usdc') return 'usdc';
  if (lower === 'jup') return 'jup';
  if (lower === 'bonk') return 'bonk';
  return 'sol';
}

function resolveColor(symbol: string): string {
  const lower = symbol.toLowerCase();
  if (lower === 'sol') return '#0052FF';
  if (lower === 'usdc') return '#2775CA';
  if (lower === 'jup') return '#3DE59B';
  if (lower === 'bonk') return '#FFB547';
  return '#8B9CFF';
}

type RawMobulaPosition = {
  asset?: {
    id?: string;
    symbol?: string;
    name?: string;
    address?: string;
    contract?: string;
    market_cap?: number;
    marketCap?: number;
    price_change_24h?: number;
    priceChange24h?: number;
  };
  token?: {
    symbol?: string;
    name?: string;
    address?: string;
    marketCap?: number;
    priceChange24h?: number;
  };
  address?: string;
  symbol?: string;
  name?: string;
  balance?: number;
  amount?: number;
  price?: number;
  priceUSD?: number;
  estimated_balance?: number;
  valueUSD?: number;
  change_24h?: number;
  market_cap?: number;
};

/**
 * Fetches full Solana wallet token holdings via token-info-api:
 * GET /api/wallet/positions?wallet=...&chains=solana:solana&includeAllBalances=true
 */
export async function fetchWalletTokens(walletAddress: string): Promise<WalletToken[]> {
  const params = new URLSearchParams({
    wallet: walletAddress,
    chains: 'solana:solana',
    includeAllBalances: 'true',
  });
  const payload = await tokenInfoRequest<{
    data?: RawMobulaPosition[] | { assets?: RawMobulaPosition[]; positions?: RawMobulaPosition[] };
    positions?: RawMobulaPosition[];
  }>(`/api/wallet/positions?${params.toString()}`);

  let list: RawMobulaPosition[] = [];
  if (Array.isArray(payload.data)) {
    list = payload.data;
  } else if (payload.data && Array.isArray(payload.data.positions)) {
    list = payload.data.positions;
  } else if (payload.data && Array.isArray(payload.data.assets)) {
    list = payload.data.assets;
  } else if (Array.isArray(payload.positions)) {
    list = payload.positions;
  }

  return list
    .map((item, idx): WalletToken => {
      const meta = item.asset ?? item.token ?? {};
      const symbol = String(meta.symbol ?? item.symbol ?? 'TOKEN').toUpperCase();
      const name = String(meta.name ?? item.name ?? symbol);
      const amount = Number(item.balance ?? item.amount ?? 0);
      const price = Number(item.price ?? item.priceUSD ?? 0);
      const value = Number(item.estimated_balance ?? item.valueUSD ?? amount * price);
      const change = Number(
        ('price_change_24h' in meta ? meta.price_change_24h : undefined) ??
          meta.priceChange24h ??
          item.change_24h ??
          0,
      );
      const marketCap = Number(
        ('market_cap' in meta ? meta.market_cap : undefined) ??
          meta.marketCap ??
          item.market_cap ??
          0,
      );
      const id = String(
        meta.address ?? ('contract' in meta ? meta.contract : undefined) ?? item.address ?? `${symbol}-${idx}`,
      );

      return {
        id,
        symbol,
        name,
        amount: Number.isFinite(amount) ? amount : 0,
        price: Number.isFinite(price) ? price : 0,
        value: Number.isFinite(value) ? value : 0,
        change: Number.isFinite(change) ? change : 0,
        color: resolveColor(symbol),
        marketCap: Number.isFinite(marketCap) ? marketCap : 0,
        timeframe: '24H',
        glyph: resolveGlyph(symbol),
      };
    })
    .filter((t) => t.amount > 0 || t.value > 0);
}

/**
 * Fetches native SOL balance via token-info-api:
 * GET /api/helius/balance/:address
 */
export async function fetchHeliusSolBalance(walletAddress: string): Promise<number> {
  const payload = await tokenInfoRequest<{
    balance?: number;
    sol?: number;
    lamports?: number;
    result?: { value?: number };
  }>(`/api/helius/balance/${encodeURIComponent(walletAddress)}`);

  if (typeof payload.sol === 'number') return payload.sol;
  if (typeof payload.balance === 'number') {
    return payload.balance > 1_000_000 ? payload.balance / 1_000_000_000 : payload.balance;
  }
  if (typeof payload.lamports === 'number') return payload.lamports / 1_000_000_000;
  if (typeof payload.result?.value === 'number') return payload.result.value / 1_000_000_000;
  return 0;
}

/**
 * Fetches Jupiter spot prices via token-info-api:
 * GET /api/price?ids=...
 */
export async function fetchTokenSpotPrices(
  mints: string[],
): Promise<Record<string, { usdPrice: number; priceChange24h?: number }>> {
  if (mints.length === 0) return {};
  const ids = mints.slice(0, 50).join(',');
  return tokenInfoRequest<Record<string, { usdPrice: number; priceChange24h?: number }>>(
    `/api/price?ids=${encodeURIComponent(ids)}`,
  );
}

/**
 * Searches Solana tokens via token-info-api (Jupiter Token API V2):
 * GET /api/tokens?query=...
 */
export async function searchSolanaTokens(query: string): Promise<unknown[]> {
  const res = await tokenInfoRequest<unknown[] | { data?: unknown[] }>(
    `/api/tokens?query=${encodeURIComponent(query)}`,
  );
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

/**
 * Fetches parsed Solana transaction history via token-info-api (Helius Enhanced):
 * GET /api/helius/history/:address?limit=20
 */
export async function fetchWalletTxHistory(
  walletAddress: string,
  limit = 20,
): Promise<unknown[]> {
  const res = await tokenInfoRequest<unknown[] | { data?: unknown[] }>(
    `/api/helius/history/${encodeURIComponent(walletAddress)}?limit=${limit}`,
  );
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}
