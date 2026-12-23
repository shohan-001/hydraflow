import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import {
  CupPreset,
  DrinkLog,
  HydrationPaceEvaluation,
  HydrationState,
  ReminderSettings,
  UserProfile,
  WeeklySummary,
} from '../types/hydration';
import {
  calculateRecommendedGoalMl,
  computeWeeklySummary,
  evaluateHydrationPace,
  getDailyTotalMl,
  getLocalDateKey,
  getLogsForDate,
} from '../utils/hydrationMath';
import {
  createDefaultState,
  DEFAULT_PRESETS,
  loadHydrationState,
  saveHydrationState,
} from '../services/storage';
import {
  ACTION_LOG_250,
  ACTION_SNOOZE_15,
  configureNotifications,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  scheduleSnoozeReminder,
  sendTestHydrationNotification,
  syncHydrationNotifications,
  SyncNotificationResult,
} from '../services/notifications';

type PermissionStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported';

interface HydrationContextValue {
  state: HydrationState;
  isLoaded: boolean;
  now: Date;
  todayKey: string;
  todayLogs: DrinkLog[];
  todayTotalMl: number;
  pace: HydrationPaceEvaluation;
  weeklySummary: WeeklySummary;
  permissionStatus: PermissionStatus;
  lastSync: SyncNotificationResult | null;
  addDrink: (amountMl: number, label?: string) => void;
  deleteDrink: (id: string) => void;
  undoLastTodayDrink: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateReminders: (patch: Partial<ReminderSettings>) => void;
  updatePreset: (id: string, patch: Partial<Pick<CupPreset, 'label' | 'amountMl'>>) => void;
  resetPresets: () => void;
  enableNotifications: () => Promise<boolean>;
  sendTestReminder: () => Promise<boolean>;
}

const HydrationContext = createContext<HydrationContextValue | null>(null);

function createLogId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const HydrationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<HydrationState>(createDefaultState);
  const [isLoaded, setIsLoaded] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [permissionStatus, setPermissionStatus] =
    useState<PermissionStatus>('undetermined');
  const [lastSync, setLastSync] = useState<SyncNotificationResult | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  // Initial load from AsyncStorage + notification setup
  useEffect(() => {
    let active = true;
    (async () => {
      const [loaded, status] = await Promise.all([
        loadHydrationState(),
        getNotificationPermissionStatus(),
      ]);
      await configureNotifications();
      if (!active) return;
      setState(loaded);
      setPermissionStatus(status);
      setIsLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Keep clock fresh every minute so pace/smart nudge updates live
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Persist & resync notifications whenever hydration state changes after initial load
  useEffect(() => {
    if (!isLoaded) return;
    let cancelled = false;
    (async () => {
      await saveHydrationState(state);
      const syncResult = await syncHydrationNotifications(state, new Date());
      if (!cancelled) {
        setLastSync(syncResult);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state, isLoaded]);

  const addDrink = useCallback((amountMl: number, label = 'Water') => {
    const cleanAmount = Math.max(10, Math.min(3000, Math.round(amountMl)));
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    const newEntry: DrinkLog = {
      id: createLogId(),
      amountMl: cleanAmount,
      timestamp: new Date().toISOString(),
      label,
    };
    setState((prev) => ({
      ...prev,
      logs: [newEntry, ...prev.logs],
    }));
    setNow(new Date());
  }, []);

  // Handle interactive notification actions (+250 ml / Snooze 15m)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const actionId = response.actionIdentifier;
        if (actionId === ACTION_LOG_250) {
          addDrink(250, 'Quick Notification');
        } else if (actionId === ACTION_SNOOZE_15) {
          scheduleSnoozeReminder(stateRef.current.reminders.soundEnabled).catch(
            () => {}
          );
        }
      }
    );
    return () => sub.remove();
  }, [addDrink]);

  const deleteDrink = useCallback((id: string) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setState((prev) => ({
      ...prev,
      logs: prev.logs.filter((entry) => entry.id !== id),
    }));
  }, []);

  const undoLastTodayDrink = useCallback(() => {
    const currentKey = getLocalDateKey(new Date());
    setState((prev) => {
      const todaySorted = getLogsForDate(prev.logs, currentKey);
      if (todaySorted.length === 0) return prev;
      const latestId = todaySorted[0].id;
      return {
        ...prev,
        logs: prev.logs.filter((entry) => entry.id !== latestId),
      };
    });
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => {
      const merged: UserProfile = {
        ...prev.profile,
        ...patch,
      };
      if (merged.useCalculatedGoal) {
        merged.dailyGoalMl = calculateRecommendedGoalMl(
          merged.weightKg,
          merged.activityLevel,
          merged.climate
        );
      } else {
        merged.dailyGoalMl = Math.max(
          1000,
          Math.min(6000, Math.round(merged.dailyGoalMl))
        );
      }
      return {
        ...prev,
        profile: merged,
      };
    });
  }, []);

  const updateReminders = useCallback((patch: Partial<ReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        ...patch,
      },
    }));
  }, []);

  const updatePreset = useCallback(
    (id: string, patch: Partial<Pick<CupPreset, 'label' | 'amountMl'>>) => {
      setState((prev) => ({
        ...prev,
        presets: prev.presets.map((preset) =>
          preset.id === id
            ? {
                ...preset,
                ...patch,
                amountMl:
                  patch.amountMl !== undefined
                    ? Math.max(50, Math.min(2000, Math.round(patch.amountMl)))
                    : preset.amountMl,
              }
            : preset
        ),
      }));
    },
    []
  );

  const resetPresets = useCallback(() => {
    setState((prev) => ({
      ...prev,
      presets: DEFAULT_PRESETS,
    }));
  }, []);

  const enableNotifications = useCallback(async () => {
    const granted = await requestNotificationPermission();
    const status = await getNotificationPermissionStatus();
    setPermissionStatus(status);
    if (granted) {
      setState((prev) => ({
        ...prev,
        reminders: { ...prev.reminders, enabled: true },
      }));
    }
    return granted;
  }, []);

  const sendTestReminder = useCallback(async () => {
    const sent = await sendTestHydrationNotification(
      stateRef.current.reminders.soundEnabled
    );
    const status = await getNotificationPermissionStatus();
    setPermissionStatus(status);
    return sent;
  }, []);

  const todayKey = useMemo(() => getLocalDateKey(now), [now]);

  const todayLogs = useMemo(
    () => getLogsForDate(state.logs, todayKey),
    [state.logs, todayKey]
  );

  const todayTotalMl = useMemo(
    () => getDailyTotalMl(state.logs, todayKey),
    [state.logs, todayKey]
  );

  const pace = useMemo(
    () =>
      evaluateHydrationPace(
        todayTotalMl,
        state.profile.dailyGoalMl,
        state.reminders,
        state.profile.unit,
        now
      ),
    [todayTotalMl, state.profile.dailyGoalMl, state.reminders, state.profile.unit, now]
  );

  const weeklySummary = useMemo(
    () => computeWeeklySummary(state.logs, state.profile.dailyGoalMl, now),
    [state.logs, state.profile.dailyGoalMl, now]
  );

  const value = useMemo<HydrationContextValue>(
    () => ({
      state,
      isLoaded,
      now,
      todayKey,
      todayLogs,
      todayTotalMl,
      pace,
      weeklySummary,
      permissionStatus,
      lastSync,
      addDrink,
      deleteDrink,
      undoLastTodayDrink,
      updateProfile,
      updateReminders,
      updatePreset,
      resetPresets,
      enableNotifications,
      sendTestReminder,
    }),
    [
      state,
      isLoaded,
      now,
      todayKey,
      todayLogs,
      todayTotalMl,
      pace,
      weeklySummary,
      permissionStatus,
      lastSync,
      addDrink,
      deleteDrink,
      undoLastTodayDrink,
      updateProfile,
      updateReminders,
      updatePreset,
      resetPresets,
      enableNotifications,
      sendTestReminder,
    ]
  );

  return (
    <HydrationContext.Provider value={value}>
      {children}
    </HydrationContext.Provider>
  );
};

export function useHydration(): HydrationContextValue {
  const ctx = useContext(HydrationContext);
  if (!ctx) {
    throw new Error('useHydration must be used inside a HydrationProvider');
  }
  return ctx;
}
