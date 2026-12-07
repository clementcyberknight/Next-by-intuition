import { Fonts } from './fonts';

/**
 * Text presets pair a single-weight face with a size and line-height. Choose a
 * preset instead of composing `fontWeight` by hand.
 */
export const TextPresets = {
  hero: { fontFamily: Fonts.displayBold, fontSize: 46, lineHeight: 50, letterSpacing: -1.6 },
  displayLarge: { fontFamily: Fonts.displayBold, fontSize: 38, lineHeight: 44, letterSpacing: -1.2 },
  displayMedium: { fontFamily: Fonts.displaySemibold, fontSize: 29, lineHeight: 34, letterSpacing: -0.8 },
  displaySmall: { fontFamily: Fonts.displaySemibold, fontSize: 23, lineHeight: 28, letterSpacing: -0.4 },
  title: { fontFamily: Fonts.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6 },
  subtitle: { fontFamily: Fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  heading: { fontFamily: Fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 19 },
  labelSmall: { fontFamily: Fonts.medium, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 17 },
  micro: { fontFamily: Fonts.medium, fontSize: 10, lineHeight: 13 },
  mono: { fontFamily: Fonts.mono, fontSize: 12, lineHeight: 16 },
} as const;

export type TextVariant = keyof typeof TextPresets;
