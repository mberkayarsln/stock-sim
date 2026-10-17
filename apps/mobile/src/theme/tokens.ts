import type { TextStyle, ViewStyle } from 'react-native';

export interface ColorTokens {
  bg: string;
  surface: string;
  raised: string;
  border: string;
  text: string;
  muted: string;
  up: string;
  down: string;
  brand: string;
  brandText: string;
  brandSubtle: string;
  upFlash: string;
  downFlash: string;
  medal1: string;
  medal1Text: string;
  medal2: string;
  medal2Text: string;
  medal3: string;
  medal3Text: string;
  medal1Row: string;
  hero: string;
  upSubtle: string;
  downSubtle: string;
  itm: string;
  info: string;
  infoLine: string;
  overlay: string;
}

export const lightColors: ColorTokens = {
  bg: '#FFFFFF',
  surface: '#F7F8FA',
  raised: '#FFFFFF',
  border: '#E6E8EC',
  text: '#0D1421',
  muted: '#5B6472',
  up: '#16C784',
  down: '#EA3943',
  brand: '#00C4A7',
  brandText: '#00A38C',
  brandSubtle: 'rgba(0,196,167,0.12)',
  upFlash: 'rgba(22,199,132,0.22)',
  downFlash: 'rgba(234,57,67,0.18)',
  medal1: 'rgba(201,162,39,0.18)',
  medal1Text: '#7F6410',
  medal2: 'rgba(138,148,166,0.22)',
  medal2Text: '#4A5361',
  medal3: 'rgba(176,112,64,0.18)',
  medal3Text: '#86502A',
  medal1Row: 'rgba(201,162,39,0.08)',
  hero: '#00A38C',
  upSubtle: 'rgba(22,199,132,0.12)',
  downSubtle: 'rgba(234,57,67,0.10)',
  itm: 'rgba(0,196,167,0.06)',
  info: 'rgba(0,196,167,0.08)',
  infoLine: 'rgba(0,196,167,0.16)',
  overlay: 'rgba(13,20,33,0.40)',
};

export const darkColors: ColorTokens = {
  bg: '#0D1017',
  surface: '#161B24',
  raised: '#252C38',
  border: '#252C38',
  text: '#EDEFF2',
  muted: '#8A94A6',
  up: '#1FD190',
  down: '#F2545D',
  brand: '#00C4A7',
  brandText: '#00C4A7',
  brandSubtle: 'rgba(0,196,167,0.12)',
  upFlash: 'rgba(31,209,144,0.22)',
  downFlash: 'rgba(242,84,93,0.22)',
  medal1: 'rgba(217,185,90,0.18)',
  medal1Text: '#D9B95A',
  medal2: 'rgba(174,182,196,0.18)',
  medal2Text: '#AEB6C4',
  medal3: 'rgba(201,142,98,0.18)',
  medal3Text: '#C98E62',
  medal1Row: 'rgba(217,185,90,0.08)',
  hero: '#00A38C',
  upSubtle: 'rgba(31,209,144,0.14)',
  downSubtle: 'rgba(242,84,93,0.14)',
  itm: 'rgba(0,196,167,0.07)',
  info: 'rgba(0,196,167,0.10)',
  infoLine: 'rgba(0,196,167,0.18)',
  overlay: 'rgba(0,0,0,0.55)',
};

export const typography = {
  display: { fontSize: 32, fontWeight: '600', letterSpacing: -0.64 },
  title: { fontSize: 24, fontWeight: '600', letterSpacing: -0.24 },
  section: { fontSize: 20, fontWeight: '600' },
  emphasis: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  bodyMedium: { fontSize: 15, fontWeight: '500' },
  caption: { fontSize: 13, fontWeight: '400' },
  micro: { fontSize: 11, fontWeight: '500' },
} as const satisfies Record<string, TextStyle>;

export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  pill: 8,
  control: 12,
  card: 16,
  segment: 8,
} as const;

export const shadow: Record<'segmentLight' | 'segmentDark', ViewStyle> = {
  segmentLight: {
    shadowColor: '#0D1421',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentDark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
    elevation: 2,
  },
};

export type Scheme = 'light' | 'dark';

export interface Theme {
  scheme: Scheme;
  colors: ColorTokens;
  typography: typeof typography;
  spacing: typeof spacing;
  radius: typeof radius;
  shadow: typeof shadow;
  segmentShadow: ViewStyle;
}

export function buildTheme(scheme: Scheme): Theme {
  return {
    scheme,
    colors: scheme === 'dark' ? darkColors : lightColors,
    typography,
    spacing,
    radius,
    shadow,
    segmentShadow: scheme === 'dark' ? shadow.segmentDark : shadow.segmentLight,
  };
}
