import { describe, expect, it } from 'vitest';
import {
  calculateRecommendedGoalMl,
  computeReminderSlots,
  computeWeeklySummary,
  evaluateHydrationPace,
  formatNotificationTemplate,
  formatVolume,
  mlToOz,
  ozToMl,
  pickNotificationMessage,
} from '../hydrationMath';
import { DrinkLog, ReminderSettings } from '../../types/hydration';

const BASE_REMINDERS: ReminderSettings = {
  enabled: true,
  intervalMinutes: 60,
  wakeHour: 7,
  wakeMinute: 30,
  sleepHour: 22,
  sleepMinute: 30,
  smartNudgesEnabled: true,
  soundEnabled: true,
  customMessages: [
    { id: 'm1', title: 'Sip now', body: 'Grab {sip}!' },
    { id: 'm2', title: 'Hydrate', body: 'Goal: {goal}' },
  ],
  smartNudgeTitle: 'Catch up',
  smartNudgeBody: '{deficit} behind — drink {sip}',
  quickActionMl: 250,
};

describe('calculateRecommendedGoalMl', () => {
  it('calculates goal from weight, activity level, and climate', () => {
    expect(calculateRecommendedGoalMl(70, 'moderate', 'temperate')).toBe(2800);
    expect(calculateRecommendedGoalMl(80, 'active', 'hot')).toBe(3950);
  });

  it('clamps extreme inputs into sensible bounds [1500, 5000]', () => {
    expect(calculateRecommendedGoalMl(30, 'sedentary', 'temperate')).toBe(1500);
    expect(calculateRecommendedGoalMl(180, 'athlete', 'hot')).toBe(5000);
  });
});

describe('volume formatting & conversion', () => {
  it('converts between ml and fl oz accurately', () => {
    expect(mlToOz(250)).toBeCloseTo(8.5, 1);
    expect(ozToMl(8)).toBe(237);
    expect(formatVolume(500, 'ml')).toBe('500 ml');
    expect(formatVolume(500, 'oz')).toBe('16.9 oz');
  });
});

describe('computeReminderSlots', () => {
  it('schedules recurring reminders strictly within waking hours', () => {
    const slots = computeReminderSlots(BASE_REMINDERS);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots[0]).toEqual({ hour: 8, minute: 0, label: '8:00 AM' });
    const last = slots[slots.length - 1];
    expect(last.hour * 60 + last.minute).toBeLessThanOrEqual(22 * 60 + 15);
  });

  it('returns empty list when reminders are disabled', () => {
    expect(
      computeReminderSlots({ ...BASE_REMINDERS, enabled: false })
    ).toEqual([]);
  });
});

describe('evaluateHydrationPace', () => {
  it('detects quiet hours before wake and after sleep', () => {
    const earlyMorning = new Date(2026, 11, 23, 6, 15);
    const lateNight = new Date(2026, 11, 23, 23, 0);

    expect(
      evaluateHydrationPace(0, 2500, BASE_REMINDERS, 'ml', earlyMorning).status
    ).toBe('quiet_hours');
    expect(
      evaluateHydrationPace(1800, 2500, BASE_REMINDERS, 'ml', lateNight).status
    ).toBe('quiet_hours');
  });

  it('triggers a gentle catch-up nudge when behind schedule mid-day', () => {
    const afternoon = new Date(2026, 11, 23, 15, 0);
    const pace = evaluateHydrationPace(400, 2500, BASE_REMINDERS, 'ml', afternoon);

    expect(pace.status).toBe('behind');
    expect(pace.deficitMl).toBeGreaterThanOrEqual(800);
    expect(pace.suggestedSipMl).toBeGreaterThanOrEqual(200);
  });

  it('recognizes goal_reached regardless of time of day', () => {
    const noon = new Date(2026, 11, 23, 12, 0);
    const pace = evaluateHydrationPace(2600, 2500, BASE_REMINDERS, 'ml', noon);
    expect(pace.status).toBe('goal_reached');
    expect(pace.remainingMl).toBe(0);
  });
});

describe('computeWeeklySummary', () => {
  it('preserves active streak through yesterday if today is still in progress', () => {
    const ref = new Date(2026, 11, 23, 10, 0);
    const logs: DrinkLog[] = [
      {
        id: '1',
        amountMl: 2500,
        timestamp: new Date(2026, 11, 22, 14, 0).toISOString(),
        label: 'Water',
      },
      {
        id: '2',
        amountMl: 2600,
        timestamp: new Date(2026, 11, 21, 14, 0).toISOString(),
        label: 'Water',
      },
      {
        id: '3',
        amountMl: 500,
        timestamp: new Date(2026, 11, 23, 9, 0).toISOString(),
        label: 'Glass',
      },
    ];

    const summary = computeWeeklySummary(logs, 2500, ref);
    expect(summary.currentStreak).toBe(2);
    expect(summary.bestStreak).toBe(2);
    expect(summary.goalDaysThisWeek).toBe(2);
    expect(summary.days).toHaveLength(7);
    expect(summary.days[6].dayLabel).toBe('Today');
  });

  it('tracks bestStreak separately from a shorter currentStreak', () => {
    const ref = new Date(2026, 11, 23, 18, 0);
    const makeDay = (day: number, ml: number): DrinkLog => ({
      id: `d-${day}`,
      amountMl: ml,
      timestamp: new Date(2026, 11, day, 12, 0).toISOString(),
      label: 'Bottle',
    });

    const logs: DrinkLog[] = [
      makeDay(10, 2500),
      makeDay(11, 2500),
      makeDay(12, 2500),
      makeDay(23, 2500),
    ];

    const summary = computeWeeklySummary(logs, 2500, ref);
    expect(summary.currentStreak).toBe(1);
    expect(summary.bestStreak).toBe(3);
  });
});

describe('custom notification templates & rotation', () => {
  it('interpolates dynamic placeholders cleanly in ml and oz', () => {
    const msgMl = formatNotificationTemplate(
      'Drink {sip} now ({remaining} of {goal} left, {deficit} behind)',
      {
        goalMl: 2800,
        consumedMl: 1000,
        remainingMl: 1800,
        deficitMl: 350,
        sipMl: 250,
        unit: 'ml',
      }
    );
    expect(msgMl).toBe('Drink 250 ml now (1800 ml of 2800 ml left, 350 ml behind)');

    const msgOz = formatNotificationTemplate('Have {sip} ({consumed} logged)', {
      goalMl: 2800,
      consumedMl: 500,
      remainingMl: 2300,
      deficitMl: 0,
      sipMl: 250,
      unit: 'oz',
    });
    expect(msgOz).toBe('Have 8.5 oz (16.9 oz logged)');
  });

  it('leaves plain custom messages untouched', () => {
    const plain = formatNotificationTemplate('Drink water right now!', {
      goalMl: 2500,
      consumedMl: 0,
      remainingMl: 2500,
      deficitMl: 0,
      sipMl: 250,
      unit: 'ml',
    });
    expect(plain).toBe('Drink water right now!');
  });

  it('rotates custom messages safely and falls back when empty', () => {
    const msgs = [
      { id: '1', title: 'First', body: 'Body 1' },
      { id: '2', title: 'Second', body: 'Body 2' },
    ];
    expect(pickNotificationMessage(msgs, 0).title).toBe('First');
    expect(pickNotificationMessage(msgs, 1).title).toBe('Second');
    expect(pickNotificationMessage(msgs, 2).title).toBe('First');

    const fallback = pickNotificationMessage([], 0, {
      title: 'Fallback Title',
      body: 'Fallback Body',
    });
    expect(fallback).toEqual({ title: 'Fallback Title', body: 'Fallback Body' });
  });
});
