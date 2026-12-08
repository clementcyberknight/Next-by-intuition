import { useRouter } from 'expo-router';
import {
  Bell,
  ChatBubble,
  Globe,
  InfoCircle,
  LogOut,
  NavArrowLeft,
  NavArrowRight,
  Page,
  ShieldCheck,
  User,
} from 'iconoir-react-native';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { useToast } from '@/shared/providers/ToastProvider';

type ManageRowProps = {
  icon: ReactNode;
  label: string;
  subtitle?: string;
  showChevron?: boolean;
  accentColor?: string;
  onPress: () => void;
};

function ManageRow({
  icon,
  label,
  subtitle,
  showChevron = false,
  accentColor,
  onPress,
}: ManageRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowLeft}>
        <View style={styles.iconWrap}>{icon}</View>
        <View style={styles.rowCopy}>
          <AppText style={[styles.rowLabel, accentColor ? { color: accentColor } : null]}>
            {label}
          </AppText>
          {subtitle ? <AppText style={styles.rowSubtitle}>{subtitle}</AppText> : null}
        </View>
      </View>
      {showChevron ? (
        <NavArrowRight width={18} height={18} color="rgba(255,255,255,0.35)" strokeWidth={1.8} />
      ) : null}
    </Pressable>
  );
}

type ManageToggleRowProps = {
  icon: ReactNode;
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

/**
 * Same silhouette as ManageRow, but the right slot is a switch. The switch is
 * pointer-inert so a tap anywhere on the row toggles it exactly once.
 */
function ManageToggleRow({ icon, label, value, onValueChange }: ManageToggleRowProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowLeft}>
        <View style={styles.iconWrap}>{icon}</View>
        <AppText style={styles.rowLabel}>{label}</AppText>
      </View>
      <View pointerEvents="none">
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: 'rgba(255,255,255,0.16)', true: palette.primary }}
          thumbColor={palette.white}
          ios_backgroundColor="rgba(255,255,255,0.16)"
        />
      </View>
    </Pressable>
  );
}

export function ManageScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () => kv.getBoolean(StorageKeys.pushNotifications) ?? true
  );

  const toggleNotifications = (value: boolean) => {
    setNotificationsEnabled(value);
    kv.set(StorageKeys.pushNotifications, value);
    showToast(value ? 'Notifications on' : 'Notifications off');
  };

  return (
    <AppScreen edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [styles.backButton, pressed && styles.backPressed]}
        >
          <NavArrowLeft width={22} height={22} color={palette.white} strokeWidth={2} />
        </Pressable>
        <AppText style={styles.headerTitle}>Manage</AppText>
        <View style={styles.backButton} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText style={styles.sectionLabel}>Account</AppText>

        <ManageRow
          icon={<User width={21} height={21} color={palette.white} strokeWidth={1.7} />}
          label="Edit profile"
          showChevron
          onPress={() => router.push('/(app)/edit-profile' as never)}
        />
        <ManageToggleRow
          icon={<Bell width={21} height={21} color={palette.white} strokeWidth={1.7} />}
          label="Notifications"
          value={notificationsEnabled}
          onValueChange={toggleNotifications}
        />
        <ManageRow
          icon={<ShieldCheck width={21} height={21} color={palette.white} strokeWidth={1.7} />}
          label="Security & privacy"
          showChevron
          onPress={() => router.push('/(app)/settings/security' as never)}
        />
        <ManageRow
          icon={<Globe width={21} height={21} color={palette.white} strokeWidth={1.7} />}
          label="Network"
          subtitle="Solana Mainnet Beta"
          showChevron
          onPress={() => router.push('/(app)/settings/networks' as never)}
        />

        <View style={styles.divider} />

        <AppText style={styles.sectionLabel}>Resources</AppText>

        <ManageRow
          icon={<InfoCircle width={21} height={21} color={palette.white} strokeWidth={1.7} />}
          label="About Next"
          subtitle="v1.0.0"
          onPress={() => showToast('Next v1.0.0')}
        />
        <ManageRow
          icon={<Page width={21} height={21} color={palette.white} strokeWidth={1.7} />}
          label="Request a feature"
          showChevron
          onPress={() => router.push('/(app)/support?kind=feature' as never)}
        />
        <ManageRow
          icon={<ChatBubble width={21} height={21} color={palette.white} strokeWidth={1.7} />}
          label="Contact support"
          showChevron
          onPress={() => router.push('/(app)/support?kind=support' as never)}
        />

        <View style={styles.divider} />

        <ManageRow
          icon={<LogOut width={21} height={21} color={palette.primary} strokeWidth={1.8} />}
          label="Log out"
          accentColor={palette.primary}
          onPress={() => showToast('Logged out')}
        />
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPressed: {
    opacity: 0.7,
  },
  headerTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 22,
    color: palette.white,
  },
  content: {
    paddingTop: 4,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: 'rgba(255, 255, 255, 0.44)',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 20,
  },
  rowPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  iconWrap: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: {
    gap: 1,
  },
  rowLabel: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 21,
    color: palette.white,
  },
  rowSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 15,
    color: 'rgba(255, 255, 255, 0.42)',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    marginVertical: 14,
    marginHorizontal: 20,
  },
});
