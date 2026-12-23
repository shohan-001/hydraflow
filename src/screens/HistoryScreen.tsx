import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHydration } from '../context/HydrationContext';
import { WeeklyBarChart } from '../components/WeeklyBarChart';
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
        <Text style={styles.title}>Hydration History</Text>
        <Text style={styles.subtitle}>
          Consistency builds effortless hydration habits.
        </Text>
      </View>

      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, styles.kpiCardPrimary]}>
          <View style={styles.kpiIconWrapPrimary}>
            <Ionicons name="flame" size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.kpiValueLight}>
            {weeklySummary.currentStreak}{' '}
            {weeklySummary.currentStreak === 1 ? 'day' : 'days'}
          </Text>
          <Text style={styles.kpiLabelLight}>Current Streak</Text>
        </View>

        <View style={styles.kpiCard}>
          <View style={styles.kpiIconWrap}>
            <Ionicons name="trophy-outline" size={20} color={theme.oceanDeep} />
          </View>
          <Text style={styles.kpiValue}>
            {weeklySummary.bestStreak}{' '}
            {weeklySummary.bestStreak === 1 ? 'day' : 'days'}
          </Text>
          <Text style={styles.kpiLabel}>Best Streak</Text>
        </View>

        <View style={styles.kpiCard}>
          <View style={styles.kpiIconWrap}>
            <Ionicons name="water-outline" size={20} color={theme.oceanDeep} />
          </View>
          <Text style={styles.kpiValue}>
            {formatVolume(weeklySummary.weeklyAverageMl, unit)}
          </Text>
          <Text style={styles.kpiLabel}>7-Day Daily Avg</Text>
        </View>

        <View style={styles.kpiCard}>
          <View style={[styles.kpiIconWrap, { backgroundColor: theme.tealSoft }]}>
            <Ionicons name="checkmark-done" size={20} color={theme.teal} />
          </View>
          <Text style={styles.kpiValue}>
            {weeklySummary.goalDaysThisWeek} / 7
          </Text>
          <Text style={styles.kpiLabel}>Goals Met</Text>
        </View>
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
        <View style={styles.dayCard}>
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
        </View>
      )}
    </ScrollView>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      padding: SPACING.lg,
      gap: 18,
      paddingBottom: 36,
    },
    header: {
      gap: 4,
    },
    title: {
      fontSize: 24,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.4,
    },
    subtitle: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    kpiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    kpiCard: {
      width: '48.3%',
      flexGrow: 1,
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 15,
      gap: 6,
    },
    kpiCardPrimary: {
      backgroundColor: theme.isDark ? '#0369A1' : theme.oceanPrimary,
      borderColor: theme.isDark ? '#0EA5E9' : theme.oceanDeep,
    },
    kpiIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: theme.surfaceTint,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 2,
    },
    kpiIconWrapPrimary: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 2,
    },
    kpiValue: {
      fontSize: 20,
      fontWeight: '800',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    kpiValueLight: {
      fontSize: 20,
      fontWeight: '800',
      color: '#FFFFFF',
      fontVariant: ['tabular-nums'],
    },
    kpiLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    kpiLabelLight: {
      fontSize: 12,
      fontWeight: '600',
      color: 'rgba(255,255,255,0.88)',
    },
    dayCard: {
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.border,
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
