import AsyncStorage from '@react-native-async-storage/async-storage';
import { CupPreset, HydrationState } from '../types/hydration';
import { calculateRecommendedGoalMl } from '../utils/hydrationMath';

const STORAGE_KEY = 'hydraflow_state_v1';

export const DEFAULT_PRESETS: CupPreset[] = [
  { id: 'sip', label: 'Small Cup', amountMl: 150, icon: 'cafe-outline' },
  { id: 'glass', label: 'Glass', amountMl: 250, icon: 'water-outline' },
  { id: 'bottle', label: 'Bottle', amountMl: 500, icon: 'flask-outline' },
  { id: 'large', label: 'Sport Bottle', amountMl: 750, icon: 'beaker-outline' },
];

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
    return {
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
      },
      reminders: {
        ...defaults.reminders,
        ...(parsed.reminders ?? {}),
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
