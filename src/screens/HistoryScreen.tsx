import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHydration } from '../context/HydrationContext';
import { WeeklyBarChart } from '../components/WeeklyBarChart';
import { GlassSurface } from '../components/GlassSurface';
import { RADII, SPACING, ThemeColors } from '../theme/colors';
import {
  formatTime24To12,
  formatVolume,
  getLogsForDate,
} from '../utils/hydrationMath';

export const HistoryScreen: React.FC = () => {
  const { state, theme, todayKey, weeklySummary } = useHydration();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  useEffect(() => {
    const exists = weeklySummary.days.some((d) => d.dateKey === selectedDateKey);
    if (!exists) {
      setSelectedDateKey(todayKey);
    }
  }, [todayKey, weeklySummary.days, selectedDateKey]);

  const unit = state.profile.unit;

  const selectedDay = useMemo(
    () =>
      weeklySummary.days.find((d) => d.dateKey === selectedDateKey) ??
      weeklySummary.days[weeklySummary.days.length - 1],
    [weeklySummary.days, selectedDateKey]
  );

  const selectedLogs = useMemo(
    () => (selectedDay ? getLogsForDate(state.logs, selectedDay.dateKey) : []),
    [state.logs, selectedDay]
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ANALYTICS</Text>
        <Text style={styles.title}>History</Text>
      </View>

      <View style={styles.kpiGrid}>
        <GlassSurface
          theme={theme}
          borderRadius={RADII.lg}
          style={styles.kpiCardWrap}
          contentStyle={styles.kpiCard}
        >
          <View style={styles.kpiTopRow}>
            <Text style={styles.kpiLabel}>CURRENT STREAK</Text>
            <Ionicons name="flame" size={16} color={theme.amber} />
          </View>
          <Text style={styles.kpiValue}>
            {weeklySummary.currentStreak}
            <Text style={styles.kpiUnit}>
              {' '}
              {weeklySummary.currentStreak === 1 ? 'day' : 'days'}
            </Text>
          </Text>
        </GlassSurface>

        <GlassSurface
          theme={theme}
          borderRadius={RADII.lg}
          style={styles.kpiCardWrap}
          contentStyle={styles.kpiCard}
        >
          <View style={styles.kpiTopRow}>
            <Text style={styles.kpiLabel}>BEST STREAK</Text>
            <Ionicons name="trophy-outline" size={16} color={theme.textMuted} />
          </View>
          <Text style={styles.kpiValue}>
            {weeklySummary.bestStreak}
            <Text style={styles.kpiUnit}>
              {' '}
              {weeklySummary.bestStreak === 1 ? 'day' : 'days'}
            </Text>
          </Text>
        </GlassSurface>

        <GlassSurface
          theme={theme}
          borderRadius={RADII.lg}
          style={styles.kpiCardWrap}
          contentStyle={styles.kpiCard}
        >
          <View style={styles.kpiTopRow}>
            <Text style={styles.kpiLabel}>7-DAY AVG</Text>
            <Ionicons
              name="water-outline"
              size={16}
              color={theme.oceanPrimary}
            />
          </View>
          <Text style={styles.kpiValue}>
            {formatVolume(weeklySummary.weeklyAverageMl, unit)}
          </Text>
        </GlassSurface>

        <GlassSurface
          theme={theme}
          borderRadius={RADII.lg}
          style={styles.kpiCardWrap}
          contentStyle={styles.kpiCard}
        >
          <View style={styles.kpiTopRow}>
            <Text style={styles.kpiLabel}>GOALS MET</Text>
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color={theme.success}
            />
          </View>
          <Text style={styles.kpiValue}>
            {weeklySummary.goalDaysThisWeek}
            <Text style={styles.kpiUnit}> / 7</Text>
          </Text>
        </GlassSurface>
      </View>

      <WeeklyBarChart
        days={weeklySummary.days}
        goalMl={state.profile.dailyGoalMl}
        unit={unit}
        theme={theme}
        selectedDateKey={selectedDay?.dateKey ?? todayKey}
        onSelectDay={setSelectedDateKey}
      />

      {selectedDay && (
        <GlassSurface
          theme={theme}
          borderRadius={RADII.lg}
          contentStyle={styles.dayCard}
        >
          <View style={styles.dayCardHeader}>
            <View>
              <Text style={styles.dayTitle}>
                {selectedDay.dayLabel} · {selectedDay.shortDate}
              </Text>
              <Text style={styles.daySubtitle}>
                {formatVolume(selectedDay.totalMl, unit)} of{' '}
                {formatVolume(selectedDay.goalMl, unit)} ({selectedDay.percentage}%)
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                selectedDay.goalMet
                  ? styles.statusBadgeMet
                  : styles.statusBadgePending,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  selectedDay.goalMet
                    ? styles.statusBadgeTextMet
                    : styles.statusBadgeTextPending,
                ]}
              >
                {selectedDay.goalMet ? 'Goal met' : 'In progress'}
              </Text>
            </View>
          </View>

          {selectedLogs.length === 0 ? (
            <Text style={styles.emptyDayText}>
              No water entries recorded on this day.
            </Text>
          ) : (
            <View style={styles.dayLogList}>
              {selectedLogs.map((entry) => {
                const dt = new Date(entry.timestamp);
                return (
                  <View key={entry.id} style={styles.dayLogRow}>
                    <View style={styles.dot} />
                    <Text style={styles.dayLogLabel}>{entry.label}</Text>
                    <Text style={styles.dayLogTime}>
                      {formatTime24To12(dt.getHours(), dt.getMinutes())}
                    </Text>
                    <Text style={styles.dayLogAmount}>
                      +{formatVolume(entry.amountMl, unit)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </GlassSurface>
      )}
    </ScrollView>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    content: {
      padding: SPACING.lg,
      gap: 20,
      paddingBottom: 112,
    },
    header: {
      gap: 2,
    },
    eyebrow: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.9,
      color: theme.textMuted,
    },
    title: {
      fontSize: 28,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.7,
    },
    kpiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    kpiCardWrap: {
      width: '48.2%',
      flexGrow: 1,
    },
    kpiCard: {
      paddingVertical: 15,
      paddingHorizontal: 15,
      gap: 10,
    },
    kpiTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    kpiValue: {
      fontSize: 24,
      fontWeight: '800',
      letterSpacing: -0.6,
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    kpiUnit: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    kpiLabel: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      color: theme.textMuted,
    },
    dayCard: {
      padding: 16,
      gap: 12,
    },
    dayCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    dayTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    daySubtitle: {
      fontSize: 13,
      color: theme.textSecondary,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADII.pill,
    },
    statusBadgeMet: {
      backgroundColor: theme.tealSoft,
    },
    statusBadgePending: {
      backgroundColor: theme.surfaceSoft,
    },
    statusBadgeText: {
      fontSize: 11,
      fontWeight: '700',
    },
    statusBadgeTextMet: {
      color: theme.teal,
    },
    statusBadgeTextPending: {
      color: theme.textSecondary,
    },
    emptyDayText: {
      fontSize: 13,
      color: theme.textMuted,
      paddingVertical: 6,
    },
    dayLogList: {
      borderTopWidth: 1,
      borderTopColor: theme.borderSubtle,
      paddingTop: 6,
    },
    dayLogRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 9,
      gap: 8,
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: theme.cerulean,
    },
    dayLogLabel: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    dayLogTime: {
      fontSize: 12,
      color: theme.textMuted,
      fontVariant: ['tabular-nums'],
    },
    dayLogAmount: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.oceanDeep,
      fontVariant: ['tabular-nums'],
      minWidth: 64,
      textAlign: 'right',
    },
  });
