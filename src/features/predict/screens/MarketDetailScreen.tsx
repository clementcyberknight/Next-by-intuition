import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bank,
  Clock,
  InfoCircle,
  NavArrowLeft,
  OpenNewWindow,
  ShareIos,
  StatsUpSquare,
} from 'iconoir-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { MarketGlyph } from '@/design/components/MarketGlyph';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import {
  LivePriceChart,
  type LivePricePoint,
} from '@/features/predict/components/LivePriceChart';
import {
  MultiOutcomeChart,
  type OutcomeSeries,
} from '@/features/predict/components/MultiOutcomeChart';
import { TradeSheet } from '@/features/predict/components/TradeSheet';
import type { Market, MarketOutcome } from '@/features/predict/domain/types';
import {
  fetchJupiterMarketById,
  fetchOutcomePriceHistory,
  type PriceHistoryPoint,
} from '@/services/api/jupiterApi';
import { fetchTokenSpotPrices } from '@/services/api/tokenInfoApi';
import { formatCompact } from '@/shared/utils/format';

const TIMEFRAMES = ['1H', '6H', '1D', '1W', '1M', 'MAX'] as const;
type Timeframe = (typeof TIMEFRAMES)[number];

const SERIES_COLORS = [palette.primary, palette.red, palette.green] as const;

// Verified Jupiter token mints for live 5m/15m Up-or-Down crypto markets
const LIVE_TOKEN_MINTS = {
  btc: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
  eth: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',
  sol: 'So11111111111111111111111111111111111111112',
  xrp: '6UpQcMAb5xMzxc7ZfPaVMgx3KqsvKZdT5U718BzD5We2',
  bnb: '9gP2kCy3wA1ctvYWQk75guqXuHfrEomqydHLtcTCqiLa',
  doge: 'DoGEV7LASBkQbibMc5k5vKnTZoMg423GpJ5QtJEGfm7R',
} as const;

function resolveLiveMint(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('ethereum') || /\beth\b/.test(lower)) return LIVE_TOKEN_MINTS.eth;
  if (lower.includes('solana') || /\bsol\b/.test(lower)) return LIVE_TOKEN_MINTS.sol;
  if (lower.includes('xrp')) return LIVE_TOKEN_MINTS.xrp;
  if (lower.includes('bnb')) return LIVE_TOKEN_MINTS.bnb;
  if (lower.includes('doge')) return LIVE_TOKEN_MINTS.doge;
  return LIVE_TOKEN_MINTS.btc;
}

function isLivePriceMarket(market: Market): boolean {
  const lower = market.title.toLowerCase();
  return (
    market.provider === 'bisonfi' ||
    lower.includes('up or down') ||
    lower.includes('5m') ||
    lower.includes('15m')
  );
}

function formatCents(value: number): string {
  return Number.isInteger(value) ? `${value}¢` : `${value.toFixed(1)}¢`;
}

function formatOutcomePct(value: number): string {
  if (value < 1) return '<1%';
  return `${Math.round(value)}%`;
}

function formatCountdown(targetMs: number | undefined, nowMs: number): string {
  if (!targetMs) return '04:59';
  const remaining = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildTimeSlots(baseMs: number): string[] {
  const slots: string[] = [];
  const stepMs = 5 * 60 * 1000;
  const start = Math.ceil(baseMs / stepMs) * stepMs;
  for (let i = 1; i <= 4; i += 1) {
    const d = new Date(start + i * stepMs);
    slots.push(
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
    );
  }
  return slots;
}

function splitUsdParts(value: number): { whole: string; cents: string } {
  const decimals = value >= 10 ? 2 : 4;
  const fixed = value.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  return {
    whole: `$${Number(intPart).toLocaleString('en-US')}`,
    cents: `.${decPart ?? '00'}`,
  };
}

function formatFullDate(timestampMs: number | undefined, fallback: string): string {
  if (!timestampMs) return fallback;
  const d = new Date(timestampMs);
  if (!Number.isFinite(d.getTime())) return fallback;
  return d.toDateString();
}

export function MarketDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; outcome?: string; side?: string }>();
  const insets = useSafeAreaInsets();
  const marketId = params.id ?? '';
  const initialSide: 'YES' | 'NO' = params.side === 'NO' ? 'NO' : 'YES';

  const [reloadTick, setReloadTick] = useState(0);
  const [marketState, setMarketState] = useState<{
    market: Market | null;
    loading: boolean;
    error: string | null;
  }>({
    market: null,
    loading: Boolean(marketId),
    error: marketId ? null : 'Missing market ID.',
  });

  useEffect(() => {
    if (!marketId) return;
    let active = true;

    fetchJupiterMarketById(marketId)
      .then((fetched) => {
        if (!active) return;
        setMarketState({ market: fetched, loading: false, error: null });
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Unable to load Jupiter market.';
        console.error('[market-detail] Failed to load market:', err);
        if (!active) return;
        setMarketState({ market: null, loading: false, error: msg });
      });

    return () => {
      active = false;
    };
  }, [marketId, reloadTick]);

  // Standard market state (Fed Decision UX)
  const [timeframe, setTimeframe] = useState<Timeframe>('1M');
  const [activeTab, setActiveTab] = useState<'Outcomes' | 'About'>('Outcomes');

  // Live price market state (BTC Up or Down 5m UX)
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedSlot, setSelectedSlot] = useState<string>('live');
  const [livePoints, setLivePoints] = useState<LivePricePoint[]>([]);
  const [targetPrice, setTargetPrice] = useState<number | null>(null);

  // Trade Sheet state
  const [selectedOutcome, setSelectedOutcome] = useState<MarketOutcome | null>(null);
  const [selectedSide, setSelectedSide] = useState<'YES' | 'NO'>(initialSide);
  const [tradeVisible, setTradeVisible] = useState(false);

  // Real historical price series per outcome for the selected timeframe
  const [historyByOutcome, setHistoryByOutcome] = useState<Record<string, PriceHistoryPoint[]>>({});

  const market = marketState.market;
  const isLiveMode = market ? isLivePriceMarket(market) : false;

  useEffect(() => {
    if (!market || isLiveMode) return;
    const topOutcomes = market.outcomes.slice(0, 3);
    let active = true;

    Promise.allSettled(
      topOutcomes.map(async (outcome) => {
        if (!outcome.clobTokenId) return { id: outcome.id, points: [] as PriceHistoryPoint[] };
        const points = await fetchOutcomePriceHistory(outcome.clobTokenId, timeframe);
        return { id: outcome.id, points };
      }),
    ).then((results) => {
      if (!active) return;
      const next: Record<string, PriceHistoryPoint[]> = {};
      for (const r of results) {
        if (r.status === 'fulfilled') {
          next[r.value.id] = r.value.points;
        }
      }
      setHistoryByOutcome(next);
    });

    return () => {
      active = false;
    };
  }, [isLiveMode, market, timeframe]);

  // Live 1s countdown & spot price polling for Live Up/Down markets
  useEffect(() => {
    if (!isLiveMode || !market) return;
    const mint = resolveLiveMint(market.title);
    let active = true;

    const tick = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    const pollPrice = async () => {
      try {
        const res = await fetchTokenSpotPrices([mint]);
        const entry = res[mint];
        if (!active || !entry || !Number.isFinite(entry.usdPrice)) return;
        const price = entry.usdPrice;
        const now = new Date();
        const label = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        setTargetPrice((prev) => prev ?? price);
        setLivePoints((prev) => [...prev.slice(-39), { price, timeLabel: label }]);
      } catch (err: unknown) {
        console.error('[market-detail] Live price poll failed:', err);
      }
    };

    void pollPrice();
    const priceInterval = setInterval(() => void pollPrice(), 4000);

    return () => {
      active = false;
      clearInterval(tick);
      clearInterval(priceInterval);
    };
  }, [isLiveMode, market]);

  const openTrade = useCallback((outcome: MarketOutcome, side: 'YES' | 'NO') => {
    setSelectedOutcome(outcome);
    setSelectedSide(side);
    setTradeVisible(true);
  }, []);

  const handleShare = useCallback(() => {
    if (!market) return;
    void Share.share({
      message: `${market.title} on Next`,
    });
  }, [market]);

  const timeSlots = useMemo(() => buildTimeSlots(nowMs), [nowMs]);

  const multiSeries = useMemo<OutcomeSeries[]>(() => {
    if (!market) return [];
    return market.outcomes.slice(0, 3).map((outcome, idx) => {
      const history = historyByOutcome[outcome.id];
      const pts =
        history && history.length >= 2
          ? history.map((h) => h.pct)
          : [outcome.price, outcome.price];
      return {
        id: outcome.id,
        label: outcome.label,
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
        currentPercent: outcome.price,
        points: pts,
      };
    });
  }, [historyByOutcome, market]);

  const xDateLabels = useMemo(() => {
    const firstId = market?.outcomes[0]?.id;
    const sample = firstId ? historyByOutcome[firstId] : undefined;
    if (sample && sample.length >= 4) {
      const formatTs = (sec: number) => {
        const d = new Date(sec * 1000);
        if (timeframe === '1H' || timeframe === '6H' || timeframe === '1D') {
          return d.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          });
        }
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      };
      const indices = [0, 0.25, 0.5, 0.75].map((p) =>
        Math.min(sample.length - 1, Math.floor((sample.length - 1) * p)),
      );
      return [...indices.map((i) => formatTs(sample[i].t)), 'Now'];
    }
    if (timeframe === '1H') return ['60m', '45m', '30m', '15m', 'Now'];
    if (timeframe === '6H') return ['6h', '4h', '3h', '1h', 'Now'];
    if (timeframe === '1D') return ['24h', '18h', '12h', '6h', 'Now'];
    if (timeframe === '1W') return ['7d', '5d', '3d', '1d', 'Now'];
    if (timeframe === '1M') return ['30d', '22d', '15d', '7d', 'Now'];
    return ['Start', 'Now'];
  }, [historyByOutcome, market, timeframe]);

  if (marketState.loading || !market) {
    return (
      <AppScreen edges={['top']} style={styles.screen}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.circleBtn}
          >
            <NavArrowLeft width={20} height={20} color={palette.white} strokeWidth={2} />
          </Pressable>
        </View>
        <View style={styles.centerState}>
          {marketState.loading ? (
            <>
              <ActivityIndicator color={palette.primary} />
              <AppText variant="caption" color="textSecondary">
                Loading Jupiter market…
              </AppText>
            </>
          ) : (
            <>
              <AppText variant="heading">Couldn&apos;t load market</AppText>
              <AppText variant="body" color="textSecondary" align="center">
                {marketState.error ?? 'Market not found.'}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry"
                onPress={() => setReloadTick((t) => t + 1)}
                style={styles.retryBtn}
              >
                <AppText variant="label" color="white">
                  Try again
                </AppText>
              </Pressable>
            </>
          )}
        </View>
      </AppScreen>
    );
  }

  const primaryOutcome = market.outcomes[0];
  const secondaryOutcome = market.outcomes.length >= 2 ? market.outcomes[1] : undefined;
  const activeOutcome = selectedOutcome ?? primaryOutcome;
  const upCents = primaryOutcome?.price ?? 50;
  const downCents = secondaryOutcome
    ? secondaryOutcome.price
    : (primaryOutcome?.noPrice ?? Math.max(0.1, 100 - upCents));

  // ── 1. LIVE BITCOIN-STYLE MARKET UX (Screenshots 1 & 3) ─────────────
  if (isLiveMode) {
    const currentPrice = livePoints[livePoints.length - 1]?.price ?? targetPrice ?? 0;
    const beatPrice = targetPrice ?? currentPrice;
    const delta = currentPrice - beatPrice;
    const beatParts = splitUsdParts(beatPrice);
    const currParts = splitUsdParts(currentPrice);

    return (
      <AppScreen edges={['top']} style={styles.screen}>
        {/* Top Back + Share */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.circleBtn}
          >
            <NavArrowLeft width={20} height={20} color={palette.white} strokeWidth={2} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share market"
            onPress={handleShare}
            style={styles.circleBtn}
          >
            <ShareIos width={19} height={19} color={palette.white} strokeWidth={1.9} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.liveContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Icon + Title + Date subtitle */}
          <View style={styles.liveHeroRow}>
            <View style={styles.liveIconBox}>
              {market.imageUrl ? (
                <Image
                  source={{ uri: market.imageUrl }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
              ) : (
                <MarketGlyph glyph={market.glyph} accent={palette.primary} size={46} />
              )}
            </View>
            <View style={styles.liveTitleCol}>
              <AppText style={styles.liveTitle} numberOfLines={2}>
                {market.title}
              </AppText>
              <View style={styles.liveDateRow}>
                <AppText style={styles.liveDateText}>
                  {formatFullDate(market.closeTimestamp, market.closes)}
                </AppText>
                <InfoCircle width={14} height={14} color={palette.textTertiary} strokeWidth={1.8} />
              </View>
            </View>
          </View>

          {/* Horizontal Live countdown + upcoming 5m slots */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.slotStrip}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectedSlot('live')}
              style={[
                styles.liveSlotPill,
                selectedSlot === 'live' && styles.liveSlotPillActive,
              ]}
            >
              <View style={styles.liveSlotDot} />
              <AppText style={styles.liveSlotLabel}>
                Live {formatCountdown(market.closeTimestamp, nowMs)}
              </AppText>
            </Pressable>

            {timeSlots.map((slot) => (
              <Pressable
                key={slot}
                accessibilityRole="button"
                onPress={() => setSelectedSlot(slot)}
                style={[
                  styles.timeSlotPill,
                  selectedSlot === slot && styles.timeSlotPillActive,
                ]}
              >
                <AppText
                  style={[
                    styles.timeSlotText,
                    selectedSlot === slot && styles.timeSlotTextActive,
                  ]}
                >
                  {slot}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>

          {/* Price to beat | Current price +$delta */}
          <View style={styles.priceHeaderRow}>
            <View style={styles.priceCol}>
              <AppText style={styles.priceLabel}>Price to beat</AppText>
              <View style={styles.priceValueRow}>
                <AppText style={styles.priceWhole}>{beatParts.whole}</AppText>
                <AppText style={styles.priceCents}>{beatParts.cents}</AppText>
              </View>
            </View>

            <View style={styles.priceCol}>
              <View style={styles.currentLabelRow}>
                <AppText style={styles.currentLabel}>Current price</AppText>
                <AppText
                  style={[
                    styles.deltaText,
                    { color: delta >= 0 ? palette.green : palette.red },
                  ]}
                >
                  {delta >= 0 ? '+' : '-'}${Math.abs(delta).toFixed(2)}
                </AppText>
              </View>
              <View style={styles.priceValueRow}>
                <AppText style={styles.currentWhole}>{currParts.whole}</AppText>
                <AppText style={styles.currentCents}>{currParts.cents}</AppText>
              </View>
            </View>
          </View>

          {/* Interactive Live Price Chart with Target line + right Y-axis */}
          <LivePriceChart
            points={livePoints}
            targetPrice={beatPrice}
            accentColor={palette.primary}
            height={285}
          />
        </ScrollView>

        {/* Bottom Sticky Up · X¢ | Down · Y¢ pills (Screenshot 1) */}
        <View
          style={[
            styles.liveFooterBar,
            { paddingBottom: Math.max(insets.bottom + 8, 16) },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => openTrade(primaryOutcome, 'YES')}
            style={[styles.dualPill, styles.upPill]}
          >
            <AppText style={[styles.dualPillText, { color: palette.green }]}>
              Up · {formatCents(upCents)}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              secondaryOutcome
                ? openTrade(secondaryOutcome, 'YES')
                : openTrade(primaryOutcome, 'NO')
            }
            style={[styles.dualPill, styles.downPill]}
          >
            <AppText style={[styles.dualPillText, { color: palette.red }]}>
              Down · {formatCents(downCents)}
            </AppText>
          </Pressable>
        </View>

        <TradeSheet
          visible={tradeVisible}
          market={market}
          outcome={activeOutcome}
          side={selectedSide}
          isUpDown
          onClose={() => setTradeVisible(false)}
        />
      </AppScreen>
    );
  }

  // ── 2. STANDARD FED DECISION-STYLE MARKET UX (Screenshots 2, 4, 5, 6) ──
  return (
    <AppScreen edges={['top']} style={styles.screen}>
      {/* Compact Header: Back + Square Thumb + Title + Share (Screenshot 2) */}
      <View style={styles.fedTopBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={styles.circleBtn}
        >
          <NavArrowLeft width={20} height={20} color={palette.white} strokeWidth={2} />
        </Pressable>

        <View style={styles.fedHeaderMid}>
          <View style={styles.fedThumb}>
            {market.imageUrl ? (
              <Image
                source={{ uri: market.imageUrl }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            ) : (
              <MarketGlyph glyph={market.glyph} accent={palette.primary} size={38} />
            )}
          </View>
          <AppText style={styles.fedHeaderTitle} numberOfLines={2}>
            {market.title}
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share market"
          onPress={handleShare}
          style={styles.circleBtn}
        >
          <ShareIos width={19} height={19} color={palette.white} strokeWidth={1.9} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.fedContent,
          { paddingBottom: Math.max(insets.bottom + 28, 40) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Multi-outcome chart with colored dot legend (Screenshot 2) */}
        <MultiOutcomeChart series={multiSeries} xLabels={xDateLabels} height={176} />

        {/* Timeframe pills: 1H 6H 1D 1W 1M MAX */}
        <View style={styles.tfRow}>
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf;
            return (
              <Pressable
                key={tf}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setTimeframe(tf)}
                style={[styles.tfPill, active && styles.tfPillActive]}
              >
                <AppText style={[styles.tfText, active && styles.tfTextActive]}>
                  {tf}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {/* Underline Tabs: Outcomes | About (Screenshots 2, 5, 6) */}
        <View style={styles.tabBar}>
          {(['Outcomes', 'About'] as const).map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setActiveTab(tab)}
                style={styles.tabItem}
              >
                <AppText style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {tab}
                </AppText>
                {active ? <View style={styles.tabUnderline} /> : null}
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'Outcomes' ? (
          /* Outcomes stacked cards (Screenshot 5) */
          <View style={styles.outcomesList}>
            {market.outcomes.map((outcome) => {
              const yesPrice = outcome.price;
              const noPrice = outcome.noPrice ?? Math.max(0.1, Math.round((100 - yesPrice) * 10) / 10);
              const vol = outcome.volume ?? market.volume;
              const outcomeThumb =
                outcome.imageUrl && outcome.imageUrl !== market.imageUrl
                  ? outcome.imageUrl
                  : market.outcomes.length === 1
                    ? market.imageUrl
                    : null;
              return (
                <View key={outcome.id} style={styles.outcomeCard}>
                  <View style={styles.outcomeTop}>
                    {outcomeThumb ? (
                      <View style={styles.outcomeThumb}>
                        <Image
                          source={{ uri: outcomeThumb }}
                          style={StyleSheet.absoluteFill}
                          contentFit="cover"
                          transition={200}
                        />
                      </View>
                    ) : null}

                    <View style={styles.outcomeMeta}>
                      <AppText style={styles.outcomeTitle} numberOfLines={2}>
                        {outcome.label}
                      </AppText>
                      <AppText style={styles.outcomeVol}>
                        ${formatCompact(vol)} Vol.
                      </AppText>
                    </View>

                    <AppText style={styles.outcomePct}>
                      {formatOutcomePct(yesPrice)}
                    </AppText>
                  </View>

                  <View style={styles.outcomeButtons}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openTrade(outcome, 'YES')}
                      style={[styles.dualPill, styles.upPill]}
                    >
                      <AppText style={[styles.dualPillText, { color: palette.green }]}>
                        Yes · {formatCents(yesPrice)}
                      </AppText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openTrade(outcome, 'NO')}
                      style={[styles.dualPill, styles.downPill]}
                    >
                      <AppText style={[styles.dualPillText, { color: palette.red }]}>
                        No · {formatCents(noPrice)}
                      </AppText>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          /* About tab (Screenshot 6) */
          <View style={styles.aboutSection}>
            <View style={styles.metaTable}>
              <View style={styles.metaRow}>
                <View style={styles.metaLeft}>
                  <StatsUpSquare width={18} height={18} color={palette.textSecondary} strokeWidth={1.7} />
                  <AppText style={styles.metaLabel}>Volume</AppText>
                </View>
                <AppText style={styles.metaValue}>${formatCompact(market.volume)}</AppText>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaLeft}>
                  <Clock width={18} height={18} color={palette.textSecondary} strokeWidth={1.7} />
                  <AppText style={styles.metaLabel}>End date</AppText>
                </View>
                <AppText style={styles.metaValue}>
                  {formatFullDate(market.closeTimestamp, market.closes)}
                </AppText>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaLeft}>
                  <Bank width={18} height={18} color={palette.textSecondary} strokeWidth={1.7} />
                  <AppText style={styles.metaLabel}>Resolution details</AppText>
                </View>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => void Linking.openURL('https://jup.ag/prediction')}
                  style={styles.metaLink}
                >
                  <AppText style={styles.metaLinkText}>
                    {market.provider === 'polymarket' ? 'Polymarket' : 'Jupiter'}
                  </AppText>
                  <OpenNewWindow width={14} height={14} color={palette.primary} strokeWidth={2} />
                </Pressable>
              </View>
            </View>

            <View style={styles.aboutDivider} />

            <AppText style={styles.aboutBody}>
              {market.description ??
                'This prediction market settles on-chain via Jupiter Prediction Markets based on the official resolution source.'}
            </AppText>
          </View>
        )}
      </ScrollView>

      <TradeSheet
        visible={tradeVisible}
        market={market}
        outcome={activeOutcome}
        side={selectedSide}
        onClose={() => setTradeVisible(false)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.primary,
  },

  // ── Live BTC-style layout ───────────────────────────────────────────
  liveContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 18,
  },
  liveHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  liveIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveTitleCol: {
    flex: 1,
    gap: 3,
  },
  liveTitle: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 20,
    lineHeight: 24,
    color: palette.white,
  },
  liveDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDateText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 17,
    color: palette.textSecondary,
  },
  slotStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  liveSlotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  liveSlotPillActive: {
    backgroundColor: palette.greenMuted,
    borderColor: palette.green,
  },
  liveSlotDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: palette.green,
  },
  liveSlotLabel: {
    fontFamily: Fonts.displayMedium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.white,
  },
  timeSlotPill: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: palette.surface,
  },
  timeSlotPillActive: {
    backgroundColor: palette.primaryMuted,
    borderWidth: 1,
    borderColor: palette.primary,
  },
  timeSlotText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.textSecondary,
  },
  timeSlotTextActive: {
    color: palette.white,
  },
  priceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 2,
  },
  priceCol: {
    flex: 1,
    gap: 4,
  },
  priceLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.textSecondary,
  },
  currentLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currentLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.primaryLight,
  },
  deltaText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 13,
    lineHeight: 16,
  },
  priceValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceWhole: {
    fontFamily: Fonts.displayBold,
    fontSize: 28,
    lineHeight: 33,
    color: palette.white,
    letterSpacing: -0.6,
  },
  priceCents: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 18,
    lineHeight: 24,
    color: palette.textSecondary,
  },
  currentWhole: {
    fontFamily: Fonts.displayBold,
    fontSize: 28,
    lineHeight: 33,
    color: palette.primary,
    letterSpacing: -0.6,
  },
  currentCents: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 18,
    lineHeight: 24,
    color: palette.primaryLight,
  },
  liveFooterBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
    backgroundColor: palette.black,
  },

  // ── Standard Fed-style layout ───────────────────────────────────────
  fedTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  fedHeaderMid: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fedThumb: {
    width: 38,
    height: 38,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fedHeaderTitle: {
    flex: 1,
    fontFamily: Fonts.displaySemibold,
    fontSize: 17,
    lineHeight: 21,
    color: palette.white,
  },
  fedContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 18,
  },
  tfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tfPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  tfPillActive: {
    backgroundColor: palette.surfaceSoft,
  },
  tfText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.textTertiary,
  },
  tfTextActive: {
    color: palette.white,
  },
  tabBar: {
    flexDirection: 'row',
    gap: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  tabItem: {
    paddingBottom: 10,
    position: 'relative',
  },
  tabLabel: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 20,
    color: palette.textTertiary,
  },
  tabLabelActive: {
    fontFamily: Fonts.semibold,
    color: palette.white,
  },
  tabUnderline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
    backgroundColor: palette.white,
    borderRadius: 1,
  },
  outcomesList: {
    gap: 12,
  },
  outcomeCard: {
    borderRadius: 18,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 14,
    gap: 14,
  },
  outcomeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  outcomeThumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: palette.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outcomeMeta: {
    flex: 1,
    gap: 2,
  },
  outcomeTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: palette.white,
  },
  outcomeVol: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 17,
    color: palette.textTertiary,
  },
  outcomePct: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 20,
    lineHeight: 24,
    color: palette.white,
  },
  outcomeButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  dualPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upPill: {
    backgroundColor: palette.greenMuted,
  },
  downPill: {
    backgroundColor: palette.redMuted,
  },
  dualPillText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 15,
    lineHeight: 19,
  },
  aboutSection: {
    gap: 16,
  },
  metaTable: {
    gap: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaLabel: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 20,
    color: palette.textSecondary,
  },
  metaValue: {
    fontFamily: Fonts.displayMedium,
    fontSize: 15,
    lineHeight: 20,
    color: palette.white,
  },
  metaLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaLinkText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: palette.primary,
  },
  aboutDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border,
  },
  aboutBody: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    color: palette.textSecondary,
  },
});
