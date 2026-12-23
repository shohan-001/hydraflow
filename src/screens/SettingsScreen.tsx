import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHydration } from '../context/HydrationContext';
import { TimeStepper } from '../components/TimeStepper';
import { RADII, SPACING, ThemeColors } from '../theme/colors';
import {
  ActivityLevel,
  ClimateType,
  CustomNotificationMessage,
  ThemeMode,
} from '../types/hydration';
import {
  NOTIFICATION_TONE_PRESETS,
  NotificationTonePresetKey,
} from '../services/storage';
import {
  calculateRecommendedGoalMl,
  computeReminderSlots,
  formatNotificationTemplate,
  formatVolume,
  kgToLb,
} from '../utils/hydrationMath';

const THEME_OPTIONS: {
  value: ThemeMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: 'system', label: 'Auto', icon: 'phone-portrait-outline' },
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Light' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'active', label: 'Active' },
  { value: 'athlete', label: 'Athlete' },
];

const CLIMATE_OPTIONS: { value: ClimateType; label: string }[] = [
  { value: 'temperate', label: 'Cool / Mild' },
  { value: 'warm', label: 'Warm' },
  { value: 'hot', label: 'Hot / Humid' },
];

const INTERVAL_OPTIONS = [30, 45, 60, 90, 120];
const QUICK_ACTION_AMOUNTS = [150, 250, 350, 500];
const TONE_KEYS: NotificationTonePresetKey[] = ['calm', 'coach', 'minimal'];
const MESSAGE_TOKENS = ['{sip}', '{goal}', '{remaining}', '{consumed}'];
const SMART_TOKENS = ['{deficit}', '{sip}', '{remaining}', '{goal}'];

type EditorMode =
  | { kind: 'new' }
  | { kind: 'edit'; message: CustomNotificationMessage }
  | { kind: 'smart' };

export const SettingsScreen: React.FC = () => {
  const {
    state,
    theme,
    todayTotalMl,
    permissionStatus,
    lastSync,
    updateProfile,
    setThemeMode,
    updateReminders,
    addCustomMessage,
    updateCustomMessage,
    deleteCustomMessage,
    applyNotificationTonePreset,
    updatePreset,
    resetPresets,
    enableNotifications,
    sendTestReminder,
  } = useHydration();

  const styles = useMemo(() => createStyles(theme), [theme]);

  const [testNotice, setTestNotice] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<EditorMode | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');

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

  const previewVars = useMemo(
    () => ({
      goalMl: profile.dailyGoalMl,
      consumedMl: todayTotalMl,
      remainingMl: Math.max(0, profile.dailyGoalMl - todayTotalMl),
      deficitMl: 350,
      sipMl: reminders.quickActionMl,
      unit: profile.unit,
    }),
    [profile.dailyGoalMl, profile.unit, todayTotalMl, reminders.quickActionMl]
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
        ? 'Test notification scheduled using your custom message — arriving in ~2 seconds!'
        : 'Please allow notifications in system settings first.'
    );
  };

  const openNewMessageModal = () => {
    setDraftTitle('');
    setDraftBody('');
    setEditorMode({ kind: 'new' });
  };

  const openEditMessageModal = (msg: CustomNotificationMessage) => {
    setDraftTitle(msg.title);
    setDraftBody(msg.body);
    setEditorMode({ kind: 'edit', message: msg });
  };

  const openSmartNudgeModal = () => {
    setDraftTitle(reminders.smartNudgeTitle);
    setDraftBody(reminders.smartNudgeBody);
    setEditorMode({ kind: 'smart' });
  };

  const handleSaveEditor = () => {
    if (!editorMode) return;
    const cleanTitle = draftTitle.trim();
    const cleanBody = draftBody.trim();
    if (!cleanTitle && !cleanBody) return;

    if (editorMode.kind === 'new') {
      addCustomMessage(cleanTitle, cleanBody);
    } else if (editorMode.kind === 'edit') {
      updateCustomMessage(editorMode.message.id, {
        title: cleanTitle || editorMode.message.title,
        body: cleanBody || editorMode.message.body,
      });
    } else if (editorMode.kind === 'smart') {
      updateReminders({
        smartNudgeTitle: cleanTitle || 'Smart hydration nudge',
        smartNudgeBody:
          cleanBody ||
          "You're {deficit} behind your pace. Have {sip} now to stay hydrated.",
      });
    }
    setEditorMode(null);
  };

  const appendToken = (token: string) => {
    setDraftBody((prev) =>
      prev.length === 0 || prev.endsWith(' ')
        ? `${prev}${token}`
        : `${prev} ${token}`
    );
  };

  const activeTokens =
    editorMode?.kind === 'smart' ? SMART_TOKENS : MESSAGE_TOKENS;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Hydration Settings</Text>
        <Text style={styles.subtitle}>
          Personalize your theme, daily target, quiet hours, and custom alerts.
        </Text>
      </View>

      {/* Appearance / Dark Theme */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons
            name="contrast-outline"
            size={19}
            color={theme.oceanDeep}
          />
          <Text style={styles.cardTitle}>Appearance</Text>
        </View>
        <Text style={styles.fieldSub}>
          Switch between light ocean mist, deep midnight dark, or match your phone.
        </Text>
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map((opt) => {
            const active = profile.themeMode === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setThemeMode(opt.value)}
                style={[styles.themeChip, active && styles.themeChipActive]}
              >
                <Ionicons
                  name={opt.icon}
                  size={16}
                  color={active ? '#FFFFFF' : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.themeChipText,
                    active && styles.themeChipTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Custom Notification Messages */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.cardTitleRow}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={19}
              color={theme.oceanDeep}
            />
            <Text style={styles.cardTitle}>Custom Notifications</Text>
          </View>
          <Pressable
            onPress={openNewMessageModal}
            style={styles.inlineAddBtn}
          >
            <Ionicons name="add" size={15} color={theme.oceanDeep} />
            <Text style={styles.inlineAddText}>Add</Text>
          </Pressable>
        </View>

        {/* Quick Tone Presets */}
        <View style={styles.group}>
          <Text style={styles.fieldLabel}>Message Tone Preset</Text>
          <View style={styles.pillWrap}>
            {TONE_KEYS.map((key) => (
              <Pressable
                key={key}
                onPress={() => applyNotificationTonePreset(key)}
                style={styles.pillOption}
              >
                <Text style={styles.pillOptionText}>
                  {NOTIFICATION_TONE_PRESETS[key].label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Quick-Log Action Button Size */}
        <View style={styles.group}>
          <Text style={styles.fieldLabel}>Notification Quick-Log Button</Text>
          <Text style={styles.fieldSub}>
            Amount logged when tapping the action button on a reminder
          </Text>
          <View style={styles.pillWrap}>
            {QUICK_ACTION_AMOUNTS.map((ml) => {
              const active = reminders.quickActionMl === ml;
              return (
                <Pressable
                  key={ml}
                  onPress={() => updateReminders({ quickActionMl: ml })}
                  style={[styles.pillOption, active && styles.pillOptionActive]}
                >
                  <Text
                    style={[
                      styles.pillOptionText,
                      active && styles.pillOptionTextActive,
                    ]}
                  >
                    +{formatVolume(ml, profile.unit)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Rotating Custom Messages */}
        <View style={styles.group}>
          <Text style={styles.fieldLabel}>
            Rotating Reminder Messages ({reminders.customMessages.length})
          </Text>
          <View style={styles.messageList}>
            {reminders.customMessages.map((msg) => (
              <View key={msg.id} style={styles.messageCard}>
                <View style={styles.messageBodyCol}>
                  <Text style={styles.messageTitle}>
                    {formatNotificationTemplate(msg.title, previewVars)}
                  </Text>
                  <Text style={styles.messageText}>
                    {formatNotificationTemplate(msg.body, previewVars)}
                  </Text>
                </View>
                <View style={styles.messageActions}>
                  <Pressable
                    onPress={() => openEditMessageModal(msg)}
                    hitSlop={6}
                    accessibilityLabel="Edit custom reminder"
                    style={styles.iconActionBtn}
                  >
                    <Ionicons
                      name="pencil-outline"
                      size={16}
                      color={theme.oceanDeep}
                    />
                  </Pressable>
                  {reminders.customMessages.length > 1 && (
                    <Pressable
                      onPress={() => deleteCustomMessage(msg.id)}
                      hitSlop={6}
                      accessibilityLabel="Delete custom reminder"
                      style={styles.iconActionBtn}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={16}
                        color={theme.danger}
                      />
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Custom Smart Catch-Up Nudge Copy */}
        <View style={styles.smartNudgeBox}>
          <View style={styles.rowBetween}>
            <Text style={styles.smartBoxLabel}>Smart Catch-Up Nudge Text</Text>
            <Pressable onPress={openSmartNudgeModal}>
              <Text style={styles.resetLink}>Customize</Text>
            </Pressable>
          </View>
          <Text style={styles.messageTitle}>
            {formatNotificationTemplate(reminders.smartNudgeTitle, previewVars)}
          </Text>
          <Text style={styles.messageText}>
            {formatNotificationTemplate(reminders.smartNudgeBody, previewVars)}
          </Text>
        </View>
      </View>

      {/* Reminders & Quiet Hours */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons
            name="notifications-outline"
            size={19}
            color={theme.oceanDeep}
          />
          <Text style={styles.cardTitle}>Schedule & Quiet Hours</Text>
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
            trackColor={{ false: theme.border, true: theme.oceanPrimary }}
            thumbColor="#FFFFFF"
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
            trackColor={{ false: theme.border, true: theme.oceanPrimary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.fieldLabel}>Notification Sound</Text>
          <Switch
            value={reminders.soundEnabled}
            onValueChange={(v) => updateReminders({ soundEnabled: v })}
            trackColor={{ false: theme.border, true: theme.oceanPrimary }}
            thumbColor="#FFFFFF"
          />
        </View>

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

        <View style={styles.quietBox}>
          <TimeStepper
            label="Wake Time"
            hour={reminders.wakeHour}
            minute={reminders.wakeMinute}
            theme={theme}
            onChange={(h, m) =>
              updateReminders({ wakeHour: h, wakeMinute: m })
            }
          />
          <View style={styles.divider} />
          <TimeStepper
            label="Sleep Time (Quiet)"
            hour={reminders.sleepHour}
            minute={reminders.sleepMinute}
            theme={theme}
            onChange={(h, m) =>
              updateReminders({ sleepHour: h, sleepMinute: m })
            }
          />
        </View>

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
          <Ionicons
            name="paper-plane-outline"
            size={16}
            color={theme.oceanDeep}
          />
          <Text style={styles.testBtnText}>Send Test Custom Reminder</Text>
        </Pressable>

        {testNotice && <Text style={styles.testNotice}>{testNotice}</Text>}
      </View>

      {/* Personalized Goal Calculator */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons
            name="calculator-outline"
            size={19}
            color={theme.oceanDeep}
          />
          <Text style={styles.cardTitle}>Personalized Goal Calculator</Text>
        </View>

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
              <Ionicons name="remove" size={16} color={theme.oceanDeep} />
            </Pressable>
            <Pressable
              onPress={() =>
                updateProfile({ weightKg: Math.min(200, profile.weightKg + 1) })
              }
              style={styles.stepBtn}
            >
              <Ionicons name="add" size={16} color={theme.oceanDeep} />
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

        <View style={styles.goalSummaryBox}>
          <View>
            <Text style={styles.goalSummaryLabel}>
              Recommended Daily Target
            </Text>
            <Text style={styles.goalSummaryValue}>
              {formatVolume(calculatedGoalMl, profile.unit)}
            </Text>
          </View>
          <View style={styles.autoToggleWrap}>
            <Text style={styles.autoToggleText}>Auto</Text>
            <Switch
              value={profile.useCalculatedGoal}
              onValueChange={(v) => updateProfile({ useCalculatedGoal: v })}
              trackColor={{ false: theme.border, true: theme.oceanPrimary }}
              thumbColor="#FFFFFF"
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
                <Ionicons name="remove" size={16} color={theme.oceanDeep} />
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
                <Ionicons name="add" size={16} color={theme.oceanDeep} />
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* Cup Presets Editor */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="water-outline" size={19} color={theme.oceanDeep} />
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
                <Ionicons name="remove" size={16} color={theme.oceanDeep} />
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
                <Ionicons name="add" size={16} color={theme.oceanDeep} />
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      {/* Custom Notification Editor Modal */}
      <Modal
        visible={editorMode !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditorMode(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editorMode?.kind === 'smart'
                ? 'Edit Smart Catch-Up Nudge'
                : editorMode?.kind === 'edit'
                  ? 'Edit Custom Reminder'
                  : 'New Custom Reminder'}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Notification Title</Text>
              <TextInput
                value={draftTitle}
                onChangeText={setDraftTitle}
                placeholder="e.g. Time to hydrate!"
                placeholderTextColor={theme.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Notification Message</Text>
              <TextInput
                value={draftBody}
                onChangeText={setDraftBody}
                placeholder="e.g. Grab {sip} of water — you have {remaining} left today."
                placeholderTextColor={theme.textMuted}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.multilineInput]}
              />
            </View>

            <View style={styles.group}>
              <Text style={styles.inputLabel}>
                Tap to insert live values (optional)
              </Text>
              <View style={styles.pillWrap}>
                {activeTokens.map((tok) => (
                  <Pressable
                    key={tok}
                    onPress={() => appendToken(tok)}
                    style={styles.tokenChip}
                  >
                    <Text style={styles.tokenChipText}>{tok}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Live Notification Preview */}
            <View style={styles.previewBanner}>
              <Text style={styles.previewBannerLabel}>LIVE PREVIEW</Text>
              <Text style={styles.messageTitle}>
                {formatNotificationTemplate(
                  draftTitle.trim() || 'Hydration reminder',
                  previewVars
                )}
              </Text>
              <Text style={styles.messageText}>
                {formatNotificationTemplate(
                  draftBody.trim() || 'Time for a refreshing sip of water.',
                  previewVars
                )}
              </Text>
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditorMode(null)}
                style={[styles.modalBtn, styles.modalBtnCancel]}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveEditor}
                style={[styles.modalBtn, styles.modalBtnConfirm]}
              >
                <Text style={styles.modalBtnConfirmText}>Save</Text>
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
      backgroundColor: 'transparent',
    },
    content: {
      padding: SPACING.lg,
      gap: 20,
      paddingBottom: 112,
    },
    header: {
      gap: 3,
    },
    title: {
      fontSize: 28,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.7,
    },
    subtitle: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    card: {
      backgroundColor: theme.glassFill,
      borderRadius: RADII.lg,
      borderWidth: 1,
      borderColor: theme.glassBorder,
      padding: 16,
      gap: 14,
      ...(Platform.OS === 'ios'
        ? {
            shadowColor: theme.isDark ? '#000000' : '#0B3560',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: theme.isDark ? 0.34 : 0.08,
            shadowRadius: 20,
          }
        : { elevation: 0 }),
    },
    cardTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    cardTitle: {
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: -0.2,
      color: theme.textPrimary,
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
      color: theme.textPrimary,
    },
    fieldSub: {
      fontSize: 12,
      color: theme.textSecondary,
      marginTop: 2,
      lineHeight: 17,
    },
    themeRow: {
      flexDirection: 'row',
      gap: 6,
      backgroundColor: theme.isDark
        ? 'rgba(255, 255, 255, 0.05)'
        : 'rgba(11, 22, 40, 0.045)',
      padding: 4,
      borderRadius: RADII.md + 2,
    },
    themeChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 9,
      borderRadius: RADII.md - 2,
      backgroundColor: 'transparent',
    },
    themeChipActive: {
      backgroundColor: theme.oceanPrimary,
    },
    themeChipText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    themeChipTextActive: {
      color: '#FFFFFF',
    },
    inlineAddBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: RADII.pill,
      backgroundColor: theme.surfaceTint,
      borderWidth: 1,
      borderColor: theme.iceMist,
    },
    inlineAddText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.oceanDeep,
    },
    messageList: {
      gap: 8,
    },
    messageCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: theme.surfaceSoft,
      borderRadius: RADII.md,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 12,
    },
    messageBodyCol: {
      flex: 1,
      gap: 3,
    },
    messageTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    messageText: {
      fontSize: 12,
      lineHeight: 17,
      color: theme.textSecondary,
    },
    messageActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    iconActionBtn: {
      width: 30,
      height: 30,
      borderRadius: 9,
      backgroundColor: theme.isDark
        ? 'rgba(255, 255, 255, 0.08)'
        : 'rgba(11, 22, 40, 0.05)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    smartNudgeBox: {
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.border,
      borderLeftWidth: 3,
      borderLeftColor: theme.amber,
      borderRadius: RADII.md,
      padding: 12,
      gap: 4,
    },
    smartBoxLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.amber,
    },
    segmented: {
      flexDirection: 'row',
      backgroundColor: theme.surfaceSoft,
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
      backgroundColor: theme.oceanPrimary,
    },
    segmentText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.textSecondary,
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
      backgroundColor: theme.surfaceTint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    smallStepBtn: {
      paddingHorizontal: 8,
      height: 32,
      borderRadius: RADII.sm,
      backgroundColor: theme.surfaceSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    smallStepText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.textSecondary,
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
      backgroundColor: theme.surfaceSoft,
      borderWidth: 1,
      borderColor: theme.border,
    },
    pillOptionActive: {
      backgroundColor: theme.oceanPrimary,
      borderColor: theme.oceanPrimary,
    },
    pillOptionText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    pillOptionTextActive: {
      color: '#FFFFFF',
    },
    goalSummaryBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.surfaceTint,
      borderRadius: RADII.md,
      padding: 14,
    },
    goalSummaryLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.oceanDeep,
    },
    goalSummaryValue: {
      fontSize: 22,
      fontWeight: '800',
      color: theme.textPrimary,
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
      color: theme.oceanDeep,
    },
    manualGoalValue: {
      minWidth: 74,
      textAlign: 'center',
      fontSize: 14,
      fontWeight: '700',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    quietBox: {
      backgroundColor: theme.background,
      borderRadius: RADII.md,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: theme.borderSubtle,
    },
    divider: {
      height: 1,
      backgroundColor: theme.borderSubtle,
      marginVertical: 4,
    },
    schedulePreview: {
      backgroundColor: theme.surfaceSoft,
      borderRadius: RADII.md,
      padding: 12,
      gap: 4,
    },
    previewTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.oceanDeep,
    },
    previewTimes: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 18,
    },
    smartActiveNote: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.amber,
      marginTop: 2,
    },
    testBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: theme.surfaceTint,
      borderRadius: RADII.md,
      paddingVertical: 12,
    },
    testBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.oceanDeep,
    },
    testNotice: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 17,
    },
    resetLink: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.oceanDeep,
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
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: theme.modalOverlay,
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    modalCard: {
      backgroundColor: theme.surface,
      borderRadius: RADII.xl,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 20,
      gap: 14,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.textPrimary,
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
      paddingHorizontal: 13,
      paddingVertical: 10,
      fontSize: 14,
      color: theme.textPrimary,
    },
    multilineInput: {
      minHeight: 74,
      textAlignVertical: 'top',
    },
    tokenChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADII.pill,
      backgroundColor: theme.surfaceTint,
      borderWidth: 1,
      borderColor: theme.iceMist,
    },
    tokenChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.oceanDeep,
    },
    previewBanner: {
      backgroundColor: theme.surfaceSoft,
      borderRadius: RADII.md,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 12,
      gap: 3,
    },
    previewBannerLabel: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.8,
      color: theme.oceanDeep,
      marginBottom: 2,
    },
    modalActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 2,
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
