import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { HydrationState } from '../types/hydration';
import {
  computeReminderSlots,
  evaluateHydrationPace,
  formatVolume,
  getDailyTotalMl,
  getLocalDateKey,
} from '../utils/hydrationMath';

export const HYDRATION_CHANNEL_ID = 'hydration-reminders';
export const HYDRATION_CATEGORY_ID = 'HYDRATION_REMINDER';
export const ACTION_LOG_250 = 'LOG_250_ML';
export const ACTION_SNOOZE_15 = 'SNOOZE_15_MIN';

const GENTLE_REMINDER_MESSAGES = [
  {
    title: 'Time for a refreshing sip',
    body: 'A quick glass of water keeps your focus sharp and energy steady.',
  },
  {
    title: 'Hydration check-in',
    body: 'Pause for a moment and take a few slow sips of water.',
  },
  {
    title: 'Stay in the flow',
    body: 'Small, steady sips through the day beat catching up late at night.',
  },
  {
    title: 'Drink some water',
    body: 'Your body will thank you — grab a glass and log it in one tap.',
  },
];

let configured = false;

export async function configureNotifications(): Promise<void> {
  if (Platform.OS === 'web' || configured) {
    return;
  }
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(HYDRATION_CHANNEL_ID, {
      name: 'Hydration Reminders',
      description: 'Gentle water intake reminders and smart catch-up nudges',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#38BDF8',
      sound: 'default',
    });
  }

  await Notifications.setNotificationCategoryAsync(HYDRATION_CATEGORY_ID, [
    {
      identifier: ACTION_LOG_250,
      buttonTitle: '+250 ml',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_SNOOZE_15,
      buttonTitle: 'Snooze 15m',
      options: { opensAppToForeground: false },
    },
  ]);
}

export async function getNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'undetermined' | 'unsupported'
> {
  if (Platform.OS === 'web') {
    return 'unsupported';
  }
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) {
    return 'granted';
  }
  return settings.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  await configureNotifications();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export interface SyncNotificationResult {
  scheduledCount: number;
  smartNudgeScheduled: boolean;
  permissionGranted: boolean;
}

/**
 * Cancels existing app reminders and reschedules:
 * 1) Daily recurring reminders inside waking hours (quiet hours automatically silent)
 * 2) An adaptive one-shot Smart Catch-Up Nudge if behind pace during waking hours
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

  await configureNotifications();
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

  const slots = computeReminderSlots(state.reminders);
  let scheduledCount = 0;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const copy = GENTLE_REMINDER_MESSAGES[i % GENTLE_REMINDER_MESSAGES.length];
    await Notifications.scheduleNotificationAsync({
      content: {
        title: copy.title,
        body: copy.body,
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
  }

  // Adaptive Smart Catch-Up Nudge when behind schedule during waking hours
  let smartNudgeScheduled = false;
  if (state.reminders.smartNudgesEnabled) {
    const todayKey = getLocalDateKey(now);
    const todayTotalMl = getDailyTotalMl(state.logs, todayKey);
    const pace = evaluateHydrationPace(
      todayTotalMl,
      state.profile.dailyGoalMl,
      state.reminders,
      state.profile.unit,
      now
    );

    if (pace.status === 'behind') {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Smart hydration nudge',
          body: `You're ${formatVolume(pace.deficitMl, state.profile.unit)} behind your pace. Have a ${formatVolume(pace.suggestedSipMl, state.profile.unit)} glass now to stay hydrated.`,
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
    }
  }

  return {
    scheduledCount,
    smartNudgeScheduled,
    permissionGranted: true,
  };
}

export async function scheduleSnoozeReminder(
  soundEnabled: boolean
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  await configureNotifications();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Snoozed water reminder',
      body: 'Ready for that refreshing glass of water now?',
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
}

export async function sendTestHydrationNotification(
  soundEnabled: boolean
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  const granted = await requestNotificationPermission();
  if (!granted) {
    return false;
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'HydraFlow test reminder',
      body: 'Your calm hydration reminders are active. Time for a refreshing sip!',
      sound: soundEnabled ? 'default' : undefined,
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
}
