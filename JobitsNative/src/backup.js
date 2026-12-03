// ===== Backup files: export and pick =====
// A backup is a small JSON text file with everything the game needs:
// quests, ticks and completed days (level and ascension come from those),
// notes and rewards. It's exactly the same format as the web version's
// backups, so a file exported from the web version can be imported here.
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { data } from './data';
import { todayString } from './logic/dates';

const BACKUP_VERSION = 1; // same as the web version; bump if the layout ever changes

// Writes all data to a file and opens Android's share menu,
// to save it to Google Drive, send it by email, etc.
export async function exportBackup() {
  const backup = {
    app: 'jobits',             // so Import can recognise its own files
    version: BACKUP_VERSION,
    exported: new Date().toISOString(),
    habits: data.habits,
    completions: data.completions,
    completedDays: data.completedDays,
    notes: data.notes,
    rewards: data.rewards,
  };
  const fileName = `jobits-backup-${todayString()}.json`;
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete(); // replace an earlier backup from today
  file.create();
  file.write(JSON.stringify(backup, null, 2)); // indented, readable by humans

  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save Jobits backup' });
  return fileName;
}

// Lets me choose a backup file and checks it.
// Returns the backup, or null if the picker was closed without choosing.
// Throws an error with a readable message if the file can't be read or
// isn't a Jobits backup.
export async function pickBackup() {
  // The file system's own picker: the file it hands back comes with
  // permission to read it (a copy made by a separate picker may not)
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;

  // Step 1: read the file's text. Kept apart from step 2, so a file that
  // can't be read isn't wrongly reported as "not a backup".
  let text;
  try {
    text = await picked.result.text();
  } catch (error) {
    throw new Error(`Couldn't read that file (${error.message}).`);
  }

  // Step 2: is it a Jobits backup?
  let backup;
  try {
    // Remove an invisible "byte order mark" some apps put at the start of text files
    backup = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    throw new Error("That file isn't a Jobits backup (it isn't JSON).");
  }
  const problem = backupProblem(backup);
  if (problem) throw new Error(`That file isn't a Jobits backup (${problem}).`);
  return backup;
}

// e.g. "This backup has 12 quests, 40 days of ticks and 3 notes."
export function backupSummary(backup) {
  const questCount = backup.habits.length;
  const dayCount = Object.keys(backup.completions).length;
  const noteCount = (backup.notes || []).length;
  const s = (n) => (n === 1 ? '' : 's');
  return `This backup has ${questCount} quest${s(questCount)}, ` +
    `${dayCount} day${s(dayCount)} of ticks and ${noteCount} note${s(noteCount)}.`;
}

// Check the file really is a Jobits backup with the expected pieces,
// so a wrong or damaged file can't break the app's data.
// Returns null if all is well, otherwise a short description of the problem.
function backupProblem(backup) {
  const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  if (!isObject(backup) || backup.app !== 'jobits') return 'not made by Jobits';
  if (!Array.isArray(backup.habits)) return 'no quest list';
  if (!isObject(backup.completions) || !isObject(backup.completedDays)) return 'no ticks';

  // Every quest needs at least an id, a name, an exp value and a date
  const questsOk = backup.habits.every((habit) =>
    isObject(habit) &&
    typeof habit.id === 'string' &&
    typeof habit.name === 'string' &&
    typeof habit.exp === 'number' &&
    // a date, except side quests, which may have no deadline (null)
    (typeof habit.date === 'string' || (habit.standing === true && habit.date === null))
  );
  // Every day of ticks must be a list of quest ids
  const ticksOk = Object.values(backup.completions).every(
    (ids) => Array.isArray(ids) && ids.every((id) => typeof id === 'string')
  );
  // Notes are optional (older backups have none); if there, each needs an id and title
  const notesOk = backup.notes === undefined || (
    Array.isArray(backup.notes) &&
    backup.notes.every((note) =>
      isObject(note) && typeof note.id === 'string' && typeof note.title === 'string'
    )
  );
  // Rewards are optional too; if there, each list must really be a list
  const rewardsOk = backup.rewards === undefined || (
    isObject(backup.rewards) &&
    ['dailyList', 'weeklyList', 'inventory'].every(
      (key) => backup.rewards[key] === undefined || Array.isArray(backup.rewards[key])
    )
  );
  if (!questsOk) return 'a quest is damaged';
  if (!ticksOk) return 'the ticks are damaged';
  if (!notesOk) return 'a note is damaged';
  if (!rewardsOk) return 'the rewards are damaged';
  return null;
}
