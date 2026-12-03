// Exercise screen: opens on top of the tabs.
// - No id → create a new exercise.
// - My own exercise → edit, hide or delete it.
// - Pre-made exercise → only hide/show it.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import ExerciseForm from '../src/components/ExerciseForm';
import { Button, Card, Tag } from '../src/components/ui';
import { KINDS } from '../src/data/exercises';
import {
  createExercise,
  deleteExercise,
  exerciseUsageCount,
  getExercise,
  setExerciseHidden,
  updateExercise,
} from '../src/db/exercises';
import { useTheme } from '../src/theme';

export default function ExerciseEditScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams(); // read the id from the screen's address
  const [exercise, setExercise] = useState(null);
  const [usage, setUsage] = useState(0);

  useEffect(() => {
    if (!id) return;
    getExercise(db, Number(id)).then(setExercise);
    exerciseUsageCount(db, Number(id)).then(setUsage);
  }, [db, id]);

  async function handleSave(values) {
    if (id) await updateExercise(db, Number(id), values);
    else await createExercise(db, values);
    router.back();
  }

  async function toggleHidden() {
    await setExerciseHidden(db, exercise.id, !exercise.is_hidden);
    router.back();
  }

  function handleDelete() {
    if (usage > 0) {
      Alert.alert(
        'Can’t delete',
        `This exercise is used in ${usage} training day(s) or template(s). You can hide it instead.`
      );
      return;
    }
    Alert.alert('Delete exercise?', `“${exercise.name}” will be deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteExercise(db, exercise.id);
          router.back();
        },
      },
    ]);
  }

  // While an existing exercise is still loading, show nothing
  if (id && !exercise) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  const title = !id ? 'New exercise' : exercise.is_custom ? 'Edit exercise' : exercise.name;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Sets the title in the header bar of this screen */}
      <Stack.Screen options={{ title }} />

      {!id || exercise.is_custom ? (
        <ExerciseForm initial={exercise} onSave={handleSave} kindLocked={usage > 0} />
      ) : (
        // Pre-made exercises can't be edited, only hidden
        <Card>
          <View style={styles.details}>
            <Tag label={KINDS[exercise.kind]} />
            <Text style={{ color: colors.textSecondary }}>{exercise.category}</Text>
          </View>
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            This is a pre-made exercise. It can’t be edited or deleted, but you can hide it from the list.
          </Text>
        </Card>
      )}

      {id ? (
        <View style={styles.actions}>
          <Button
            title={exercise.is_hidden ? 'Show in list again' : 'Hide from list'}
            icon={exercise.is_hidden ? 'eye-outline' : 'eye-off-outline'}
            variant="secondary"
            onPress={toggleHidden}
          />
          {exercise.is_custom ? (
            <Button title="Delete exercise" icon="trash-outline" variant="danger" onPress={handleDelete} />
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 24 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  note: { marginTop: 10, fontSize: 14 },
  actions: { gap: 12 },
});
