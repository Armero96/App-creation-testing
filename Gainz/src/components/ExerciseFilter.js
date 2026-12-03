// Search box + row of category chips, used on the Exercises tab and when
// picking an exercise to add to a training day or template.
import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { CATEGORIES } from '../data/exercises';
import { useTheme } from '../theme';
import { Chip } from './ui';

// Keeps only the exercises that match the search text and the chosen category.
export function filterExercises(list, search, category) {
  const text = search.trim().toLowerCase();
  return list.filter(
    (ex) =>
      (category === 'All' || ex.category === category) &&
      (text === '' || ex.name.toLowerCase().includes(text))
  );
}

export default function ExerciseFilter({ search, onSearch, category, onCategory }) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          value={search}
          onChangeText={onSearch}
          placeholder="Search exercises"
          placeholderTextColor={colors.textSecondary}
          style={[styles.searchInput, { color: colors.text }]}
        />
        {search ? (
          <Ionicons name="close-circle" size={18} color={colors.textSecondary} onPress={() => onSearch('')} />
        ) : null}
      </View>

      {/* Horizontal scrolling row of categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {['All', ...CATEGORIES].map((c) => (
          <Chip key={c} label={c} selected={category === c} onPress={() => onCategory(c)} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10, paddingTop: 12, paddingBottom: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginHorizontal: 16,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 16 },
  chips: { gap: 8, paddingHorizontal: 16 },
});
