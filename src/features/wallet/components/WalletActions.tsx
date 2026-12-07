import { useRouter } from 'expo-router';
import { ArrowDown, ArrowUp, RefreshDouble } from 'iconoir-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

/** Otaku Seeker portfolio actions: Receive (down arrow), Send (up arrow), Swap (cycle arrows). */
export function WalletActions() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Action
        label="Receive"
        icon={<ArrowDown width={22} height={22} color={palette.white} strokeWidth={2} />}
        onPress={() => router.push('/(app)/receive' as never)}
      />
      <Action
        label="Send"
        icon={<ArrowUp width={22} height={22} color={palette.white} strokeWidth={2} />}
        onPress={() => router.push('/(app)/send' as never)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Swap tokens"
        onPress={() => router.push('/(app)/swap' as never)}
        style={({ pressed }) => [styles.swapWrapper, pressed && styles.pressed]}
      >
        <View style={styles.swapButton}>
          <RefreshDouble width={22} height={22} color={palette.white} strokeWidth={2} />
        </View>
      </Pressable>
    </View>
  );
}

function Action({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} tokens`}
      onPress={onPress}
      style={({ pressed }) => [styles.wideWrapper, pressed && styles.pressed]}
    >
      <View style={styles.actionButton}>
        {icon}
        <AppText style={styles.buttonLabel}>{label}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
  },
  wideWrapper: {
    flex: 1,
    maxWidth: 132,
  },
  actionButton: {
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  swapWrapper: {
    width: 48,
  },
  swapButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
});
