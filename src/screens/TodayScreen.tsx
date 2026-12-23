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
import { COLORS, RADII, SPACING } from '../theme/colors';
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
    now,
    todayLogs,
    todayTotalMl,
    pace,
    weeklySummary,
    permissionStatus,
    addDrink,
    deleteDrink,
    undoLastTodayDrink,
    enableNotifications,
  } = useHydration();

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
      {/* Top calm header */}
      <LinearGradient
        colors={['#E0F2FE', '#F2F8FC']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.heroHeader}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greetingText}>{greeting}</Text>
            <Text style={styles.brandTitle}>HydraFlow</Text>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={16} color={COLORS.oceanPrimary} />
            <Text style={styles.streakBadgeText}>
              {weeklySummary.currentStreak}d streak
            </Text>
          </View>
        </View>

        <View style={styles.nextReminderPill}>
          <Ionicons
            name="notifications-outline"
            size={14}
            color={COLORS.oceanDeep}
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
                color={COLORS.oceanDeep}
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
          />
        </View>
      </LinearGradient>

      <View style={styles.bodySection}>
        {/* Smart Adaptive Hydration Coach */}
        <SmartPaceBanner
          pace={pace}
          unit={unit}
          onQuickCatchUp={(ml) => addDrink(ml, 'Catch-up Glass')}
        />

        {/* One-tap quick add presets */}
        <QuickAddGrid
          presets={state.presets}
          unit={unit}
          canUndo={todayLogs.length > 0}
          onAddPreset={(preset) => addDrink(preset.amountMl, preset.label)}
          onOpenCustom={() => setCustomModalOpen(true)}
          onUndo={undoLastTodayDrink}
        />

        {/* Today's log timeline */}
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
                color={COLORS.seafoam}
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
                        color={COLORS.textMuted}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>

      {/* Custom Amount Modal */}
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
                placeholderTextColor={COLORS.textMuted}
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
                placeholderTextColor={COLORS.textMuted}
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  greetingText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  streakBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.oceanDeep,
    fontVariant: ['tabular-nums'],
  },
  nextReminderPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.78)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  nextReminderText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.oceanDeep,
  },
  permissionBanner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.iceMist,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  permissionText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textPrimary,
  },
  permissionCta: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.oceanPrimary,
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
    color: COLORS.textPrimary,
  },
  logCount: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  logList: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: 10,
  },
  logDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.cerulean,
  },
  logInfo: {
    flex: 1,
  },
  logLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  logTime: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  logAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.oceanPrimary,
    fontVariant: ['tabular-nums'],
  },
  deleteBtn: {
    paddingLeft: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 41, 66, 0.42)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 22,
    gap: 14,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: -6,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.surfaceSoft,
  },
  modalBtnCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalBtnConfirm: {
    backgroundColor: COLORS.oceanPrimary,
  },
  modalBtnConfirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
