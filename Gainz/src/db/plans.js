// Database functions for "plans": the list of exercises and sets inside a
// training day or a template. Days and templates work the same way, just with
// different tables, so the same functions serve both. "type" is 'day' or 'template'.
import { DEFAULT_SET_COUNT } from '../data/exercises';

const TABLES = {
  day: { entries: 'day_exercises', sets: 'sets', parent: 'day_id' },
  template: { entries: 'template_exercises', sets: 'template_sets', parent: 'template_id' },
};

const PLANNED_COLUMNS = ['planned_reps', 'planned_weight', 'planned_duration', 'planned_distance'];
const DAY_SET_COLUMNS = [
  ...PLANNED_COLUMNS,
  'actual_reps',
  'actual_weight',
  'actual_duration',
  'actual_distance',
  'body_weight',
  'done',
];

// Next free position at the end of a list
async function nextPosition(db, table, column, id) {
  const row = await db.getFirstAsync(
    `SELECT COALESCE(MAX(position), -1) + 1 AS p FROM ${table} WHERE ${column} = ?`,
    id
  );
  return row.p;
}

// All exercises of a day/template, in order, each with its sets:
// [{ id, exercise_id, name, kind, rest_seconds, sets: [...] }, ...]
export async function loadEntries(db, type, parentId) {
  const t = TABLES[type];
  const entries = await db.getAllAsync(
    `SELECT en.*, ex.name, ex.kind, ex.category
       FROM ${t.entries} en JOIN exercises ex ON ex.id = en.exercise_id
      WHERE en.${t.parent} = ?
      ORDER BY en.position`,
    parentId
  );
  const sets = await db.getAllAsync(
    `SELECT s.* FROM ${t.sets} s JOIN ${t.entries} en ON en.id = s.entry_id
      WHERE en.${t.parent} = ?
      ORDER BY s.position`,
    parentId
  );
  return entries.map((en) => ({ ...en, sets: sets.filter((s) => s.entry_id === en.id) }));
}

// Adds an exercise at the end, with a few empty sets. Returns the new entry id.
export async function addEntry(db, type, parentId, exerciseId) {
  const t = TABLES[type];
  const exercise = await db.getFirstAsync('SELECT kind FROM exercises WHERE id = ?', exerciseId);
  const position = await nextPosition(db, t.entries, t.parent, parentId);
  const result = await db.runAsync(
    `INSERT INTO ${t.entries} (${t.parent}, exercise_id, position) VALUES (?, ?, ?)`,
    [parentId, exerciseId, position]
  );
  const entryId = result.lastInsertRowId;
  for (let i = 0; i < DEFAULT_SET_COUNT[exercise.kind]; i++) {
    await db.runAsync(`INSERT INTO ${t.sets} (entry_id, position) VALUES (?, ?)`, [entryId, i]);
  }
  return entryId;
}

// Removes an exercise (its sets are deleted with it: "ON DELETE CASCADE")
export function removeEntry(db, type, entryId) {
  return db.runAsync(`DELETE FROM ${TABLES[type].entries} WHERE id = ?`, entryId);
}

// Moves an exercise up (direction -1) or down (+1) in the list
export async function moveEntry(db, type, parentId, entryId, direction) {
  const t = TABLES[type];
  const list = await db.getAllAsync(
    `SELECT id FROM ${t.entries} WHERE ${t.parent} = ? ORDER BY position`,
    parentId
  );
  const i = list.findIndex((e) => e.id === entryId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]]; // swap the two
  for (let k = 0; k < list.length; k++) {
    await db.runAsync(`UPDATE ${t.entries} SET position = ? WHERE id = ?`, [k, list[k].id]);
  }
}

export function setEntryRest(db, type, entryId, seconds) {
  return db.runAsync(`UPDATE ${TABLES[type].entries} SET rest_seconds = ? WHERE id = ?`, [seconds, entryId]);
}

// Adds a set at the end, copying the planned values of the last set
export async function addSet(db, type, entryId) {
  const t = TABLES[type];
  const last = await db.getFirstAsync(
    `SELECT * FROM ${t.sets} WHERE entry_id = ? ORDER BY position DESC LIMIT 1`,
    entryId
  );
  await db.runAsync(
    `INSERT INTO ${t.sets} (entry_id, position, ${PLANNED_COLUMNS.join(', ')}) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      entryId,
      last ? last.position + 1 : 0,
      last?.planned_reps ?? null,
      last?.planned_weight ?? null,
      last?.planned_duration ?? null,
      last?.planned_distance ?? null,
    ]
  );
}

export function removeSet(db, type, setId) {
  return db.runAsync(`DELETE FROM ${TABLES[type].sets} WHERE id = ?`, setId);
}

// Saves changed values of one set, e.g. updateSet(db, 'day', 12, { planned_reps: 10 })
export function updateSet(db, type, setId, changes) {
  const allowed = type === 'day' ? DAY_SET_COLUMNS : PLANNED_COLUMNS;
  const columns = Object.keys(changes).filter((c) => allowed.includes(c));
  if (columns.length === 0) return Promise.resolve();
  return db.runAsync(
    `UPDATE ${TABLES[type].sets} SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    [...columns.map((c) => changes[c]), setId]
  );
}

// What changes when a set is ticked (done) or unticked.
// Ticking fills in the actual values from the plan if they're still empty,
// and records my body weight at that moment (for bodyweight volume).
export function doneChanges(set, done, bodyWeight) {
  if (!done) return { done: 0 };
  return {
    done: 1,
    actual_reps: set.actual_reps ?? set.planned_reps,
    actual_weight: set.actual_weight ?? set.planned_weight,
    actual_duration: set.actual_duration ?? set.planned_duration,
    actual_distance: set.actual_distance ?? set.planned_distance,
    body_weight: bodyWeight ?? null,
  };
}

// Copies all exercises and planned sets from one day/template to another
// (added after any exercises already there). Actual values aren't copied,
// but if a set had no plan, what was actually done becomes the new plan.
export async function copyEntries(db, fromType, fromId, toType, toId) {
  const to = TABLES[toType];
  const entries = await loadEntries(db, fromType, fromId);
  let position = await nextPosition(db, to.entries, to.parent, toId);

  for (const entry of entries) {
    const result = await db.runAsync(
      `INSERT INTO ${to.entries} (${to.parent}, exercise_id, position, rest_seconds) VALUES (?, ?, ?, ?)`,
      [toId, entry.exercise_id, position++, entry.rest_seconds]
    );
    for (const s of entry.sets) {
      await db.runAsync(
        `INSERT INTO ${to.sets} (entry_id, position, ${PLANNED_COLUMNS.join(', ')}) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          result.lastInsertRowId,
          s.position,
          s.planned_reps ?? s.actual_reps ?? null,
          s.planned_weight ?? s.actual_weight ?? null,
          s.planned_duration ?? s.actual_duration ?? null,
          s.planned_distance ?? s.actual_distance ?? null,
        ]
      );
    }
  }
}
