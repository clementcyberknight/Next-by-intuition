import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { TokenImages } from '@/shared/data/images';

type TokenIconProps = {
  glyph: 'sol' | 'usdc' | 'jup' | 'bonk';
  color: string;
  size?: number;
};

export function TokenIcon({ glyph, color, size = 40 }: TokenIconProps) {
  if (glyph === 'sol' || glyph === 'usdc') {
    return (
      <Image
        source={glyph === 'sol' ? TokenImages.solana : TokenImages.usdc}
        style={{ width: size, height: size, borderRadius: size }}
        contentFit="cover"
      />
    );
  }

  const letter = glyph === 'jup' ? 'J' : 'B';

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: `${color}20`,
          borderColor: `${color}55`,
        },
      ]}
    >
      <AppText style={[styles.letter, { color }]}>{letter}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  letter: {
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    lineHeight: 21,
    color: palette.white,
  },
});
