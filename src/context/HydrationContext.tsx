import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import {
  CupPreset,
  CustomNotificationMessage,
  DrinkLog,
  HydrationPaceEvaluation,
  HydrationState,
  ReminderSettings,
  ThemeMode,
  UserProfile,
  WeeklySummary,
} from '../types/hydration';
import { getThemeColors, ThemeColors } from '../theme/colors';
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
  NOTIFICATION_TONE_PRESETS,
  NotificationTonePresetKey,
  saveHydrationState,
} from '../services/storage';
import {
  ACTION_LOG_QUICK,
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
  isDark: boolean;
  theme: ThemeColors;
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
  setThemeMode: (mode: ThemeMode) => void;
  toggleDarkMode: () => void;
  updateReminders: (patch: Partial<ReminderSettings>) => void;
  addCustomMessage: (title: string, body: string) => void;
  updateCustomMessage: (
    id: string,
    patch: Partial<Pick<CustomNotificationMessage, 'title' | 'body'>>
  ) => void;
  deleteCustomMessage: (id: string) => void;
  applyNotificationTonePreset: (presetKey: NotificationTonePresetKey) => void;
  updatePreset: (
    id: string,
    patch: Partial<Pick<CupPreset, 'label' | 'amountMl'>>
  ) => void;
  resetPresets: () => void;
  enableNotifications: () => Promise<boolean>;
  sendTestReminder: () => Promise<boolean>;
}

const HydrationContext = createContext<HydrationContextValue | null>(null);

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const HydrationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemColorScheme = useColorScheme();
  const [state, setState] = useState<HydrationState>(createDefaultState);
  const [isLoaded, setIsLoaded] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [permissionStatus, setPermissionStatus] =
    useState<PermissionStatus>('undetermined');
  const [lastSync, setLastSync] = useState<SyncNotificationResult | null>(null);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Initial load from AsyncStorage + notification setup
  useEffect(() => {
    let active = true;
    (async () => {
      let loaded = createDefaultState();
      let status: PermissionStatus = 'unsupported';

      try {
        loaded = await loadHydrationState();
      } catch (error) {
        console.warn('[HydraFlow] Failed to load hydration state:', error);
      }

      try {
        status = await getNotificationPermissionStatus();
      } catch (error) {
        console.warn(
          '[HydraFlow] Failed to check notification permission status:',
          error
        );
        status = 'unsupported';
      }

      try {
        await configureNotifications(
          loaded.reminders.quickActionMl,
          loaded.profile.unit
        );
      } catch (error) {
        console.warn(
          '[HydraFlow] Failed to configure notifications at startup:',
          error
        );
      } finally {
        if (active) {
          setState(loaded);
          setPermissionStatus(status);
          setIsLoaded(true);
        }
      }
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
      try {
        await saveHydrationState(state);
      } catch (error) {
        console.warn('[HydraFlow] Failed to save hydration state:', error);
      }
      try {
        const syncResult = await syncHydrationNotifications(state, new Date());
        if (!cancelled) {
          setLastSync(syncResult);
        }
      } catch (error) {
        console.warn(
          '[HydraFlow] Failed to sync hydration notifications:',
          error
        );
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
      id: createId('drink'),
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

  // Handle interactive notification actions (Quick-log configured cup / Snooze 15m)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: Notifications.EventSubscription | null = null;
    try {
      sub = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          const actionId = response.actionIdentifier;
          if (actionId === ACTION_LOG_QUICK) {
            addDrink(
              stateRef.current.reminders.quickActionMl,
              'Quick Notification'
            );
          } else if (actionId === ACTION_SNOOZE_15) {
            scheduleSnoozeReminder(
              stateRef.current.reminders.soundEnabled,
              stateRef.current.reminders.quickActionMl,
              stateRef.current.profile.unit
            ).catch(() => {});
          }
        }
      );
    } catch (error) {
      console.warn(
        '[HydraFlow] Failed to register notification response listener:',
        error
      );
    }
    return () => {
      try {
        sub?.remove();
      } catch {
        // Ignore cleanup errors on unsupported runtimes
      }
    };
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

  const isDark = useMemo(() => {
    if (state.profile.themeMode === 'dark') return true;
    if (state.profile.themeMode === 'light') return false;
    return systemColorScheme === 'dark';
  }, [state.profile.themeMode, systemColorScheme]);

  const theme = useMemo(() => getThemeColors(isDark), [isDark]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        themeMode: mode,
      },
    }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setThemeMode(isDark ? 'light' : 'dark');
  }, [isDark, setThemeMode]);

  const updateReminders = useCallback((patch: Partial<ReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        ...patch,
      },
    }));
  }, []);

  const addCustomMessage = useCallback((title: string, body: string) => {
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle && !cleanBody) return;
    setState((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        customMessages: [
          ...prev.reminders.customMessages,
          {
            id: createId('msg'),
            title: cleanTitle || 'Hydration reminder',
            body: cleanBody || 'Time for a refreshing sip of water.',
          },
        ],
      },
    }));
  }, []);

  const updateCustomMessage = useCallback(
    (
      id: string,
      patch: Partial<Pick<CustomNotificationMessage, 'title' | 'body'>>
    ) => {
      setState((prev) => ({
        ...prev,
        reminders: {
          ...prev.reminders,
          customMessages: prev.reminders.customMessages.map((msg) =>
            msg.id === id ? { ...msg, ...patch } : msg
          ),
        },
      }));
    },
    []
  );

  const deleteCustomMessage = useCallback((id: string) => {
    setState((prev) => {
      if (prev.reminders.customMessages.length <= 1) {
        return prev;
      }
      return {
        ...prev,
        reminders: {
          ...prev.reminders,
          customMessages: prev.reminders.customMessages.filter(
            (msg) => msg.id !== id
          ),
        },
      };
    });
  }, []);

  const applyNotificationTonePreset = useCallback(
    (presetKey: NotificationTonePresetKey) => {
      const preset = NOTIFICATION_TONE_PRESETS[presetKey];
      setState((prev) => ({
        ...prev,
        reminders: {
          ...prev.reminders,
          customMessages: preset.messages.map((m) => ({ ...m })),
          smartNudgeTitle: preset.smartNudgeTitle,
          smartNudgeBody: preset.smartNudgeBody,
        },
      }));
    },
    []
  );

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
    try {
      const granted = await requestNotificationPermission(
        stateRef.current.reminders.quickActionMl,
        stateRef.current.profile.unit
      );
      const status = await getNotificationPermissionStatus();
      setPermissionStatus(status);
      if (granted) {
        setState((prev) => ({
          ...prev,
          reminders: { ...prev.reminders, enabled: true },
        }));
      }
      return granted;
    } catch (error) {
      console.warn('[HydraFlow] Failed to enable notifications:', error);
      setPermissionStatus('unsupported');
      return false;
    }
  }, []);

  const sendTestReminder = useCallback(async () => {
    try {
      const sent = await sendTestHydrationNotification(stateRef.current);
      const status = await getNotificationPermissionStatus();
      setPermissionStatus(status);
      return sent;
    } catch (error) {
      console.warn('[HydraFlow] Failed to send test reminder:', error);
      return false;
    }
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
    [
      todayTotalMl,
      state.profile.dailyGoalMl,
      state.reminders,
      state.profile.unit,
      now,
    ]
  );

  const weeklySummary = useMemo(
    () => computeWeeklySummary(state.logs, state.profile.dailyGoalMl, now),
    [state.logs, state.profile.dailyGoalMl, now]
  );

  const value = useMemo<HydrationContextValue>(
    () => ({
      state,
      isLoaded,
      isDark,
      theme,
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
      setThemeMode,
      toggleDarkMode,
      updateReminders,
      addCustomMessage,
      updateCustomMessage,
      deleteCustomMessage,
      applyNotificationTonePreset,
      updatePreset,
      resetPresets,
      enableNotifications,
      sendTestReminder,
    }),
    [
      state,
      isLoaded,
      isDark,
      theme,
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
      setThemeMode,
      toggleDarkMode,
      updateReminders,
      addCustomMessage,
      updateCustomMessage,
      deleteCustomMessage,
      applyNotificationTonePreset,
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
