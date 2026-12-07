import { useRouter } from 'expo-router';
import { NavArrowLeft } from 'iconoir-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { IconButton } from '@/design/components/IconButton';
import { palette } from '@/design/foundations/colors';

type ScreenHeaderProps = {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  onBack?: () => void;
  transparent?: boolean;
};

export function ScreenHeader({ title, subtitle, right, onBack, transparent = false }: ScreenHeaderProps) {
  const router = useRouter();

  return (
    <View style={[styles.header, transparent && styles.transparent]}>
      <IconButton
        accessibilityLabel="Go back"
        onPress={() => {
          if (onBack) return onBack();
          if (router.canGoBack()) router.back();
          else router.replace('/(app)/(tabs)' as never);
        }}
      >
        <NavArrowLeft width={20} height={20} color={palette.white} strokeWidth={1.8} />
      </IconButton>

      <View style={styles.copy}>
        {title ? (
          <AppText variant="heading" numberOfLines={1}>
            {title}
          </AppText>
        ) : null}
        {subtitle ? (
          <AppText variant="caption" color="textTertiary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  transparent: {
    backgroundColor: 'transparent',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  right: {
    minWidth: 42,
    alignItems: 'flex-end',
  },
});
