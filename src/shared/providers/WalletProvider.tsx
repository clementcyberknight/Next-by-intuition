import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type {
  PaperPosition,
  PaperSummary,
  PlacePredictionInput,
  WalletActivity,
} from '@/features/wallet/domain/walletTypes';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import {
  fetchSolBalance,
  getRecoveryPhrase,
  restoreWallet,
  ensureWalletOnce,
} from '@/services/wallet/walletService';

const STARTING_CAPITAL = 10_542.15;

const DEFAULT_POSITIONS: PaperPosition[] = [
  {
    id: 'demo-fed',
    marketId: 'fed-december',
    marketTitle: 'Fed decision in December?',
    outcome: '25 bps cut',
    side: 'YES',
    amount: 850,
    shares: 1197.18,
    entryPrice: 71,
    currentPrice: 89,
    createdAt: Date.now() - 1000 * 60 * 60 * 7,
    icon: 'politics',
  },
  {
    id: 'demo-btc',
    marketId: 'btc-100k',
    marketTitle: 'Bitcoin above $100k on Friday?',
    outcome: 'Yes',
    side: 'YES',
    amount: 500,
    shares: 862.07,
    entryPrice: 58,
    currentPrice: 64,
    createdAt: Date.now() - 1000 * 60 * 60 * 21,
    icon: 'bitcoin',
  },
  {
    id: 'demo-ossoff',
    marketId: 'dem-nominee-2028',
    marketTitle: 'Democratic nominee 2028',
    outcome: 'Jon Ossoff',
    side: 'YES',
    amount: 320,
    shares: 1454.55,
    entryPrice: 22,
    currentPrice: 26,
    createdAt: Date.now() - 1000 * 60 * 60 * 52,
    icon: 'politics',
  },
];

const DEFAULT_ACTIVITY: WalletActivity[] = [
  {
    id: 'demo-act-1',
    kind: 'prediction',
    title: 'Prediction filled',
    subtitle: 'Fed decision in December? · 25 bps cut',
    amount: -850,
    createdAt: Date.now() - 1000 * 60 * 60 * 7,
  },
  {
    id: 'demo-act-2',
    kind: 'copy',
    title: 'Copy trade profit',
    subtitle: 'Mirrored @frank · BTC 5m up',
    amount: 486.2,
    createdAt: Date.now() - 1000 * 60 * 60 * 16,
  },
  {
    id: 'demo-act-3',
    kind: 'reward',
    title: 'Weekly leaderboard reward',
    subtitle: 'Rank #67 · Top 4% of traders',
    amount: 250,
    createdAt: Date.now() - 1000 * 60 * 60 * 46,
  },
  {
    id: 'demo-act-4',
    kind: 'withdraw',
    title: 'Withdrawal complete',
    subtitle: 'To HeYq9R…jACfbp',
    amount: -300,
    createdAt: Date.now() - 1000 * 60 * 60 * 74,
  },
];

type PredictionResult = { ok: true } | { ok: false; error: string };

type WalletContextValue = {
  ready: boolean;
  address: string;
  isNewWallet: boolean;
  solBalance: number;
  isRefreshing: boolean;
  refreshSolBalance: () => Promise<void>;
  cash: number;
  positions: PaperPosition[];
  activities: WalletActivity[];
  summary: PaperSummary;
  copiedTraders: string[];
  placePrediction: (input: PlacePredictionInput) => PredictionResult;
  withdraw: (amount: number) => PredictionResult;
  toggleCopiedTrader: (traderId: string) => void;
  getRecoveryPhrase: () => Promise<string | null>;
  restoreFromMnemonic: (mnemonic: string) => Promise<void>;
};

const WalletContext = createContext<WalletContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  const raw = kv.getString(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [address, setAddress] = useState('');
  const [isNewWallet, setIsNewWallet] = useState(false);
  const [solBalance, setSolBalance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [cash, setCash] = useState<number>(() =>
    kv.getNumber(StorageKeys.paperBalance) ?? 10_485.1
  );
  const [positions, setPositions] = useState<PaperPosition[]>(() =>
    readJson(StorageKeys.paperPositions, DEFAULT_POSITIONS)
  );
  const [activities, setActivities] = useState<WalletActivity[]>(() =>
    readJson(StorageKeys.activity, DEFAULT_ACTIVITY)
  );
  const [copiedTraders, setCopiedTraders] = useState<string[]>(() =>
    readJson<string[]>(StorageKeys.copiedTraders, ['frank', 'empt'])
  );

  useEffect(() => {
    let active = true;

    ensureWalletOnce()
      .then((wallet) => {
        if (!active) return;
        setAddress(wallet.address);
        setIsNewWallet(wallet.isNew);
        setReady(true);
      })
      .catch((error: unknown) => {
        console.warn('[wallet] Unable to create wallet', error);
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    kv.set(StorageKeys.paperBalance, cash);
  }, [cash]);

  useEffect(() => {
    kv.set(StorageKeys.paperPositions, JSON.stringify(positions));
  }, [positions]);

  useEffect(() => {
    kv.set(StorageKeys.activity, JSON.stringify(activities));
  }, [activities]);

  useEffect(() => {
    kv.set(StorageKeys.copiedTraders, JSON.stringify(copiedTraders));
  }, [copiedTraders]);

  const refreshSolBalance = useCallback(async () => {
    if (!address) return;
    setIsRefreshing(true);
    try {
      const balance = await fetchSolBalance(address);
      setSolBalance(balance);
    } catch {
      // Network failures should not block the wallet UI.
    } finally {
      setIsRefreshing(false);
    }
  }, [address]);

  useEffect(() => {
    if (!address) return;
    // Defer until after paint so the provider's first commit stays synchronous.
    const timeout = setTimeout(() => {
      void refreshSolBalance();
    }, 0);
    return () => clearTimeout(timeout);
  }, [address, refreshSolBalance]);

  const positionsValue = useMemo(
    () =>
      positions.reduce(
        (total, position) =>
          total + position.shares * (position.currentPrice / 100),
        0
      ),
    [positions]
  );

  const totalValue = cash + positionsValue;

  const summary = useMemo<PaperSummary>(
    () => ({
      cash,
      positionsValue,
      totalValue,
      totalReturnPercent: ((totalValue - STARTING_CAPITAL) / STARTING_CAPITAL) * 100,
      openPositions: positions.length,
    }),
    [cash, positions.length, positionsValue, totalValue]
  );

  const placePrediction = useCallback(
    (input: PlacePredictionInput): PredictionResult => {
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: 'Enter an amount greater than zero.' };
      }
      if (input.amount > cash) {
        return { ok: false, error: 'Not enough play balance.' };
      }

      const price = Math.min(99, Math.max(1, input.price));
      const shares = input.amount / (price / 100);

      const position: PaperPosition = {
        id: makeId('pos'),
        marketId: input.marketId,
        marketTitle: input.marketTitle,
        outcome: input.outcome,
        side: input.side,
        amount: input.amount,
        shares,
        entryPrice: price,
        currentPrice: price,
        createdAt: Date.now(),
        icon: input.icon,
      };

      setCash((current) => current - input.amount);
      setPositions((current) => [position, ...current]);
      setActivities((current) => [
        {
          id: makeId('act'),
          kind: 'prediction',
          title: 'Prediction placed',
          subtitle: `${input.marketTitle} · ${input.outcome}`,
          amount: -input.amount,
          createdAt: Date.now(),
        },
        ...current,
      ]);

      return { ok: true };
    },
    [cash]
  );

  const withdraw = useCallback(
    (amount: number): PredictionResult => {
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, error: 'Enter an amount greater than zero.' };
      }
      if (amount > cash) {
        return { ok: false, error: 'That amount is above your available balance.' };
      }

      setCash((current) => current - amount);
      setActivities((current) => [
        {
          id: makeId('act'),
          kind: 'withdraw',
          title: 'Withdrawal complete',
          subtitle: `To ${address.slice(0, 6)}…${address.slice(-4)}`,
          amount: -amount,
          createdAt: Date.now(),
        },
        ...current,
      ]);

      return { ok: true };
    },
    [address, cash]
  );

  const toggleCopiedTrader = useCallback((traderId: string) => {
    setCopiedTraders((current) =>
      current.includes(traderId)
        ? current.filter((id) => id !== traderId)
        : [...current, traderId]
    );
  }, []);

  const restoreFromMnemonic = useCallback(async (mnemonic: string) => {
    const wallet = await restoreWallet(mnemonic);
    setAddress(wallet.address);
    setIsNewWallet(false);
  }, []);

  const value = useMemo<WalletContextValue>(
    () => ({
      ready,
      address,
      isNewWallet,
      solBalance,
      isRefreshing,
      refreshSolBalance,
      cash,
      positions,
      activities,
      summary,
      copiedTraders,
      placePrediction,
      withdraw,
      toggleCopiedTrader,
      getRecoveryPhrase,
      restoreFromMnemonic,
    }),
    [
      ready,
      address,
      isNewWallet,
      solBalance,
      isRefreshing,
      refreshSolBalance,
      cash,
      positions,
      activities,
      summary,
      copiedTraders,
      placePrediction,
      withdraw,
      toggleCopiedTrader,
      restoreFromMnemonic,
    ]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
}
