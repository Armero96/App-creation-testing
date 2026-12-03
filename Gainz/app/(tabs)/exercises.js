// Exercises tab: the exercise library, read from the database.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { KINDS } from '../../src/data/exercises';
import { useTheme } from '../../src/theme';

export default function ExercisesScreen() {
  const db = useSQLiteContext(); // the database opened in app/_layout.js
  const { colors } = useTheme();

  // "State": data the screen remembers. When it changes, the screen redraws.
  const [exercises, setExercises] = useState([]);

  // useEffect runs code after the screen first appears: here, load the exercises.
  useEffect(() => {
    async function load() {
      const rows = await db.getAllAsync(
        'SELECT * FROM exercises WHERE is_hidden = 0 ORDER BY name COLLATE NOCASE'
      );
      setExercises(rows);
    }
    load();
  }, [db]);

  // How to draw one row of the list
  function renderItem({ item }) {
    return (
      <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
        <View style={styles.details}>
          {/* Kind as a small sky-blue tag, category as grey text */}
          <Text style={[styles.kind, { color: colors.azure, borderColor: colors.skyBlue }]}>
            {KINDS[item.kind]}
          </Text>
          <Text style={[styles.category, { color: colors.textSecondary }]}>{item.category}</Text>
        </View>
      </View>
    );
  }

  return (
    // FlatList draws long lists efficiently: only the rows visible on screen are drawn.
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      data={exercises}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderItem}
      ListHeaderComponent={
        <Text style={[styles.count, { color: colors.textSecondary }]}>
          {exercises.length} exercises
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 8 },
  count: { fontSize: 13, marginBottom: 4 },
  row: { borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16 },
  name: { fontSize: 16, fontWeight: '500' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  kind: {
    fontSize: 12,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  category: { fontSize: 13 },
});
