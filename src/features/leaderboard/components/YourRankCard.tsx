import { ShareIos } from 'iconoir-react-native';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { AvatarImages } from '@/shared/data/images';
import { formatPercent, formatUsd } from '@/shared/utils/format';

export function YourRankCard({
  pnl,
  percent = 24.6,
  unit = '$',
  rank = 67,
  onPress,
}: {
  pnl: number;
  percent?: number;
  unit?: '$' | '%';
  rank?: number;
  onPress: () => void;
}) {
  const formattedReturn =
    unit === '$'
      ? `+${formatUsd(pnl, { compact: true })}`
      : formatPercent(percent, { sign: true });

  const handleShare = () => {
    void Share.share({
      message: `I'm ranked #${rank} on Next (${formattedReturn}).`,
    });
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Your leaderboard rank is ${rank}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Avatar source={AvatarImages.you} size={44} ring="none" />

      <View style={styles.identity}>
        <AppText style={styles.label}>Your rank</AppText>
        <View style={styles.rankBadge}>
          <AppText style={styles.rankHash}>#</AppText>
          <AppText style={styles.rankNumber}>{rank}</AppText>
        </View>
      </View>

      <View style={styles.right}>
        <AppText style={styles.pnl}>{formattedReturn}</AppText>
        <Pressable
          onPress={handleShare}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Share your rank"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ShareIos width={18} height={18} color="rgba(255,255,255,0.42)" strokeWidth={1.8} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    backgroundColor: '#222222',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },
  identity: {
    flex: 1,
    gap: 5,
  },
  label: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 15,
    color: 'rgba(255, 255, 255, 0.48)',
  },
  rankBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(0, 82, 255, 0.22)',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  rankHash: {
    fontFamily: Fonts.displayBold,
    fontSize: 13,
    lineHeight: 16,
    color: palette.primaryLight,
  },
  rankNumber: {
    fontFamily: Fonts.displayBold,
    fontSize: 13,
    lineHeight: 16,
    color: palette.white,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pnl: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 16,
    lineHeight: 20,
    color: '#27C840',
  },
  pressed: {
    opacity: 0.78,
  },
});
