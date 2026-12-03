// Database queries for the Stats tab.
// Only sets that are ticked as done count, using their actual values.
import { addDays, fromKey, startOfWeek, toKey } from '../utils/dates';

// Weight of one set for volume: the weight lifted, plus my body weight for
// bodyweight exercises (saved on the set when it was ticked).
const SET_WEIGHT = `(COALESCE(s.actual_weight, 0) +
  CASE WHEN e.kind = 'bodyweight' THEN COALESCE(s.body_weight, 0) ELSE 0 END)`;

// Volume of one set = reps × weight (only for weights and bodyweight exercises)
const SET_VOLUME = `CASE WHEN e.kind IN ('weights', 'bodyweight')
  THEN COALESCE(s.actual_reps, 0) * ${SET_WEIGHT} ELSE 0 END`;

// How many weeks of history there are: from the week of the first finished
// session up to this week (0 if nothing is finished yet).
export async function weeksOfHistory(db) {
  const row = await db.getFirstAsync("SELECT MIN(date) AS first FROM training_days WHERE status = 'done'");
  if (!row?.first) return 0;
  const days = Math.round((startOfWeek(new Date()) - startOfWeek(fromKey(row.first))) / 86400000);
  return Math.max(1, Math.floor(days / 7) + 1);
}

// Volume, training time and sessions per week, for the last `weeks` weeks,
// but never further back than the first finished session (so charts don't
// start with a row of empty weeks). Counts training days marked 'done'.
// Returns one row per week, oldest first:
// [{ start: Date (Monday), volume, minutes, sessions }, ...]
export async function weeklyStats(db, maxWeeks) {
  const weeks = Math.min(maxWeeks, await weeksOfHistory(db));
  if (weeks === 0) return [];
  const firstMonday = addDays(startOfWeek(new Date()), -7 * (weeks - 1));
  const rows = await db.getAllAsync(
    `SELECT d.id, d.date, d.duration_min,
            COALESCE((SELECT SUM(${SET_VOLUME})
                        FROM day_exercises de
                        JOIN exercises e ON e.id = de.exercise_id
                        JOIN sets s ON s.entry_id = de.id
                       WHERE de.day_id = d.id AND s.done = 1), 0) AS volume
       FROM training_days d
      WHERE d.status = 'done' AND d.date >= ?`,
    toKey(firstMonday)
  );

  // One empty bucket per week, then add each day to its week
  const result = Array.from({ length: weeks }, (_, i) => ({
    start: addDays(firstMonday, 7 * i),
    volume: 0,
    minutes: 0,
    sessions: 0,
  }));
  for (const row of rows) {
    const days = Math.round((fromKey(row.date) - firstMonday) / 86400000);
    const week = result[Math.floor(days / 7)];
    if (!week) continue; // a day planned in the future but already marked done
    week.volume += row.volume;
    week.minutes += row.duration_min || 0;
    week.sessions += 1;
  }
  return result;
}

// Body weight history: the last 30 recorded values, oldest first
export async function bodyWeightHistory(db) {
  const rows = await db.getAllAsync('SELECT date, kg FROM body_weights ORDER BY date DESC LIMIT 30');
  return rows.reverse();
}

// Exercises that have at least one done set, for the "per exercise" picker
export function exercisesWithHistory(db) {
  return db.getAllAsync(
    `SELECT DISTINCT e.id, e.name, e.kind
       FROM sets s
       JOIN day_exercises de ON de.id = s.entry_id
       JOIN exercises e ON e.id = de.exercise_id
      WHERE s.done = 1
      ORDER BY e.name COLLATE NOCASE`
  );
}

// One row per training day where this exercise had done sets, oldest first
// (the last 30 sessions): volume, heaviest set, total time and distance.
export async function exerciseHistory(db, exerciseId) {
  const rows = await db.getAllAsync(
    `SELECT d.id, d.date,
            SUM(${SET_VOLUME})                 AS volume,
            MAX(${SET_WEIGHT})                 AS max_weight,
            SUM(COALESCE(s.actual_reps, 0))     AS reps,
            SUM(COALESCE(s.actual_duration, 0)) AS duration,
            SUM(COALESCE(s.actual_distance, 0)) AS distance
       FROM sets s
       JOIN day_exercises de ON de.id = s.entry_id
       JOIN exercises e ON e.id = de.exercise_id
       JOIN training_days d ON d.id = de.day_id
      WHERE s.done = 1 AND de.exercise_id = ?
      GROUP BY d.id
      ORDER BY d.date DESC, d.id DESC
      LIMIT 30`,
    exerciseId
  );
  return rows.reverse(); // oldest first, for the charts
}
