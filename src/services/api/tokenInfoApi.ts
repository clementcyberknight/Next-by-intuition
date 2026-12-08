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

async function tokenInfoRequest<T>(path: string, timeoutMs = 20_000): Promise<T> {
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

const SOL_MINT = 'So11111111111111111111111111111111111111112';

type HeliusDasAsset = {
  id?: string;
  interface?: string;
  content?: {
    metadata?: {
      name?: string;
      symbol?: string;
    };
    links?: {
      image?: string;
    };
  };
  token_info?: {
    symbol?: string;
    balance?: number;
    decimals?: number;
    price_info?: {
      price_per_token?: number;
      total_price?: number;
    };
  };
};

type HeliusAssetsResponse = {
  items?: HeliusDasAsset[];
  nativeBalance?: {
    lamports?: number;
    price_per_sol?: number;
    total_price?: number;
  };
};

export type JupiterTokenMeta = {
  id: string;
  name?: string;
  symbol?: string;
  icon?: string;
  decimals?: number;
  mcap?: number;
  usdPrice?: number;
};

/**
 * Fetches Jupiter token metadata (icons, mcap, symbols) via token-info-api:
 * GET /api/tokens?mints=...
 */
export async function fetchJupiterTokenMetadata(
  mints: string[],
): Promise<Record<string, JupiterTokenMeta>> {
  if (mints.length === 0) return {};
  const unique = Array.from(new Set(mints)).slice(0, 50);
  const res = await tokenInfoRequest<JupiterTokenMeta[] | { data?: JupiterTokenMeta[] }>(
    `/api/tokens?mints=${encodeURIComponent(unique.join(','))}`,
  );
  const list = Array.isArray(res) ? res : Array.isArray(res.data) ? res.data : [];
  const map: Record<string, JupiterTokenMeta> = {};
  for (const item of list) {
    if (item && typeof item.id === 'string') {
      map[item.id] = item;
    }
  }
  return map;
}

/**
 * Fetches full Solana wallet token holdings via token-info-api Helius DAS,
 * enriched with live Jupiter spot prices (/api/price) and real token logos/mcap (/api/tokens).
 */
export async function fetchWalletTokens(walletAddress: string): Promise<WalletToken[]> {
  const payload = await tokenInfoRequest<HeliusAssetsResponse>(
    `/api/helius/assets/${encodeURIComponent(walletAddress)}?page=1&limit=100`,
  );

  const tokens: WalletToken[] = [];

  const native = payload.nativeBalance;
  const solAmount = (native?.lamports ?? 0) / 1_000_000_000;
  const solPrice = native?.price_per_sol ?? 0;
  const solValue = native?.total_price ?? solAmount * solPrice;
  if (solAmount > 0 || solValue > 0) {
    tokens.push({
      id: SOL_MINT,
      symbol: 'SOL',
      name: 'Solana',
      amount: solAmount,
      price: solPrice,
      value: solValue,
      change: 0,
      color: resolveColor('SOL'),
      marketCap: 0,
      timeframe: '24H',
      glyph: 'sol',
    });
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  for (let idx = 0; idx < items.length; idx += 1) {
    const asset = items[idx];
    const info = asset?.token_info;
    if (!info) continue;
    const decimals = info.decimals ?? 0;
    const rawBalance = info.balance ?? 0;
    const amount = decimals > 0 ? rawBalance / 10 ** decimals : rawBalance;
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const symbol = String(
      info.symbol ?? asset.content?.metadata?.symbol ?? 'TOKEN',
    ).toUpperCase();
    const name = String(asset.content?.metadata?.name ?? symbol);
    const price = info.price_info?.price_per_token ?? 0;
    const value = info.price_info?.total_price ?? amount * price;
    const heliusLogo =
      typeof asset.content?.links?.image === 'string' && asset.content.links.image.startsWith('http')
        ? asset.content.links.image
        : undefined;

    tokens.push({
      id: String(asset.id ?? `${symbol}-${idx}`),
      symbol,
      name,
      amount,
      price: Number.isFinite(price) ? price : 0,
      value: Number.isFinite(value) ? value : 0,
      change: 0,
      color: resolveColor(symbol),
      marketCap: 0,
      timeframe: '24H',
      glyph: resolveGlyph(symbol),
      logoUrl: heliusLogo,
    });
  }

  if (tokens.length > 0) {
    const mints = tokens.map((t) => t.id);
    const [pricesRes, metaRes] = await Promise.allSettled([
      fetchTokenSpotPrices(mints),
      fetchJupiterTokenMetadata(mints),
    ]);

    const priceMap = pricesRes.status === 'fulfilled' ? pricesRes.value : {};
    const metaMap = metaRes.status === 'fulfilled' ? metaRes.value : {};

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      const priceEntry = priceMap[token.id];
      const metaEntry = metaMap[token.id];

      const livePrice =
        typeof priceEntry?.usdPrice === 'number' && Number.isFinite(priceEntry.usdPrice)
          ? priceEntry.usdPrice
          : typeof metaEntry?.usdPrice === 'number' && Number.isFinite(metaEntry.usdPrice)
            ? metaEntry.usdPrice
            : token.price;

      const change24h =
        typeof priceEntry?.priceChange24h === 'number' && Number.isFinite(priceEntry.priceChange24h)
          ? priceEntry.priceChange24h
          : token.change;

      const mcap =
        typeof metaEntry?.mcap === 'number' && Number.isFinite(metaEntry.mcap)
          ? metaEntry.mcap
          : token.marketCap;

      const logoUrl =
        typeof metaEntry?.icon === 'string' && metaEntry.icon.startsWith('http')
          ? metaEntry.icon
          : token.logoUrl;

      tokens[i] = {
        ...token,
        name: metaEntry?.name || token.name,
        symbol: metaEntry?.symbol ? metaEntry.symbol.toUpperCase() : token.symbol,
        price: livePrice,
        value: token.amount * livePrice,
        change: change24h,
        marketCap: mcap,
        logoUrl,
      };
    }
  }

  return tokens.sort((a, b) => b.value - a.value);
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
