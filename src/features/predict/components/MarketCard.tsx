import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Clock, NavArrowRight } from 'iconoir-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { MarketGlyph } from '@/design/components/MarketGlyph';
import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import type { Market } from '@/features/predict/domain/types';
import { formatCompact } from '@/shared/utils/format';

export function MarketCard({ market }: { market: Market }) {
  const router = useRouter();
  const isBinary = market.outcomes.length === 2;
  const topOutcome = market.outcomes[0];

  const open = (outcomeId?: string, side: 'YES' | 'NO' = 'YES') => {
    router.push({
      pathname: '/(app)/market/[id]',
      params: { id: market.id, outcome: outcomeId ?? '', side },
    } as never);
  };

  return (
    <View style={styles.card}>
      <PressableScale
        onPress={() => open()}
        style={styles.header}
        accessibilityLabel={`Open ${market.title}`}
      >
        {market.imageUrl ? (
          <Image
            source={{ uri: market.imageUrl }}
            style={styles.thumb}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <MarketGlyph glyph={market.glyph} accent={market.accent} size={40} />
        )}
        <View style={styles.headerCopy}>
          <View style={styles.titleRow}>
            <AppText style={styles.title} numberOfLines={2}>
              {market.title}
            </AppText>
          </View>
          <View style={styles.metaRow}>
            {market.volume > 0 ? (
              <>
                <AppText variant="caption" color="textTertiary">
                  ${formatCompact(market.volume)} Vol.
                </AppText>
                <View style={styles.metaDot} />
              </>
            ) : null}
            <Clock width={11} height={11} color={palette.textTertiary} strokeWidth={1.8} />
            <AppText variant="caption" color="textTertiary">
              {market.closes}
            </AppText>
          </View>
        </View>
        <NavArrowRight width={18} height={18} color={palette.textTertiary} strokeWidth={1.8} />
      </PressableScale>

      {isBinary ? (
        <View style={styles.binaryRow}>
          {market.outcomes.map((outcome, index) => {
            const positive = index === 0;
            return (
              <PressableScale
                key={outcome.id}
                onPress={() => open(outcome.id)}
                style={[
                  styles.binaryButton,
                  {
                    backgroundColor: positive ? palette.greenMuted : palette.redMuted,
                    borderColor: positive ? 'rgba(61,229,155,0.18)' : 'rgba(255,97,114,0.18)',
                  },
                ]}
              >
                <AppText style={styles.binaryLabel}>
                  {outcome.label}
                </AppText>
                <AppText
                  style={[
                    styles.binaryPrice,
                    { color: positive ? palette.green : palette.red },
                  ]}
                >
                  {outcome.price}¢
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      ) : (
        <View style={styles.outcomeList}>
          {market.outcomes.slice(0, 3).map((outcome) => (
            <View key={outcome.id} style={styles.outcomeRow}>
              <View style={styles.outcomeName}>
                <AppText style={styles.outcomeLabel} numberOfLines={1}>
                  {outcome.label}
                </AppText>
              </View>
              <AppText style={styles.outcomePercent}>{outcome.price}%</AppText>
              <PressableScale
                onPress={() => open(outcome.id, 'YES')}
                style={[styles.tinyButton, styles.yesButton]}
              >
                <AppText style={styles.yesText}>Yes</AppText>
              </PressableScale>
              <PressableScale
                onPress={() => open(outcome.id, 'NO')}
                style={[styles.tinyButton, styles.noButton]}
              >
                <AppText style={styles.noText}>No</AppText>
              </PressableScale>
            </View>
          ))}
          {market.outcomes.length > 3 ? (
            <AppText variant="caption" color="textTertiary" style={styles.moreOutcomes}>
              +{market.outcomes.length - 3} more outcomes
            </AppText>
          ) : null}
        </View>
      )}

      <View style={styles.footer}>
        <View style={[styles.chip, { backgroundColor: `${market.accent}18` }]}>
          <AppText style={[styles.chipText, { color: market.accent }]}>
            {topOutcome.price}% {topOutcome.label}
          </AppText>
        </View>
        <AppText variant="micro" color="textTertiary">
          {market.traders > 0
            ? `${market.traders.toLocaleString()} traders · ${market.frequency}`
            : market.frequency}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
    padding: 18,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: palette.surfaceSoft,
  },
  headerCopy: {
    flex: 1,
    gap: 6,
    paddingRight: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  title: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: palette.white,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaDot: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: palette.textFaint,
  },
  binaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  binaryButton: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
  },
  binaryLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: palette.offWhite,
  },
  binaryPrice: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 13,
    lineHeight: 17,
  },
  outcomeList: {
    gap: 12,
  },
  outcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 32,
  },
  outcomeName: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 4,
  },
  outcomeLabel: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.86)',
  },
  outcomePercent: {
    width: 34,
    textAlign: 'right',
    fontFamily: Fonts.displayMedium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.textSecondary,
  },
  tinyButton: {
    width: 43,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yesButton: {
    backgroundColor: palette.greenMuted,
  },
  noButton: {
    backgroundColor: palette.redMuted,
  },
  yesText: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    color: palette.green,
  },
  noText: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    color: palette.red,
  },
  moreOutcomes: {
    marginTop: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
    paddingTop: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: '58%',
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    flexShrink: 1,
  },
});
