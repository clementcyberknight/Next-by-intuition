import type { ImageSource } from 'expo-image';

export type Trader = {
  id: string;
  rank: number;
  name: string;
  handle: string;
  avatar: ImageSource;
  pnl: number;
  percent: number;
  sparkline: number[];
  tags: string[];
  followers: string;
  verified?: boolean;
  streak?: number;
  bio: string;
};

export type LeaderboardPeriod = '24H' | '7D' | '30D';
export type LeaderboardScope = 'Friends' | 'Global';
