// A custom "hook": loads the exercises and sets of a training day or template,
// and gives the screen simple functions to change them. Used by the day editor,
// the template editor and live training, so that logic is written only once.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import {
  addSet,
  loadEntries,
  moveEntry,
  removeEntry,
  removeSet,
  setEntryRest,
  updateSet,
} from '../db/plans';

export function usePlan(type, parentId) {
  const db = useSQLiteContext();
  const [entries, setEntries] = useState([]);

  const reload = useCallback(async () => {
    if (parentId) setEntries(await loadEntries(db, type, parentId));
  }, [db, type, parentId]);

  // Reload every time the screen comes into view (e.g. back from adding an exercise)
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  // Changes a set: updates the screen straight away, then saves to the database.
  // (Used while typing, so it must not reload everything on each key press.)
  function patchSet(setId, changes) {
    setEntries((list) =>
      list.map((en) => ({
        ...en,
        sets: en.sets.map((s) => (s.id === setId ? { ...s, ...changes } : s)),
      }))
    );
    return updateSet(db, type, setId, changes);
  }

  function setRest(entryId, seconds) {
    setEntries((list) => list.map((en) => (en.id === entryId ? { ...en, rest_seconds: seconds } : en)));
    return setEntryRest(db, type, entryId, seconds);
  }

  // Structural changes: save, then reload the whole list
  async function addSetTo(entryId) {
    await addSet(db, type, entryId);
    await reload();
  }
  async function deleteSet(setId) {
    await removeSet(db, type, setId);
    await reload();
  }
  async function move(entryId, direction) {
    await moveEntry(db, type, parentId, entryId, direction);
    await reload();
  }
  async function remove(entryId) {
    await removeEntry(db, type, entryId);
    await reload();
  }

  return { entries, reload, patchSet, setRest, addSet: addSetTo, deleteSet, move, remove };
}
