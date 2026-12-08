export type PaperPosition = {
  id: string;
  marketId: string;
  marketTitle: string;
  outcome: string;
  side: 'YES' | 'NO';
  amount: number;
  shares: number;
  entryPrice: number;
  currentPrice: number;
  createdAt: number;
  claimable?: boolean;
  payoutUsd?: number;
  icon?: 'bitcoin' | 'politics' | 'crypto' | 'sports';
};

export type ActivityKind = 'prediction' | 'copy' | 'reward' | 'withdraw' | 'deposit';

export type WalletActivity = {
  id: string;
  kind: ActivityKind;
  title: string;
  subtitle: string;
  amount: number;
  createdAt: number;
};

export type PlacePredictionInput = {
  marketId: string;
  marketTitle: string;
  outcome: string;
  side: 'YES' | 'NO';
  amount: number;
  price: number;
  icon?: PaperPosition['icon'];
};

export type PaperSummary = {
  cash: number;
  positionsValue: number;
  totalValue: number;
  totalReturnPercent: number;
  openPositions: number;
};
