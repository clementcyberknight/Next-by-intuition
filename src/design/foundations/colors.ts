/**
 * Next palette.
 *
 * Brand: electric blue (#0052FF), white, and black.
 * Green/red remain reserved for directional market semantics, never brand
 * accents or primary actions.
 */
export const palette = {
  black: '#1A1A1A',
  ink: '#1A1A1A',
  surface: '#202020',
  surfaceRaised: '#242424',
  surfaceSoft: '#2A2A2A',
  white: '#FFFFFF',
  offWhite: '#F4F7FF',
  primary: '#0052FF',
  primaryLight: '#7DA5FF',
  primaryMuted: 'rgba(0, 82, 255, 0.12)',
  primarySoft: 'rgba(0, 82, 255, 0.24)',
  blue: '#0052FF',
  blueMuted: 'rgba(0, 82, 255, 0.12)',
  green: '#3DE59B',
  greenMuted: 'rgba(61, 229, 155, 0.12)',
  red: '#FF6172',
  redMuted: 'rgba(255, 97, 114, 0.12)',
  orange: '#FFB547',
  orangeMuted: 'rgba(255, 181, 71, 0.12)',
  violet: '#8B9CFF',
  violetMuted: 'rgba(139, 156, 255, 0.14)',
  textSecondary: 'rgba(255, 255, 255, 0.62)',
  textTertiary: 'rgba(255, 255, 255, 0.38)',
  textFaint: 'rgba(255, 255, 255, 0.22)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  overlay: 'rgba(0, 0, 0, 0.58)',
  glass: 'rgba(18, 18, 20, 0.88)',
  tabBar: 'rgba(26, 26, 26, 0.98)',
  // Semantic aliases consumed by AppText's default `color="text"`.
  text: '#FFFFFF',
  background: '#1A1A1A',
  tint: '#0052FF',
  success: '#3DE59B',
  danger: '#FF6172',
} as const;

export const Colors = {
  dark: {
    background: palette.black,
    backgroundElement: palette.surface,
    backgroundSelected: palette.surfaceSoft,
    border: palette.border,
    text: palette.white,
    textSecondary: palette.textSecondary,
    textTertiary: palette.textTertiary,
    tint: palette.primary,
    danger: palette.red,
    success: palette.green,
  },
} as const;

export type ThemeName = keyof typeof Colors;
export type ThemeColor = keyof (typeof Colors)['dark'];
