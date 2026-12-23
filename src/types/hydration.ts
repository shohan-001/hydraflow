export type VolumeUnit = 'ml' | 'oz';

export type ThemeMode = 'system' | 'light' | 'dark';

export type ActivityLevel = 'sedentary' | 'moderate' | 'active' | 'athlete';

export type ClimateType = 'temperate' | 'warm' | 'hot';

export interface CupPreset {
  id: string;
  label: string;
  amountMl: number;
  icon: 'water-outline' | 'cafe-outline' | 'flask-outline' | 'beaker-outline';
}

export interface DrinkLog {
  id: string;
  amountMl: number;
  /** ISO-8601 timestamp string */
  timestamp: string;
  label: string;
}

export interface CustomNotificationMessage {
  id: string;
  title: string;
  body: string;
}

export interface ReminderSettings {
  enabled: boolean;
  /** Interval between scheduled reminders in minutes (e.g. 45, 60, 90, 120) */
  intervalMinutes: number;
  wakeHour: number;
  wakeMinute: number;
  sleepHour: number;
  sleepMinute: number;
  /** Sends an adaptive nudge if falling behind daily hydration pace */
  smartNudgesEnabled: boolean;
  soundEnabled: boolean;
  /** Custom rotating messages shown in scheduled water reminders */
  customMessages: CustomNotificationMessage[];
  /** Custom title for adaptive catch-up nudges */
  smartNudgeTitle: string;
  /** Custom body template for adaptive catch-up nudges (supports {deficit}, {sip}, {remaining}, {goal}) */
  smartNudgeBody: string;
  /** Amount logged when tapping the quick-log notification action button */
  quickActionMl: number;
}

export interface UserProfile {
  weightKg: number;
  activityLevel: ActivityLevel;
  climate: ClimateType;
  dailyGoalMl: number;
  unit: VolumeUnit;
  useCalculatedGoal: boolean;
  themeMode: ThemeMode;
}

export interface HydrationState {
  profile: UserProfile;
  reminders: ReminderSettings;
  presets: CupPreset[];
  logs: DrinkLog[];
}

export type PaceStatus =
  | 'goal_reached'
  | 'ahead'
  | 'on_track'
  | 'behind'
  | 'quiet_hours';

export interface HydrationPaceEvaluation {
  status: PaceStatus;
  percentComplete: number;
  expectedMl: number;
  deficitMl: number;
  remainingMl: number;
  suggestedSipMl: number;
  headline: string;
  message: string;
}

export interface DailyStat {
  dateKey: string;
  dayLabel: string;
  shortDate: string;
  totalMl: number;
  goalMl: number;
  percentage: number;
  goalMet: boolean;
  logCount: number;
}

export interface WeeklySummary {
  currentStreak: number;
  bestStreak: number;
  weeklyAverageMl: number;
  goalDaysThisWeek: number;
  totalVolumeThisWeekMl: number;
  days: DailyStat[];
}

export interface ReminderSlot {
  hour: number;
  minute: number;
  label: string;
}
