import { Crown, OpenNewWindow, Xmark } from 'iconoir-react-native';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/design/components/AppButton';
import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import type { Trader } from '@/features/leaderboard/domain/types';
import { solscanAccountUrl } from '@/services/wallet/walletService';
import { formatPercent, formatUsd } from '@/shared/utils/format';

type TraderSheetProps = {
  trader: Trader | null;
  onClose: () => void;
};

export function TraderSheet({ trader, onClose }: TraderSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={trader !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.host}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close trader" />
        {trader ? (
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 12, 22) }]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.rankBadge}>
                {trader.rank <= 3 ? (
                  <Crown width={14} height={14} color={palette.white} strokeWidth={2} />
                ) : (
                  <AppText style={styles.rankText}>#{trader.rank}</AppText>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                style={styles.close}
              >
                <Xmark width={19} height={19} color={palette.white} strokeWidth={1.8} />
              </Pressable>
            </View>

            <View style={styles.identity}>
              <Avatar source={trader.avatar} size={60} ring="primary" />
              <View style={styles.identityCopy}>
                <AppText variant="subtitle">{trader.name}</AppText>
                <AppText variant="caption" color="textTertiary" numberOfLines={1}>
                  {trader.handle}
                </AppText>
              </View>
            </View>

            <View style={styles.stats}>
              <Stat
                label="Realized P&L"
                value={`${trader.pnl < 0 ? '-' : '+'}${formatUsd(Math.abs(trader.pnl), { compact: true })}`}
                color={trader.pnl < 0 ? palette.red : palette.green}
              />
              <Stat label="Win rate" value={`${trader.winRate}%`} />
              <Stat label="Volume" value={formatUsd(trader.volume, { compact: true })} />
            </View>

            <View style={styles.stats}>
              <Stat label="Predictions" value={String(trader.trades)} />
              <Stat label="Correct" value={String(trader.correctPredictions)} />
              <Stat
                label="ROI"
                value={formatPercent(trader.percent, { sign: true })}
                color={trader.percent < 0 ? palette.red : palette.green}
              />
            </View>

            <AppButton
              label="View wallet on Solscan"
              variant="primary"
              icon={<OpenNewWindow width={17} height={17} color={palette.white} strokeWidth={2} />}
              onPress={() => {
                void Linking.openURL(solscanAccountUrl(trader.handle));
              }}
            />
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <View style={styles.stat}>
      <AppText
        style={[styles.statValue, color ? { color } : null]}
        numberOfLines={1}
      >
        {value}
      </AppText>
      <AppText variant="micro" color="textTertiary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.66)',
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: palette.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 16,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rankBadge: {
    minWidth: 34,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 12,
    color: palette.white,
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  identityCopy: {
    flex: 1,
    gap: 3,
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
  },
  stat: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: palette.surfaceRaised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 12,
    gap: 4,
  },
  statValue: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
});
