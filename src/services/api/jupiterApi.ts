import { palette } from '@/design/foundations/colors';
import type { Trader } from '@/features/leaderboard/domain/types';
import type { Market, MarketCategory, MarketGlyph } from '@/features/predict/domain/types';
import type { Reel } from '@/features/reels/domain/reelsTypes';
import type { PaperPosition, WalletActivity } from '@/features/wallet/domain/walletTypes';
import { apiRequest } from '@/services/api/client';
import { signTransactionBase64, USDC_MINT } from '@/services/wallet/walletService';

export const SOL_MINT = 'So11111111111111111111111111111111111111112';

export type BackendJupiterMarket = {
  marketId: string;
  title: string;
  status: string;
  buyYesPriceMicro: number | null;
  buyNoPriceMicro: number | null;
  volume?: number;
  imageUrl?: string | null;
};

export type BackendJupiterEvent = {
  eventId: string;
  title: string;
  category: string;
  closeTime: string | null;
  imageUrl: string | null;
  markets: BackendJupiterMarket[];
};

export type JupiterOrderBuildResponse = {
  transaction?: string;
  txMeta?: { blockhash: string; lastValidBlockHeight: number };
  execution?: { context?: Record<string, unknown> };
  order?: {
    orderPubkey?: string;
    positionPubkey?: string;
    contractsMicro?: string;
    contractsDecimal?: string;
  };
};

export type JupiterExecuteResponse = {
  status: 'Success' | 'Failed';
  signature?: string | null;
  error?: string | null;
};

function mapCategory(raw: string): MarketCategory {
  const normalized = raw.toLowerCase();
  if (normalized.includes('esport')) return 'Esports';
  if (normalized.includes('sport')) return 'Sport';
  if (normalized.includes('politic')) return 'Politics';
  if (normalized.includes('econ') || normalized.includes('finance')) return 'Economics';
  if (normalized.includes('tech')) return 'Tech';
  if (normalized.includes('crypto') || normalized.includes('defi')) return 'Crypto';
  if (normalized.includes('culture') || normalized.includes('celeb')) return 'Culture';
  return 'Live';
}

function mapGlyph(category: MarketCategory, title: string): MarketGlyph {
  const lower = title.toLowerCase();
  if (lower.includes('bitcoin') || lower.includes('btc')) return 'btc';
  if (lower.includes('ethereum') || lower.includes('eth')) return 'eth';
  if (lower.includes('solana') || lower.includes('sol')) return 'sol';
  if (lower.includes('fed') || lower.includes('rate')) return 'fed';
  if (category === 'Politics') return 'dem';
  if (category === 'Economics') return 'fed';
  if (category === 'Sport') return 'nba';
  if (category === 'Esports') return 'cs';
  if (category === 'Crypto') return 'btc';
  return 'ai';
}

function mapAccent(category: MarketCategory): string {
  switch (category) {
    case 'Crypto':
      return palette.orange;
    case 'Politics':
      return palette.blue;
    case 'Economics':
      return palette.primary;
    case 'Sport':
    case 'Esports':
      return palette.green;
    case 'Tech':
    case 'Culture':
      return palette.violet;
    default:
      return palette.primary;
  }
}

function formatCloseLabel(iso: string | null): string {
  if (!iso) return 'Open';
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return 'Open';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function mapJupiterEventToMarket(event: BackendJupiterEvent): Market | null {
  const openMarkets = event.markets.filter((m) => m.status === 'open');
  const markets = openMarkets.length > 0 ? openMarkets : event.markets;
  if (markets.length === 0) return null;

  const category = mapCategory(event.category);
  const primary = markets[0];
  const lowerTitle = event.title.toLowerCase();
  const isUpDown = lowerTitle.includes('up or down');

  const outcomes =
    markets.length === 1
      ? [
          {
            id: primary.marketId,
            label: isUpDown ? 'Up' : 'Yes',
            price: Math.max(1, Math.min(99, Math.round((primary.buyYesPriceMicro ?? 500_000) / 10_000))),
          },
          {
            id: `${primary.marketId}:no`,
            label: isUpDown ? 'Down' : 'No',
            price: Math.max(1, Math.min(99, Math.round((primary.buyNoPriceMicro ?? 500_000) / 10_000))),
          },
        ]
      : markets.slice(0, 4).map((m) => ({
          id: m.marketId,
          label: m.title,
          price: Math.max(1, Math.min(99, Math.round((m.buyYesPriceMicro ?? 500_000) / 10_000))),
          imageUrl: m.imageUrl ?? null,
        }));

  const leadPrice = outcomes[0]?.price ?? 50;
  const totalVol = markets.reduce((sum, m) => sum + (m.volume ?? 0), 0);

  let frequency = 'Jupiter';
  const windowMatch = event.title.match(/(\d{1,2}):(\d{2})(AM|PM)-(\d{1,2}):(\d{2})(AM|PM)/i);
  if (windowMatch) {
    const startMin = Number(windowMatch[1]) * 60 + Number(windowMatch[2]);
    const endMin = Number(windowMatch[4]) * 60 + Number(windowMatch[5]);
    const diff = endMin >= startMin ? endMin - startMin : endMin + 720 - startMin;
    if (diff > 0 && diff <= 60) {
      frequency = `${diff}m`;
    }
  } else if (isUpDown) {
    frequency = 'Live';
  }

  return {
    id: primary.marketId,
    eventId: event.eventId,
    title: event.title,
    imageUrl: event.imageUrl,
    category,
    glyph: mapGlyph(category, event.title),
    accent: mapAccent(category),
    volume: totalVol,
    traders: 0,
    closes: formatCloseLabel(event.closeTime),
    live: isUpDown,
    frequency,
    outcomes,
    sparkline: [leadPrice - 4, leadPrice - 2, leadPrice - 1, leadPrice + 1, leadPrice],
    change: 0,
  };
}

export async function fetchJupiterMarkets(options?: {
  filter?: 'trending' | 'live' | 'new' | 'upcoming';
  category?: string;
  limit?: number;
}): Promise<Market[]> {
  const params = new URLSearchParams();
  if (options?.filter) params.set('filter', options.filter);
  if (options?.category) params.set('category', options.category);
  if (options?.limit) params.set('limit', String(options.limit));
  const query = params.toString();
  const res = await apiRequest<{ events: BackendJupiterEvent[] }>(
    `/jupiter/prediction/events${query ? `?${query}` : ''}`,
    { token: null },
  );
  return res.events
    .map(mapJupiterEventToMarket)
    .filter((m): m is Market => m !== null);
}

/**
 * Full non-custodial trade flow:
 * 1. Backend asks Jupiter Prediction API for an unsigned Solana tx
 * 2. Expo SecureStore wallet signs the tx locally on-device
 * 3. Backend submits the signed tx to Jupiter /prediction/v1/execute
 */
export async function executeJupiterPredictionTrade(input: {
  ownerPubkey: string;
  marketId: string;
  isYes: boolean;
  amountUsd: number;
}): Promise<JupiterExecuteResponse> {
  const depositAmount = String(Math.round(input.amountUsd * 1_000_000));
  const built = await apiRequest<JupiterOrderBuildResponse>(
    '/jupiter/prediction/orders',
    {
      method: 'POST',
      body: {
        ownerPubkey: input.ownerPubkey,
        marketId: input.marketId,
        isYes: input.isYes,
        isBuy: true,
        depositAmount,
        depositMint: USDC_MINT,
      },
    },
  );

  if (!built.transaction) {
    throw new Error('Jupiter did not return an unsigned transaction to sign.');
  }

  const signedTransaction = await signTransactionBase64(built.transaction);

  return apiRequest<JupiterExecuteResponse>('/jupiter/prediction/execute', {
    method: 'POST',
    body: {
      signedTransaction,
      context: built.execution?.context,
    },
  });
}

export async function fetchJupiterPositions(ownerPubkey: string): Promise<PaperPosition[]> {
  const res = await apiRequest<{ data?: Record<string, unknown>[] }>(
    `/jupiter/prediction/positions?ownerPubkey=${encodeURIComponent(ownerPubkey)}`,
    { token: null },
  );
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.map((row, idx) => {
    const isYes = Boolean(row.isYes);
    const contractsMicro = Number(row.contractsMicro ?? 0);
    const shares = contractsMicro > 0 ? contractsMicro / 1_000_000 : Number(row.contracts ?? 0);
    const avgPriceMicro = Number(row.avgPriceUsd ?? 500_000);
    const markPriceMicro = Number(row.markPriceUsd ?? avgPriceMicro);
    const costMicro = Number(row.totalCostUsd ?? 0);
    return {
      id: String(row.pubkey ?? `jup-pos-${idx}`),
      marketId: String(row.marketId ?? ''),
      marketTitle: String(row.marketTitle ?? row.eventTitle ?? 'Jupiter Market'),
      outcome: isYes ? 'Yes' : 'No',
      side: isYes ? 'YES' : 'NO',
      amount: costMicro / 1_000_000,
      shares,
      entryPrice: Math.round(avgPriceMicro / 10_000),
      currentPrice: Math.round(markPriceMicro / 10_000),
      createdAt: Number(row.openedAt ?? Date.now()),
      claimable: Boolean(row.claimable ?? row.isClaimable ?? false),
      payoutUsd: Number(row.payoutUsd ?? 0) > 0 ? Number(row.payoutUsd) / 1_000_000 : shares,
      icon: 'bitcoin',
    };
  });
}

export async function fetchBackendReelsFeed(
  limit = 20,
  followingOnly = false,
): Promise<Reel[]> {
  type BackendFeedItem = {
    reel: {
      id: string;
      caption: string;
      hashtags: string[];
      videoUrl: string | null;
      thumbnailUrl: string | null;
      likeCount: number;
      commentCount: number;
      shareCount?: number;
      likedByViewer?: boolean;
      creator: {
        username: string;
        displayName: string;
        avatarUrl: string | null;
        followerCount: number;
        isFollowing?: boolean;
      };
    };
    market: {
      id: string;
      jupiterMarketId: string | null;
      question: string;
      odds?: { yes: number; no: number };
    } | null;
  };

  const query = followingOnly ? `/feed?limit=${limit}&following=true` : `/feed?limit=${limit}`;
  const res = await apiRequest<{ items?: BackendFeedItem[] }>(query);
  const items = Array.isArray(res.items) ? res.items : [];

  return items
    .filter((item) => Boolean(item?.reel?.id))
    .map((item) => {
      const r = item.reel;
      const yesPct = Math.round((item.market?.odds?.yes ?? 0.5) * 100);
      return {
        id: r.id,
        videoUrl: r.videoUrl ?? undefined,
        image: { uri: r.thumbnailUrl ?? r.videoUrl ?? 'https://placehold.co/720x1280' },
        author: {
          name: r.creator.displayName || r.creator.username,
          handle: r.creator.username,
          avatar: { uri: r.creator.avatarUrl ?? 'https://placehold.co/96x96' },
          followers: String(r.creator.followerCount ?? 0),
        },
        caption: r.caption ?? '',
        tags: Array.isArray(r.hashtags) ? r.hashtags : [],
        likes: r.likeCount ?? 0,
        liked: Boolean(r.likedByViewer),
        following: Boolean(r.creator.isFollowing),
        comments: r.commentCount ?? 0,
        shares: r.shareCount ?? 0,
        saves: 0,
        audio: 'Original Audio',
        trade: {
          marketId: item.market?.jupiterMarketId ?? item.market?.id ?? '',
          label: item.market?.question ?? (r.caption ?? '').slice(0, 48),
          side: 'YES',
          price: Math.max(1, Math.min(99, yesPct)),
          change: 0,
        },
        accent: palette.primary,
      };
    });
}

function extractOutcomeImageUrl(raw: Record<string, unknown>): string | null {
  const team =
    typeof raw.team === 'object' && raw.team !== null
      ? (raw.team as Record<string, unknown>)
      : null;
  if (typeof team?.imageUrl === 'string' && team.imageUrl.length > 0) {
    return team.imageUrl;
  }
  if (typeof raw.imageUrl === 'string' && raw.imageUrl.length > 0) {
    return raw.imageUrl;
  }
  const meta =
    typeof raw.metadata === 'object' && raw.metadata !== null
      ? (raw.metadata as Record<string, unknown>)
      : null;
  if (typeof meta?.imageUrl === 'string' && meta.imageUrl.length > 0) {
    return meta.imageUrl;
  }
  return null;
}

function extractYesClobTokenId(raw: Record<string, unknown>): string | null {
  if (Array.isArray(raw.clobTokenIds) && typeof raw.clobTokenIds[0] === 'string' && raw.clobTokenIds[0].length > 0) {
    return raw.clobTokenIds[0];
  }
  return null;
}

export type ChartTimeframe = '1H' | '6H' | '1D' | '1W' | '1M' | 'MAX';

export type PriceHistoryPoint = {
  t: number;
  pct: number;
};

const TIMEFRAME_PARAMS: Record<ChartTimeframe, { interval: string; fidelity: number }> = {
  '1H': { interval: '1h', fidelity: 1 },
  '6H': { interval: '6h', fidelity: 5 },
  '1D': { interval: '1d', fidelity: 15 },
  '1W': { interval: '1w', fidelity: 60 },
  '1M': { interval: '1m', fidelity: 360 },
  MAX: { interval: 'max', fidelity: 720 },
};

/**
 * Fetches real historical YES probability points for a Jupiter prediction market
 * using its underlying `clobTokenIds[0]` via Polymarket CLOB prices-history.
 */
export async function fetchOutcomePriceHistory(
  clobTokenId: string,
  timeframe: ChartTimeframe,
): Promise<PriceHistoryPoint[]> {
  const { interval, fidelity } = TIMEFRAME_PARAMS[timeframe];
  const url = `https://clob.polymarket.com/prices-history?market=${encodeURIComponent(clobTokenId)}&interval=${interval}&fidelity=${fidelity}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const data = (await res.json()) as { history?: { t?: number; p?: number }[] };
  const raw = Array.isArray(data.history) ? data.history : [];
  const valid: PriceHistoryPoint[] = [];
  for (const pt of raw) {
    if (typeof pt.t === 'number' && typeof pt.p === 'number' && Number.isFinite(pt.p)) {
      valid.push({ t: pt.t, pct: Math.max(0, Math.min(100, pt.p * 100)) });
    }
  }
  if (valid.length <= 48) return valid;
  // Downsample evenly to 48 points while preserving exact first & last timestamps.
  const sampled: PriceHistoryPoint[] = [];
  const step = (valid.length - 1) / 47;
  for (let i = 0; i < 48; i += 1) {
    sampled.push(valid[Math.round(i * step)]);
  }
  return sampled;
}

export async function fetchJupiterMarketById(marketId: string): Promise<Market> {
  const raw = await apiRequest<Record<string, unknown>>(
    `/jupiter/prediction/markets/${encodeURIComponent(marketId)}`,
    { token: null },
  );

  const eventId = typeof raw.eventId === 'string' ? raw.eventId : undefined;
  let eventTitle = String(raw.title ?? 'Jupiter Market');
  let eventImageUrl = typeof raw.imageUrl === 'string' ? raw.imageUrl : null;
  let siblingMarkets: Record<string, unknown>[] = [];

  if (eventId) {
    try {
      const eventRaw = await apiRequest<Record<string, unknown>>(
        `/jupiter/prediction/events/${encodeURIComponent(eventId)}`,
        { token: null },
      );
      const meta =
        typeof eventRaw.metadata === 'object' && eventRaw.metadata !== null
          ? (eventRaw.metadata as Record<string, unknown>)
          : {};
      if (typeof meta.title === 'string' && meta.title.length > 0) {
        eventTitle = meta.title;
      }
      if (typeof meta.imageUrl === 'string' && meta.imageUrl.length > 0) {
        eventImageUrl = meta.imageUrl;
      }
      if (Array.isArray(eventRaw.markets)) {
        siblingMarkets = eventRaw.markets.filter(
          (m): m is Record<string, unknown> => typeof m === 'object' && m !== null,
        );
      }
    } catch {
      // Fall back to single market data if event lookup fails
    }
  }

  const pricing =
    typeof raw.pricing === 'object' && raw.pricing !== null
      ? (raw.pricing as Record<string, unknown>)
      : {};
  const buyYes = Number(pricing.buyYesPriceUsd ?? 500_000);
  const buyNo = Number(pricing.buyNoPriceUsd ?? 500_000);
  const yesCents = Math.max(0.1, Math.min(99.9, Math.round(buyYes / 1_000) / 10));
  const noCents = Math.max(0.1, Math.min(99.9, Math.round(buyNo / 1_000) / 10));
  const volume = Number(pricing.volume ?? 0);
  const closeSec = Number(raw.closeTime ?? 0);
  const closeIso = closeSec > 0 ? new Date(closeSec * 1000).toISOString() : null;
  const category = mapCategory(String(raw.category ?? 'live'));
  const provider = typeof raw.provider === 'string' ? raw.provider : 'polymarket';

  const outcomes =
    siblingMarkets.length > 1
      ? siblingMarkets.map((m) => {
          const p =
            typeof m.pricing === 'object' && m.pricing !== null
              ? (m.pricing as Record<string, unknown>)
              : {};
          const mYes = Number(p.buyYesPriceUsd ?? 500_000);
          const mNo = Number(p.buyNoPriceUsd ?? 500_000);
          return {
            id: String(m.marketId ?? ''),
            label: String(m.title ?? 'Outcome'),
            price: Math.max(0.1, Math.min(99.9, Math.round(mYes / 1_000) / 10)),
            noPrice: Math.max(0.1, Math.min(99.9, Math.round(mNo / 1_000) / 10)),
            volume: Number(p.volume ?? 0),
            imageUrl: extractOutcomeImageUrl(m),
            clobTokenId: extractYesClobTokenId(m),
          };
        })
      : [
          {
            id: String(raw.marketId ?? marketId),
            label: String(raw.title ?? 'Yes'),
            price: yesCents,
            noPrice: noCents,
            volume: Number.isFinite(volume) ? volume : 0,
            imageUrl: extractOutcomeImageUrl(raw),
            clobTokenId: extractYesClobTokenId(raw),
          },
        ];

  const totalVolume =
    siblingMarkets.length > 1
      ? outcomes.reduce((sum, o) => sum + (o.volume ?? 0), 0)
      : Number.isFinite(volume)
        ? volume
        : 0;

  return {
    id: String(raw.marketId ?? marketId),
    eventId,
    title: eventTitle,
    description:
      typeof raw.rulesPrimary === 'string' && raw.rulesPrimary.length > 0
        ? raw.rulesPrimary
        : undefined,
    imageUrl: eventImageUrl,
    provider,
    category,
    glyph: mapGlyph(category, eventTitle),
    accent: mapAccent(category),
    volume: totalVolume,
    traders: 0,
    closes: formatCloseLabel(closeIso),
    closeTimestamp: closeSec > 0 ? closeSec * 1000 : undefined,
    live: raw.status === 'open',
    frequency: 'Jupiter',
    outcomes,
    sparkline: [yesCents - 3, yesCents - 1, yesCents, yesCents + 1, yesCents],
    change: 0,
  };
}

export async function fetchJupiterLeaderboard(options?: {
  period?: 'all_time' | 'weekly' | 'monthly';
  limit?: number;
  metric?: 'pnl' | 'volume' | 'win_rate';
}): Promise<Trader[]> {
  const params = new URLSearchParams();
  if (options?.period) params.set('period', options.period);
  if (options?.limit) params.set('limit', String(options.limit));
  if (options?.metric) params.set('metric', options.metric);
  const query = params.toString();

  const res = await apiRequest<{ data?: Record<string, unknown>[] }>(
    `/jupiter/prediction/leaderboards${query ? `?${query}` : ''}`,
    { token: null },
  );
  const rows = Array.isArray(res.data) ? res.data : [];

  return rows.map((row, idx): Trader => {
    const pubkey = String(row.ownerPubkey ?? '');
    const short = pubkey.length > 8 ? `${pubkey.slice(0, 4)}…${pubkey.slice(-4)}` : pubkey;
    const pnl = Number(row.realizedPnlUsd ?? 0) / 1_000_000;
    const volume = Number(row.totalVolumeUsd ?? 0) / 1_000_000;
    const winRate = Number(row.winRatePct ?? 0);
    const trades = Number(row.predictionsCount ?? 0);
    const roi = volume > 0 ? (pnl / volume) * 100 : winRate;

    return {
      id: pubkey || `trader-${idx}`,
      rank: idx + 1,
      name: short || `Trader #${idx + 1}`,
      handle: pubkey || `trader_${idx + 1}`,
      avatar: {
        uri: `https://api.dicebear.com/9.x/identicon/png?seed=${encodeURIComponent(pubkey || String(idx))}`,
      },
      pnl: Number.isFinite(pnl) ? pnl : 0,
      percent: Number.isFinite(roi) ? Math.round(roi * 10) / 10 : 0,
      volume: Number.isFinite(volume) ? volume : 0,
      winRate: Number.isFinite(winRate) ? Math.round(winRate) : 0,
      trades: Number.isFinite(trades) ? trades : 0,
      correctPredictions: Number(row.correctPredictions ?? 0),
    };
  });
}

export async function fetchJupiterHistory(ownerPubkey: string): Promise<WalletActivity[]> {
  const res = await apiRequest<{ data?: Record<string, unknown>[] }>(
    `/jupiter/prediction/history?ownerPubkey=${encodeURIComponent(ownerPubkey)}`,
    { token: null },
  );
  const rows = Array.isArray(res.data) ? res.data : [];

  return rows.map((row, idx): WalletActivity => {
    const eventType = String(row.eventType ?? 'order_filled');
    const isPayout = eventType === 'payout_claimed';
    const rawAmount = Number(row.payoutUsd ?? row.depositAmountUsd ?? row.amountUsd ?? 0) / 1_000_000;
    const ts = Number(row.timestamp ?? 0);
    return {
      id: String(row.signature ?? row.id ?? `jup-hist-${idx}`),
      kind: isPayout ? 'reward' : 'prediction',
      title: eventType.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
      subtitle: String(row.marketId ?? 'Jupiter Prediction'),
      amount: isPayout ? Math.abs(rawAmount) : -Math.abs(rawAmount),
      createdAt: ts > 0 ? ts * 1000 : Date.now(),
    };
  });
}

export type JupiterSwapQuote = {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  feeBps: number;
  router: string;
};

export async function fetchJupiterSwapQuote(input: {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
}): Promise<JupiterSwapQuote> {
  const params = new URLSearchParams({
    inputMint: input.inputMint,
    outputMint: input.outputMint,
    amount: input.amount,
  });
  if (input.slippageBps !== undefined) {
    params.set('slippageBps', String(input.slippageBps));
  }
  return apiRequest<JupiterSwapQuote>(`/jupiter/swap/quote?${params.toString()}`, {
    token: null,
  });
}

export async function executeJupiterSwap(input: {
  taker: string;
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
}): Promise<{ status: 'Success' | 'Failed'; signature: string; error: string | null }> {
  const params = new URLSearchParams({
    inputMint: input.inputMint,
    outputMint: input.outputMint,
    amount: input.amount,
    taker: input.taker,
  });
  if (input.slippageBps !== undefined) {
    params.set('slippageBps', String(input.slippageBps));
  }
  const order = await apiRequest<{
    transaction: string | null;
    requestId: string;
    errorMessage: string | null;
  }>(`/jupiter/swap/order?${params.toString()}`, { token: null });

  if (!order.transaction) {
    throw new Error(order.errorMessage ?? 'Jupiter did not return a swap transaction.');
  }

  const signedTransaction = await signTransactionBase64(order.transaction);

  return apiRequest<{ status: 'Success' | 'Failed'; signature: string; error: string | null }>(
    '/jupiter/swap/execute',
    {
      method: 'POST',
      body: { signedTransaction, requestId: order.requestId },
      token: null,
    },
  );
}

/**
 * Closes (sells all contracts of) a Jupiter Prediction position non-custodially:
 * DELETE /jupiter/prediction/positions/:pubkey -> on-device sign -> POST /jupiter/prediction/execute
 */
export async function sellJupiterPosition(input: {
  positionPubkey: string;
  ownerPubkey: string;
}): Promise<JupiterExecuteResponse> {
  const built = await apiRequest<JupiterOrderBuildResponse>(
    `/jupiter/prediction/positions/${encodeURIComponent(input.positionPubkey)}`,
    {
      method: 'DELETE',
      body: { ownerPubkey: input.ownerPubkey },
    },
  );
  if (!built.transaction) {
    throw new Error('Jupiter did not return a sell transaction.');
  }
  const signedTransaction = await signTransactionBase64(built.transaction);
  return apiRequest<JupiterExecuteResponse>('/jupiter/prediction/execute', {
    method: 'POST',
    body: {
      signedTransaction,
      context: built.execution?.context,
    },
  });
}

/**
 * Claims a winning Jupiter Prediction payout non-custodially (MetaMask claim pattern):
 * POST /jupiter/prediction/positions/:pubkey/claim -> on-device sign -> POST /jupiter/tx/send (tx.jup.ag)
 */
export async function claimJupiterPayout(input: {
  positionPubkey: string;
  ownerPubkey: string;
}): Promise<{ signature: string; landedVia: 'jupiter' | 'rpc' }> {
  const built = await apiRequest<{ transaction?: string }>(
    `/jupiter/prediction/positions/${encodeURIComponent(input.positionPubkey)}/claim`,
    {
      method: 'POST',
      body: { ownerPubkey: input.ownerPubkey },
    },
  );
  if (!built.transaction) {
    throw new Error('Jupiter did not return a claim transaction.');
  }
  const signedTransaction = await signTransactionBase64(built.transaction);
  return apiRequest<{ signature: string; landedVia: 'jupiter' | 'rpc' }>(
    '/jupiter/tx/send',
    {
      method: 'POST',
      body: { signedTransaction },
    },
  );
}

/**
 * Sends SOL or SPL token (USDC) non-custodially via Jupiter Transaction API (`tx.jup.ag`):
 * POST /jupiter/tx/build-transfer -> on-device SecureStore sign -> POST /jupiter/tx/send
 */
export async function sendSolanaViaJupiter(input: {
  from: string;
  to: string;
  amountAtomic: string;
  mint?: string;
}): Promise<{ signature: string; landedVia: 'jupiter' | 'rpc' }> {
  const built = await apiRequest<{ transaction: string }>(
    '/jupiter/tx/build-transfer',
    {
      method: 'POST',
      body: input,
    },
  );
  const signedTransaction = await signTransactionBase64(built.transaction);
  return apiRequest<{ signature: string; landedVia: 'jupiter' | 'rpc' }>(
    '/jupiter/tx/send',
    {
      method: 'POST',
      body: { signedTransaction },
    },
  );
}
