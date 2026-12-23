export interface ThemeColors {
  isDark: boolean;

  // Canvas & surfaces
  background: string;
  surface: string;
  surfaceSoft: string;
  surfaceTint: string;
  surfaceTranslucent: string;
  border: string;
  borderSubtle: string;

  // Hero & water vessel
  heroGradStart: string;
  heroGradEnd: string;
  vesselBg: string;
  vesselBorder: string;
  readoutBg: string;
  readoutOverWaterBg: string;

  // Water blues
  oceanDeep: string;
  oceanPrimary: string;
  cerulean: string;
  aqua: string;
  seafoam: string;
  iceMist: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnPrimary: string;

  // Status
  success: string;
  successSoft: string;
  successBorder: string;
  teal: string;
  tealSoft: string;
  tealBorder: string;
  onTrackBorder: string;
  amber: string;
  amberSoft: string;
  amberBorder: string;
  quietBg: string;
  quietBorder: string;
  danger: string;
  dangerSoft: string;
  modalOverlay: string;

  // Glassmorphism & ambient backdrop
  backdropGradStart: string;
  backdropGradMid: string;
  backdropGradEnd: string;
  orbPrimary: string;
  orbSecondary: string;
  orbTertiary: string;
  glassFill: string;
  glassFillStrong: string;
  glassBorder: string;
  glassSheenStart: string;
  glassSheenEnd: string;
}

export const LIGHT_COLORS: ThemeColors = {
  isDark: false,

  background: '#EAF3FC',
  surface: 'rgba(255, 255, 255, 0.58)',
  surfaceSoft: 'rgba(255, 255, 255, 0.4)',
  surfaceTint: 'rgba(14, 148, 245, 0.12)',
  surfaceTranslucent: 'rgba(255, 255, 255, 0.68)',
  border: 'rgba(255, 255, 255, 0.82)',
  borderSubtle: 'rgba(11, 18, 32, 0.08)',

  heroGradStart: 'transparent',
  heroGradEnd: 'transparent',
  vesselBg: 'rgba(255, 255, 255, 0.42)',
  vesselBorder: 'rgba(255, 255, 255, 0.88)',
  readoutBg: 'rgba(255, 255, 255, 0.0)',
  readoutOverWaterBg: 'rgba(0, 72, 140, 0.16)',

  oceanDeep: '#005BB5',
  oceanPrimary: '#0077E6',
  cerulean: '#0E94F5',
  aqua: '#43B3FF',
  seafoam: '#8CD1FF',
  iceMist: 'rgba(14, 148, 245, 0.22)',

  textPrimary: '#0B1628',
  textSecondary: '#3E536E',
  textMuted: '#697F9B',
  textOnPrimary: '#FFFFFF',

  success: '#059669',
  successSoft: 'rgba(16, 185, 129, 0.14)',
  successBorder: 'rgba(16, 185, 129, 0.32)',
  teal: '#0D9488',
  tealSoft: 'rgba(20, 184, 166, 0.14)',
  tealBorder: 'rgba(20, 184, 166, 0.32)',
  onTrackBorder: 'rgba(14, 148, 245, 0.3)',
  amber: '#D97706',
  amberSoft: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.32)',
  quietBg: 'rgba(255, 255, 255, 0.45)',
  quietBorder: 'rgba(255, 255, 255, 0.72)',
  danger: '#DC2626',
  dangerSoft: 'rgba(239, 68, 68, 0.14)',
  modalOverlay: 'rgba(9, 20, 38, 0.44)',

  backdropGradStart: '#DFEEFC',
  backdropGradMid: '#EEF6FE',
  backdropGradEnd: '#E3F3F7',
  orbPrimary: '#5BB8FF',
  orbSecondary: '#4CE0D2',
  orbTertiary: '#A5B4FC',
  glassFill: 'rgba(255, 255, 255, 0.54)',
  glassFillStrong: 'rgba(255, 255, 255, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.85)',
  glassSheenStart: 'rgba(255, 255, 255, 0.55)',
  glassSheenEnd: 'rgba(255, 255, 255, 0.08)',
};

export const DARK_COLORS: ThemeColors = {
  isDark: true,

  background: '#060D17',
  surface: 'rgba(20, 33, 52, 0.54)',
  surfaceSoft: 'rgba(255, 255, 255, 0.07)',
  surfaceTint: 'rgba(56, 168, 255, 0.16)',
  surfaceTranslucent: 'rgba(16, 28, 46, 0.72)',
  border: 'rgba(255, 255, 255, 0.14)',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',

  heroGradStart: 'transparent',
  heroGradEnd: 'transparent',
  vesselBg: 'rgba(16, 28, 46, 0.44)',
  vesselBorder: 'rgba(255, 255, 255, 0.2)',
  readoutBg: 'rgba(15, 20, 28, 0.0)',
  readoutOverWaterBg: 'rgba(6, 12, 20, 0.28)',

  oceanDeep: '#5AC0FF',
  oceanPrimary: '#2BA0FF',
  cerulean: '#3EB0FF',
  aqua: '#7CCBFF',
  seafoam: '#1964AD',
  iceMist: 'rgba(56, 168, 255, 0.28)',

  textPrimary: '#F3F8FF',
  textSecondary: '#A4B8D1',
  textMuted: '#6E85A3',
  textOnPrimary: '#FFFFFF',

  success: '#34D399',
  successSoft: 'rgba(52, 211, 153, 0.16)',
  successBorder: 'rgba(52, 211, 153, 0.34)',
  teal: '#2DD4BF',
  tealSoft: 'rgba(45, 212, 191, 0.16)',
  tealBorder: 'rgba(45, 212, 191, 0.34)',
  onTrackBorder: 'rgba(56, 168, 255, 0.3)',
  amber: '#FBBF24',
  amberSoft: 'rgba(251, 191, 36, 0.16)',
  amberBorder: 'rgba(251, 191, 36, 0.34)',
  quietBg: 'rgba(255, 255, 255, 0.06)',
  quietBorder: 'rgba(255, 255, 255, 0.12)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  modalOverlay: 'rgba(2, 6, 14, 0.72)',

  backdropGradStart: '#050C17',
  backdropGradMid: '#09172A',
  backdropGradEnd: '#06111F',
  orbPrimary: '#0EA5E9',
  orbSecondary: '#14B8A6',
  orbTertiary: '#6366F1',
  glassFill: 'rgba(18, 32, 52, 0.48)',
  glassFillStrong: 'rgba(16, 28, 46, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.16)',
  glassSheenStart: 'rgba(255, 255, 255, 0.13)',
  glassSheenEnd: 'rgba(255, 255, 255, 0.01)',
};

export function getThemeColors(isDark: boolean): ThemeColors {
  return isDark ? DARK_COLORS : LIGHT_COLORS;
}

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
} as const;

export const RADII = {
  sm: 10,
  md: 14,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;
