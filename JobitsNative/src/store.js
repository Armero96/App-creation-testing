// ===== The store: every change to the data goes through here =====
// In the web version, each click changed the data, saved it and called
// renderAll() to redraw the page. Here it works the same way: each action
// below changes `data`, saves it, and calls refresh(). refresh() works out the
// consequences (is today complete now? goal reached? level-up?) and then tells
// React to redraw the screens.
import { useSyncExternalStore } from 'react';
import {
  data, emptyRewards, load, normalizeRewards, remove, save,
  saveCompletedDays, saveCompletions, saveFilters, saveHabits, saveNotes,
  saveRewards, saveSettings,
} from './data';
import { makeId, todayString } from './logic/dates';
import {
  getAscension, getLevel, goalExp, isDone, isTodayComplete, isWeekPerfect, missedDaysSince,
} from './logic/game';
import { rescheduleReminders } from './notifications';

// ----- Telling React to redraw -----
// Every change raises the version number; the app redraws when it changes.
let version = 0;
const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Used once, in App.js: the whole app redraws after any change
export function useStoreVersion() {
  return useSyncExternalStore(subscribe, () => version);
}

function notify() {
  version++;
  listeners.forEach((listener) => listener());
}

// ----- Things the game logic shows on screen by itself -----
// levelUp: the "Level-up!" / "Ascension!" message ({ text, key }), or null
// popup: the reward popup that's open: { type: "reward" | "goalReached", entry }, or null
export const ui = {
  levelUp: null,
  popup: null,
  rewardQueue: [],      // ids of earned rewards waiting for their popup
  lastGoalTarget: null, // the target of the goal just reached, to pre-fill the next
};

// The level and ascension shown last time, to notice when they go up.
// null = nothing shown yet (so opening the app doesn't trigger a message).
let shownLevel = null;
let shownAscension = null;

// Forget the last shown level, e.g. after an import or on a new day, so the
// change doesn't count as a level-up
export function forgetShownLevel() {
  shownLevel = null;
  shownAscension = null;
}

// Reminders are rescheduled shortly after changes (not after every single tap)
let reminderTimer = null;
function scheduleReminderUpdate() {
  clearTimeout(reminderTimer);
  reminderTimer = setTimeout(() => rescheduleReminders(), 1500);
}

// ----- refresh(): the native version of renderAll() -----
export function refresh() {
  updateTodayRecord(); // first: is today complete now? (this sets the level)
  checkGoal();         // ...and has the big goal been reached?

  // Pop up a message only when something went up since the last refresh
  const today = todayString();
  const level = getLevel(today);
  const ascension = getAscension();
  if (shownAscension !== null && ascension > shownAscension) {
    ui.levelUp = { text: 'Ascension!', key: Date.now() };
  } else if (shownLevel !== null && level > shownLevel) {
    ui.levelUp = { text: 'Level-up!', key: Date.now() };
  }
  shownLevel = level;
  shownAscension = ascension;

  showNextReward();
  notify();
  scheduleReminderUpdate();
}


// ===== Today's record, rewards and the goal =====

// Keep today's entry in the completed-days record up to date.
// Adds it when the day becomes complete, removes it if a quest is un-ticked
// (which undoes the level-up), or if a new quest is added to today.
function updateTodayRecord() {
  const today = todayString();
  const complete = isTodayComplete(today);
  if (complete && !data.completedDays[today]) {
    data.completedDays[today] = true;
    saveCompletedDays();
    // Rewards: one for the day, and one for the week if it's now perfect
    earnReward('day', today);
    if (isWeekPerfect(today)) earnReward('week', today);
  } else if (!complete && data.completedDays[today]) {
    delete data.completedDays[today];
    saveCompletedDays();
    // Like the level-up, the rewards are undone (unless already used)
    unearnReward('day', today);
    unearnReward('week', today);
  }
}

// Add a not-yet-chosen reward to the inventory and queue its popup
function earnReward(kind, day) {
  const entry = { id: makeId(), kind, name: null, earned: day, used: null };
  data.rewards.inventory.push(entry);
  saveRewards();
  ui.rewardQueue.push(entry.id);
}

// Take back a reward that's no longer deserved (un-ticked), unless it was used
function unearnReward(kind, day) {
  const isUndone = (r) => r.kind === kind && r.earned === day && !r.used;
  const undone = data.rewards.inventory.filter(isUndone);
  if (undone.length === 0) return;
  data.rewards.inventory = data.rewards.inventory.filter((r) => !isUndone(r));
  saveRewards();
  // Forget its popup too: still waiting, or open right now
  const undoneIds = undone.map((r) => r.id);
  ui.rewardQueue = ui.rewardQueue.filter((id) => !undoneIds.includes(id));
  if (ui.popup && undoneIds.includes(ui.popup.entry.id)) ui.popup = null;
}

// Reached? Then the reward goes into the inventory and the goal is done.
function checkGoal() {
  const goal = data.rewards.goal;
  if (!goal || goalExp(goal) < goal.target) return;
  const entry = { id: makeId(), kind: 'goal', name: goal.reward, earned: todayString(), used: null };
  data.rewards.inventory.push(entry);
  ui.lastGoalTarget = goal.target;
  data.rewards.goal = null;
  saveRewards();
  ui.rewardQueue.push(entry.id);
}

// Open the popup for the next reward in the queue (one at a time)
function showNextReward() {
  if (ui.popup) return; // one is already open
  while (ui.rewardQueue.length > 0) {
    const id = ui.rewardQueue.shift();
    const entry = data.rewards.inventory.find((r) => r.id === id);
    if (entry && entry.kind === 'goal') {
      ui.popup = { type: 'goalReached', entry }; // goal rewards are fixed: nothing to choose
      return;
    }
    if (entry && !entry.name && !entry.used) {
      ui.popup = { type: 'reward', entry };
      return;
    }
  }
}

// Close the reward popup ("Choose later", Back, or after choosing).
// The next one in the queue opens, e.g. the week's popup after the day's.
export function closeRewardPopup() {
  ui.popup = null;
  showNextReward();
  notify();
}

// "Choose" on a not-yet-chosen reward in the inventory
export function openRewardChooser(entry) {
  ui.popup = { type: 'reward', entry };
  notify();
}

// Picking a reward from the list (the list itself stays the same)
export function chooseReward(entry, name) {
  entry.name = name;
  saveRewards();
  closeRewardPopup();
}

// "Use" (after two taps): for when you actually enjoy the reward
export function markRewardUsed(entry) {
  entry.used = todayString();
  saveRewards();
  refresh();
}

// The daily / weekly lists to choose from
export function addPoolReward(listName, name) {
  data.rewards[listName].push({ id: makeId(), name });
  saveRewards();
  refresh();
}

export function removePoolReward(listName, id) {
  data.rewards[listName] = data.rewards[listName].filter((r) => r.id !== id);
  saveRewards();
  refresh();
}

// Save the goal: edit = change the current one (keeping its start date,
// so exp earned so far still counts), otherwise start a new one today
export function saveGoal(target, reward, edit) {
  if (edit && data.rewards.goal) {
    data.rewards.goal.target = target;
    data.rewards.goal.reward = reward;
  } else {
    data.rewards.goal = { target, reward, start: todayString() };
  }
  saveRewards();
  refresh(); // the goal might already be reached
}

export function removeGoal() {
  data.rewards.goal = null;
  saveRewards();
  refresh();
}


// ===== Quests =====

// Tick or un-tick a quest for today
export function toggleDone(habit) {
  const today = todayString();
  const completions = data.completions;
  if (isDone(habit, today)) {
    // Un-tick. For one-off quests this clears every tick, wherever it was.
    if (habit.repeat) {
      completions[today] = completions[today].filter((id) => id !== habit.id);
      if (completions[today].length === 0) delete completions[today];
    } else {
      removeFromLog(habit.id);
    }
  } else {
    // Tick: add the id to today's list
    completions[today] = completions[today] || [];
    completions[today].push(habit.id);
  }
  saveCompletions();
  refresh();
}

// Remove a quest's id from every day in the log
function removeFromLog(habitId) {
  const completions = data.completions;
  for (const day of Object.keys(completions)) {
    completions[day] = completions[day].filter((id) => id !== habitId);
    if (completions[day].length === 0) delete completions[day]; // tidy up empty days
  }
}

// Add a new quest (editingId = null), or overwrite the one being edited
export function saveQuest(editingId, fields) {
  if (editingId === null) {
    data.habits.push({ id: makeId(), ...fields });
  } else {
    const habit = data.habits.find((h) => h.id === editingId);
    Object.assign(habit, fields);
  }
  saveHabits();
  refresh(); // today's goal changes right away
}

export function deleteHabit(habitId) {
  data.habits = data.habits.filter((habit) => habit.id !== habitId);
  removeFromLog(habitId); // forget its ticks too
  saveHabits();
  saveCompletions();
  refresh();
}

// Quests screen filters (a display setting, not part of backups)
export function setFilter(key, value) {
  data.filters[key] = value;
  saveFilters();
  notify();
}


// ===== Notes =====

export function addNote(kind, fields) {
  // New note: free text, or an empty checklist to fill on its card
  const kindFields = kind === 'checklist'
    ? { kind: 'checklist', text: '', items: [] }
    : { kind: 'text', items: [] };
  data.notes.push({ id: makeId(), ...kindFields, ...fields });
  saveNotes();
  notify();
}

export function updateNote(noteId, fields) {
  Object.assign(data.notes.find((n) => n.id === noteId), fields);
  saveNotes();
  notify();
}

export function deleteNote(noteId) {
  data.notes = data.notes.filter((n) => n.id !== noteId);
  saveNotes();
  notify();
}

export function toggleChecklistItem(note, itemId) {
  const entry = note.items.find((i) => i.id === itemId);
  entry.done = !entry.done;
  saveNotes();
  notify();
}

export function removeChecklistItem(note, itemId) {
  note.items = note.items.filter((i) => i.id !== itemId);
  saveNotes();
  notify();
}

export function addChecklistItem(note, text) {
  note.items = note.items || [];
  note.items.push({ id: makeId(), text, done: false });
  saveNotes();
  notify();
}


// ===== Reminder settings =====

export function updateSettings(changes) {
  Object.assign(data.settings, changes);
  saveSettings();
  notify();
  rescheduleReminders();
}


// ===== "Since your last visit" =====
// When the app is opened on a new day, it remembers which days it hasn't
// seen yet (from the last visit up to yesterday). The card lists the missed
// ones among them, until it's dismissed with ✕.

// Run at start-up and whenever the date changes
export function updateVisit() {
  const today = todayString();
  const lastVisit = load('lastVisit', null);
  if (lastVisit && lastVisit < today) {
    save('visitReport', { day: today, from: lastVisit });
  }
  save('lastVisit', today);
}

// The missed days to list on the card (most recent first), or [] for no card
export function visitMissedDays() {
  const today = todayString();
  const report = load('visitReport', null);
  return report && report.day === today ? missedDaysSince(report.from, today) : [];
}

// ✕: forget today's report, so the card stays away until the next new day
export function dismissVisit() {
  remove('visitReport');
  notify();
}


// ===== Backup: replace, merge, reset =====

// Save everything, forget the last shown level (so no "Level-up!" pops up
// just because the data changed), and redraw
function finishImport() {
  saveHabits();
  saveCompletions();
  saveCompletedDays();
  saveNotes();
  saveRewards();
  forgetShownLevel();
  refresh();
}

// Replace: throw away this phone's data and use the backup's
export function replaceWithBackup(backup) {
  data.habits = backup.habits;
  data.completions = backup.completions;
  data.completedDays = backup.completedDays;
  data.notes = backup.notes || [];
  data.rewards = normalizeRewards(backup.rewards);
  finishImport();
  return 'Backup loaded (replaced).';
}

// Merge: combine the backup with this phone's data
export function mergeBackup(backup) {
  // Quests: add the ones this phone doesn't have yet. If a quest is in both,
  // keep this phone's version (it's probably the newer one).
  const knownIds = new Set(data.habits.map((habit) => habit.id));
  const newQuests = backup.habits.filter((habit) => !knownIds.has(habit.id));
  data.habits = data.habits.concat(newQuests);

  // Ticks: a quest counts as ticked on a day if it was ticked in either copy
  for (const [day, ids] of Object.entries(backup.completions)) {
    const merged = new Set([...(data.completions[day] || []), ...ids]);
    data.completions[day] = [...merged];
  }

  // Completed days: a day counts as completed if it was in either copy
  for (const [day, done] of Object.entries(backup.completedDays)) {
    if (done) data.completedDays[day] = true;
  }

  // Notes: like quests, add the missing ones; if in both, keep this phone's
  const knownNoteIds = new Set(data.notes.map((note) => note.id));
  data.notes = data.notes.concat((backup.notes || []).filter((note) => !knownNoteIds.has(note.id)));

  // Rewards: lists and inventory like notes (add the missing ones);
  // the goal: keep this phone's, or take the backup's if there's none here
  const backupRewards = normalizeRewards(backup.rewards);
  const addMissing = (mine, theirs) => {
    const knownRewardIds = new Set(mine.map((r) => r.id));
    return mine.concat(theirs.filter((r) => !knownRewardIds.has(r.id)));
  };
  const rewards = data.rewards;
  rewards.dailyList = addMissing(rewards.dailyList, backupRewards.dailyList);
  rewards.weeklyList = addMissing(rewards.weeklyList, backupRewards.weeklyList);
  rewards.inventory = addMissing(rewards.inventory, backupRewards.inventory);
  rewards.goal = rewards.goal || backupRewards.goal;

  finishImport();
  return `Backup merged (${newQuests.length} new quest${newQuests.length === 1 ? '' : 's'}).`;
}

// Wipe all quests, ticks, notes, rewards, level and ascension
export function resetEverything() {
  for (const name of ['habits', 'completions', 'completedDays', 'notes', 'visitReport', 'rewards']) {
    remove(name);
  }
  data.habits = [];
  data.completions = {};
  data.completedDays = {};
  data.notes = [];
  data.rewards = emptyRewards();
  ui.rewardQueue = [];
  ui.popup = null;
  forgetShownLevel();
  refresh();
}
