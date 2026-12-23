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
      <View style={styles.heroHeader}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greetingText}>{greeting.toUpperCase()}</Text>
            <Text style={styles.brandTitle}>HydraFlow</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={15} color={theme.amber} />
              <Text style={styles.streakBadgeText}>
                {weeklySummary.currentStreak}d
              </Text>
            </View>
            <Pressable
              onPress={toggleDarkMode}
              accessibilityLabel={
                isDark ? 'Switch to light theme' : 'Switch to dark theme'
              }
              style={({ pressed }) => [
                styles.themeBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={18}
                color={theme.textSecondary}
              />
            </Pressable>
          </View>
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
                name="notifications-outline"
                size={16}
                color={theme.oceanPrimary}
              />
              <Text style={styles.permissionText}>
                Enable notifications for gentle hydration reminders.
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
          <View style={styles.nextReminderRow}>
            <Ionicons
              name="notifications-outline"
              size={13}
              color={theme.textMuted}
            />
            <Text style={styles.nextReminderText}>{nextReminderLabel}</Text>
          </View>
        </View>
      </View>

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
            <Text style={styles.sectionTitle}>TODAY&apos;S LOG</Text>
            <Text style={styles.logCount}>
              {todayLogs.length} {todayLogs.length === 1 ? 'entry' : 'entries'}
            </Text>
          </View>

          {todayLogs.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="water-outline"
                size={24}
                color={theme.textMuted}
              />
              <Text style={styles.emptyTitle}>No water logged yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap a preset above to record your first glass.
              </Text>
            </View>
          ) : (
            <View style={styles.logList}>
              {todayLogs.map((entry, idx) => {
                const date = new Date(entry.timestamp);
                const timeStr = formatTime24To12(
                  date.getHours(),
                  date.getMinutes()
                );
                const isLast = idx === todayLogs.length - 1;
                return (
                  <View
                    key={entry.id}
                    style={[styles.logRow, isLast && styles.logRowLast]}
                  >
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
                        name="close"
                        size={17}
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
      paddingBottom: 18,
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
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.9,
      color: theme.textMuted,
      marginBottom: 2,
    },
    brandTitle: {
      fontSize: 28,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.7,
    },
    streakBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: theme.surface,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: RADII.pill,
      borderWidth: 1,
      borderColor: theme.border,
    },
    streakBadgeText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    nextReminderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 14,
    },
    nextReminderText: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.textMuted,
    },
    permissionBanner: {
      marginTop: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: RADII.md,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    permissionText: {
      flex: 1,
      fontSize: 12,
      lineHeight: 17,
      color: theme.textSecondary,
    },
    permissionCta: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.oceanPrimary,
    },
    gaugeWrap: {
      marginTop: 22,
      alignItems: 'center',
    },
    bodySection: {
      paddingHorizontal: SPACING.lg,
      gap: 22,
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
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.6,
      color: theme.textMuted,
    },
    logCount: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textMuted,
      fontVariant: ['tabular-nums'],
    },
    emptyCard: {
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.border,
      paddingVertical: 28,
      paddingHorizontal: 20,
      alignItems: 'center',
      gap: 6,
    },
    emptyTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.textPrimary,
      marginTop: 2,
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
      paddingHorizontal: 15,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      gap: 12,
    },
    logRowLast: {
      borderBottomWidth: 0,
    },
    logDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: theme.oceanPrimary,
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
      fontVariant: ['tabular-nums'],
    },
    logAmount: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.textPrimary,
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
      letterSpacing: -0.3,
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
