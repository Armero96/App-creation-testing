// ===== Saving and loading all of Jobits' data =====
// The data is kept in a small SQLite database inside the app ("kv-store").
// It works like the browser's localStorage in the web version: each piece of
// data is saved as text (JSON) under a name (a "key"). The difference is that
// it lives in the app's own storage, so clearing the browser can't touch it,
// and Android's automatic backup can include it.
//
// The shape of the data is exactly the same as in the web version, so backup
// files from the web version can be imported here.
import Storage from 'expo-sqlite/kv-store';

const KEYS = {
  habits: 'jobits.habits',
  completions: 'jobits.completions',
  completedDays: 'jobits.completedDays',
  notes: 'jobits.notes',
  rewards: 'jobits.rewards',
  filters: 'jobits.filters',         // the Quests screen's last chosen filters
  settings: 'jobits.settings',       // reminder times (native app only)
  lastVisit: 'jobits.lastVisit',     // the last day the app was open
  visitReport: 'jobits.visitReport', // what the "Since your last visit" card covers
};

// Read something from storage; if it's missing or broken, use the fallback
export function load(name, fallback) {
  try {
    const text = Storage.getItemSync(KEYS[name]);
    return text ? JSON.parse(text) : fallback; // nothing saved yet -> fallback
  } catch (error) {
    console.warn('Could not load ' + name + ':', error);
    return fallback;
  }
}

export function save(name, value) {
  Storage.setItemSync(KEYS[name], JSON.stringify(value));
}

export function remove(name) {
  Storage.removeItemSync(KEYS[name]);
}

// ----- The shapes of the data (same as the web version) -----

// A fresh, empty rewards object (a new one each time, so nothing is shared):
// {
//   dailyList:  [{ id, name }],   rewards to choose from for a completed day
//   weeklyList: [{ id, name }],   ...and for a perfect week
//   goal: null | { target, reward, start: "YYYY-MM-DD" },   the big exp goal
//   inventory: [{ id, kind: "day" | "week" | "goal", name, earned, used }]
// }
// In the inventory, name is null while a reward hasn't been chosen yet,
// earned is the day it was earned, and used is the day it was used (or null).
export function emptyRewards() {
  return { dailyList: [], weeklyList: [], goal: null, inventory: [] };
}

// Fill in anything missing, e.g. from an older backup
export function normalizeRewards(saved) {
  const isObject = saved !== null && typeof saved === 'object' && !Array.isArray(saved);
  return { ...emptyRewards(), ...(isObject ? saved : {}) };
}

// The filters as they are when nothing has been chosen yet
export const DEFAULT_FILTERS = {
  category: 'all',      // "all" | "strength" | "mind" | "constitution" | "none"
  type: 'all',          // "all" | "oneoff" | "repeating" | "standing"
  showCompleted: false, // show one-off quests that are already done?
};

// Reminder settings (new in the native app). Times are minutes after midnight.
export const DEFAULT_SETTINGS = {
  eveningOn: true,
  eveningTime: 20 * 60,  // 20:00
  deadlineOn: true,
  deadlineTime: 9 * 60,  // 09:00
};

// All the data, kept in memory while the app is open. The rest of the app
// reads it from here, changes it, and then calls the matching save function.
export const data = {
  // Each quest ("habit" in the code) looks like:
  // { id, name, exp, date: "YYYY-MM-DD", repeat: null | "daily" | ..., timing: "morning" | ...,
  //   category: null | "strength" | ..., standing: true | false }
  // Side quests ("standing") have exp 0, repeat null, and date = their deadline, or null.
  habits: load('habits', []),

  // The log of ticked quests: for each day, the ids of the quests done that day.
  // e.g. { "2026-11-20": ["id1", "id2"], "2026-11-21": ["id1"] }
  completions: load('completions', {}),

  // The record of fully completed days, e.g. { "2026-11-16": true }.
  // Level and ascension are both worked out from this record.
  completedDays: load('completedDays', {}),

  // Notes: { id, title, icon: null | "cart" | ..., kind: "text" | "checklist", text, items }
  // Checklists use "items": [{ id, text, done }].
  notes: load('notes', []),

  rewards: normalizeRewards(load('rewards', null)),

  // Spreading the defaults first fills in anything missing
  filters: { ...DEFAULT_FILTERS, ...load('filters', {}) },
  settings: { ...DEFAULT_SETTINGS, ...load('settings', {}) },
};

// Save functions, one per piece of data
export const saveHabits = () => save('habits', data.habits);
export const saveCompletions = () => save('completions', data.completions);
export const saveCompletedDays = () => save('completedDays', data.completedDays);
export const saveNotes = () => save('notes', data.notes);
export const saveRewards = () => save('rewards', data.rewards);
export const saveFilters = () => save('filters', data.filters);
export const saveSettings = () => save('settings', data.settings);
