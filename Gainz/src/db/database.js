// Database setup: creates the tables and keeps them up to date ("migrations").
//
// SQLite stores a version number inside the database file (PRAGMA user_version).
// A brand-new database has version 0. Each time a future version of the app
// needs new tables or columns, we add a step below and raise DATABASE_VERSION.
// When the app opens, it runs only the steps the phone's database hasn't had yet,
// so existing data is never lost.
import { PREMADE_EXERCISES } from '../data/exercises';

export const DATABASE_NAME = 'gainz.db';
const DATABASE_VERSION = 1;

// Called once when the app opens, before any screen is shown (see app/_layout.js).
export async function initDb(db) {
  // Lets the database delete a day's exercises and sets together with the day.
  // (SQLite needs this switched on each time the database is opened.)
  await db.execAsync('PRAGMA foreign_keys = ON');
  await migrateDb(db);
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

  // Future steps go here, e.g. "if (version === 1) { …create training day tables…; version = 2; }"

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
