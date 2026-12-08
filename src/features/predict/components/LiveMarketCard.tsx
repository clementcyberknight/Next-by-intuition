import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Clock } from 'iconoir-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { MarketGlyph } from '@/design/components/MarketGlyph';
import { PressableScale } from '@/design/components/PressableScale';
import { Sparkline } from '@/design/components/Sparkline';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import type { Market } from '@/features/predict/domain/types';
import { formatCompact } from '@/shared/utils/format';

export function LiveMarketCard({ market }: { market: Market }) {
  const router = useRouter();

  const open = (outcomeId?: string) => {
    router.push({
      pathname: '/(app)/market/[id]',
      params: { id: market.id, outcome: outcomeId ?? '' },
    } as never);
  };

  return (
    <PressableScale style={styles.card} onPress={() => open()}>
      <View style={styles.top}>
        {market.imageUrl ? (
          <Image
            source={{ uri: market.imageUrl }}
            style={styles.thumb}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <MarketGlyph glyph={market.glyph} accent={market.accent} size={38} />
        )}
        <View style={styles.live}>
          <AppText style={styles.liveLabel}>LIVE</AppText>
          {market.liveTimer ? (
            <AppText style={styles.timer}>{market.liveTimer}</AppText>
          ) : null}
        </View>
        <View style={styles.clock}>
          <Clock width={12} height={12} color={palette.textTertiary} strokeWidth={1.8} />
          <AppText variant="micro" color="textTertiary">
            {market.frequency}
          </AppText>
        </View>
      </View>

      <View style={styles.titleWrap}>
        <AppText style={styles.title} numberOfLines={2}>
          {market.title}
        </AppText>
        {market.volume > 0 || market.traders > 0 ? (
          <AppText variant="caption" color="textTertiary">
            {[
              market.volume > 0 ? `Vol $${formatCompact(market.volume)}` : null,
              market.traders > 0 ? `${market.traders.toLocaleString()} traders` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        ) : (
          <AppText variant="caption" color="textTertiary">
            Closes {market.closes}
          </AppText>
        )}
      </View>

      <Sparkline
        data={market.sparkline}
        color={market.accent}
        height={30}
        strokeWidth={1.7}
      />

      <View style={styles.actions}>
        {market.outcomes.slice(0, 2).map((outcome, index) => {
          const isUp = index === 0;
          return (
            <PressableScale
              key={outcome.id}
              onPress={() => open(outcome.id)}
              style={[
                styles.outcome,
                { backgroundColor: isUp ? palette.greenMuted : palette.redMuted },
              ]}
            >
              <AppText style={styles.outcomeLabel}>{outcome.label}</AppText>
              <AppText
                style={[
                  styles.outcomePrice,
                  { color: isUp ? palette.green : palette.red },
                ]}
              >
                {market.outcomes.length > 2 ? `${outcome.price}%` : `${outcome.price}¢`}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 292,
    borderRadius: 24,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.11)',
    padding: 18,
    gap: 14,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  thumb: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: palette.surfaceSoft,
  },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,82,255,0.08)',
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  liveLabel: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    lineHeight: 11,
    letterSpacing: 0.7,
    color: palette.primary,
  },
  timer: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 10,
    lineHeight: 12,
    color: palette.primary,
    marginLeft: 2,
  },
  clock: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  titleWrap: {
    gap: 3,
    minHeight: 55,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: -0.3,
    color: palette.white,
  },
  actions: {
    flexDirection: 'row',
    gap: 7,
  },
  outcome: {
    flex: 1,
    height: 40,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  outcomeLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    color: palette.offWhite,
    flexShrink: 1,
  },
  outcomePrice: {
    marginLeft: 'auto',
    fontFamily: Fonts.displaySemibold,
    fontSize: 12,
    lineHeight: 15,
  },
});
