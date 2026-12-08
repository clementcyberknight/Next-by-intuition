import { Globe } from 'iconoir-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { ScreenHeader } from '@/design/components/ScreenHeader';
import {
  SettingsRow,
  SettingsSectionLabel,
} from '@/features/settings/components/SettingsRow';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { SOLANA_RPC_URL } from '@/services/wallet/walletService';

export function NetworksScreen() {
  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScreenHeader title="Networks" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <SettingsSectionLabel>Solana</SettingsSectionLabel>

        <SettingsRow
          icon={<Globe width={22} height={22} color={palette.white} strokeWidth={1.7} />}
          title="Mainnet Beta"
          description={SOLANA_RPC_URL.replace(/^https?:\/\//, '')}
          showChevron={false}
          right={
            <View style={styles.activePill}>
              <AppText style={styles.activeText}>Active</AppText>
            </View>
          }
        />
        <SettingsRow
          icon={<Globe width={22} height={22} color={palette.textSecondary} strokeWidth={1.7} />}
          title="Devnet"
          description="Play-money testing network"
          showChevron={false}
          right={
            <View style={styles.soonPill}>
              <AppText style={styles.soonText}>Soon</AppText>
            </View>
          }
        />

        <View style={styles.note}>
          <AppText style={styles.noteText}>
            Balances, swaps and signatures all run against this network. Switching networks needs a
            matching quote source, so devnet lands with the testnet router.
          </AppText>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    paddingBottom: 40,
  },
  activePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    backgroundColor: palette.primaryMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.primarySoft,
  },
  activeText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.primaryLight,
  },
  soonPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  soonText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.textSecondary,
  },
  note: {
    marginTop: 20,
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  noteText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: palette.textSecondary,
  },
});
