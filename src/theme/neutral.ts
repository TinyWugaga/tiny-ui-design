import type { Theme } from '../model'

export const NEUTRAL_THEME_ID = 'preset-neutral'

export const NEUTRAL_THEME: Theme = {
  id: NEUTRAL_THEME_ID,
  name: 'Neutral',
  source: 'preset',
  colors: {
    primary: '#171717',
    primaryForeground: '#FAFAFA',
    secondary: '#F5F5F5',
    secondaryForeground: '#171717',
    background: '#FFFFFF',
    surface: '#FAFAFA',
    text: '#0A0A0A',
    textMuted: '#737373',
    border: '#E5E5E5',
    success: '#16A34A',
    warning: '#D97706',
    danger: '#DC2626',
    info: '#2563EB',
  },
  rounded: { sm: 4, md: 8, lg: 12, full: 9999 },
  shadow: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
    md: '0 4px 12px rgba(0, 0, 0, 0.08)',
    lg: '0 12px 32px rgba(0, 0, 0, 0.12)',
  },
  typography: {
    fontFamily: 'system-sans',
    headingFontFamily: 'system-sans',
    baseSize: 16,
    scaleRatio: 1.25,
    weightRegular: 400,
    weightBold: 600,
  },
  spacing: { unit: 4, density: 'comfortable' },
}
