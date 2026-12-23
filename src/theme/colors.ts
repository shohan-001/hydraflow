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

  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceSoft: '#EEF1F5',
  surfaceTint: '#EBF5FF',
  surfaceTranslucent: 'rgba(255, 255, 255, 0.86)',
  border: '#E3E8EF',
  borderSubtle: '#EEF2F6',

  heroGradStart: '#F6F7F9',
  heroGradEnd: '#F6F7F9',
  vesselBg: '#FFFFFF',
  vesselBorder: '#E2E8F0',
  readoutBg: 'rgba(255, 255, 255, 0.0)',
  readoutOverWaterBg: 'rgba(0, 72, 140, 0.16)',

  oceanDeep: '#005BB5',
  oceanPrimary: '#0077E6',
  cerulean: '#0E94F5',
  aqua: '#43B3FF',
  seafoam: '#8CD1FF',
  iceMist: '#CFE8FF',

  textPrimary: '#0B1220',
  textSecondary: '#4B5565',
  textMuted: '#8893A4',
  textOnPrimary: '#FFFFFF',

  success: '#059669',
  successSoft: '#ECFDF5',
  successBorder: '#A7F3D0',
  teal: '#0D9488',
  tealSoft: '#F0FDFA',
  tealBorder: '#99F6E4',
  onTrackBorder: '#CFE8FF',
  amber: '#D97706',
  amberSoft: '#FFFBEB',
  amberBorder: '#FDE68A',
  quietBg: '#F1F4F8',
  quietBorder: '#E2E7EE',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  modalOverlay: 'rgba(11, 18, 32, 0.46)',
};

export const DARK_COLORS: ThemeColors = {
  isDark: true,

  background: '#0A0D12',
  surface: '#131820',
  surfaceSoft: '#1B222D',
  surfaceTint: '#11263B',
  surfaceTranslucent: 'rgba(19, 24, 32, 0.88)',
  border: '#222B38',
  borderSubtle: '#1A212C',

  heroGradStart: '#0A0D12',
  heroGradEnd: '#0A0D12',
  vesselBg: '#0F141C',
  vesselBorder: '#232E3D',
  readoutBg: 'rgba(15, 20, 28, 0.0)',
  readoutOverWaterBg: 'rgba(6, 12, 20, 0.28)',

  oceanDeep: '#54B2FF',
  oceanPrimary: '#2596FF',
  cerulean: '#3AA7FF',
  aqua: '#7CCBFF',
  seafoam: '#1964AD',
  iceMist: '#1D3B59',

  textPrimary: '#F3F6FA',
  textSecondary: '#98A4B6',
  textMuted: '#637083',
  textOnPrimary: '#FFFFFF',

  success: '#34D399',
  successSoft: '#092B20',
  successBorder: '#134E3A',
  teal: '#2DD4BF',
  tealSoft: '#0A292B',
  tealBorder: '#134B4E',
  onTrackBorder: '#1D3B59',
  amber: '#FBBF24',
  amberSoft: '#2B1F08',
  amberBorder: '#4F370D',
  quietBg: '#141A23',
  quietBorder: '#222B38',
  danger: '#F87171',
  dangerSoft: '#311216',
  modalOverlay: 'rgba(0, 0, 0, 0.72)',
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
  lg: 20,
  xl: 26,
  pill: 999,
} as const;
