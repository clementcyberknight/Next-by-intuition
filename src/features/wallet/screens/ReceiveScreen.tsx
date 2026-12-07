import * as Clipboard from 'expo-clipboard';
import { Check, Copy, ShareIos, ShieldCheck, WarningTriangle } from 'iconoir-react-native';
import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AppButton } from '@/design/components/AppButton';
import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { ScreenHeader } from '@/design/components/ScreenHeader';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { shortAddress } from '@/shared/utils/format';

export function ReceiveScreen() {
  const { address } = useWallet();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await Clipboard.setStringAsync(address);
    setCopied(true);
    showToast('Address copied');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScreenHeader title="Receive" subtitle="Solana · Devnet" />

      <View style={styles.body}>
        <View style={styles.heading}>
          <View style={styles.network}>
            <View style={styles.networkDot} />
            <AppText style={styles.networkText}>SOLANA DEVNET</AppText>
          </View>
          <AppText variant="title" align="center">
            Your wallet address
          </AppText>
          <AppText variant="body" color="textSecondary" align="center">
            Scan the code or copy your address to receive SOL and Solana assets.
          </AppText>
        </View>

        <View style={styles.qrCard}>
          <View style={styles.qrInner}>
            <QRCode
              value={address || 'next'}
              size={214}
              color="#070708"
              backgroundColor="#FFFFFF"
            />
          </View>
          <View style={styles.qrFooter}>
            <ShieldCheck width={16} height={16} color={palette.green} strokeWidth={1.8} />
            <AppText variant="caption" color="textSecondary">
              Non-custodial wallet · secured on device
            </AppText>
          </View>
        </View>

        <View style={styles.addressCard}>
          <View style={styles.addressCopy}>
            <AppText style={styles.addressLabel}>ADDRESS</AppText>
            <AppText style={styles.address} numberOfLines={1}>
              {shortAddress(address, 8)}
            </AppText>
          </View>
          <View style={styles.copyButton}>
            {copied ? (
              <Check width={18} height={18} color={palette.primary} strokeWidth={2} />
            ) : (
              <Copy width={18} height={18} color={palette.offWhite} strokeWidth={1.8} />
            )}
          </View>
        </View>

        <View style={styles.actions}>
          <AppButton
            label="Copy address"
            onPress={copy}
            icon={<Copy width={17} height={17} color={palette.white} strokeWidth={2} />}
            style={styles.action}
          />
          <AppButton
            label="Share"
            variant="secondary"
            onPress={() => {
              void Share.share({ message: `My Next Solana address: ${address}` });
            }}
            icon={<ShareIos width={17} height={17} color={palette.offWhite} strokeWidth={1.8} />}
            style={styles.action}
          />
        </View>

        <View style={styles.warning}>
          <WarningTriangle width={20} height={20} color={palette.orange} strokeWidth={1.8} />
          <View style={styles.warningCopy}>
            <AppText variant="label" style={styles.warningTitle}>
              Solana network only
            </AppText>
            <AppText variant="caption" color="textTertiary">
              Sending assets from another network can result in permanent loss.
            </AppText>
          </View>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 18,
  },
  heading: {
    alignItems: 'center',
    gap: 7,
  },
  network: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: palette.violetMuted,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginBottom: 2,
  },
  networkDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: palette.violet,
  },
  networkText: {
    fontFamily: Fonts.bold,
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 0.7,
    color: palette.violet,
  },
  qrCard: {
    borderRadius: 28,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 14,
    alignItems: 'center',
    gap: 14,
  },
  qrInner: {
    backgroundColor: palette.white,
    borderRadius: 18,
    padding: 12,
  },
  qrFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 2,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 14,
  },
  addressCopy: {
    flex: 1,
    gap: 3,
  },
  addressLabel: {
    fontFamily: Fonts.bold,
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 1,
    color: palette.textTertiary,
  },
  address: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: palette.offWhite,
  },
  copyButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
  },
  warning: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: palette.orangeMuted,
    borderRadius: 16,
    padding: 13,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,181,71,0.16)',
  },
  warningCopy: {
    flex: 1,
    gap: 2,
  },
  warningTitle: {
    color: palette.orange,
  },
});
