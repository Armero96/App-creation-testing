// Database functions for training days.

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

// Deletes a day; its exercises and sets go with it ("ON DELETE CASCADE")
export function deleteDay(db, id) {
  return db.runAsync('DELETE FROM training_days WHERE id = ?', id);
}
