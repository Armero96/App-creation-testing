// ===== The game rules =====
// Moved over from the web version's app.js almost line for line. Nothing here
// draws anything: these functions only read the data and work things out
// (what's due, levels, stats, missed days...). The screens use them to decide
// what to show.
import { data } from '../data';
import { addDays, daysBetween, parseDate, weekStart } from './dates';

// Human-readable text for the stored values
export const REPEAT_LABELS = {
  daily: 'every day',
  workdays: 'every work day',
  every2days: 'every second day',
  weekly: 'every week',
  monthly: 'every month',
};

export const TIMING_LABELS = {
  anytime: 'any time',
  morning: 'morning',
  noon: 'noon',
  afternoon: 'afternoon',
  evening: 'evening',
};

// Order of the times of day, used to sort the day's quests
export const TIMING_ORDER = ['morning', 'noon', 'afternoon', 'evening', 'anytime'];

export const SWORDS = ['Wooden', 'Stone', 'Copper', 'Iron', 'Silver', 'Golden', 'Obsidian'];
export const MAX_LEVEL = 7;
export const EXP_PER_STAT_LEVEL = 100;
export const CATEGORY_KEYS = ['strength', 'mind', 'constitution'];


// ===== When is a quest due? =====

export function isDueOn(habit, dateString) {
  // One-off quest: due only on its own date
  if (habit.repeat === null || habit.repeat === undefined) return habit.date === dateString;

  // Repeating quest: never before its start date
  if (dateString < habit.date) return false;

  const date = parseDate(dateString);
  const start = parseDate(habit.date);

  switch (habit.repeat) {
    case 'daily':
      return true;
    case 'workdays': {
      const weekday = date.getDay(); // 0 = Sunday ... 6 = Saturday
      return weekday >= 1 && weekday <= 5;
    }
    case 'every2days':
      return daysBetween(habit.date, dateString) % 2 === 0;
    case 'weekly':
      return date.getDay() === start.getDay();
    case 'monthly': {
      // Same day of the month; in shorter months, the last day instead.
      // new Date(year, month + 1, 0) is "day 0 of next month" = last day of this month.
      const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
      return date.getDate() === Math.min(start.getDate(), lastDay);
    }
    default:
      return false;
  }
}


// ===== Ticks (the completion log) =====

// Was this quest ticked on this specific day?
export function isDoneOnDay(habitId, dateString) {
  return (data.completions[dateString] || []).includes(habitId);
}

// Was this quest ticked on any day other than the given one?
export function isDoneOnOtherDay(habitId, dateString) {
  return Object.keys(data.completions).some(
    (day) => day !== dateString && data.completions[day].includes(habitId)
  );
}

// Was this quest ticked on this day or any earlier day?
export function isDoneByDay(habitId, dateString) {
  return Object.keys(data.completions).some(
    (day) => day <= dateString && data.completions[day].includes(habitId)
  );
}

// Is this quest done, as far as today's screen is concerned?
// Repeating quests: only today's tick counts. One-off quests: a tick on any day.
export function isDone(habit, today) {
  if (habit.repeat) return isDoneOnDay(habit.id, today);
  return isDoneOnDay(habit.id, today) || isDoneOnOtherDay(habit.id, today);
}


// ===== Today's quests and whether the day is complete =====

// Split today's quests into carried-over ones and ones due today
export function getTodayTasks(today) {
  // Carried over: one-off quests from earlier days, not done on an earlier day.
  // (If ticked today, they stay visible, ticked, for the rest of today.)
  // Side quests are left out here: they have their own rules (below).
  const carried = data.habits.filter(
    (h) => !h.standing && !h.repeat && h.date < today && !isDoneOnOtherDay(h.id, today)
  );
  // Due today: everything whose date/repeat rule matches today
  const dueToday = data.habits.filter((h) => !h.standing && isDueOn(h, today));
  return { carried, dueToday };
}

// Side quests to show on the Main screen: all not finished on an earlier day
export function getStandingQuests(today) {
  return data.habits.filter((h) => h.standing && !isDoneOnOtherDay(h.id, today));
}

// Side quests whose deadline is today (and weren't finished earlier).
// These count as one of today's quests: the day isn't complete until they're ticked.
export function getStandingDueToday(today) {
  return getStandingQuests(today).filter((h) => h.date === today);
}

// Total exp of today's quests, and how much of it has been earned
export function getTodayExp(today) {
  const { carried, dueToday } = getTodayTasks(today);
  const allTasks = [...carried, ...dueToday];
  const total = allTasks.reduce((sum, h) => sum + h.exp, 0);
  const earned = allTasks.filter((h) => isDone(h, today)).reduce((sum, h) => sum + h.exp, 0);
  return { total, earned };
}

// A day is complete when it has quests and all of them are ticked.
// (A day with no quests at all counts as missed.)
export function isTodayComplete(today) {
  const { total, earned } = getTodayExp(today);
  const standingDue = getStandingDueToday(today);
  const hasTasks = total > 0 || standingDue.length > 0;
  const standingDone = standingDue.every((h) => isDoneOnDay(h.id, today));
  return hasTasks && earned === total && standingDone;
}

// Are all 7 days of this week (Monday to Sunday) completed?
export function isWeekPerfect(today) {
  const monday = weekStart(today);
  return Object.keys(data.completedDays).filter((day) => weekStart(day) === monday).length === 7;
}

// Sort quests morning -> ... -> any time (quests with the same time keep their order)
export function sortByTiming(tasks) {
  return [...tasks].sort((a, b) => TIMING_ORDER.indexOf(a.timing) - TIMING_ORDER.indexOf(b.timing));
}

// Side quests: soonest deadline first, "no deadline" last
export function sortByDeadline(tasks) {
  const key = (h) => h.date || '9999-99-99';
  return [...tasks].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}


// ===== Levels and ascension =====

// Level = 1 + completed days so far this week (Monday to today), at most 7.
// The Monday reset needs no extra code: a new week has no completed days yet.
export function getLevel(today) {
  const monday = weekStart(today);
  const completedThisWeek = Object.keys(data.completedDays).filter(
    (day) => day >= monday && day <= today
  ).length;
  return Math.min(1 + completedThisWeek, MAX_LEVEL);
}

// Ascension = number of weeks with all 7 days completed
export function getAscension() {
  const daysPerWeek = {};
  for (const day of Object.keys(data.completedDays)) {
    const monday = weekStart(day);
    daysPerWeek[monday] = (daysPerWeek[monday] || 0) + 1;
  }
  return Object.values(daysPerWeek).filter((count) => count === 7).length;
}


// ===== Category stats (STR / MIND / CON) =====

// Total exp per category for a month, e.g. monthStats("2026-11")
// -> { strength: 240, mind: 430, constitution: 160 }.
// Worked out from the ticks log, using each quest's current exp and category.
export function monthStats(month) {
  const totals = { strength: 0, mind: 0, constitution: 0 };
  const byId = new Map(data.habits.map((h) => [h.id, h]));
  for (const [day, ids] of Object.entries(data.completions)) {
    if (!day.startsWith(month)) continue;
    for (const id of ids) {
      const habit = byId.get(id);
      // deleted quests, side quests and quests without a category add nothing
      if (!habit || habit.standing || !(habit.category in totals)) continue;
      totals[habit.category] += habit.exp;
    }
  }
  return totals;
}

// 0-99 exp = level 1, 100-199 = level 2, ...
export function statLevel(exp) {
  return 1 + Math.floor(exp / EXP_PER_STAT_LEVEL);
}

// The gear worn on a given day, e.g. { sword: "Iron", shield: "Copper", ... }
export function gearOn(day) {
  const stats = monthStats(day.slice(0, 7));
  // Stat level 1 = Wooden ... level 7 or more = Obsidian
  const material = (exp) => SWORDS[Math.min(statLevel(exp), SWORDS.length) - 1];
  return {
    sword: SWORDS[getLevel(day) - 1],
    shield: material(stats.strength),
    helmet: material(stats.mind),
    armour: material(stats.constitution),
  };
}

// e.g. "Iron sword · Copper shield · Silver helmet · Stone armour"
export function gearText(gear) {
  return `${gear.sword} sword · ${gear.shield} shield · ${gear.helmet} helmet · ${gear.armour} armour`;
}


// ===== Calendar: how did each day go? =====

// The first day anything was ticked. Days before it aren't counted as missed.
export function firstTrackedDay() {
  const days = [...Object.keys(data.completions), ...Object.keys(data.completedDays)].sort();
  return days.length > 0 ? days[0] : null;
}

// "completed", "missed", "today", "future" or "untracked"
export function dayStatus(day, today) {
  if (data.completedDays[day]) return 'completed';
  if (day > today) return 'future';
  if (day === today) return 'today';
  const first = firstTrackedDay();
  if (first === null || day < first) return 'untracked';
  return 'missed';
}

export const STATUS_LABELS = {
  completed: 'Completed',
  missed: 'Missed',
  today: 'In progress',
  untracked: 'Not tracked',
};


// ===== "Since your last visit" =====

// The quests that made a day fail: the ones that counted that day
// but weren't ticked by the end of it.
export function undoneQuestsOn(day) {
  return data.habits.filter((h) => {
    // Side quest: only counted on its deadline day
    if (h.standing) return h.date === day && !isDoneByDay(h.id, day);
    // Repeating: due that day and not ticked that day
    if (h.repeat) return isDueOn(h, day) && !isDoneOnDay(h.id, day);
    // One-off: due that day or carried over from earlier, and not done yet
    return h.date <= day && !isDoneByDay(h.id, day);
  });
}

// The missed days from "from" up to yesterday, most recent first
export function missedDaysSince(from, today) {
  const missed = [];
  for (let day = from; day < today; day = addDays(day, 1)) {
    if (dayStatus(day, today) === 'missed') missed.unshift(day); // add at the front
  }
  return missed;
}


// ===== The big goal =====

// Exp earned towards a goal so far (from the day it was set)
export function goalExp(goal) {
  const byId = new Map(data.habits.map((h) => [h.id, h]));
  let total = 0;
  for (const [day, ids] of Object.entries(data.completions)) {
    if (day < goal.start) continue;
    for (const id of ids) {
      const habit = byId.get(id);
      if (habit && !habit.standing) total += habit.exp; // side quests give no exp
    }
  }
  return total;
}


// ===== Quests screen filters =====

export function matchesFilters(habit, today) {
  const filters = data.filters;
  // Category: "none" means quests without a category
  if (filters.category === 'none' && habit.category) return false;
  if (filters.category !== 'all' && filters.category !== 'none'
      && habit.category !== filters.category) return false;

  // Type: one-off quests have no repeat and aren't side quests
  if (filters.type === 'oneoff' && (habit.repeat || habit.standing)) return false;
  if (filters.type === 'repeating' && !habit.repeat) return false;
  if (filters.type === 'standing' && !habit.standing) return false;

  // Done one-off (and side) quests are hidden unless "Show completed" is on
  if (!filters.showCompleted && !habit.repeat && isDone(habit, today)) return false;

  return true;
}
