import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Check, Copy, WarningTriangle } from 'iconoir-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { SoonOptionRow } from '@/features/wallet/components/SoonOptionRow';
import { WalletSheetHeader } from '@/features/wallet/components/WalletSheetHeader';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { TokenImages } from '@/shared/data/images';
import { useWallet } from '@/shared/providers/WalletProvider';

const HANDS_MARK = require('@/assets/splash-mark.png');

/** Matches the Figma address treatment: first 12, ellipsis, last 3. */
function formatReceiveAddress(address: string): string {
  if (!address || address.length < 16) return address || '';
  return `${address.slice(0, 12)}...${address.slice(-3)}`;
}

export function ReceiveScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { address } = useWallet();
  const [copied, setCopied] = useState(false);
  const [wrapperWidth, setWrapperWidth] = useState(270);
  const copyScale = useSharedValue(1);

  useEffect(() => {
    if (copied) {
      copyScale.value = withSequence(
        withTiming(0.75, { duration: 90 }),
        withTiming(1.15, { duration: 110 }),
        withTiming(1, { duration: 100 })
      );
    }
  }, [copied, copyScale]);

  const copyStyle = useAnimatedStyle(() => ({
    transform: [{ scale: copyScale.value }],
  }));

  const handleClose = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)/(tabs)/wallet' as never);
  };

  const copyAddress = async () => {
    if (!address) return;
    await Clipboard.setStringAsync(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const qrSize = Math.max(180, wrapperWidth - 32);

  return (
    <AppScreen edges={[]} style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <WalletSheetHeader title="Receive" onClose={handleClose} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.mainContainer}>
          {address ? (
            <View style={styles.cardContainer}>
              <View
                style={styles.qrCodeWrapper}
                onLayout={(event) => {
                  const nextWidth = event.nativeEvent.layout.width;
                  if (nextWidth > 0) setWrapperWidth(nextWidth);
                }}
              >
                <QRCode
                  value={address}
                  size={qrSize}
                  color="#000000"
                  backgroundColor="#FFFFFF"
                  ecl="H"
                />

                <View style={styles.centerLogoBadge}>
                  <Image source={HANDS_MARK} style={styles.centerLogoImage} contentFit="contain" />
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Copy wallet address"
                onPress={() => void copyAddress()}
                style={({ pressed }) => [styles.addressPill, pressed && styles.addressPillPressed]}
              >
                <View style={styles.addressLeft}>
                  <Image source={TokenImages.solana} style={styles.solIcon} contentFit="cover" />
                  <AppText style={styles.addressText} numberOfLines={1}>
                    {formatReceiveAddress(address)}
                  </AppText>
                </View>

                <Animated.View style={[styles.copyButton, copyStyle]}>
                  {copied ? (
                    <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(100)}>
                      <Check width={20} height={20} color={palette.white} strokeWidth={2.2} />
                    </Animated.View>
                  ) : (
                    <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(100)}>
                      <Copy width={20} height={20} color={palette.white} strokeWidth={1.9} />
                    </Animated.View>
                  )}
                </Animated.View>
              </Pressable>
            </View>
          ) : (
            <View style={styles.errorContainer}>
              <View style={styles.errorIconCircle}>
                <WarningTriangle width={40} height={40} color={palette.orange} strokeWidth={1.6} />
              </View>
              <AppText style={styles.errorTitle}>Wallet Address Unavailable</AppText>
              <AppText style={styles.errorSubtitle}>
                No active Solana wallet address was found. Please unlock or create your wallet before
                attempting to receive funds.
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Return to portfolio"
                style={styles.errorButton}
                onPress={handleClose}
              >
                <AppText style={styles.errorButtonText}>Return to Portfolio</AppText>
              </Pressable>
            </View>
          )}

          <View style={styles.optionsGroup}>
            <SoonOptionRow label="Bank or Card" />
            <SoonOptionRow label="Bridge" />
          </View>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  mainContainer: {
    width: '100%',
    gap: 14,
  },
  cardContainer: {
    width: '100%',
    backgroundColor: palette.surface,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    padding: 16,
    alignItems: 'center',
    gap: 16,
  },
  qrCodeWrapper: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: palette.white,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  centerLogoBadge: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: palette.primary,
    borderWidth: 4,
    borderColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLogoImage: {
    width: 64,
    height: 64,
  },
  addressPill: {
    width: '100%',
    height: 58,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 100,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addressPillPressed: {
    opacity: 0.8,
  },
  addressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  solIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  addressText: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 20,
    flex: 1,
  },
  copyButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsGroup: {
    width: '100%',
    gap: 12,
  },
  errorContainer: {
    width: '100%',
    backgroundColor: palette.surface,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    padding: 28,
    alignItems: 'center',
    gap: 14,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.orangeMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorTitle: {
    fontFamily: Fonts.medium,
    fontSize: 20,
    color: palette.white,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 20,
  },
  errorButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: palette.primary,
  },
  errorButtonText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: palette.white,
  },
});
