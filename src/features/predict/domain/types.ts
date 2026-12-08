export type MarketCategory =
  | 'Live'
  | 'Crypto'
  | 'Politics'
  | 'Sport'
  | 'Esports'
  | 'Economics'
  | 'Tech'
  | 'Culture';

export type MarketGlyph = 'btc' | 'eth' | 'sol' | 'fed' | 'dem' | 'cs' | 'ai' | 'nba';

export type MarketOutcome = {
  id: string;
  label: string;
  price: number;
  noPrice?: number;
  volume?: number;
  imageUrl?: string | null;
  clobTokenId?: string | null;
};

export type Market = {
  id: string;
  eventId?: string;
  title: string;
  description?: string;
  imageUrl?: string | null;
  provider?: string;
  category: MarketCategory;
  glyph: MarketGlyph;
  accent: string;
  volume: number;
  traders: number;
  closes: string;
  closeTimestamp?: number;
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
