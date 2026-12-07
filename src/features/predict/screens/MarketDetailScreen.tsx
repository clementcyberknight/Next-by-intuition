import { useLocalSearchParams } from 'expo-router';
import {
  Bookmark,
  BookmarkSolid,
  Clock,
  InfoCircle,
  NavArrowDown,
  ShareIos,
  StatsUpSquare,
  User,
} from 'iconoir-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { IconButton } from '@/design/components/IconButton';
import { LiveDot } from '@/design/components/LiveDot';
import { MarketGlyph } from '@/design/components/MarketGlyph';
import { PressableScale } from '@/design/components/PressableScale';
import { ScreenHeader } from '@/design/components/ScreenHeader';
import { SegmentedControl } from '@/design/components/SegmentedControl';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import { MarketChart } from '@/features/predict/components/MarketChart';
import { TradeSheet } from '@/features/predict/components/TradeSheet';
import { getMarket } from '@/features/predict/data/markets';
import type { MarketOutcome } from '@/features/predict/domain/types';
import { useToast } from '@/shared/providers/ToastProvider';
import { formatCompact } from '@/shared/utils/format';

const TIMEFRAMES = [
  { value: '1H', label: '1H' },
  { value: '6H', label: '6H' },
  { value: '1D', label: '1D' },
  { value: '1W', label: '1W' },
  { value: 'ALL', label: 'ALL' },
];

export function MarketDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; outcome?: string; side?: string }>();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const market = getMarket(params.id ?? 'fed-december');
  const requestedOutcome =
    market.outcomes.find((outcome) => outcome.id === params.outcome) ?? market.outcomes[0];
  const initialSide: 'YES' | 'NO' = params.side === 'NO' ? 'NO' : 'YES';
  const initialOutcome: MarketOutcome =
    initialSide === 'NO'
      ? {
          id: `${requestedOutcome.id}-no`,
          label: `No · ${requestedOutcome.label}`,
          price: 100 - requestedOutcome.price,
        }
      : requestedOutcome;

  const [selectedOutcome, setSelectedOutcome] = useState<MarketOutcome>(initialOutcome);
  const [selectedSide, setSelectedSide] = useState<'YES' | 'NO'>(initialSide);
  const [tradeVisible, setTradeVisible] = useState(false);
  const [timeframe, setTimeframe] = useState('1D');
  const [saved, setSaved] = useState(false);

  const topOutcome = market.outcomes[0];
  const noOutcome: MarketOutcome = {
    id: `${topOutcome.id}-no`,
    label: 'No',
    price: 100 - topOutcome.price,
  };
  const isBinary = market.outcomes.length === 2;

  const openTrade = (outcome: MarketOutcome, side: 'YES' | 'NO' = 'YES') => {
    setSelectedOutcome(outcome);
    setSelectedSide(side);
    setTradeVisible(true);
  };

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScreenHeader
        title="Market"
        subtitle={market.category}
        right={
          <View style={styles.headerActions}>
            <IconButton
              accessibilityLabel={saved ? 'Remove bookmark' : 'Bookmark market'}
              onPress={() => {
                setSaved((current) => !current);
                showToast(saved ? 'Removed from watchlist' : 'Added to watchlist');
              }}
            >
              {saved ? (
                <BookmarkSolid width={18} height={18} color={palette.primary} fill={palette.primary} />
              ) : (
                <Bookmark width={18} height={18} color={palette.white} strokeWidth={1.8} />
              )}
            </IconButton>
            <IconButton
              accessibilityLabel="Share market"
              onPress={() => {
                void Share.share({
                  message: `${market.title} — ${topOutcome.price}% on Next.`,
                });
              }}
            >
              <ShareIos width={18} height={18} color={palette.white} strokeWidth={1.8} />
            </IconButton>
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View style={styles.heroMeta}>
            <MarketGlyph glyph={market.glyph} accent={market.accent} size={48} />
            <View style={styles.heroBadges}>
              <View style={styles.categoryPill}>
                <AppText style={styles.categoryText}>{market.category}</AppText>
              </View>
              {market.live ? (
                <View style={styles.livePill}>
                  <LiveDot color={palette.red} size={5} />
                  <AppText style={styles.liveText}>LIVE</AppText>
                  {market.liveTimer ? (
                    <AppText style={styles.liveTimer}>{market.liveTimer}</AppText>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>

          <AppText variant="title" style={styles.title}>
            {market.title}
          </AppText>

          <View style={styles.priceRow}>
            <AppText variant="hero" style={styles.price}>
              {topOutcome.price}%
            </AppText>
            <View style={styles.priceCopy}>
              <AppText variant="label" color="textSecondary">
                {topOutcome.label}
              </AppText>
              <AppText
                variant="caption"
                style={{ color: market.change >= 0 ? palette.green : palette.red }}
              >
                {market.change >= 0 ? '+' : ''}
                {market.change}% today
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.chartCard}>
          <MarketChart
            data={market.sparkline}
            color={market.accent}
            lowLabel={`${Math.min(...market.sparkline)}%`}
            highLabel={`${Math.max(...market.sparkline)}%`}
          />
          <View style={styles.timeframes}>
            <SegmentedControl
              options={TIMEFRAMES}
              value={timeframe}
              onChange={setTimeframe}
              compact
            />
          </View>
        </View>

        <View style={styles.statsRow}>
          <Stat
            icon={<StatsUpSquare width={15} height={15} color={palette.textTertiary} strokeWidth={1.8} />}
            label="24h volume"
            value={`$${formatCompact(market.volume)}`}
          />
          <Stat
            icon={<User width={15} height={15} color={palette.textTertiary} strokeWidth={1.8} />}
            label="Traders"
            value={formatCompact(market.traders)}
          />
          <Stat
            icon={<Clock width={15} height={15} color={palette.textTertiary} strokeWidth={1.8} />}
            label="Closes"
            value={market.closes}
          />
        </View>

        <View style={styles.sectionHead}>
          <AppText variant="subtitle">Make a prediction</AppText>
          <AppText variant="caption" color="textTertiary">
            {market.frequency}
          </AppText>
        </View>

        <View style={styles.outcomeList}>
          {market.outcomes.map((outcome, index) => (
            <Pressable
              key={outcome.id}
              accessibilityRole="button"
              accessibilityLabel={`Predict ${outcome.label} at ${outcome.price} cents`}
              onPress={() => openTrade(outcome, 'YES')}
              style={({ pressed }) => [styles.outcomeRow, pressed && styles.pressed]}
            >
              <View style={styles.outcomeTop}>
                <View style={styles.outcomeName}>
                  <View
                    style={[
                      styles.outcomeIndex,
                      { backgroundColor: index === 0 ? market.accent : 'rgba(255,255,255,0.08)' },
                    ]}
                  >
                    <AppText
                      style={[
                        styles.outcomeIndexText,
                        { color: index === 0 ? palette.white : palette.textSecondary },
                      ]}
                    >
                      {index + 1}
                    </AppText>
                  </View>
                  <AppText style={styles.outcomeLabel} numberOfLines={1}>
                    {outcome.label}
                  </AppText>
                </View>
                <AppText style={styles.outcomePercent}>{outcome.price}%</AppText>
                <View style={styles.buyChip}>
                  <AppText style={styles.buyChipText}>{outcome.price}¢</AppText>
                  <NavArrowDown width={14} height={14} color={palette.white} strokeWidth={2} />
                </View>
              </View>
              <View style={styles.bar}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${outcome.price}%`,
                      backgroundColor: index === 0 ? market.accent : 'rgba(255,255,255,0.28)',
                    },
                  ]}
                />
              </View>
            </Pressable>
          ))}
        </View>

        {isBinary ? (
          <View style={styles.binaryQuickRow}>
            <PressableScale
              onPress={() => openTrade(market.outcomes[0], 'YES')}
              style={[styles.binaryQuick, { backgroundColor: palette.greenMuted }]}
            >
              <AppText style={[styles.binaryQuickLabel, { color: palette.green }]}>
                Yes · {market.outcomes[0].price}¢
              </AppText>
            </PressableScale>
            <PressableScale
              onPress={() => openTrade(market.outcomes[1], 'YES')}
              style={[styles.binaryQuick, { backgroundColor: palette.redMuted }]}
            >
              <AppText style={[styles.binaryQuickLabel, { color: palette.red }]}>
                No · {market.outcomes[1].price}¢
              </AppText>
            </PressableScale>
          </View>
        ) : null}

        <View style={styles.aboutCard}>
          <View style={styles.aboutHead}>
            <InfoCircle width={18} height={18} color={palette.textSecondary} strokeWidth={1.8} />
            <AppText variant="heading">About this market</AppText>
          </View>
          <AppText variant="body" color="textSecondary">
            {market.description}
          </AppText>
          <View style={styles.rule} />
          <View style={styles.ruleRow}>
            <AppText variant="caption" color="textTertiary">
              Resolution
            </AppText>
            <AppText variant="caption" style={styles.ruleValue}>
              Official source · reviewed by Next
            </AppText>
          </View>
          <View style={styles.ruleRow}>
            <AppText variant="caption" color="textTertiary">
              Market type
            </AppText>
            <AppText variant="caption" style={styles.ruleValue}>
              {market.frequency} · {market.outcomes.length} outcomes
            </AppText>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.sticky, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.stickyCopy}>
          <AppText variant="micro" color="textTertiary">
            {topOutcome.label.toUpperCase()}
          </AppText>
          <AppText style={styles.stickyPrice}>{topOutcome.price}¢</AppText>
        </View>
        <PressableScale
          onPress={() => openTrade(topOutcome, 'YES')}
          accessibilityRole="button"
          accessibilityLabel={`Bet yes on ${topOutcome.label}`}
          style={[styles.tradeButton, { backgroundColor: palette.green }]}
        >
          <AppText style={[styles.tradeButtonText, { color: palette.black }]}>
            Yes
          </AppText>
        </PressableScale>
        <PressableScale
          onPress={() =>
            isBinary ? openTrade(market.outcomes[1], 'YES') : openTrade(noOutcome, 'NO')
          }
          accessibilityRole="button"
          accessibilityLabel="Bet no on the leading outcome"
          style={[styles.tradeButton, { backgroundColor: palette.red }]}
        >
          <AppText style={[styles.tradeButtonText, { color: palette.black }]}>
            No
          </AppText>
        </PressableScale>
      </View>

      <TradeSheet
        visible={tradeVisible}
        market={market}
        outcome={selectedOutcome}
        side={selectedSide}
        onClose={() => setTradeVisible(false)}
      />
    </AppScreen>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.stat}>
      {icon}
      <AppText style={styles.statValue} numberOfLines={1}>
        {value}
      </AppText>
      <AppText variant="micro" color="textTertiary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 7,
    marginLeft: 'auto',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 130,
    gap: 17,
  },
  hero: {
    gap: 13,
    paddingTop: 4,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  categoryPill: {
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.textSecondary,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radius.pill,
    backgroundColor: palette.redMuted,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  liveText: {
    fontFamily: Fonts.bold,
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 0.7,
    color: palette.red,
  },
  liveTimer: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 9,
    lineHeight: 12,
    color: palette.red,
  },
  title: {
    fontSize: 27,
    lineHeight: 32,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  price: {
    fontSize: 52,
    lineHeight: 54,
  },
  priceCopy: {
    paddingBottom: 7,
    gap: 3,
  },
  chartCard: {
    borderRadius: 22,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 14,
    paddingTop: 16,
    gap: 12,
  },
  timeframes: {
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 11,
    gap: 4,
  },
  statValue: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 13,
    lineHeight: 17,
    color: palette.offWhite,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  outcomeList: {
    gap: 8,
  },
  outcomeRow: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 12,
    gap: 9,
  },
  outcomeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  outcomeName: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  outcomeIndex: {
    width: 23,
    height: 23,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outcomeIndexText: {
    fontFamily: Fonts.displayBold,
    fontSize: 10,
    lineHeight: 13,
  },
  outcomeLabel: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: palette.offWhite,
  },
  outcomePercent: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 14,
    lineHeight: 18,
    color: palette.offWhite,
  },
  buyChip: {
    height: 28,
    borderRadius: 10,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: palette.primary,
  },
  buyChipText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 10,
    lineHeight: 13,
    color: palette.white,
  },
  bar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
  },
  binaryQuickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  binaryQuick: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  binaryQuickLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 17,
  },
  aboutCard: {
    borderRadius: 20,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 16,
    gap: 10,
  },
  aboutHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border,
    marginVertical: 2,
  },
  ruleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  ruleValue: {
    flex: 1,
    textAlign: 'right',
    color: 'rgba(255,255,255,0.76)',
  },
  sticky: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: 'rgba(10,10,11,0.97)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
  stickyCopy: {
    width: 64,
    gap: 1,
  },
  stickyPrice: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 18,
    lineHeight: 22,
    color: palette.offWhite,
  },
  tradeButton: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tradeButtonText: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.8,
  },
});
