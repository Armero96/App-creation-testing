// Exercises tab: the exercise library, with search, category filter,
// a "show hidden" switch and a + button to create your own exercise.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import ExerciseFilter, { filterExercises } from '../../src/components/ExerciseFilter';
import { Tag } from '../../src/components/ui';
import { KINDS } from '../../src/data/exercises';
import { useTabSwipe } from '../../src/hooks/useTabSwipe';
import { useTheme } from '../../src/theme';

export default function ExercisesScreen() {
  const db = useSQLiteContext(); // the database opened in app/_layout.js
  const { colors } = useTheme();

  // "State": data the screen remembers. When it changes, the screen redraws.
  const [exercises, setExercises] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [showHidden, setShowHidden] = useState(false);
  const swipe = useTabSwipe(2); // swipe left/right to change tab

  // useFocusEffect runs each time this tab comes into view, so the list is
  // fresh after creating or editing an exercise on another screen.
  useFocusEffect(
    useCallback(() => {
      db.getAllAsync('SELECT * FROM exercises ORDER BY name COLLATE NOCASE').then(setExercises);
    }, [db])
  );

  const available = exercises.filter((ex) => showHidden || !ex.is_hidden);
  const visible = filterExercises(available, search, category);

  // How to draw one row of the list
  function renderItem({ item }) {
    return (
      <Pressable
        onPress={() => router.push({ pathname: '/exercise-edit', params: { id: item.id } })}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: colors.surface, borderColor: colors.border },
          item.is_hidden && { opacity: 0.5 },
          pressed && { opacity: 0.7 },
        ]}
      >
        <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
        <View style={styles.details}>
          <Tag label={KINDS[item.kind]} />
          <Text style={[styles.category, { color: colors.textSecondary }]}>{item.category}</Text>
          {item.is_custom ? <Tag label="Mine" tone="grey" /> : null}
          {item.is_hidden ? <Tag label="Hidden" tone="grey" /> : null}
        </View>
      </Pressable>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]} {...swipe}>
      <ExerciseFilter search={search} onSearch={setSearch} category={category} onCategory={setCategory} />

      <View style={styles.toolbar}>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          {visible.length} of {available.length} exercises
        </Text>
        <View style={styles.switchRow}>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Show hidden</Text>
          <Switch
            value={showHidden}
            onValueChange={setShowHidden}
            trackColor={{ true: colors.skyBlue, false: colors.border }}
            thumbColor={showHidden ? colors.azure : colors.surface}
          />
        </View>
      </View>

      {/* FlatList draws long lists efficiently: only the rows on screen are drawn. */}
      <FlatList
        contentContainerStyle={styles.list}
        data={visible}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
      />

      {/* Floating + button: create a new exercise */}
      <Pressable
        onPress={() => router.push('/exercise-edit')}
        style={({ pressed }) => [styles.fab, { backgroundColor: colors.azure }, pressed && { opacity: 0.8 }]}
      >
        <Ionicons name="add" size={30} color={colors.onAzure} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 96, gap: 8 },
  row: { borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16 },
  name: { fontSize: 16, fontWeight: '500' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  category: { fontSize: 13 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
