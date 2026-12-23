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
}

export const LIGHT_COLORS: ThemeColors = {
  isDark: false,

  background: '#F2F8FC',
  surface: '#FFFFFF',
  surfaceSoft: '#EBF5FC',
  surfaceTint: '#E0F2FE',
  surfaceTranslucent: 'rgba(255, 255, 255, 0.78)',
  border: '#D8EAF6',
  borderSubtle: '#E6F2FA',

  heroGradStart: '#E0F2FE',
  heroGradEnd: '#F2F8FC',
  vesselBg: '#F5FBFF',
  vesselBorder: '#D6ECFA',
  readoutBg: 'rgba(255, 255, 255, 0.74)',
  readoutOverWaterBg: 'rgba(3, 105, 161, 0.3)',

  oceanDeep: '#0369A1',
  oceanPrimary: '#0284C7',
  cerulean: '#0EA5E9',
  aqua: '#38BDF8',
  seafoam: '#7DD3FC',
  iceMist: '#BAE6FD',

  textPrimary: '#0F2942',
  textSecondary: '#476985',
  textMuted: '#7B9AB4',
  textOnPrimary: '#FFFFFF',

  success: '#059669',
  successSoft: '#D1FAE5',
  successBorder: '#A7F3D0',
  teal: '#0D9488',
  tealSoft: '#CCFBF1',
  tealBorder: '#99F6E4',
  onTrackBorder: '#BAE6FD',
  amber: '#D97706',
  amberSoft: '#FEF3C7',
  amberBorder: '#FDE68A',
  quietBg: '#EEF4FA',
  quietBorder: '#D5E4F0',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  modalOverlay: 'rgba(15, 41, 66, 0.42)',
};

export const DARK_COLORS: ThemeColors = {
  isDark: true,

  background: '#071421',
  surface: '#0F2234',
  surfaceSoft: '#152D43',
  surfaceTint: '#0D3452',
  surfaceTranslucent: 'rgba(15, 34, 52, 0.84)',
  border: '#1E3C57',
  borderSubtle: '#163047',

  heroGradStart: '#0B243B',
  heroGradEnd: '#071421',
  vesselBg: '#0B1D2E',
  vesselBorder: '#1E4668',
  readoutBg: 'rgba(11, 29, 46, 0.78)',
  readoutOverWaterBg: 'rgba(7, 20, 33, 0.42)',

  oceanDeep: '#38BDF8',
  oceanPrimary: '#0EA5E9',
  cerulean: '#38BDF8',
  aqua: '#7DD3FC',
  seafoam: '#0284C7',
  iceMist: '#1E4D73',

  textPrimary: '#F0F8FF',
  textSecondary: '#9EC2DC',
  textMuted: '#678CA8',
  textOnPrimary: '#FFFFFF',

  success: '#34D399',
  successSoft: '#0B3527',
  successBorder: '#135740',
  teal: '#2DD4BF',
  tealSoft: '#0B3335',
  tealBorder: '#125558',
  onTrackBorder: '#1A4E75',
  amber: '#FBBF24',
  amberSoft: '#352408',
  amberBorder: '#5C3E0E',
  quietBg: '#122436',
  quietBorder: '#1F3A54',
  danger: '#F87171',
  dangerSoft: '#3B1418',
  modalOverlay: 'rgba(2, 8, 16, 0.68)',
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
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;
