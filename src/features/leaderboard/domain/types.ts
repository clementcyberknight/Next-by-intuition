import type { ImageSource } from 'expo-image';

export type Trader = {
  id: string;
  rank: number;
  name: string;
  handle: string;
  avatar: ImageSource;
  pnl: number;
  percent: number;
  volume: number;
  winRate: number;
  trades: number;
  correctPredictions: number;
};

export type LeaderboardPeriod = '7D' | '30D' | 'ALL';
