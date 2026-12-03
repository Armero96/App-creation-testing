// Database functions for training days.
import { copyEntries } from './plans';

export const STATUS_LABELS = { planned: 'Planned', in_progress: 'In progress', done: 'Done' };

const DAY_COLUMNS = ['date', 'name', 'notes', 'status', 'started_at', 'finished_at', 'duration_min'];

// Training days between two dates (included), with how many exercises each has
export function getDaysBetween(db, fromKey, toKey) {
  return db.getAllAsync(
    `SELECT d.*, (SELECT COUNT(*) FROM day_exercises WHERE day_id = d.id) AS exercise_count
       FROM training_days d
      WHERE d.date BETWEEN ? AND ?
      ORDER BY d.date, d.id`,
    [fromKey, toKey]
  );
}

export function getDay(db, id) {
  return db.getFirstAsync('SELECT * FROM training_days WHERE id = ?', id);
}

// Creates an empty training day and returns its id
export async function createDay(db, date, name = '') {
  const result = await db.runAsync('INSERT INTO training_days (date, name) VALUES (?, ?)', [date, name]);
  return result.lastInsertRowId;
}

// Saves changed values, e.g. updateDay(db, 3, { name: 'Leg day' })
export function updateDay(db, id, changes) {
  const columns = Object.keys(changes).filter((c) => DAY_COLUMNS.includes(c));
  if (columns.length === 0) return Promise.resolve();
  return db.runAsync(
    `UPDATE training_days SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    [...columns.map((c) => changes[c]), id]
  );
}

// Live training starts: the day is 'in progress' and the start time is saved
export function startDay(db, id) {
  return updateDay(db, id, { status: 'in_progress', started_at: Date.now() });
}

// Live training ends: the day is 'done', and the training time is calculated
export async function finishDay(db, id) {
  const day = await getDay(db, id);
  const now = Date.now();
  const minutes = day.started_at ? Math.round((now - day.started_at) / 60000) : null;
  return updateDay(db, id, { status: 'done', finished_at: now, duration_min: minutes });
}

// Copies a day (name, notes, exercises and planned sets) to another date.
// The copy starts as 'planned'. Returns the new day's id.
export async function copyDay(db, dayId, newDate) {
  const day = await getDay(db, dayId);
  const newId = await createDay(db, newDate, day.name);
  await updateDay(db, newId, { notes: day.notes });
  await copyEntries(db, 'day', dayId, 'day', newId);
  return newId;
}

// Deletes a day; its exercises and sets go with it ("ON DELETE CASCADE")
export function deleteDay(db, id) {
  return db.runAsync('DELETE FROM training_days WHERE id = ?', id);
}
