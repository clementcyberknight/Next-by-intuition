export type MarketCategory = 'Live' | 'Politics' | 'Crypto' | 'Sport' | 'Celebrity';

export type MarketGlyph = 'btc' | 'eth' | 'sol' | 'fed' | 'dem' | 'cs' | 'ai' | 'nba';

export type MarketOutcome = {
  id: string;
  label: string;
  price: number;
};

export type Market = {
  id: string;
  title: string;
  description?: string;
  category: MarketCategory;
  glyph: MarketGlyph;
  accent: string;
  volume: number;
  traders: number;
  closes: string;
  live?: boolean;
  liveTimer?: string;
  frequency: string;
  outcomes: MarketOutcome[];
  sparkline: number[];
  change: number;
};

export type CryptoMover = {
  id: string;
  symbol: string;
  name: string;
  change: number;
  color: string;
  chain: 'sol' | 'eth' | 'base';
};
