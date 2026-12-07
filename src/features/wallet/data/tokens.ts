export type WalletToken = {
  id: string;
  symbol: string;
  name: string;
  amount: number;
  price: number;
  value: number;
  change: number;
  color: string;
  marketCap: number;
  timeframe: string;
  glyph?: 'sol' | 'usdc' | 'jup' | 'bonk';
};

export const WALLET_TOKENS: WalletToken[] = [
  {
    id: 'sol',
    symbol: 'SOL',
    name: 'Solana',
    amount: 1.284,
    price: 246.18,
    value: 316.1,
    change: 4.8,
    color: '#0052FF',
    marketCap: 118_400_000_000,
    timeframe: '24H',
    glyph: 'sol',
  },
  {
    id: 'usdc',
    symbol: 'USDC',
    name: 'USD Coin',
    amount: 820.42,
    price: 1,
    value: 820.42,
    change: 0.01,
    color: '#2775CA',
    marketCap: 32_100_000_000,
    timeframe: '24H',
    glyph: 'usdc',
  },
  {
    id: 'jup',
    symbol: 'JUP',
    name: 'Jupiter',
    amount: 430.5,
    price: 1.21,
    value: 520.9,
    change: 12.4,
    color: '#3DE59B',
    marketCap: 1_820_000_000,
    timeframe: '24H',
    glyph: 'jup',
  },
  {
    id: 'bonk',
    symbol: 'BONK',
    name: 'Bonk',
    amount: 18_400_000,
    price: 0.000031,
    value: 570.4,
    change: -3.2,
    color: '#FFB547',
    marketCap: 2_410_000_000,
    timeframe: '24H',
    glyph: 'bonk',
  },
];

export const TOTAL_TOKEN_VALUE = WALLET_TOKENS.reduce(
  (total, token) => total + token.value,
  0
);
