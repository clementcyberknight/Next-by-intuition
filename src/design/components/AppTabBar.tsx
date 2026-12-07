import {
  PlaySolid,
  StatsUpSquare,
  StatsUpSquareSolid,
  Trophy,
  User,
  Wallet,
  WalletSolid,
} from 'iconoir-react-native';
import type { TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { AvatarImages } from '@/shared/data/images';

export const TAB_BAR_ROW_HEIGHT = 52;
export const TAB_BAR_TOP_PADDING = 10;
export const TAB_BAR_MIN_BOTTOM_PADDING = 8;

/**
 * Rendered height of the docked tab bar, including the safe-area padding it
 * adds itself. Overlay content (reel captions, FABs, page marks) uses this so it
 * never slides underneath the bar.
 */
export function useTabBarHeight() {
  const insets = useSafeAreaInsets();
  return (
    TAB_BAR_TOP_PADDING +
    TAB_BAR_ROW_HEIGHT +
    Math.max(insets.bottom, TAB_BAR_MIN_BOTTOM_PADDING)
  );
}

type IconProps = {
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
};

type TabIcon = ComponentType<IconProps>;

type AppTabButtonProps = TabTriggerSlotProps & {
  label: string;
  icon: TabIcon;
  activeIcon?: TabIcon;
  profileAvatar?: boolean;
};

/**
 * Otaku's old docked tab bar: a flat full-width surface, no floating islands.
 * Only the active tab expands to reveal its label.
 */
export function AppTabButton({
  label,
  icon: Icon,
  activeIcon: ActiveIcon,
  profileAvatar = false,
  isFocused = false,
  ref: _ref,
  ...rest
}: AppTabButtonProps) {
  const ResolvedIcon = isFocused && ActiveIcon ? ActiveIcon : Icon;

  return (
    <Pressable
      {...rest}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [
        styles.button,
        isFocused
          ? profileAvatar
            ? styles.profileActiveButton
            : styles.activeButton
          : styles.inactiveButton,
        pressed && styles.pressed,
      ]}
    >
      {profileAvatar ? (
        <Avatar
          source={AvatarImages.you}
          size={26}
          ring={isFocused ? 'primary' : 'none'}
        />
      ) : (
        <ResolvedIcon
          width={22}
          height={22}
          color={isFocused ? palette.primaryLight : 'rgba(255,255,255,0.62)'}
          strokeWidth={isFocused ? 2 : 1.7}
        />
      )}
      {isFocused ? <AppText style={styles.label}>{label}</AppText> : null}
    </Pressable>
  );
}

export function TabBarShell({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.shell,
        { paddingBottom: Math.max(insets.bottom, TAB_BAR_MIN_BOTTOM_PADDING) },
      ]}
    >
      <View style={styles.row}>{children}</View>
    </View>
  );
}

export const TabIcons = {
  reels: PlaySolid,
  reelsActive: PlaySolid,
  wallet: Wallet,
  walletActive: WalletSolid,
  predict: StatsUpSquare,
  predictActive: StatsUpSquareSolid,
  leaderboard: Trophy,
  leaderboardActive: Trophy,
  profile: User,
};

const styles = StyleSheet.create({
  shell: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    backgroundColor: palette.tabBar,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.09)',
    paddingTop: TAB_BAR_TOP_PADDING,
    paddingHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: TAB_BAR_ROW_HEIGHT,
  },
  button: {
    height: TAB_BAR_ROW_HEIGHT,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeButton: {
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(0,82,255,0.15)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,82,255,0.32)',
  },
  profileActiveButton: {
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 12,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: palette.primary,
  },
  inactiveButton: {
    width: 48,
  },
  label: {
    color: palette.white,
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
});
