import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Radius } from '@/design/foundations/radius';

type AvatarProps = {
  source?: ImageSource;
  size?: number;
  ring?: 'primary' | 'none' | 'white';
  initials?: string;
};

export function Avatar({ source, size = 44, ring = 'none', initials = 'IN' }: AvatarProps) {
  const borderColor =
    ring === 'primary' ? palette.primary : ring === 'white' ? palette.white : 'transparent';

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size + (ring === 'none' ? 0 : 6),
          height: size + (ring === 'none' ? 0 : 6),
          borderRadius: Radius.pill,
          borderWidth: ring === 'none' ? 0 : 2,
          borderColor,
        },
      ]}
    >
      {source ? (
        <Image
          source={source}
          style={{ width: size, height: size, borderRadius: Radius.pill }}
          contentFit="cover"
          transition={180}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            { width: size, height: size, borderRadius: Radius.pill },
          ]}
        >
          <AppText
            variant="labelSmall"
            style={{ color: palette.white, fontFamily: 'Onest-Bold' }}
          >
            {initials}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
