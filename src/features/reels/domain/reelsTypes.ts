import type { ImageSource } from 'expo-image';

export type ReelAuthor = {
  name: string;
  handle: string;
  avatar: ImageSource;
  verified?: boolean;
  followers: string;
};

export type ReelTrade = {
  marketId: string;
  label: string;
  side: 'YES' | 'NO';
  price: number;
  change: number;
};

export type Reel = {
  id: string;
  videoUrl?: string;
  image: ImageSource;
  author: ReelAuthor;
  caption: string;
  tags: string[];
  likes: number;
  liked?: boolean;
  following?: boolean;
  comments: number;
  shares: number;
  saves: number;
  audio: string;
  location?: string;
  trade: ReelTrade;
  accent: string;
};
