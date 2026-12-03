// Database functions for templates (reusable training plans, e.g. "Push day").
import { createDay, getDay } from './days';
import { copyEntries } from './plans';

// All templates, with how many exercises each has
export function listTemplates(db) {
  return db.getAllAsync(
    `SELECT t.*, (SELECT COUNT(*) FROM template_exercises WHERE template_id = t.id) AS exercise_count
       FROM templates t
      ORDER BY t.name COLLATE NOCASE`
  );
}

export function getTemplate(db, id) {
  return db.getFirstAsync('SELECT * FROM templates WHERE id = ?', id);
}

export async function createTemplate(db, name) {
  const result = await db.runAsync('INSERT INTO templates (name) VALUES (?)', name);
  return result.lastInsertRowId;
}

export function renameTemplate(db, id, name) {
  return db.runAsync('UPDATE templates SET name = ? WHERE id = ?', [name, id]);
}

// Deletes a template (its exercises and sets go with it). Days made from it are kept.
export function deleteTemplate(db, id) {
  return db.runAsync('DELETE FROM templates WHERE id = ?', id);
}

// Makes a new template from a training day. Returns the template's id.
export async function saveDayAsTemplate(db, dayId) {
  const day = await getDay(db, dayId);
  const templateId = await createTemplate(db, day.name || 'New template');
  await copyEntries(db, 'day', dayId, 'template', templateId);
  return templateId;
}

// Creates a new training day on a date from a template. Returns the day's id.
export async function applyTemplate(db, templateId, date) {
  const template = await getTemplate(db, templateId);
  const dayId = await createDay(db, date, template.name);
  await copyEntries(db, 'template', templateId, 'day', dayId);
  return dayId;
}
