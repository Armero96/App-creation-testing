// Pick an exercise to add to a training day or template
// (or create a new one on the spot). Opened with ?type=day|template&parentId=…
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ExerciseFilter, { filterExercises } from '../src/components/ExerciseFilter';
import ExerciseForm from '../src/components/ExerciseForm';
import { Button, Tag } from '../src/components/ui';
import { KINDS } from '../src/data/exercises';
import { createExercise, getVisibleExercises } from '../src/db/exercises';
import { addEntry } from '../src/db/plans';
import { useTheme } from '../src/theme';

export default function PickExerciseScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { type, parentId } = useLocalSearchParams();

  const [exercises, setExercises] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [creating, setCreating] = useState(false);
  const busy = useRef(false); // stops a double tap from adding the exercise twice

  useEffect(() => {
    getVisibleExercises(db).then(setExercises);
  }, [db]);

  async function choose(exerciseId) {
    if (busy.current) return;
    busy.current = true;
    await addEntry(db, type, Number(parentId), exerciseId);
    router.back();
  }

  async function createAndChoose(values) {
    const id = await createExercise(db, values);
    await choose(id);
  }

  if (creating) {
    return (
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
      >
        <Stack.Screen options={{ title: 'New exercise' }} />
        <ExerciseForm onSave={createAndChoose} saveLabel="Create and add" />
        <Button title="Cancel" variant="ghost" onPress={() => setCreating(false)} />
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: 'Add exercise' }} />
      <ExerciseFilter search={search} onSearch={setSearch} category={category} onCategory={setCategory} />
      <FlatList
        contentContainerStyle={styles.list}
        data={filterExercises(exercises, search, category)}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <Button title="Create a new exercise" icon="create-outline" variant="secondary" onPress={() => setCreating(true)} />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => choose(item.id)}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
            <View style={styles.details}>
              <Tag label={KINDS[item.kind]} />
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{item.category}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { padding: 16, gap: 12 },
  list: { padding: 16, gap: 8 },
  row: { borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16 },
  name: { fontSize: 16, fontWeight: '500' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
});
