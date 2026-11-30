// Statistics history: one entry per day, kept for 90 days.
// This file only does calculations; background.js stores the history.
//
// history = { "2026-11-30": entry, ... } where an entry is
//   {
//     focusMs: 5400000,                  // time a lock was active (browser open)
//     limits: { "provider:youtube":      // each daily limit that day
//               { usedMs, minutes, usedUp } },
//     blocked: { "provider:youtube": 3,  // attempts to open a blocked site
//                "domain:example.com": 1 },  (same key style as limits)
//   }

import { dayKey } from './limits.js';
import { providerForDomain } from './providers.js';

export const HISTORY_DAYS = 90;

/** An empty day. */
export function emptyEntry() {
  return { focusMs: 0, limits: {}, blocked: {} };
}

/**
 * The key a blocked attempt is counted under: the preset it belongs to (so
 * youtube.com and youtu.be both count as YouTube), or the domain itself.
 */
export function attemptKey(domain) {
  const provider = providerForDomain(domain);
  return provider ? 'provider:' + provider.id : 'domain:' + domain;
}

/** Total attempts per key over some days, most first: [[key, count], ...] */
export function attemptTotals(days) {
  const totals = {};
  for (const d of days) {
    for (const [key, count] of Object.entries(d.entry?.blocked ?? {})) {
      totals[key] = (totals[key] ?? 0) + count;
    }
  }
  return Object.entries(totals).sort((a, b) => b[1] - a[1]);
}

/** Removes days older than HISTORY_DAYS (counting today). Returns a new object. */
export function pruneHistory(history, now) {
  const oldest = new Date(now);
  oldest.setDate(oldest.getDate() - (HISTORY_DAYS - 1));
  const cutoff = dayKey(oldest.getTime());
  return Object.fromEntries(Object.entries(history).filter(([day]) => day >= cutoff));
}

/**
 * The last `count` days, oldest first, including days with nothing recorded:
 * [{ key: "2026-11-30", date: Date, entry: {...} or null }, ...]
 */
export function lastDays(history, now, count) {
  const days = [];
  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setHours(12, 0, 0, 0); // midday, so DST changes can't shift the day
    date.setDate(date.getDate() - i);
    const key = dayKey(date.getTime());
    days.push({ key, date, entry: history[key] ?? null });
  }
  return days;
}

/** Monday 00:00 of the week containing `ts` (weeks start on Monday). */
export function startOfWeek(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Mon → 0 days back, Sun → 6
  return d.getTime();
}

/** Total focus time from `from` (inclusive) to `to` (exclusive), both timestamps. */
export function focusBetween(history, from, to) {
  let total = 0;
  for (const [day, entry] of Object.entries(history)) {
    const [y, m, d] = day.split('-').map(Number);
    const ts = new Date(y, m - 1, d).getTime();
    if (ts >= from && ts < to) total += entry.focusMs ?? 0;
  }
  return total;
}

/** Focus time so far this week (Monday until now). */
export function focusThisWeek(history, now) {
  return focusBetween(history, startOfWeek(now), Infinity);
}

/**
 * Focus goal streaks. A day "counts" if its weekday is in `streakDays`
 * (0 = Sunday … 6 = Saturday). A counting day extends the streak when its
 * focus time reaches the goal, and breaks it otherwise. Other days are
 * skipped. Today never breaks the streak: it's still in progress.
 * Returns { current, best } in days, plus today's progress.
 */
export function focusStreaks(history, now, goalMinutes, streakDays) {
  const goalMs = goalMinutes * 60_000;
  const first = firstRecordedDay(history);
  const today = dayKey(now);
  const countsOn = new Set(streakDays);
  // Every day from the first recorded one up to today, oldest first.
  const days = first ? lastDays(history, now, HISTORY_DAYS).filter((d) => d.key >= first) : [];

  let run = 0;
  let best = 0;
  for (const d of days) {
    if (!countsOn.has(d.date.getDay())) continue; // a day off: neither extends nor breaks
    const reached = (d.entry?.focusMs ?? 0) >= goalMs;
    if (reached) run += 1;
    else if (d.key !== today) run = 0; // a missed day breaks it (today is still in progress)
    best = Math.max(best, run);
  }
  const todayMs = history[today]?.focusMs ?? 0;
  return {
    current: run,
    best,
    todayMs,
    todayCounts: countsOn.has(new Date(now).getDay()),
    todayReached: todayMs >= goalMs,
  };
}

/** The first day anything was recorded, or null. */
export function firstRecordedDay(history) {
  const days = Object.keys(history).sort();
  return days[0] ?? null;
}
