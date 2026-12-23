import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CupPreset,
  CustomNotificationMessage,
  HydrationState,
} from '../types/hydration';
import { calculateRecommendedGoalMl } from '../utils/hydrationMath';

const STORAGE_KEY = 'hydraflow_state_v1';

export const DEFAULT_PRESETS: CupPreset[] = [
  { id: 'sip', label: 'Small Cup', amountMl: 150, icon: 'cafe-outline' },
  { id: 'glass', label: 'Glass', amountMl: 250, icon: 'water-outline' },
  { id: 'bottle', label: 'Bottle', amountMl: 500, icon: 'flask-outline' },
  { id: 'large', label: 'Sport Bottle', amountMl: 750, icon: 'beaker-outline' },
];

export type NotificationTonePresetKey = 'calm' | 'coach' | 'minimal';

export const NOTIFICATION_TONE_PRESETS: Record<
  NotificationTonePresetKey,
  {
    label: string;
    messages: CustomNotificationMessage[];
    smartNudgeTitle: string;
    smartNudgeBody: string;
  }
> = {
  calm: {
    label: 'Calm',
    messages: [
      {
        id: 'calm-1',
        title: 'Time for a refreshing sip',
        body: 'A quick glass of water keeps your focus sharp and energy steady.',
      },
      {
        id: 'calm-2',
        title: 'Hydration check-in',
        body: 'Pause for a moment and take a few slow sips of water.',
      },
      {
        id: 'calm-3',
        title: 'Stay in the flow',
        body: 'Small, steady sips through the day beat catching up late at night.',
      },
      {
        id: 'calm-4',
        title: 'Drink some water',
        body: 'Your body will thank you — grab {sip} and log it in one tap.',
      },
    ],
    smartNudgeTitle: 'Smart hydration nudge',
    smartNudgeBody:
      "You're {deficit} behind your pace. Have {sip} now to stay hydrated.",
  },
  coach: {
    label: 'Coach',
    messages: [
      {
        id: 'coach-1',
        title: 'Hydration check!',
        body: 'Fuel up now — your daily target is {goal}.',
      },
      {
        id: 'coach-2',
        title: 'Protect your streak',
        body: 'Grab {sip} of water right now and keep your energy high.',
      },
      {
        id: 'coach-3',
        title: 'Water break',
        body: 'Don’t let dehydration slow you down — take {sip} right now.',
      },
    ],
    smartNudgeTitle: 'Catch-up time!',
    smartNudgeBody:
      'You are {deficit} behind schedule. Drink {sip} now to get back on track!',
  },
  minimal: {
    label: 'Minimal',
    messages: [
      {
        id: 'min-1',
        title: 'Drink water',
        body: 'Have {sip} now.',
      },
      {
        id: 'min-2',
        title: 'Hydrate',
        body: 'Daily goal: {goal}.',
      },
    ],
    smartNudgeTitle: 'Hydration behind pace',
    smartNudgeBody: '{deficit} behind — drink {sip}.',
  },
};

export const DEFAULT_CUSTOM_MESSAGES: CustomNotificationMessage[] =
  NOTIFICATION_TONE_PRESETS.calm.messages;

export function createDefaultState(): HydrationState {
  const defaultWeightKg = 70;
  const defaultActivity = 'moderate' as const;
  const defaultClimate = 'temperate' as const;

  return {
    profile: {
      weightKg: defaultWeightKg,
      activityLevel: defaultActivity,
      climate: defaultClimate,
      dailyGoalMl: calculateRecommendedGoalMl(
        defaultWeightKg,
        defaultActivity,
        defaultClimate
      ),
      unit: 'ml',
      useCalculatedGoal: true,
      themeMode: 'system',
    },
    reminders: {
      enabled: true,
      intervalMinutes: 60,
      wakeHour: 7,
      wakeMinute: 30,
      sleepHour: 22,
      sleepMinute: 30,
      smartNudgesEnabled: true,
      soundEnabled: true,
      customMessages: DEFAULT_CUSTOM_MESSAGES,
      smartNudgeTitle: NOTIFICATION_TONE_PRESETS.calm.smartNudgeTitle,
      smartNudgeBody: NOTIFICATION_TONE_PRESETS.calm.smartNudgeBody,
      quickActionMl: 250,
    },
    presets: DEFAULT_PRESETS,
    logs: [],
  };
}

export async function loadHydrationState(): Promise<HydrationState> {
  const defaults = createDefaultState();
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<HydrationState>;
    const loadedReminders = (parsed.reminders ?? {}) as Partial<
      HydrationState['reminders']
    >;
    return {
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
      },
      reminders: {
        ...defaults.reminders,
        ...loadedReminders,
        customMessages:
          Array.isArray(loadedReminders.customMessages) &&
          loadedReminders.customMessages.length > 0
            ? loadedReminders.customMessages
            : defaults.reminders.customMessages,
      },
      presets:
        Array.isArray(parsed.presets) && parsed.presets.length > 0
          ? parsed.presets
          : defaults.presets,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    };
  } catch (error) {
    console.warn('[HydraFlow] Failed to load state, using defaults:', error);
    return defaults;
  }
}

export async function saveHydrationState(state: HydrationState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('[HydraFlow] Failed to save hydration state:', error);
  }
}
