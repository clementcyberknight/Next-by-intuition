import {
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  StatsUpSquare,
  Trophy,
} from 'iconoir-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { ActivityKind, WalletActivity } from '@/features/wallet/domain/walletTypes';
import { timeAgo } from '@/shared/utils/format';

const ICONS: Record<
  ActivityKind,
  { Icon: typeof StatsUpSquare; color: string; background: string }
> = {
  prediction: { Icon: StatsUpSquare, color: palette.primary, background: palette.primaryMuted },
  copy: { Icon: Copy, color: palette.blue, background: palette.blueMuted },
  reward: { Icon: Trophy, color: palette.orange, background: palette.orangeMuted },
  withdraw: { Icon: ArrowUpRight, color: palette.red, background: palette.redMuted },
  deposit: { Icon: ArrowDownLeft, color: palette.green, background: palette.greenMuted },
};

export function ActivityRow({ activity }: { activity: WalletActivity }) {
  const config = ICONS[activity.kind];
  const positive = activity.amount >= 0;
  const hasAmount = activity.amount !== 0;
  // Relative timestamps are display-only; the row is not a render-pure data source.
  // eslint-disable-next-line react-hooks/purity
  const minutes = (Date.now() - activity.createdAt) / 60000;

  return (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: config.background }]}>
        <config.Icon width={18} height={18} color={config.color} strokeWidth={1.8} />
      </View>
      <View style={styles.copy}>
        <AppText style={styles.title} numberOfLines={1}>
          {activity.title}
        </AppText>
        <AppText variant="caption" color="textTertiary" numberOfLines={1}>
          {activity.subtitle}
        </AppText>
      </View>
      <View style={styles.amountWrap}>
        {hasAmount ? (
          <AppText
            style={[styles.amount, { color: positive ? palette.green : palette.offWhite }]}
          >
            {positive ? '+' : '−'}
            {Math.abs(activity.amount).toLocaleString('en-US', {
              style: 'currency',
              currency: 'USD',
            })}
          </AppText>
        ) : null}
        <AppText variant="micro" color="textTertiary">
          {timeAgo(minutes)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 18,
    color: palette.offWhite,
  },
  amountWrap: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    fontFamily: Fonts.displayMedium,
    fontSize: 13,
    lineHeight: 17,
  },
});
