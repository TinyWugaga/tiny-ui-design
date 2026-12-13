import type { Theme } from '../model'

export const SUNSET_TEST_THEME: Theme = {
  id: 'test-sunset',
  name: 'Sunset（測試）',
  source: 'preset',
  colors: {
    primary: '#E4572E',
    primaryForeground: '#FFF8F0',
    secondary: '#FCE9DC',
    secondaryForeground: '#5A2A17',
    background: '#FFF8F0',
    surface: '#FFFFFF',
    text: '#2B1A12',
    textMuted: '#8A6A5C',
    border: '#EBCDB8',
    success: '#3E8E5E',
    warning: '#D99A1E',
    danger: '#B8322A',
    info: '#3F6FA8',
  },
  rounded: { sm: 8, md: 14, lg: 22, full: 9999 },
  shadow: {
    sm: '0 1px 3px rgba(91, 42, 23, 0.12)',
    md: '0 6px 16px rgba(91, 42, 23, 0.16)',
    lg: '0 16px 40px rgba(91, 42, 23, 0.22)',
  },
  typography: {
    fontFamily: 'rounded',
    headingFontFamily: 'serif',
    baseSize: 17,
    scaleRatio: 1.3,
    weightRegular: 400,
    weightBold: 700,
  },
  spacing: { unit: 4, density: 'spacious' },
}
