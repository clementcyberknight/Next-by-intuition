import { SOL_MINT } from '@/services/api/jupiterApi';
import { USDC_MINT } from '@/services/wallet/walletService';

import type { WalletToken } from './tokens';

export type TradeToken = WalletToken & {
  glyph: NonNullable<WalletToken['glyph']>;
  decimals: number;
  mint: string | null;
};

const DECIMALS_BY_SYMBOL: Record<string, number> = {
  SOL: 9,
  USDC: 6,
  JUP: 6,
  BONK: 5,
};

const MINTS_BY_SYMBOL: Record<string, string> = {
  SOL: SOL_MINT,
  USDC: USDC_MINT,
};

/**
 * Tokens injected for a fresh wallet have no market price yet. Without a
 * fallback the swap screen would render `$0.00` and a zero output estimate for
 * SOL, so keep a sane reference price until the live token list provides one.
 */
const FALLBACK_PRICES_BY_SYMBOL: Record<string, number> = {
  SOL: 246.18,
  USDC: 1,
};

export function toTradeToken(token: WalletToken): TradeToken {
  const sym = token.symbol.toUpperCase();
  return {
    ...token,
    glyph: token.glyph ?? 'sol',
    decimals: DECIMALS_BY_SYMBOL[sym] ?? 6,
    price: token.price > 0 ? token.price : (FALLBACK_PRICES_BY_SYMBOL[sym] ?? 0),
    mint: MINTS_BY_SYMBOL[sym] ?? (token.id.length >= 32 ? token.id : null),
  };
}

export function buildLiveTradeTokens(
  liveTokens: WalletToken[],
  solBalance: number,
  usdcBalance: number,
): TradeToken[] {
  const mapped = liveTokens.map(toTradeToken);
  const hasSol = mapped.some((t) => t.symbol.toUpperCase() === 'SOL');
  const hasUsdc = mapped.some((t) => t.symbol.toUpperCase() === 'USDC');

  if (!hasSol) {
    mapped.unshift({
      id: SOL_MINT,
      symbol: 'SOL',
      name: 'Solana',
      amount: solBalance,
      price: 0,
      value: 0,
      change: 0,
      color: '#0052FF',
      marketCap: 0,
      timeframe: '24H',
      glyph: 'sol',
      decimals: 9,
      mint: SOL_MINT,
    });
  }

  if (!hasUsdc) {
    mapped.push({
      id: USDC_MINT,
      symbol: 'USDC',
      name: 'USD Coin',
      amount: usdcBalance,
      price: 1,
      value: usdcBalance,
      change: 0,
      color: '#2775CA',
      marketCap: 0,
      timeframe: '24H',
      glyph: 'usdc',
      decimals: 6,
      mint: USDC_MINT,
    });
  }

  return mapped;
}
