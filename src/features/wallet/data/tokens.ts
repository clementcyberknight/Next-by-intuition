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
  logoUrl?: string;
};
