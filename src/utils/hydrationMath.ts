import {
  ActivityLevel,
  ClimateType,
  CustomNotificationMessage,
  DailyStat,
  DrinkLog,
  HydrationPaceEvaluation,
  ReminderSettings,
  ReminderSlot,
  VolumeUnit,
  WeeklySummary,
} from '../types/hydration';

const ML_PER_FL_OZ = 29.5735;

const ACTIVITY_BONUS_ML: Record<ActivityLevel, number> = {
  sedentary: 0,
  moderate: 350,
  active: 650,
  athlete: 1000,
};

const CLIMATE_BONUS_ML: Record<ClimateType, number> = {
  temperate: 0,
  warm: 250,
  hot: 500,
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function mlToOz(ml: number): number {
  return Math.round((ml / ML_PER_FL_OZ) * 10) / 10;
}

export function ozToMl(oz: number): number {
  return Math.round(oz * ML_PER_FL_OZ);
}

export function kgToLb(kg: number): number {
  return Math.round(kg * 2.20462);
}

export function lbToKg(lb: number): number {
  return Math.round(lb / 2.20462);
}

export function formatVolume(amountMl: number, unit: VolumeUnit): string {
  if (unit === 'oz') {
    const oz = mlToOz(amountMl);
    const formatted = Number.isInteger(oz) ? `${oz}` : oz.toFixed(1);
    return `${formatted} oz`;
  }
  return `${Math.round(amountMl)} ml`;
}

export function formatTime24To12(hour: number, minute: number): string {
  const normalizedHour = ((hour % 24) + 24) % 24;
  const normalizedMin = ((minute % 60) + 60) % 60;
  const period = normalizedHour >= 12 ? 'PM' : 'AM';
  const displayHour = normalizedHour % 12 === 0 ? 12 : normalizedHour % 12;
  const paddedMin = String(normalizedMin).padStart(2, '0');
  return `${displayHour}:${paddedMin} ${period}`;
}

/**
 * Calculates a personalized daily hydration target in milliliters based on
 * body weight (35 ml/kg baseline), activity level, and ambient climate.
 * Rounded to nearest 50 ml and clamped to a sensible [1500, 5000] ml range.
 */
export function calculateRecommendedGoalMl(
  weightKg: number,
  activityLevel: ActivityLevel,
  climate: ClimateType
): number {
  const safeWeight = Math.max(35, Math.min(200, weightKg));
  const raw =
    safeWeight * 35 + ACTIVITY_BONUS_ML[activityLevel] + CLIMATE_BONUS_ML[climate];
  const rounded = Math.round(raw / 50) * 50;
  return Math.max(1500, Math.min(5000, rounded));
}

/**
 * Returns local calendar date key in YYYY-MM-DD format so logs group by the
 * user's actual local day rather than UTC midnight.
 */
export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLogsForDate(logs: DrinkLog[], dateKey: string): DrinkLog[] {
  return logs
    .filter((entry) => getLocalDateKey(new Date(entry.timestamp)) === dateKey)
    .sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
}

export function getDailyTotalMl(logs: DrinkLog[], dateKey: string): number {
  return logs.reduce((sum, entry) => {
    if (getLocalDateKey(new Date(entry.timestamp)) === dateKey) {
      return sum + entry.amountMl;
    }
    return sum;
  }, 0);
}

export function toMinutesOfDay(hour: number, minute: number): number {
  return hour * 60 + minute;
}

/**
 * Computes the expected fraction [0..1] of daily hydration by `now`, assuming
 * steady hydration between wake and sleep times.
 */
export function getExpectedDailyFraction(
  now: Date,
  wakeHour: number,
  wakeMinute: number,
  sleepHour: number,
  sleepMinute: number
): { fraction: number; isQuietHours: boolean } {
  const currentMins = toMinutesOfDay(now.getHours(), now.getMinutes());
  const wakeMins = toMinutesOfDay(wakeHour, wakeMinute);
  const sleepMins = toMinutesOfDay(sleepHour, sleepMinute);

  if (sleepMins <= wakeMins) {
    // Fallback if sleep <= wake: treat whole day conservatively
    return { fraction: currentMins / 1440, isQuietHours: false };
  }

  if (currentMins < wakeMins) {
    return { fraction: 0, isQuietHours: true };
  }
  if (currentMins >= sleepMins) {
    return { fraction: 1, isQuietHours: true };
  }

  const elapsed = currentMins - wakeMins;
  const wakingSpan = sleepMins - wakeMins;
  return {
    fraction: Math.min(1, Math.max(0, elapsed / wakingSpan)),
    isQuietHours: false,
  };
}

/**
 * Evaluates whether the user is on track, ahead, or falling behind their
 * hydration schedule and generates a calm, actionable smart nudge.
 */
export function evaluateHydrationPace(
  todayTotalMl: number,
  dailyGoalMl: number,
  reminders: Pick<
    ReminderSettings,
    'wakeHour' | 'wakeMinute' | 'sleepHour' | 'sleepMinute'
  >,
  unit: VolumeUnit,
  now: Date = new Date()
): HydrationPaceEvaluation {
  const safeGoal = Math.max(500, dailyGoalMl);
  const percentComplete = Math.round((todayTotalMl / safeGoal) * 100);
  const remainingMl = Math.max(0, safeGoal - todayTotalMl);

  if (todayTotalMl >= safeGoal) {
    return {
      status: 'goal_reached',
      percentComplete,
      expectedMl: safeGoal,
      deficitMl: 0,
      remainingMl: 0,
      suggestedSipMl: 0,
      headline: 'Daily goal reached!',
      message: `Great work — you hit ${formatVolume(todayTotalMl, unit)} today. Keep sipping lightly if you feel thirsty.`,
    };
  }

  const { fraction, isQuietHours } = getExpectedDailyFraction(
    now,
    reminders.wakeHour,
    reminders.wakeMinute,
    reminders.sleepHour,
    reminders.sleepMinute
  );

  const expectedMl = Math.round((safeGoal * fraction) / 25) * 25;
  const deficitMl = Math.max(0, expectedMl - todayTotalMl);

  if (isQuietHours) {
    const currentMins = toMinutesOfDay(now.getHours(), now.getMinutes());
    const wakeMins = toMinutesOfDay(reminders.wakeHour, reminders.wakeMinute);
    if (currentMins < wakeMins) {
      return {
        status: 'quiet_hours',
        percentComplete,
        expectedMl: 0,
        deficitMl: 0,
        remainingMl,
        suggestedSipMl: 250,
        headline: 'Morning quiet hours',
        message: `Reminders begin at ${formatTime24To12(reminders.wakeHour, reminders.wakeMinute)}. Start fresh with a glass when you wake up.`,
      };
    }
    return {
      status: 'quiet_hours',
      percentComplete,
      expectedMl,
      deficitMl,
      remainingMl,
      suggestedSipMl: Math.min(200, remainingMl),
      headline: 'Wind-down quiet hours',
      message: `Reminders paused for sleep. You logged ${formatVolume(todayTotalMl, unit)} today.`,
    };
  }

  // Behind threshold: more than 12% of daily goal (or >= 250 ml) behind expected pace
  const behindThresholdMl = Math.max(200, Math.round(safeGoal * 0.12));

  if (deficitMl >= behindThresholdMl) {
    const suggestedSipMl = Math.min(
      500,
      Math.max(200, Math.round(deficitMl / 50) * 50)
    );
    return {
      status: 'behind',
      percentComplete,
      expectedMl,
      deficitMl,
      remainingMl,
      suggestedSipMl,
      headline: 'Gentle catch-up nudge',
      message: `You're about ${formatVolume(deficitMl, unit)} behind your pace. A ${formatVolume(suggestedSipMl, unit)} glass will bring you right back.`,
    };
  }

  if (todayTotalMl >= expectedMl + 200) {
    return {
      status: 'ahead',
      percentComplete,
      expectedMl,
      deficitMl: 0,
      remainingMl,
      suggestedSipMl: 250,
      headline: 'Ahead of schedule',
      message: `You're well hydrated right now — ${formatVolume(remainingMl, unit)} left for the rest of the day.`,
    };
  }

  return {
    status: 'on_track',
    percentComplete,
    expectedMl,
    deficitMl,
    remainingMl,
    suggestedSipMl: 250,
    headline: 'Right on pace',
    message: `Steady flow! ${formatVolume(remainingMl, unit)} remaining before ${formatTime24To12(reminders.sleepHour, reminders.sleepMinute)}.`,
  };
}

/**
 * Generates daily recurring reminder slots strictly inside waking hours
 * [wakeTime, sleepTime], respecting the user's intervalMinutes.
 */
export function computeReminderSlots(
  reminders: ReminderSettings
): ReminderSlot[] {
  if (!reminders.enabled) {
    return [];
  }

  const wakeMins = toMinutesOfDay(reminders.wakeHour, reminders.wakeMinute);
  const sleepMins = toMinutesOfDay(reminders.sleepHour, reminders.sleepMinute);
  const step = Math.max(15, Math.min(240, reminders.intervalMinutes));

  if (sleepMins <= wakeMins) {
    return [];
  }

  const slots: ReminderSlot[] = [];
  // First reminder starts 30 minutes after waking (or at wake if window is short)
  const firstSlot = wakeMins + Math.min(30, step);
  // Stop at least 15 minutes before sleep to respect wind-down
  const lastAllowed = sleepMins - 15;

  for (let mins = firstSlot; mins <= lastAllowed; mins += step) {
    const hour = Math.floor(mins / 60);
    const minute = mins % 60;
    slots.push({
      hour,
      minute,
      label: formatTime24To12(hour, minute),
    });
  }

  return slots;
}

/**
 * Computes 7-day hydration analytics, current streak, and all-time best streak.
 */
export function computeWeeklySummary(
  logs: DrinkLog[],
  dailyGoalMl: number,
  referenceDate: Date = new Date()
): WeeklySummary {
  const safeGoal = Math.max(500, dailyGoalMl);

  // Aggregate totals & counts by local YYYY-MM-DD key
  const totalsByDay = new Map<string, number>();
  const countsByDay = new Map<string, number>();

  for (const log of logs) {
    const key = getLocalDateKey(new Date(log.timestamp));
    totalsByDay.set(key, (totalsByDay.get(key) ?? 0) + log.amountMl);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  // Build last 7 days (oldest -> today)
  const days: DailyStat[] = [];
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    const dateKey = getLocalDateKey(d);
    const totalMl = totalsByDay.get(dateKey) ?? 0;
    const logCount = countsByDay.get(dateKey) ?? 0;
    const percentage = Math.round((totalMl / safeGoal) * 100);
    days.push({
      dateKey,
      dayLabel: offset === 0 ? 'Today' : DAY_NAMES[d.getDay()],
      shortDate: `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`,
      totalMl,
      goalMl: safeGoal,
      percentage,
      goalMet: totalMl >= safeGoal,
      logCount,
    });
  }

  const totalVolumeThisWeekMl = days.reduce((acc, d) => acc + d.totalMl, 0);
  const weeklyAverageMl = Math.round(totalVolumeThisWeekMl / 7);
  const goalDaysThisWeek = days.filter((d) => d.goalMet).length;

  // Current streak: check today first; if today isn't completed yet, start from yesterday
  // so an active streak doesn't appear broken mid-morning.
  const todayKey = getLocalDateKey(base);
  const todayMet = (totalsByDay.get(todayKey) ?? 0) >= safeGoal;

  let currentStreak = 0;
  const cursor = new Date(base);
  if (!todayMet) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((totalsByDay.get(getLocalDateKey(cursor)) ?? 0) >= safeGoal) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Best streak across all logged days
  const metDateKeys = Array.from(totalsByDay.entries())
    .filter(([, total]) => total >= safeGoal)
    .map(([key]) => key)
    .sort();

  let bestStreak = 0;
  let running = 0;
  let prevDate: Date | null = null;

  for (const key of metDateKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const cur = new Date(y, m - 1, d);
    if (prevDate) {
      const diffDays = Math.round(
        (cur.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      running = diffDays === 1 ? running + 1 : 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
    prevDate = cur;
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    weeklyAverageMl,
    goalDaysThisWeek,
    totalVolumeThisWeekMl,
    days,
  };
}

export interface NotificationTemplateVars {
  goalMl: number;
  consumedMl: number;
  remainingMl: number;
  deficitMl: number;
  sipMl: number;
  unit: VolumeUnit;
}

/**
 * Replaces optional placeholders ({goal}, {consumed}, {remaining}, {deficit}, {sip})
 * inside a custom notification title or body. Plain messages without placeholders
 * are returned untouched.
 */
export function formatNotificationTemplate(
  template: string,
  vars: NotificationTemplateVars
): string {
  const replacements: Record<string, string> = {
    '{goal}': formatVolume(vars.goalMl, vars.unit),
    '{consumed}': formatVolume(vars.consumedMl, vars.unit),
    '{remaining}': formatVolume(vars.remainingMl, vars.unit),
    '{deficit}': formatVolume(vars.deficitMl, vars.unit),
    '{sip}': formatVolume(vars.sipMl, vars.unit),
  };

  return template.replace(
    /\{(goal|consumed|remaining|deficit|sip)\}/gi,
    (match) => replacements[match.toLowerCase()] ?? match
  );
}

/**
 * Safely picks a notification message for a given slot index, filtering out blank
 * messages and falling back to a default copy if none are configured.
 */
export function pickNotificationMessage(
  messages: CustomNotificationMessage[],
  index: number,
  fallback: { title: string; body: string } = {
    title: 'Time for a refreshing sip',
    body: 'A quick glass of water keeps your focus sharp and energy steady.',
  }
): { title: string; body: string } {
  const valid = messages.filter(
    (m) => m.title.trim().length > 0 || m.body.trim().length > 0
  );
  if (valid.length === 0) {
    return fallback;
  }
  const chosen = valid[((index % valid.length) + valid.length) % valid.length];
  return {
    title: chosen.title.trim() || fallback.title,
    body: chosen.body.trim() || fallback.body,
  };
}

