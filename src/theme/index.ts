export const darkColors = {
  background: '#131313',
  card: '#1c1b1b',
  cardAlt: '#201f1f',
  tag: '#2a2a2a',
  border: '#2C2C2C',
  textPrimary: '#F5F5F5',
  text: '#e5e2e1',
  textMuted: '#c7c6c6',
  tagText: '#b8b8b8',
  iconText: '#bec9c2',
  accent: '#8ad6b5',
  accentStrong: '#1f6f54',
  onAccent: '#003827',
  white: '#FFFFFF',
  danger: '#E05A4E',
};

export const lightColors: Colors = {
  background: '#FAF9F6',
  card: '#FFFFFF',
  cardAlt: '#F0EEE9',
  tag: '#EAE8E3',
  border: '#EAE8E3',
  textPrimary: '#1B1C19',
  text: '#1B1C19',
  textMuted: '#3F4944',
  tagText: '#3F4944',
  iconText: '#3F4944',
  accent: '#00563E',
  accentStrong: '#1F6F54',
  onAccent: '#FFFFFF',
  white: '#FFFFFF',
  danger: '#BA1A1A',
};

export type Colors = Record<keyof typeof darkColors, string>;
export const spacing = { xs: 4, sm: 8, md: 16, lg: 20, xl: 32 };
export const radius = { sm: 4, md: 8, lg: 12, full: 9999 };

export const type = {
    display: { fontSize: 36, lineHeight: 44, letterSpacing: -1.08, fontWeight: '600' as const },
    headlineLg: { fontSize: 24, lineHeight: 32, letterSpacing: -0.48, fontWeight: '700' as const },
    headlineMd: { fontSize: 20, lineHeight: 28, letterSpacing: -0.3, fontWeight: '600' as const },
    headlineSm: { fontSize: 16, lineHeight: 24, letterSpacing: -0.16, fontWeight: '600' as const },
    bodyMd: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
    bodySm: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
    labelMd: { fontSize: 13, lineHeight: 18, letterSpacing: 0.13, fontWeight: '500' as const },
    labelSm: { fontSize: 11, lineHeight: 14, letterSpacing: 0.22, fontWeight: '500' as const },
};