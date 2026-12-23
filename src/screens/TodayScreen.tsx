import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useHydration } from '../context/HydrationContext';
import { WaterWaveGauge } from '../components/WaterWaveGauge';
import { SmartPaceBanner } from '../components/SmartPaceBanner';
import { QuickAddGrid } from '../components/QuickAddGrid';
import { RADII, SPACING, ThemeColors } from '../theme/colors';
import {
  computeReminderSlots,
  formatTime24To12,
  formatVolume,
  ozToMl,
  toMinutesOfDay,
} from '../utils/hydrationMath';

export const TodayScreen: React.FC = () => {
  const {
    state,
    isDark,
    theme,
    now,
    todayLogs,
    todayTotalMl,
    pace,
    weeklySummary,
    permissionStatus,
    addDrink,
    deleteDrink,
    undoLastTodayDrink,
    toggleDarkMode,
    enableNotifications,
  } = useHydration();

  const styles = useMemo(() => createStyles(theme), [theme]);

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customAmountText, setCustomAmountText] = useState('');
  const [customLabel, setCustomLabel] = useState('Custom Glass');

  const unit = state.profile.unit;

  const nextReminderLabel = useMemo(() => {
    if (!state.reminders.enabled) {
      return 'Reminders paused';
    }
    const slots = computeReminderSlots(state.reminders);
    if (slots.length === 0) {
      return 'No reminders scheduled';
    }
    const nowMins = toMinutesOfDay(now.getHours(), now.getMinutes());
    const upcoming = slots.find(
      (slot) => toMinutesOfDay(slot.hour, slot.minute) > nowMins
    );
    if (upcoming) {
      return `Next reminder at ${upcoming.label}`;
    }
    return `Tomorrow at ${slots[0].label}`;
  }, [state.reminders, now]);

  const greeting = useMemo(() => {
    const h = now.getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, [now]);

  const handleConfirmCustom = () => {
    const numeric = parseFloat(customAmountText.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return;
    }
    const amountMl = unit === 'oz' ? ozToMl(numeric) : Math.round(numeric);
    addDrink(amountMl, customLabel.trim() || 'Custom Water');
    setCustomAmountText('');
    setCustomLabel('Custom Glass');
    setCustomModalOpen(false);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[theme.heroGradStart, theme.heroGradEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.heroHeader}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greetingText}>{greeting}</Text>
            <Text style={styles.brandTitle}>HydraFlow</Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              onPress={toggleDarkMode}
              accessibilityLabel={
                isDark ? 'Switch to light theme' : 'Switch to dark theme'
              }
              style={({ pressed }) => [
                styles.themeBtn,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={18}
                color={theme.oceanDeep}
              />
            </Pressable>
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={16} color={theme.oceanPrimary} />
              <Text style={styles.streakBadgeText}>
                {weeklySummary.currentStreak}d streak
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.nextReminderPill}>
          <Ionicons
            name="notifications-outline"
            size={14}
            color={theme.oceanDeep}
          />
          <Text style={styles.nextReminderText}>{nextReminderLabel}</Text>
        </View>

        {permissionStatus !== 'granted' &&
          permissionStatus !== 'unsupported' &&
          state.reminders.enabled && (
            <Pressable
              onPress={enableNotifications}
              style={({ pressed }) => [
                styles.permissionBanner,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name="notifications-off-outline"
                size={16}
                color={theme.oceanDeep}
              />
              <Text style={styles.permissionText}>
                Enable notifications so HydraFlow can gently remind you to drink.
              </Text>
              <Text style={styles.permissionCta}>Allow</Text>
            </Pressable>
          )}

        <View style={styles.gaugeWrap}>
          <WaterWaveGauge
            currentMl={todayTotalMl}
            goalMl={state.profile.dailyGoalMl}
            unit={unit}
            theme={theme}
          />
        </View>
      </LinearGradient>

      <View style={styles.bodySection}>
        <SmartPaceBanner
          pace={pace}
          unit={unit}
          theme={theme}
          onQuickCatchUp={(ml) => addDrink(ml, 'Catch-up Glass')}
        />

        <QuickAddGrid
          presets={state.presets}
          unit={unit}
          theme={theme}
          canUndo={todayLogs.length > 0}
          onAddPreset={(preset) => addDrink(preset.amountMl, preset.label)}
          onOpenCustom={() => setCustomModalOpen(true)}
          onUndo={undoLastTodayDrink}
        />

        <View style={styles.logSection}>
          <View style={styles.logHeader}>
            <Text style={styles.sectionTitle}>Today&apos;s Log</Text>
            <Text style={styles.logCount}>
              {todayLogs.length} {todayLogs.length === 1 ? 'drink' : 'drinks'}
            </Text>
          </View>

          {todayLogs.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="water-outline"
                size={28}
                color={theme.cerulean}
              />
              <Text style={styles.emptyTitle}>No drinks logged yet today</Text>
              <Text style={styles.emptySubtitle}>
                Tap any cup above to start your hydration flow.
              </Text>
            </View>
          ) : (
            <View style={styles.logList}>
              {todayLogs.map((entry) => {
                const date = new Date(entry.timestamp);
                const timeStr = formatTime24To12(
                  date.getHours(),
                  date.getMinutes()
                );
                return (
                  <View key={entry.id} style={styles.logRow}>
                    <View style={styles.logDot} />
                    <View style={styles.logInfo}>
                      <Text style={styles.logLabel}>{entry.label}</Text>
                      <Text style={styles.logTime}>{timeStr}</Text>
                    </View>
                    <Text style={styles.logAmount}>
                      +{formatVolume(entry.amountMl, unit)}
                    </Text>
                    <Pressable
                      onPress={() => deleteDrink(entry.id)}
                      hitSlop={8}
                      accessibilityLabel="Remove entry"
                      style={({ pressed }) => [
                        styles.deleteBtn,
                        pressed && { opacity: 0.6 },
                      ]}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={20}
                        color={theme.textMuted}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>

      <Modal
        visible={customModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log Custom Amount</Text>
            <Text style={styles.modalSubtitle}>
              Enter how much water you drank ({unit}).
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Amount ({unit})</Text>
              <TextInput
                value={customAmountText}
                onChangeText={setCustomAmountText}
                placeholder={unit === 'oz' ? 'e.g. 12' : 'e.g. 350'}
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                autoFocus
                style={styles.input}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Label (optional)</Text>
              <TextInput
                value={customLabel}
                onChangeText={setCustomLabel}
                placeholder="Herbal tea, tumbler, glass..."
                placeholderTextColor={theme.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setCustomModalOpen(false)}
                style={[styles.modalBtn, styles.modalBtnCancel]}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmCustom}
                style={[styles.modalBtn, styles.modalBtnConfirm]}
              >
                <Text style={styles.modalBtnConfirmText}>Add Water</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
      paddingBottom: 32,
    },
    heroHeader: {
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.md,
      paddingBottom: SPACING.lg,
    },
    headerTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    themeBtn: {
      width: 36,
      height: 36,
      borderRadius: RADII.pill,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    greetingText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    brandTitle: {
      fontSize: 26,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.5,
    },
    streakBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: theme.surface,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: RADII.pill,
      borderWidth: 1,
      borderColor: theme.border,
    },
    streakBadgeText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.oceanDeep,
      fontVariant: ['tabular-nums'],
    },
    nextReminderPill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 10,
      backgroundColor: theme.surfaceTranslucent,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: RADII.pill,
      borderWidth: 1,
      borderColor: theme.border,
    },
    nextReminderText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.oceanDeep,
    },
    permissionBanner: {
      marginTop: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.iceMist,
      borderRadius: RADII.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    permissionText: {
      flex: 1,
      fontSize: 12,
      lineHeight: 17,
      color: theme.textPrimary,
    },
    permissionCta: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.oceanPrimary,
    },
    gaugeWrap: {
      marginTop: 20,
      alignItems: 'center',
    },
    bodySection: {
      paddingHorizontal: SPACING.lg,
      gap: 20,
    },
    logSection: {
      gap: 10,
    },
    logHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    logCount: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textMuted,
    },
    emptyCard: {
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.border,
      paddingVertical: 26,
      paddingHorizontal: 20,
      alignItems: 'center',
      gap: 6,
    },
    emptyTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    emptySubtitle: {
      fontSize: 13,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    logList: {
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: 'hidden',
    },
    logRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 13,
      paddingHorizontal: 14,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderSubtle,
      gap: 10,
    },
    logDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.cerulean,
    },
    logInfo: {
      flex: 1,
    },
    logLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    logTime: {
      fontSize: 12,
      color: theme.textMuted,
      marginTop: 1,
    },
    logAmount: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.oceanDeep,
      fontVariant: ['tabular-nums'],
    },
    deleteBtn: {
      paddingLeft: 4,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: theme.modalOverlay,
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    modalCard: {
      backgroundColor: theme.surface,
      borderRadius: RADII.xl,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 22,
      gap: 14,
    },
    modalTitle: {
      fontSize: 19,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    modalSubtitle: {
      fontSize: 13,
      color: theme.textSecondary,
      marginTop: -6,
    },
    inputGroup: {
      gap: 6,
    },
    inputLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    input: {
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.background,
      borderRadius: RADII.md,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 15,
      color: theme.textPrimary,
    },
    modalActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 4,
    },
    modalBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: RADII.md,
      alignItems: 'center',
    },
    modalBtnCancel: {
      backgroundColor: theme.surfaceSoft,
    },
    modalBtnCancelText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    modalBtnConfirm: {
      backgroundColor: theme.oceanPrimary,
    },
    modalBtnConfirmText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });
