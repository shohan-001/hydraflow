import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { HydrationState, VolumeUnit } from '../types/hydration';
import {
  computeReminderSlots,
  evaluateHydrationPace,
  formatNotificationTemplate,
  formatVolume,
  getDailyTotalMl,
  getLocalDateKey,
  pickNotificationMessage,
} from '../utils/hydrationMath';

export const HYDRATION_CHANNEL_ID = 'hydration-reminders';
export const HYDRATION_CATEGORY_ID = 'HYDRATION_REMINDER';
export const ACTION_LOG_QUICK = 'LOG_QUICK_WATER';
export const ACTION_SNOOZE_15 = 'SNOOZE_15_MIN';

let handlerConfigured = false;
let channelConfigured = false;
let lastActionLabel = '';

export async function configureNotifications(
  quickActionMl = 250,
  unit: VolumeUnit = 'ml'
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  if (!handlerConfigured) {
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      handlerConfigured = true;
    } catch (error) {
      console.warn(
        '[HydraFlow] Failed to configure notification handler:',
        error
      );
    }
  }

  if (Platform.OS === 'android' && !channelConfigured) {
    try {
      await Notifications.setNotificationChannelAsync(HYDRATION_CHANNEL_ID, {
        name: 'Hydration Reminders',
        description:
          'Gentle water intake reminders and smart catch-up nudges',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: '#38BDF8',
        sound: 'default',
      });
      channelConfigured = true;
    } catch (error) {
      console.warn(
        '[HydraFlow] Failed to create Android notification channel:',
        error
      );
    }
  }

  const nextActionLabel = `+${formatVolume(quickActionMl, unit)}`;
  if (nextActionLabel !== lastActionLabel) {
    try {
      await Notifications.setNotificationCategoryAsync(HYDRATION_CATEGORY_ID, [
        {
          identifier: ACTION_LOG_QUICK,
          buttonTitle: nextActionLabel,
          options: { opensAppToForeground: false },
        },
        {
          identifier: ACTION_SNOOZE_15,
          buttonTitle: 'Snooze 15m',
          options: { opensAppToForeground: false },
        },
      ]);
      lastActionLabel = nextActionLabel;
    } catch (error) {
      console.warn(
        '[HydraFlow] Failed to register notification action category:',
        error
      );
    }
  }
}

export async function getNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'undetermined' | 'unsupported'
> {
  if (Platform.OS === 'web') {
    return 'unsupported';
  }
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) {
      return 'granted';
    }
    return settings.canAskAgain ? 'undetermined' : 'denied';
  } catch (error) {
    console.warn(
      '[HydraFlow] Failed to read notification permissions:',
      error
    );
    return 'unsupported';
  }
}

export async function requestNotificationPermission(
  quickActionMl = 250,
  unit: VolumeUnit = 'ml'
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    await configureNotifications(quickActionMl, unit);
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch (error) {
    console.warn(
      '[HydraFlow] Failed to request notification permissions:',
      error
    );
    return false;
  }
}

export interface SyncNotificationResult {
  scheduledCount: number;
  smartNudgeScheduled: boolean;
  permissionGranted: boolean;
}

/**
 * Cancels existing app reminders and reschedules:
 * 1) Daily recurring reminders inside waking hours using the user's custom messages
 * 2) An adaptive one-shot Smart Catch-Up Nudge with custom title/template when behind pace
 */
export async function syncHydrationNotifications(
  state: HydrationState,
  now: Date = new Date()
): Promise<SyncNotificationResult> {
  if (Platform.OS === 'web') {
    return {
      scheduledCount: 0,
      smartNudgeScheduled: false,
      permissionGranted: false,
    };
  }

  try {
    await configureNotifications(
      state.reminders.quickActionMl,
      state.profile.unit
    );
    const permissions = await Notifications.getPermissionsAsync();
    if (!permissions.granted) {
      return {
        scheduledCount: 0,
        smartNudgeScheduled: false,
        permissionGranted: false,
      };
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!state.reminders.enabled) {
      return {
        scheduledCount: 0,
        smartNudgeScheduled: false,
        permissionGranted: true,
      };
    }

    const todayKey = getLocalDateKey(now);
    const todayTotalMl = getDailyTotalMl(state.logs, todayKey);
    const pace = evaluateHydrationPace(
      todayTotalMl,
      state.profile.dailyGoalMl,
      state.reminders,
      state.profile.unit,
      now
    );

    const templateVars = {
      goalMl: state.profile.dailyGoalMl,
      consumedMl: todayTotalMl,
      remainingMl: pace.remainingMl,
      deficitMl: pace.deficitMl,
      sipMl: state.reminders.quickActionMl,
      unit: state.profile.unit,
    };

    const slots = computeReminderSlots(state.reminders);
    let scheduledCount = 0;

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const picked = pickNotificationMessage(state.reminders.customMessages, i);
      const title = formatNotificationTemplate(picked.title, templateVars);
      const body = formatNotificationTemplate(picked.body, templateVars);

      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            sound: state.reminders.soundEnabled ? 'default' : undefined,
            categoryIdentifier: HYDRATION_CATEGORY_ID,
            data: { kind: 'scheduled_reminder' },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: slot.hour,
            minute: slot.minute,
            ...(Platform.OS === 'android'
              ? { channelId: HYDRATION_CHANNEL_ID }
              : {}),
          },
        });
        scheduledCount += 1;
      } catch (error) {
        console.warn(
          `[HydraFlow] Failed to schedule daily reminder slot ${slot.hour}:${slot.minute}:`,
          error
        );
      }
    }

    // Adaptive Smart Catch-Up Nudge when behind schedule during waking hours
    let smartNudgeScheduled = false;
    if (state.reminders.smartNudgesEnabled && pace.status === 'behind') {
      const smartVars = {
        ...templateVars,
        sipMl: pace.suggestedSipMl,
      };
      const smartTitle = formatNotificationTemplate(
        state.reminders.smartNudgeTitle.trim() || 'Smart hydration nudge',
        smartVars
      );
      const smartBody = formatNotificationTemplate(
        state.reminders.smartNudgeBody.trim() ||
          "You're {deficit} behind your pace. Have {sip} now to stay hydrated.",
        smartVars
      );

      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: smartTitle,
            body: smartBody,
            sound: state.reminders.soundEnabled ? 'default' : undefined,
            categoryIdentifier: HYDRATION_CATEGORY_ID,
            data: { kind: 'smart_nudge', suggestedMl: pace.suggestedSipMl },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 20 * 60,
            repeats: false,
            ...(Platform.OS === 'android'
              ? { channelId: HYDRATION_CHANNEL_ID }
              : {}),
          },
        });
        smartNudgeScheduled = true;
        scheduledCount += 1;
      } catch (error) {
        console.warn('[HydraFlow] Failed to schedule smart nudge:', error);
      }
    }

    return {
      scheduledCount,
      smartNudgeScheduled,
      permissionGranted: true,
    };
  } catch (error) {
    console.warn('[HydraFlow] Failed to sync hydration notifications:', error);
    return {
      scheduledCount: 0,
      smartNudgeScheduled: false,
      permissionGranted: false,
    };
  }
}

export async function scheduleSnoozeReminder(
  soundEnabled: boolean,
  quickActionMl = 250,
  unit: VolumeUnit = 'ml'
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await configureNotifications(quickActionMl, unit);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Snoozed water reminder',
        body: `Ready for a refreshing ${formatVolume(quickActionMl, unit)} glass now?`,
        sound: soundEnabled ? 'default' : undefined,
        categoryIdentifier: HYDRATION_CATEGORY_ID,
        data: { kind: 'snooze' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 15 * 60,
        repeats: false,
        ...(Platform.OS === 'android'
          ? { channelId: HYDRATION_CHANNEL_ID }
          : {}),
      },
    });
  } catch (error) {
    console.warn('[HydraFlow] Failed to schedule snooze reminder:', error);
  }
}

export async function sendTestHydrationNotification(
  state: HydrationState
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    const granted = await requestNotificationPermission(
      state.reminders.quickActionMl,
      state.profile.unit
    );
    if (!granted) {
      return false;
    }

    const now = new Date();
    const todayTotalMl = getDailyTotalMl(state.logs, getLocalDateKey(now));
    const remainingMl = Math.max(0, state.profile.dailyGoalMl - todayTotalMl);
    const picked = pickNotificationMessage(state.reminders.customMessages, 0);
    const vars = {
      goalMl: state.profile.dailyGoalMl,
      consumedMl: todayTotalMl,
      remainingMl,
      deficitMl: Math.min(remainingMl, 300),
      sipMl: state.reminders.quickActionMl,
      unit: state.profile.unit,
    };

    await Notifications.scheduleNotificationAsync({
      content: {
        title: formatNotificationTemplate(picked.title, vars),
        body: formatNotificationTemplate(picked.body, vars),
        sound: state.reminders.soundEnabled ? 'default' : undefined,
        categoryIdentifier: HYDRATION_CATEGORY_ID,
        data: { kind: 'test' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
        repeats: false,
        ...(Platform.OS === 'android'
          ? { channelId: HYDRATION_CHANNEL_ID }
          : {}),
      },
    });
    return true;
  } catch (error) {
    console.warn('[HydraFlow] Failed to send test notification:', error);
    return false;
  }
}
