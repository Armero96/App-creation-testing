// One exercise inside a training day or template, with its sets.
// Shows the planned values, and (for days that started) the actual values
// with a tick box per set.
import { Alert, StyleSheet, Text, View } from 'react-native';
import { FIELD_LABELS, KINDS, SET_FIELDS } from '../data/exercises';
import { useTheme } from '../theme';
import { Button, Card, DurationField, IconButton, NumField, Tag } from './ui';

// The input fields of one set, for the planned or actual values.
// "which" is 'planned' or 'actual'.
export function SetInputs({ kind, set, which, onChange, highlighted }) {
  return (
    <View style={styles.inputs}>
      {SET_FIELDS[kind].map((field) => {
        const column = `${which}_${field}`;
        if (field === 'duration') {
          return (
            <DurationField
              key={field}
              value={set[column]}
              onChange={(v) => onChange({ [column]: v })}
              highlighted={highlighted}
            />
          );
        }
        return (
          <NumField
            key={field}
            value={set[column]}
            onChange={(v) => onChange({ [column]: v })}
            placeholder={FIELD_LABELS[kind][field]}
            integer={field === 'reps'}
            highlighted={highlighted}
          />
        );
      })}
    </View>
  );
}

export default function EntryCard({
  entry,
  isFirst,
  isLast,
  showActual, // true for days in progress or done
  defaultRest, // rest time from Settings, shown as a hint
  onSetChange, // (setId, changes)
  onToggleDone, // (set)
  onAddSet,
  onRemoveSet, // (setId)
  onMove, // (direction)
  onRemove,
  onRestChange, // (seconds)
}) {
  const { colors } = useTheme();
  const labels = FIELD_LABELS[entry.kind];

  function confirmRemove() {
    Alert.alert('Remove exercise?', `Remove “${entry.name}” and its sets?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onRemove },
    ]);
  }

  return (
    <Card style={styles.card}>
      {/* Header: name, kind, and buttons to reorder or remove */}
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.name, { color: colors.text }]}>{entry.name}</Text>
          <Tag label={KINDS[entry.kind]} />
        </View>
        <IconButton icon="chevron-up" onPress={() => onMove(-1)} disabled={isFirst} />
        <IconButton icon="chevron-down" onPress={() => onMove(1)} disabled={isLast} />
        <IconButton icon="trash-outline" onPress={confirmRemove} />
      </View>

      {/* Column headings */}
      <View style={styles.setRow}>
        <Text style={[styles.setNumber, { color: colors.textSecondary }]}>Set</Text>
        <Text style={[styles.headings, { color: colors.textSecondary }]}>
          {SET_FIELDS[entry.kind].map((f) => labels[f]).join('  ·  ')}
        </Text>
      </View>

      {entry.sets.map((set, i) => (
        <View key={set.id} style={styles.setBlock}>
          <View style={styles.setRow}>
            <Text style={[styles.setNumber, { color: colors.textSecondary }]}>{i + 1}</Text>
            {showActual ? <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Plan</Text> : null}
            <SetInputs kind={entry.kind} set={set} which="planned" onChange={(c) => onSetChange(set.id, c)} />
            <View style={{ flex: 1 }} />
            <IconButton icon="close" size={18} onPress={() => onRemoveSet(set.id)} />
          </View>
          {showActual ? (
            <View style={styles.setRow}>
              <Text style={styles.setNumber} />
              <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Done</Text>
              <SetInputs
                kind={entry.kind}
                set={set}
                which="actual"
                onChange={(c) => onSetChange(set.id, c)}
                highlighted={!!set.done}
              />
              <View style={{ flex: 1 }} />
              <IconButton
                icon={set.done ? 'checkmark-circle' : 'ellipse-outline'}
                color={set.done ? colors.azure : colors.textSecondary}
                size={26}
                onPress={() => onToggleDone(set)}
              />
            </View>
          ) : null}
        </View>
      ))}

      {/* Footer: add a set, and rest time between sets */}
      <View style={styles.footer}>
        <Button title="Add set" icon="add" variant="secondary" small onPress={onAddSet} />
        <View style={styles.rest}>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Rest</Text>
          <NumField
            value={entry.rest_seconds}
            onChange={onRestChange}
            placeholder={String(defaultRest)}
            width={56}
            integer
          />
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>s</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  name: { fontSize: 17, fontWeight: '600' },
  headings: { fontSize: 12 },
  setBlock: { gap: 6 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  setNumber: { width: 24, fontSize: 13, textAlign: 'center' },
  rowLabel: { width: 34, fontSize: 12 },
  inputs: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  rest: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
