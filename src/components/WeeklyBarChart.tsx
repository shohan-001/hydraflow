import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADII, ThemeColors } from '../theme/colors';
import { DailyStat, VolumeUnit } from '../types/hydration';
import { formatVolume } from '../utils/hydrationMath';

interface WeeklyBarChartProps {
  days: DailyStat[];
  goalMl: number;
  unit: VolumeUnit;
  theme: ThemeColors;
  selectedDateKey: string;
  onSelectDay: (dateKey: string) => void;
}

const CHART_HEIGHT = 156;

export const WeeklyBarChart: React.FC<WeeklyBarChartProps> = ({
  days,
  goalMl,
  unit,
  theme,
  selectedDateKey,
  onSelectDay,
}) => {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const maxVal = Math.max(goalMl * 1.15, ...days.map((d) => d.totalMl), 1000);
  const goalLineBottom = Math.round((goalMl / maxVal) * CHART_HEIGHT);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.title}>LAST 7 DAYS</Text>
        <Text style={styles.goalLegend}>
          Goal {formatVolume(goalMl, unit)}
        </Text>
      </View>

      <View style={styles.chartArea}>
        <View
          pointerEvents="none"
          style={[styles.goalLine, { bottom: goalLineBottom }]}
        />

        <View style={styles.barsRow}>
          {days.map((day) => {
            const barHeight = Math.max(
              day.totalMl > 0 ? 8 : 3,
              Math.round((day.totalMl / maxVal) * CHART_HEIGHT)
            );
            const isSelected = day.dateKey === selectedDateKey;

            return (
              <Pressable
                key={day.dateKey}
                onPress={() => onSelectDay(day.dateKey)}
                style={styles.barColumn}
              >
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { height: barHeight },
                      day.goalMet ? styles.barGoalMet : styles.barDefault,
                      !isSelected && styles.barDimmed,
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.dayLabel,
                    isSelected && styles.dayLabelSelected,
                  ]}
                >
                  {day.dayLabel === 'Today' ? 'Now' : day.dayLabel}
                </Text>
                <Text style={styles.pctLabel}>
                  {day.percentage > 0 ? `${Math.min(day.percentage, 999)}%` : '—'}
                </Text>
                <View
                  style={[
                    styles.selectDot,
                    isSelected && styles.selectDotActive,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 18,
    },
    title: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.6,
      color: theme.textMuted,
    },
    goalLegend: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    chartArea: {
      position: 'relative',
    },
    goalLine: {
      position: 'absolute',
      left: 0,
      right: 0,
      borderTopWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.textMuted,
      marginBottom: 46,
      zIndex: 1,
      opacity: 0.45,
    },
    barsRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 6,
      zIndex: 2,
    },
    barColumn: {
      flex: 1,
      alignItems: 'center',
    },
    barTrack: {
      width: '100%',
      maxWidth: 26,
      height: CHART_HEIGHT,
      backgroundColor: theme.surfaceSoft,
      borderRadius: 8,
      justifyContent: 'flex-end',
      overflow: 'hidden',
    },
    barFill: {
      width: '100%',
      borderRadius: 8,
    },
    barDefault: {
      backgroundColor: theme.oceanPrimary,
    },
    barGoalMet: {
      backgroundColor: theme.teal,
    },
    barDimmed: {
      opacity: 0.55,
    },
    dayLabel: {
      marginTop: 8,
      fontSize: 11,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    dayLabelSelected: {
      color: theme.textPrimary,
      fontWeight: '800',
    },
    pctLabel: {
      marginTop: 2,
      fontSize: 10,
      color: theme.textMuted,
      fontVariant: ['tabular-nums'],
    },
    selectDot: {
      marginTop: 4,
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: 'transparent',
    },
    selectDotActive: {
      backgroundColor: theme.oceanPrimary,
    },
  });
