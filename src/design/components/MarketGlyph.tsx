import { Image } from 'expo-image';
import {
  Bank,
  Basketball,
  EthereumCircle,
  Gamepad,
  Group,
  Spark,
} from 'iconoir-react-native';
import { StyleSheet, Text, View } from 'react-native';

import type { MarketGlyph as MarketGlyphName } from '@/features/predict/domain/types';
import { palette } from '@/design/foundations/colors';
import { TokenImages } from '@/shared/data/images';

type MarketGlyphProps = {
  glyph: MarketGlyphName;
  size?: number;
  accent?: string;
};

export function MarketGlyph({ glyph, size = 42, accent = palette.primary }: MarketGlyphProps) {
  const iconSize = size * 0.5;
  const base = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: `${accent}22`,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: `${accent}55`,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  if (glyph === 'sol') {
    return (
      <View style={base}>
        <Image
          source={TokenImages.solana}
          style={{ width: size * 0.62, height: size * 0.62, borderRadius: size }}
          contentFit="cover"
        />
      </View>
    );
  }

  if (glyph === 'btc') {
    return (
      <View style={[base, { backgroundColor: '#F7931A' }]}>
        <Text style={[styles.btc, { fontSize: size * 0.56 }]}>₿</Text>
      </View>
    );
  }

  const Icon =
    glyph === 'eth'
      ? EthereumCircle
      : glyph === 'fed'
        ? Bank
        : glyph === 'dem'
          ? Group
          : glyph === 'cs'
            ? Gamepad
            : glyph === 'nba'
              ? Basketball
              : Spark;

  return (
    <View style={base}>
      <Icon
        width={iconSize}
        height={iconSize}
        color={accent}
        strokeWidth={1.7}
      />
    </View>
  );
}

export function ChainDot({ chain }: { chain: 'sol' | 'eth' | 'base' }) {
  const color = chain === 'sol' ? '#9B8CFF' : chain === 'eth' ? '#5B8CFF' : '#5B8CFF';
  return <View style={[styles.chainDot, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  btc: {
    color: '#FFFFFF',
    fontFamily: 'Onest-Bold',
    lineHeight: undefined,
  },
  chainDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderWidth: 1.5,
    borderColor: palette.black,
  },
});
