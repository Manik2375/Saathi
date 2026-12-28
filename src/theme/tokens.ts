export const colors = {
  background: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceGlass: 'rgba(255, 255, 255, 0.88)',
  surfaceSubtle: '#ECE9E2',
  border: 'rgba(26, 26, 26, 0.08)',
  borderStrong: 'rgba(26, 26, 26, 0.16)',

  textPrimary: '#141414',
  textSecondary: '#4E4A44',
  textMuted: '#736E66',

  accent: '#C86D51',
  accentLight: '#DF8B6F',
  accentDeep: '#A64F36',
  accentSoft: '#F6E6DF',
  accentHalo: 'rgba(200, 109, 81, 0.22)',
  accentHaloSoft: 'rgba(200, 109, 81, 0.11)',

  devDark: '#1C1C1E',
  devDarkSoft: '#2C2C2E',
  devAccent: '#34C759',

  success: '#247A53',
  successSoft: '#E3F3EB',

  danger: '#B33A32',
  dangerSoft: '#FAEAE8',

  scrim: 'rgba(20, 20, 20, 0.40)',
  white: '#FFFFFF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 44,
} as const;

export const radii = {
  sm: 14,
  md: 20,
  lg: 28,
  xl: 34,
  pill: 999,
} as const;

export const typography = {
  hero: {
    fontSize: 46,
    lineHeight: 68,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
    includeFontPadding: true,
  },
  title: {
    fontSize: 33,
    lineHeight: 50,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
    includeFontPadding: true,
  },
  subtitle: {
    fontSize: 20,
    lineHeight: 33,
    fontWeight: '400' as const,
    letterSpacing: -0.1,
    includeFontPadding: true,
  },
  cardTitle: {
    fontSize: 21,
    lineHeight: 32,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
    includeFontPadding: true,
  },
  body: {
    fontSize: 19,
    lineHeight: 31,
    fontWeight: '400' as const,
    includeFontPadding: true,
  },
  bodyMedium: {
    fontSize: 19,
    lineHeight: 30,
    fontWeight: '500' as const,
    includeFontPadding: true,
  },
  button: {
    fontSize: 20,
    lineHeight: 31,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
    includeFontPadding: true,
  },
  label: {
    fontSize: 16,
    lineHeight: 26,
    fontWeight: '500' as const,
    includeFontPadding: true,
  },
} as const;

export const touchTarget = {
  minSize: 56,
  pillHeight: 66,
} as const;

export const shadows = {
  card: {
    shadowColor: '#141414',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  mic: {
    shadowColor: '#C86D51',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.34,
    shadowRadius: 28,
    elevation: 10,
  },
  sheet: {
    shadowColor: '#141414',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
    elevation: 18,
  },
} as const;
