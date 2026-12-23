import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHydration } from '../context/HydrationContext';
import { TimeStepper } from '../components/TimeStepper';
import { COLORS, RADII, SPACING } from '../theme/colors';
import { ActivityLevel, ClimateType } from '../types/hydration';
import {
  calculateRecommendedGoalMl,
  computeReminderSlots,
  formatVolume,
  kgToLb,
} from '../utils/hydrationMath';

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string; hint: string }[] = [
  { value: 'sedentary', label: 'Light', hint: 'Desk / low movement' },
  { value: 'moderate', label: 'Moderate', hint: 'Daily walks' },
  { value: 'active', label: 'Active', hint: 'Workouts 3–5x/wk' },
  { value: 'athlete', label: 'Athlete', hint: 'Intense training' },
];

const CLIMATE_OPTIONS: { value: ClimateType; label: string }[] = [
  { value: 'temperate', label: 'Cool / Mild' },
  { value: 'warm', label: 'Warm' },
  { value: 'hot', label: 'Hot / Humid' },
];

const INTERVAL_OPTIONS = [30, 45, 60, 90, 120];

export const SettingsScreen: React.FC = () => {
  const {
    state,
    permissionStatus,
    lastSync,
    updateProfile,
    updateReminders,
    updatePreset,
    resetPresets,
    enableNotifications,
    sendTestReminder,
  } = useHydration();

  const [testNotice, setTestNotice] = useState<string | null>(null);
  const { profile, reminders, presets } = state;

  const calculatedGoalMl = useMemo(
    () =>
      calculateRecommendedGoalMl(
        profile.weightKg,
        profile.activityLevel,
        profile.climate
      ),
    [profile.weightKg, profile.activityLevel, profile.climate]
  );

  const scheduledSlots = useMemo(
    () => computeReminderSlots(reminders),
    [reminders]
  );

  const handleToggleReminders = async (nextValue: boolean) => {
    if (nextValue && permissionStatus !== 'granted' && Platform.OS !== 'web') {
      const granted = await enableNotifications();
      if (!granted) {
        setTestNotice(
          'Notification permission was not granted. Enable notifications in your device settings to receive reminders.'
        );
        return;
      }
    }
    updateReminders({ enabled: nextValue });
  };

  const handleSendTest = async () => {
    if (Platform.OS === 'web') {
      setTestNotice(
        'Native push reminders run on iOS & Android devices (Expo Go or a native build).'
      );
      return;
    }
    const ok = await sendTestReminder();
    setTestNotice(
      ok
        ? 'Test reminder scheduled — it will arrive in ~2 seconds!'
        : 'Please allow notifications in system settings first.'
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Hydration Settings</Text>
        <Text style={styles.subtitle}>
          Personalize your daily target, quiet hours, and smart nudges.
        </Text>
      </View>

      {/* Personalized Goal Calculator */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="calculator-outline" size={19} color={COLORS.oceanPrimary} />
          <Text style={styles.cardTitle}>Personalized Goal Calculator</Text>
        </View>

        {/* Unit Selector */}
        <View style={styles.rowBetween}>
          <Text style={styles.fieldLabel}>Volume Unit</Text>
          <View style={styles.segmented}>
            {(['ml', 'oz'] as const).map((u) => {
              const active = profile.unit === u;
              return (
                <Pressable
                  key={u}
                  onPress={() => updateProfile({ unit: u })}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      active && styles.segmentTextActive,
                    ]}
                  >
                    {u.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Weight Stepper */}
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.fieldLabel}>Body Weight</Text>
            <Text style={styles.fieldSub}>
              {profile.weightKg} kg ({kgToLb(profile.weightKg)} lb)
            </Text>
          </View>
          <View style={styles.stepperGroup}>
            <Pressable
              onPress={() =>
                updateProfile({ weightKg: Math.max(35, profile.weightKg - 5) })
              }
              style={styles.smallStepBtn}
            >
              <Text style={styles.smallStepText}>-5</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                updateProfile({ weightKg: Math.max(35, profile.weightKg - 1) })
              }
              style={styles.stepBtn}
            >
              <Ionicons name="remove" size={16} color={COLORS.oceanDeep} />
            </Pressable>
            <Pressable
              onPress={() =>
                updateProfile({ weightKg: Math.min(200, profile.weightKg + 1) })
              }
              style={styles.stepBtn}
            >
              <Ionicons name="add" size={16} color={COLORS.oceanDeep} />
            </Pressable>
            <Pressable
              onPress={() =>
                updateProfile({ weightKg: Math.min(200, profile.weightKg + 5) })
              }
              style={styles.smallStepBtn}
            >
              <Text style={styles.smallStepText}>+5</Text>
            </Pressable>
          </View>
        </View>

        {/* Activity Level */}
        <View style={styles.group}>
          <Text style={styles.fieldLabel}>Activity Level</Text>
          <View style={styles.pillWrap}>
            {ACTIVITY_OPTIONS.map((opt) => {
              const active = profile.activityLevel === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => updateProfile({ activityLevel: opt.value })}
                  style={[styles.pillOption, active && styles.pillOptionActive]}
                >
                  <Text
                    style={[
                      styles.pillOptionText,
                      active && styles.pillOptionTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Climate */}
        <View style={styles.group}>
          <Text style={styles.fieldLabel}>Climate / Weather</Text>
          <View style={styles.pillWrap}>
            {CLIMATE_OPTIONS.map((opt) => {
              const active = profile.climate === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => updateProfile({ climate: opt.value })}
                  style={[styles.pillOption, active && styles.pillOptionActive]}
                >
                  <Text
                    style={[
                      styles.pillOptionText,
                      active && styles.pillOptionTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Calculated Goal Summary */}
        <View style={styles.goalSummaryBox}>
          <View>
            <Text style={styles.goalSummaryLabel}>Recommended Daily Target</Text>
            <Text style={styles.goalSummaryValue}>
              {formatVolume(calculatedGoalMl, profile.unit)}
            </Text>
          </View>
          <View style={styles.autoToggleWrap}>
            <Text style={styles.autoToggleText}>Auto</Text>
            <Switch
              value={profile.useCalculatedGoal}
              onValueChange={(v) => updateProfile({ useCalculatedGoal: v })}
              trackColor={{ false: COLORS.border, true: COLORS.aqua }}
              thumbColor={profile.useCalculatedGoal ? COLORS.oceanPrimary : '#FFFFFF'}
            />
          </View>
        </View>

        {!profile.useCalculatedGoal && (
          <View style={styles.rowBetween}>
            <Text style={styles.fieldLabel}>Custom Daily Goal</Text>
            <View style={styles.stepperGroup}>
              <Pressable
                onPress={() =>
                  updateProfile({
                    dailyGoalMl: Math.max(1000, profile.dailyGoalMl - 100),
                  })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color={COLORS.oceanDeep} />
              </Pressable>
              <Text style={styles.manualGoalValue}>
                {formatVolume(profile.dailyGoalMl, profile.unit)}
              </Text>
              <Pressable
                onPress={() =>
                  updateProfile({
                    dailyGoalMl: Math.min(6000, profile.dailyGoalMl + 100),
                  })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={16} color={COLORS.oceanDeep} />
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* Reminders & Quiet Hours */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="notifications-outline" size={19} color={COLORS.oceanPrimary} />
          <Text style={styles.cardTitle}>Reminders & Quiet Hours</Text>
        </View>

        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.fieldLabel}>Hydration Reminders</Text>
            <Text style={styles.fieldSub}>
              Local alerts during your waking window only
            </Text>
          </View>
          <Switch
            value={reminders.enabled}
            onValueChange={handleToggleReminders}
            trackColor={{ false: COLORS.border, true: COLORS.aqua }}
            thumbColor={reminders.enabled ? COLORS.oceanPrimary : '#FFFFFF'}
          />
        </View>

        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.fieldLabel}>Smart Catch-Up Nudges</Text>
            <Text style={styles.fieldSub}>
              Extra gentle nudge if you fall behind schedule
            </Text>
          </View>
          <Switch
            value={reminders.smartNudgesEnabled}
            onValueChange={(v) => updateReminders({ smartNudgesEnabled: v })}
            trackColor={{ false: COLORS.border, true: COLORS.aqua }}
            thumbColor={reminders.smartNudgesEnabled ? COLORS.oceanPrimary : '#FFFFFF'}
          />
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.fieldLabel}>Notification Sound</Text>
          <Switch
            value={reminders.soundEnabled}
            onValueChange={(v) => updateReminders({ soundEnabled: v })}
            trackColor={{ false: COLORS.border, true: COLORS.aqua }}
            thumbColor={reminders.soundEnabled ? COLORS.oceanPrimary : '#FFFFFF'}
          />
        </View>

        {/* Interval Chips */}
        <View style={styles.group}>
          <Text style={styles.fieldLabel}>Reminder Frequency</Text>
          <View style={styles.pillWrap}>
            {INTERVAL_OPTIONS.map((mins) => {
              const active = reminders.intervalMinutes === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() => updateReminders({ intervalMinutes: mins })}
                  style={[styles.pillOption, active && styles.pillOptionActive]}
                >
                  <Text
                    style={[
                      styles.pillOptionText,
                      active && styles.pillOptionTextActive,
                    ]}
                  >
                    {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Wake & Sleep Time Quiet Hours */}
        <View style={styles.quietBox}>
          <TimeStepper
            label="Wake Time"
            hour={reminders.wakeHour}
            minute={reminders.wakeMinute}
            onChange={(h, m) =>
              updateReminders({ wakeHour: h, wakeMinute: m })
            }
          />
          <View style={styles.divider} />
          <TimeStepper
            label="Sleep Time (Quiet)"
            hour={reminders.sleepHour}
            minute={reminders.sleepMinute}
            onChange={(h, m) =>
              updateReminders({ sleepHour: h, sleepMinute: m })
            }
          />
        </View>

        {/* Preview of scheduled reminder slots */}
        <View style={styles.schedulePreview}>
          <Text style={styles.previewTitle}>
            {reminders.enabled
              ? `${scheduledSlots.length} daily reminders scheduled`
              : 'Reminders are currently paused'}
          </Text>
          {reminders.enabled && scheduledSlots.length > 0 && (
            <Text style={styles.previewTimes} numberOfLines={2}>
              {scheduledSlots
                .slice(0, 6)
                .map((s) => s.label)
                .join(' · ')}
              {scheduledSlots.length > 6
                ? ` · +${scheduledSlots.length - 6} more`
                : ''}
            </Text>
          )}
          {lastSync?.smartNudgeScheduled && (
            <Text style={styles.smartActiveNote}>
              Smart catch-up nudge queued (+20 min) based on today&apos;s pace.
            </Text>
          )}
        </View>

        <Pressable
          onPress={handleSendTest}
          style={({ pressed }) => [
            styles.testBtn,
            pressed && { opacity: 0.8 },
          ]}
        >
          <Ionicons name="paper-plane-outline" size={16} color={COLORS.oceanDeep} />
          <Text style={styles.testBtnText}>Send Test Reminder</Text>
        </Pressable>

        {testNotice && <Text style={styles.testNotice}>{testNotice}</Text>}
      </View>

      {/* Quick-Add Cup Presets Editor */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="water-outline" size={19} color={COLORS.oceanPrimary} />
            <Text style={styles.cardTitle}>Cup Presets</Text>
          </View>
          <Pressable onPress={resetPresets}>
            <Text style={styles.resetLink}>Reset defaults</Text>
          </Pressable>
        </View>

        {presets.map((preset) => (
          <View key={preset.id} style={styles.presetRow}>
            <Text style={styles.fieldLabel}>{preset.label}</Text>
            <View style={styles.stepperGroup}>
              <Pressable
                onPress={() =>
                  updatePreset(preset.id, { amountMl: preset.amountMl - 50 })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color={COLORS.oceanDeep} />
              </Pressable>
              <Text style={styles.presetAmount}>
                {formatVolume(preset.amountMl, profile.unit)}
              </Text>
              <Pressable
                onPress={() =>
                  updatePreset(preset.id, { amountMl: preset.amountMl + 50 })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={16} color={COLORS.oceanDeep} />
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.lg,
    gap: 18,
    paddingBottom: 40,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  group: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  fieldSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: RADII.sm,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.oceanPrimary,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallStepBtn: {
    paddingHorizontal: 8,
    height: 32,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallStepText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillOption: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillOptionActive: {
    backgroundColor: COLORS.oceanPrimary,
    borderColor: COLORS.oceanPrimary,
  },
  pillOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pillOptionTextActive: {
    color: '#FFFFFF',
  },
  goalSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceTint,
    borderRadius: RADII.md,
    padding: 14,
  },
  goalSummaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.oceanDeep,
  },
  goalSummaryValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  autoToggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  autoToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.oceanDeep,
  },
  manualGoalValue: {
    minWidth: 74,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  quietBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: 4,
  },
  schedulePreview: {
    backgroundColor: COLORS.surfaceSoft,
    borderRadius: RADII.md,
    padding: 12,
    gap: 4,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.oceanDeep,
  },
  previewTimes: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  smartActiveNote: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.amber,
    marginTop: 2,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceTint,
    borderRadius: RADII.md,
    paddingVertical: 12,
  },
  testBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.oceanDeep,
  },
  testNotice: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  resetLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.oceanPrimary,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  presetAmount: {
    minWidth: 68,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});
