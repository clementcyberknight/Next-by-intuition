import type { CryptoMover, Market, MarketCategory } from '@/features/predict/domain/types';

export const MARKET_CATEGORIES: MarketCategory[] = [
  'Live',
  'Politics',
  'Crypto',
  'Sport',
  'Celebrity',
];

export const MARKETS: Market[] = [
  {
    id: 'btc-5m',
    title: 'BTC Up or Down 5m',
    description:
      'A five-minute directional market on Bitcoin. The contract resolves against the Chainlink BTC/USD feed at the close of the window.',
    category: 'Live',
    glyph: 'btc',
    accent: '#F7931A',
    volume: 1_240_000,
    traders: 8_412,
    closes: 'Resets every 5 min',
    live: true,
    liveTimer: '3:14',
    frequency: '5 min',
    outcomes: [
      { id: 'up', label: 'Up', price: 62 },
      { id: 'down', label: 'Down', price: 38 },
    ],
    sparkline: [54, 51, 55, 58, 56, 61, 59, 64, 62, 66, 63, 62],
    change: 12.4,
  },
  {
    id: 'fed-december',
    title: 'Fed decision in December?',
    description:
      'What will the Federal Open Market Committee announce at the December meeting? Resolves using the official FOMC statement.',
    category: 'Politics',
    glyph: 'fed',
    accent: '#5B8CFF',
    volume: 22_810_000,
    traders: 31_204,
    closes: 'Dec 17',
    frequency: 'Monthly',
    outcomes: [
      { id: '25bps', label: '25 bps cut', price: 89 },
      { id: '50bps', label: '50+ bps cut', price: 8 },
      { id: 'hold', label: 'No change', price: 3 },
    ],
    sparkline: [54, 58, 61, 67, 71, 74, 78, 81, 84, 86, 88, 89],
    change: 18.2,
  },
  {
    id: 'dem-nominee-2028',
    title: 'Democratic Presidential Nominee 2028',
    description:
      'Who will win the Democratic nomination for the 2028 United States presidential election?',
    category: 'Politics',
    glyph: 'dem',
    accent: '#5B8CFF',
    volume: 226_650_000,
    traders: 184_000,
    closes: 'Nov 2028',
    frequency: 'Monthly',
    outcomes: [
      { id: 'ossoff', label: 'Jon Ossoff', price: 26 },
      { id: 'aoc', label: 'Alexandria Ocasio-Cortez', price: 15 },
      { id: 'newsom', label: 'Gavin Newsom', price: 10 },
      { id: 'other', label: 'Other', price: 49 },
    ],
    sparkline: [18, 19, 21, 20, 23, 22, 24, 25, 24, 25, 26, 26],
    change: 4.1,
  },
  {
    id: 'spirit-mouz',
    title: 'Counter-Strike: Spirit vs MOUZ (BO3)',
    description:
      'BLAST Rivals Playoffs. Best of three. Market settles on the official series result.',
    category: 'Sport',
    glyph: 'cs',
    accent: '#FFB547',
    volume: 8_430_000,
    traders: 24_120,
    closes: 'Live · Map 1',
    live: true,
    liveTimer: '1 / 3',
    frequency: 'Live',
    outcomes: [
      { id: 'spirit', label: 'Spirit', price: 71 },
      { id: 'mouz', label: 'MOUZ', price: 30 },
    ],
    sparkline: [50, 52, 55, 53, 57, 60, 63, 66, 65, 68, 70, 71],
    change: 21.7,
  },
  {
    id: 'btc-100k',
    title: 'Bitcoin above $100k on Friday?',
    description:
      'Will BTC/USD close above $100,000 at 4pm ET on Friday, according to the CF Benchmarks reference rate?',
    category: 'Crypto',
    glyph: 'btc',
    accent: '#F7931A',
    volume: 6_820_000,
    traders: 18_932,
    closes: 'Friday · 4pm ET',
    frequency: 'Weekly',
    outcomes: [
      { id: 'yes', label: 'Yes', price: 64 },
      { id: 'no', label: 'No', price: 36 },
    ],
    sparkline: [45, 43, 49, 52, 50, 55, 58, 57, 61, 60, 63, 64],
    change: 8.6,
  },
  {
    id: 'sol-250',
    title: 'SOL above $250 on Friday?',
    description:
      'Will Solana close above $250 at 4pm ET on Friday? Uses the Pyth SOL/USD reference feed.',
    category: 'Crypto',
    glyph: 'sol',
    accent: '#9B8CFF',
    volume: 3_140_000,
    traders: 9_831,
    closes: 'Friday · 4pm ET',
    frequency: 'Weekly',
    outcomes: [
      { id: 'yes', label: 'Yes', price: 71 },
      { id: 'no', label: 'No', price: 29 },
    ],
    sparkline: [52, 55, 54, 58, 61, 63, 60, 66, 69, 68, 70, 71],
    change: 14.2,
  },
  {
    id: 'eth-5k',
    title: 'ETH above $5k by year end?',
    description:
      'Will Ethereum trade above $5,000 before January 1, 2027 at 00:00 UTC?',
    category: 'Crypto',
    glyph: 'eth',
    accent: '#627EEA',
    volume: 4_920_000,
    traders: 12_284,
    closes: 'Dec 31',
    frequency: 'Monthly',
    outcomes: [
      { id: 'yes', label: 'Yes', price: 41 },
      { id: 'no', label: 'No', price: 59 },
    ],
    sparkline: [50, 48, 52, 49, 53, 51, 47, 45, 46, 43, 42, 41],
    change: -2.4,
  },
  {
    id: 'openai-ipo',
    title: 'OpenAI files for IPO before 2027?',
    description:
      'Will OpenAI publicly file an S-1 registration statement with the SEC before January 1, 2027?',
    category: 'Celebrity',
    glyph: 'ai',
    accent: '#3DE59B',
    volume: 2_310_000,
    traders: 7_482,
    closes: 'Dec 31',
    frequency: 'Monthly',
    outcomes: [
      { id: 'yes', label: 'Yes', price: 34 },
      { id: 'no', label: 'No', price: 66 },
    ],
    sparkline: [38, 39, 36, 40, 37, 35, 36, 33, 35, 34, 33, 34],
    change: -1.8,
  },
  {
    id: 'celebrity-album',
    title: 'Rihanna drops a new album in 2026?',
    description:
      'Resolves Yes if Rihanna releases a new studio album before January 1, 2027.',
    category: 'Celebrity',
    glyph: 'ai',
    accent: '#0052FF',
    volume: 5_420_000,
    traders: 41_200,
    closes: 'Dec 31',
    frequency: 'Monthly',
    outcomes: [
      { id: 'yes', label: 'Yes', price: 29 },
      { id: 'no', label: 'No', price: 71 },
    ],
    sparkline: [22, 24, 23, 25, 27, 26, 28, 27, 30, 29, 28, 29],
    change: 5.4,
  },
];

export const FEATURED_MARKET_IDS = ['btc-5m', 'fed-december', 'spirit-mouz'];

export const CRYPTO_MOVERS: CryptoMover[] = [
  { id: 'claude', symbol: 'CLAUDE', name: 'Claude', change: 85.48, color: '#D97757', chain: 'sol' },
  { id: 'pie', symbol: 'PIEVERSE', name: 'Pieverse', change: 4.51, color: '#F4F4F0', chain: 'sol' },
  { id: 'idol', symbol: 'IDOL', name: 'Idol', change: 2.97, color: '#FF5E9A', chain: 'eth' },
  { id: 'opg', symbol: 'OPG', name: 'OPG', change: 2.21, color: '#3DE59B', chain: 'base' },
  { id: 'dbt', symbol: 'DBT', name: 'DBT', change: 1.66, color: '#5B8CFF', chain: 'sol' },
  { id: 'xdp', symbol: 'XDP', name: 'XDP', change: 0.87, color: '#9B8CFF', chain: 'base' },
  { id: 'fxion', symbol: 'FXION', name: 'FXION', change: 0.86, color: '#FFB547', chain: 'sol' },
  { id: 'bnc', symbol: 'BNC', name: 'BNC', change: 0.51, color: '#FF6172', chain: 'eth' },
];

export function getMarket(id: string) {
  return MARKETS.find((market) => market.id === id) ?? MARKETS[1];
}

export function getFeaturedMarkets() {
  return FEATURED_MARKET_IDS.map((id) => getMarket(id));
}
