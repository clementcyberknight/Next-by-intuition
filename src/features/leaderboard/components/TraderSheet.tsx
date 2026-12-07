import { Check, Crown, FireFlame, Xmark } from 'iconoir-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/design/components/AppButton';
import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { Sparkline } from '@/design/components/Sparkline';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import type { Trader } from '@/features/leaderboard/domain/types';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatPercent, formatUsd } from '@/shared/utils/format';

type TraderSheetProps = {
  trader: Trader | null;
  onClose: () => void;
};

export function TraderSheet({ trader, onClose }: TraderSheetProps) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { copiedTraders, toggleCopiedTrader } = useWallet();
  const copying = trader ? copiedTraders.includes(trader.id) : false;

  return (
    <Modal visible={trader !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.host}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close trader" />
        {trader ? (
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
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
              <Avatar source={trader.avatar} size={64} ring="primary" />
              <View style={styles.identityCopy}>
                <View style={styles.nameRow}>
                  <AppText variant="subtitle">{trader.name}</AppText>
                  {trader.verified ? <View style={styles.verified} /> : null}
                </View>
                <AppText variant="caption" color="textTertiary">
                  @{trader.handle} · {trader.followers} followers
                </AppText>
              </View>
            </View>

            <AppText variant="body" color="textSecondary">
              {trader.bio}
            </AppText>

            <View style={styles.stats}>
              <Stat label="30D P&L" value={`+${formatUsd(trader.pnl, { compact: true })}`} accent />
              <Stat label="Win rate" value="68%" />
              <Stat label="Avg. hold" value="4h 12m" />
            </View>

            <View style={styles.chartCard}>
              <View style={styles.chartHead}>
                <AppText variant="caption" color="textTertiary">
                  Performance · 30D
                </AppText>
                <AppText style={styles.chartChange}>
                  {formatPercent(trader.percent, { sign: true })}
                </AppText>
              </View>
              <Sparkline
                data={trader.sparkline}
                color={palette.primary}
                height={92}
                strokeWidth={2}
              />
            </View>

            <View style={styles.tags}>
              {trader.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <AppText style={styles.tagText}>{tag}</AppText>
                </View>
              ))}
              <View style={styles.streak}>
                <FireFlame width={11} height={11} color={palette.orange} strokeWidth={1.9} />
                <AppText style={styles.streakText}>{trader.streak ?? 3} win streak</AppText>
              </View>
            </View>

            <AppButton
              label={copying ? 'Copying this trader' : 'Copy this trader'}
              variant={copying ? 'secondary' : 'primary'}
              icon={
                copying ? (
                  <Check width={17} height={17} color={palette.offWhite} strokeWidth={2.2} />
                ) : undefined
              }
              onPress={() => {
                toggleCopiedTrader(trader.id);
                showToast(copying ? 'Stopped copying' : `Now copying @${trader.handle}`);
              }}
            />
            <AppText variant="micro" color="textTertiary" align="center">
              Copying mirrors this trader&apos;s predictions with your own position size.
            </AppText>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={styles.stat}>
      <AppText
        style={[styles.statValue, accent && { color: palette.green }]}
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
    backgroundColor: '#111113',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingTop: 10,
    paddingHorizontal: 20,
    gap: 14,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rankBadge: {
    minWidth: 32,
    height: 26,
    borderRadius: 13,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  rankText: {
    fontFamily: Fonts.displayBold,
    fontSize: 10,
    lineHeight: 13,
    color: palette.white,
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  verified: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.blue,
    borderWidth: 2,
    borderColor: palette.white,
  },
  stats: {
    flexDirection: 'row',
    gap: 7,
  },
  stat: {
    flex: 1,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 10,
    gap: 2,
  },
  statValue: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 13,
    lineHeight: 17,
    color: palette.offWhite,
  },
  chartCard: {
    borderRadius: 16,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 12,
    gap: 5,
  },
  chartHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chartChange: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 11,
    lineHeight: 14,
    color: palette.green,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  tagText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.textSecondary,
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.pill,
    backgroundColor: palette.orangeMuted,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  streakText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.orange,
  },
});
