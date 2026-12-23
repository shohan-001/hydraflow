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
        accent: theme.success,
        icon: 'checkmark-circle' as const,
      },
      ahead: {
        accent: theme.teal,
        icon: 'trending-up' as const,
      },
      on_track: {
        accent: theme.oceanPrimary,
        icon: 'water' as const,
      },
      behind: {
        accent: theme.amber,
        icon: 'time-outline' as const,
      },
      quiet_hours: {
        accent: theme.textMuted,
        icon: 'moon-outline' as const,
      },
    }),
    [theme]
  );

  const palette = statusPalette[pace.status];

  return (
    <View style={styles.card}>
      <View style={[styles.accentRail, { backgroundColor: palette.accent }]} />
      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Ionicons name={palette.icon} size={16} color={palette.accent} />
          <Text style={[styles.headline, { color: palette.accent }]}>
            {pace.headline}
          </Text>
        </View>
        <Text style={styles.message}>{pace.message}</Text>

        {pace.status === 'behind' &&
          pace.suggestedSipMl > 0 &&
          onQuickCatchUp && (
            <Pressable
              onPress={() => onQuickCatchUp(pace.suggestedSipMl)}
              style={({ pressed }) => [
                styles.catchUpBtn,
                pressed && styles.catchUpBtnPressed,
              ]}
            >
              <Ionicons
                name="add"
                size={16}
                color={theme.isDark ? '#0A0D12' : '#FFFFFF'}
              />
              <Text style={styles.catchUpText}>
                Log {formatVolume(pace.suggestedSipMl, unit)}
              </Text>
            </Pressable>
          )}
      </View>
    </View>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: 'hidden',
    },
    accentRail: {
      width: 3.5,
    },
    body: {
      flex: 1,
      paddingVertical: 14,
      paddingHorizontal: 15,
      gap: 4,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    headline: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: -0.1,
    },
    message: {
      fontSize: 13,
      lineHeight: 19,
      color: theme.textSecondary,
    },
    catchUpBtn: {
      marginTop: 8,
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: theme.textPrimary,
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: RADII.pill,
    },
    catchUpBtnPressed: {
      opacity: 0.82,
      transform: [{ scale: 0.98 }],
    },
    catchUpText: {
      color: theme.isDark ? '#0A0D12' : '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
  });
