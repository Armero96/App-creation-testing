// Database setup: creates the tables and keeps them up to date ("migrations").
//
// SQLite stores a version number inside the database file (PRAGMA user_version).
// A brand-new database has version 0. Each time a new version of the app
// needs new tables or columns, we add a step below and raise DATABASE_VERSION.
// When the app opens, it runs only the steps the phone's database hasn't had yet,
// so existing data is never lost.
import { PREMADE_EXERCISES } from '../data/exercises';
import { todayKey } from '../utils/dates';
import { applyTheme, getSettings } from './settings';

export const DATABASE_NAME = 'gainz.db';
export const DATABASE_VERSION = 4;

// Called once when the app opens, before any screen is shown (see app/_layout.js).
export async function initDb(db) {
  // Lets the database delete a day's exercises and sets together with the day.
  // (SQLite needs this switched on each time the database is opened.)
  await db.execAsync('PRAGMA foreign_keys = ON');
  await migrateDb(db);

  // Use the light/dark choice saved in Settings
  const settings = await getSettings(db);
  applyTheme(settings.theme);
}

async function migrateDb(db) {
  const row = await db.getFirstAsync('PRAGMA user_version');
  let version = row.user_version;

  if (version >= DATABASE_VERSION) return; // already up to date

  // Step 1 (Version 1b): the exercise library, filled with the pre-made exercises.
  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE exercises (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        name      TEXT NOT NULL,
        kind      TEXT NOT NULL,              -- 'weights', 'bodyweight', 'cardio' or 'duration'
        category  TEXT NOT NULL,              -- e.g. 'Chest', 'Sports'
        is_custom INTEGER NOT NULL DEFAULT 0, -- 1 = made by me, 0 = pre-made
        is_hidden INTEGER NOT NULL DEFAULT 0  -- 1 = hidden from the list
      );
    `);

    // A transaction makes all 42 inserts happen together: either all or none.
    await db.withTransactionAsync(async () => {
      for (const ex of PREMADE_EXERCISES) {
        // The ? marks are filled in safely with the values that follow.
        await db.runAsync(
          'INSERT INTO exercises (name, kind, category) VALUES (?, ?, ?)',
          ex.name,
          ex.kind,
          ex.category
        );
      }
    });
    version = 1;
  }

  // Step 2 (Version 2): training days, their exercises and sets, and settings.
  if (version === 1) {
    await db.execAsync(`
      CREATE TABLE training_days (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        date         TEXT NOT NULL,                   -- 'YYYY-MM-DD'
        name         TEXT NOT NULL DEFAULT '',
        notes        TEXT NOT NULL DEFAULT '',
        status       TEXT NOT NULL DEFAULT 'planned', -- 'planned', 'in_progress' or 'done'
        started_at   INTEGER,                         -- milliseconds since 1970
        finished_at  INTEGER,
        duration_min INTEGER                          -- training time in minutes
      );
      CREATE INDEX idx_training_days_date ON training_days(date);

      -- One row per exercise in a training day
      CREATE TABLE day_exercises (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        day_id       INTEGER NOT NULL REFERENCES training_days(id) ON DELETE CASCADE,
        exercise_id  INTEGER NOT NULL REFERENCES exercises(id),
        position     INTEGER NOT NULL,                -- order in the day (0, 1, 2…)
        rest_seconds INTEGER                          -- empty = use the default from Settings
      );

      -- One row per set. Durations are in seconds, weights in kg, distances in km.
      CREATE TABLE sets (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        entry_id         INTEGER NOT NULL REFERENCES day_exercises(id) ON DELETE CASCADE,
        position         INTEGER NOT NULL,
        planned_reps     REAL,
        planned_weight   REAL,
        planned_duration REAL,
        planned_distance REAL,
        actual_reps      REAL,
        actual_weight    REAL,
        actual_duration  REAL,
        actual_distance  REAL,
        body_weight      REAL,                        -- my body weight when the set was ticked
        done             INTEGER NOT NULL DEFAULT 0
      );

      -- Settings, stored as key → value (value saved as JSON text)
      CREATE TABLE settings (
        key   TEXT PRIMARY KEY,
        value TEXT
      );
    `);
    version = 2;
  }

  // Step 3 (Version 3): templates. Same shape as training days, without dates
  // or actual values.
  if (version === 2) {
    await db.execAsync(`
      CREATE TABLE templates (
        id   INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL
      );

      CREATE TABLE template_exercises (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id  INTEGER NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
        exercise_id  INTEGER NOT NULL REFERENCES exercises(id),
        position     INTEGER NOT NULL,
        rest_seconds INTEGER
      );

      CREATE TABLE template_sets (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        entry_id         INTEGER NOT NULL REFERENCES template_exercises(id) ON DELETE CASCADE,
        position         INTEGER NOT NULL,
        planned_reps     REAL,
        planned_weight   REAL,
        planned_duration REAL,
        planned_distance REAL
      );
    `);
    version = 3;
  }

  // Step 4: body weight history (one value per date), for the stats.
  // Starts with the body weight already set in Settings, if any.
  if (version === 3) {
    await db.execAsync(`
      CREATE TABLE body_weights (
        date TEXT PRIMARY KEY, -- 'YYYY-MM-DD'
        kg   REAL NOT NULL
      );
    `);
    await db.runAsync(
      `INSERT INTO body_weights (date, kg)
       SELECT ?, CAST(value AS REAL) FROM settings WHERE key = 'body_weight' AND value <> 'null'`,
      todayKey()
    );
    version = 4;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
