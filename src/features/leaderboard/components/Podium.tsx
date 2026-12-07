import { Crown, Medal } from 'iconoir-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { PressableScale } from '@/design/components/PressableScale';
import { Sparkline } from '@/design/components/Sparkline';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { Trader } from '@/features/leaderboard/domain/types';
import { formatUsd } from '@/shared/utils/format';

type PodiumProps = {
  traders: Trader[];
  onPressTrader: (trader: Trader) => void;
};

export function Podium({ traders, onPressTrader }: PodiumProps) {
  const first = traders[0];
  const second = traders[1];
  const third = traders[2];
  if (!first || !second || !third) return null;

  return (
    <View style={styles.row}>
      <PodiumCard trader={second} height={168} onPress={onPressTrader} />
      <PodiumCard trader={first} height={190} first onPress={onPressTrader} />
      <PodiumCard trader={third} height={164} onPress={onPressTrader} />
    </View>
  );
}

function PodiumCard({
  trader,
  height,
  first = false,
  onPress,
}: {
  trader: Trader;
  height: number;
  first?: boolean;
  onPress: (trader: Trader) => void;
}) {
  return (
    <PressableScale
      onPress={() => onPress(trader)}
      accessibilityRole="button"
      accessibilityLabel={`Rank ${trader.rank}, ${trader.name}`}
      style={[
        styles.card,
        { height },
        first ? styles.firstCard : styles.otherCard,
      ]}
    >
      {first ? (
        <View style={styles.crown}>
          <Crown width={17} height={17} color={palette.white} strokeWidth={2} />
        </View>
      ) : null}
      <Avatar
        source={trader.avatar}
        size={first ? 54 : 44}
        ring={first ? 'primary' : 'none'}
      />
      <View style={styles.rankRow}>
        {first ? (
          <Crown width={11} height={11} color={palette.primary} strokeWidth={2} />
        ) : (
          <Medal width={11} height={11} color={palette.textTertiary} strokeWidth={1.8} />
        )}
        <AppText style={[styles.rank, first && { color: palette.primary }]}>
          #{trader.rank}
        </AppText>
      </View>
      <AppText style={[styles.name, first && styles.firstName]} numberOfLines={1}>
        {trader.name}
      </AppText>
      <AppText variant="micro" color="textTertiary" numberOfLines={1}>
        @{trader.handle}
      </AppText>
      <Sparkline
        data={trader.sparkline}
        color={first ? palette.primary : 'rgba(255,255,255,0.4)'}
        height={22}
        strokeWidth={1.5}
        fill={false}
      />
      <AppText style={styles.pnl}>+{formatUsd(trader.pnl, { compact: true })}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingTop: 20,
  },
  card: {
    flex: 1,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 3,
  },
  firstCard: {
    backgroundColor: '#0D1424',
    borderColor: 'rgba(0,82,255,0.26)',
  },
  otherCard: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
  },
  crown: {
    position: 'absolute',
    top: -15,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: palette.black,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  rank: {
    fontFamily: Fonts.displayBold,
    fontSize: 10,
    lineHeight: 13,
    color: palette.textTertiary,
  },
  name: {
    maxWidth: '100%',
    fontFamily: Fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: palette.offWhite,
  },
  firstName: {
    fontSize: 13,
    lineHeight: 17,
    color: palette.white,
  },
  pnl: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 12,
    lineHeight: 16,
    color: palette.green,
    marginTop: 1,
  },
});
