import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADII, ThemeColors } from '../theme/colors';
import { HydrationPaceEvaluation, VolumeUnit } from '../types/hydration';
import { formatVolume } from '../utils/hydrationMath';

interface SmartPaceBannerProps {
  pace: HydrationPaceEvaluation;
  unit: VolumeUnit;
  theme: ThemeColors;
  onQuickCatchUp?: (amountMl: number) => void;
}

export const SmartPaceBanner: React.FC<SmartPaceBannerProps> = ({
  pace,
  unit,
  theme,
  onQuickCatchUp,
}) => {
  const styles = useMemo(() => createStyles(theme), [theme]);

  const statusPalette = useMemo(
    () => ({
      goal_reached: {
        bg: theme.successSoft,
        border: theme.successBorder,
        accent: theme.success,
        icon: 'checkmark-circle' as const,
      },
      ahead: {
        bg: theme.tealSoft,
        border: theme.tealBorder,
        accent: theme.teal,
        icon: 'sparkles' as const,
      },
      on_track: {
        bg: theme.surfaceTint,
        border: theme.onTrackBorder,
        accent: theme.oceanDeep,
        icon: 'water' as const,
      },
      behind: {
        bg: theme.amberSoft,
        border: theme.amberBorder,
        accent: theme.amber,
        icon: 'notifications-outline' as const,
      },
      quiet_hours: {
        bg: theme.quietBg,
        border: theme.quietBorder,
        accent: theme.textSecondary,
        icon: 'moon-outline' as const,
      },
    }),
    [theme]
  );

  const palette = statusPalette[pace.status];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Ionicons name={palette.icon} size={20} color={palette.accent} />
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.headline, { color: palette.accent }]}>
            {pace.headline}
          </Text>
          <Text style={styles.message}>{pace.message}</Text>
        </View>
      </View>

      {pace.status === 'behind' && pace.suggestedSipMl > 0 && onQuickCatchUp && (
        <Pressable
          onPress={() => onQuickCatchUp(pace.suggestedSipMl)}
          style={({ pressed }) => [
            styles.catchUpBtn,
            pressed && styles.catchUpBtnPressed,
          ]}
        >
          <Ionicons
            name="add-circle"
            size={16}
            color={theme.isDark ? '#0B1622' : '#FFFFFF'}
          />
          <Text style={styles.catchUpText}>
            Log {formatVolume(pace.suggestedSipMl, unit)} now
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    card: {
      borderRadius: RADII.lg,
      borderWidth: 1,
      padding: 14,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    iconWrap: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    textWrap: {
      flex: 1,
    },
    headline: {
      fontSize: 14,
      fontWeight: '700',
      marginBottom: 2,
    },
    message: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.textPrimary,
    },
    catchUpBtn: {
      marginTop: 12,
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: theme.amber,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: RADII.pill,
    },
    catchUpBtnPressed: {
      opacity: 0.85,
    },
    catchUpText: {
      color: theme.isDark ? '#0B1622' : '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
  });
