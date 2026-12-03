// Database functions for the exercise library.
// Screens call these instead of writing SQL themselves.

export function getExercise(db, id) {
  return db.getFirstAsync('SELECT * FROM exercises WHERE id = ?', id);
}

export function getVisibleExercises(db) {
  return db.getAllAsync('SELECT * FROM exercises WHERE is_hidden = 0 ORDER BY name COLLATE NOCASE');
}

// Creates one of my own exercises and returns its new id.
export async function createExercise(db, { name, kind, category }) {
  const result = await db.runAsync(
    'INSERT INTO exercises (name, kind, category, is_custom) VALUES (?, ?, ?, 1)',
    name.trim(),
    kind,
    category
  );
  return result.lastInsertRowId;
}

export function updateExercise(db, id, { name, kind, category }) {
  return db.runAsync(
    'UPDATE exercises SET name = ?, kind = ?, category = ? WHERE id = ?',
    name.trim(),
    kind,
    category,
    id
  );
}

export function setExerciseHidden(db, id, hidden) {
  return db.runAsync('UPDATE exercises SET is_hidden = ? WHERE id = ?', hidden ? 1 : 0, id);
}

// How many training days and templates use this exercise.
// An exercise in use can't be deleted (that would break those days),
// and its kind can't be changed (the recorded sets would no longer make sense).
export async function exerciseUsageCount(db, id) {
  try {
    const row = await db.getFirstAsync(
      `SELECT
         (SELECT COUNT(*) FROM day_exercises WHERE exercise_id = ?) +
         (SELECT COUNT(*) FROM template_exercises WHERE exercise_id = ?) AS n`,
      id,
      id
    );
    return row.n;
  } catch {
    return 0; // the training day / template tables don't exist yet (before Version 3)
  }
}

export function deleteExercise(db, id) {
  return db.runAsync('DELETE FROM exercises WHERE id = ? AND is_custom = 1', id);
}
