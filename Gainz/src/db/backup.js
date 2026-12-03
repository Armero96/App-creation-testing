// Backup: save all data to a JSON file (and share it: Drive, email, Files…),
// and load it back from such a file, replacing what's in the app.
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { todayKey } from '../utils/dates';
import { DATABASE_VERSION } from './database';

// Every table and its columns. Only these columns are read from a backup file,
// so a damaged or strange file can't put anything unexpected in the database.
const TABLES = {
  exercises: ['id', 'name', 'kind', 'category', 'is_custom', 'is_hidden'],
  settings: ['key', 'value'],
  training_days: ['id', 'date', 'name', 'notes', 'status', 'started_at', 'finished_at', 'duration_min'],
  day_exercises: ['id', 'day_id', 'exercise_id', 'position', 'rest_seconds'],
  sets: [
    'id', 'entry_id', 'position',
    'planned_reps', 'planned_weight', 'planned_duration', 'planned_distance',
    'actual_reps', 'actual_weight', 'actual_duration', 'actual_distance',
    'body_weight', 'done',
  ],
  templates: ['id', 'name'],
  template_exercises: ['id', 'template_id', 'exercise_id', 'position', 'rest_seconds'],
  template_sets: ['id', 'entry_id', 'position', 'planned_reps', 'planned_weight', 'planned_duration', 'planned_distance'],
  body_weights: ['date', 'kg'],
};

// Order matters because of the links between tables:
// insert "parents" before "children", delete children before parents.
const INSERT_ORDER = Object.keys(TABLES);
const DELETE_ORDER = [...INSERT_ORDER].reverse();

// Writes all data to a file and opens Android's share menu to save it somewhere
export async function exportBackup(db) {
  const data = { app: 'gainz', version: DATABASE_VERSION, exportedAt: new Date().toISOString(), tables: {} };
  for (const table of INSERT_ORDER) {
    data.tables[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }

  const file = new File(Paths.cache, `gainz-backup-${todayKey()}.json`);
  if (file.exists) file.delete(); // replace an earlier backup from today
  file.create();
  await file.write(JSON.stringify(data));

  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save Gainz backup' });
}

// Lets me choose a backup file and checks it. Returns the data, or null if cancelled.
// Throws an error with a readable message if the file isn't a Gainz backup.
export async function pickBackup() {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;

  let data;
  try {
    data = JSON.parse(await new File(result.assets[0].uri).text());
  } catch {
    throw new Error('This file can’t be read as a Gainz backup.');
  }
  if (data?.app !== 'gainz' || !data.tables) throw new Error('This file isn’t a Gainz backup.');
  if (data.version > DATABASE_VERSION) {
    throw new Error('This backup comes from a newer version of Gainz. Update the app first.');
  }
  return data;
}

// Replaces ALL data in the app with the backup's data (all or nothing).
export async function restoreBackup(db, data) {
  await db.withTransactionAsync(async () => {
    for (const table of DELETE_ORDER) {
      await db.runAsync(`DELETE FROM ${table}`);
    }
    for (const table of INSERT_ORDER) {
      const columns = TABLES[table];
      const placeholders = columns.map(() => '?').join(', ');
      for (const row of data.tables[table] ?? []) {
        await db.runAsync(
          `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`,
          columns.map((c) => row[c] ?? null)
        );
      }
    }
  });
}
