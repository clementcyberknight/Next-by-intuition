/**
 * The same typefaces Otaku uses: Onest for interface text and Rubik for
 * balances, prices, and other numeric display moments.
 *
 * Every face is a single weight. Never pair these with `fontWeight`; choose the
 * correct face instead.
 */
export const FontFamily = {
  onestRegular: 'Onest-Regular',
  onestMedium: 'Onest-Medium',
  onestSemiBold: 'Onest-SemiBold',
  onestBold: 'Onest-Bold',
  rubikRegular: 'Rubik-Regular',
  rubikMedium: 'Rubik-Medium',
  rubikSemiBold: 'Rubik-SemiBold',
  rubikBold: 'Rubik-Bold',
} as const;

export const Fonts = {
  regular: FontFamily.onestRegular,
  medium: FontFamily.onestMedium,
  semibold: FontFamily.onestSemiBold,
  bold: FontFamily.onestBold,
  displayRegular: FontFamily.rubikRegular,
  displayMedium: FontFamily.rubikMedium,
  displaySemibold: FontFamily.rubikSemiBold,
  displayBold: FontFamily.rubikBold,
  mono: 'monospace',
} as const;

export type FontToken = keyof typeof Fonts;
