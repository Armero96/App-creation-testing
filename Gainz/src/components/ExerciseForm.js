// Form to create or edit one of my own exercises: name, kind and category.
// Used on the exercise screen and when adding a new exercise to a training day.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CATEGORIES, KIND_HINTS, KINDS } from '../data/exercises';
import { useTheme } from '../theme';
import { Button, Chip, Field, SectionTitle } from './ui';

export default function ExerciseForm({ initial, onSave, saveLabel = 'Save', kindLocked }) {
  const { colors } = useTheme();
  const [name, setName] = useState(initial?.name ?? '');
  const [kind, setKind] = useState(initial?.kind ?? 'weights');
  const [category, setCategory] = useState(initial?.category ?? 'Sports');

  const canSave = name.trim().length > 0;

  return (
    <View style={styles.form}>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Padel" autoFocus={!initial} />

      <View>
        <SectionTitle>Kind</SectionTitle>
        <View style={styles.chips}>
          {Object.entries(KINDS).map(([key, label]) => (
            <Chip
              key={key}
              label={label}
              selected={kind === key}
              onPress={() => !kindLocked && setKind(key)}
            />
          ))}
        </View>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {kindLocked ? 'The kind can’t be changed because this exercise is already used.' : KIND_HINTS[kind]}
        </Text>
      </View>

      <View>
        <SectionTitle>Category</SectionTitle>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>
      </View>

      <Button title={saveLabel} icon="checkmark" disabled={!canSave} onPress={() => onSave({ name, kind, category })} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { fontSize: 13, marginTop: 8 },
});
