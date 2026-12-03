// One exercise inside a training day or template, with its sets.
// Shows the planned values, and (for days that started) the actual values
// with a tick box per set.
import { Alert, StyleSheet, Text, View } from 'react-native';
import { KINDS } from '../data/exercises';
import { useTheme } from '../theme';
import { Button, Card, DurationField, IconButton, NumField, Tag } from './ui';

// The input fields of one set, for the planned or actual values, with units
// that stay visible next to the boxes:
//   Weights     [10] × [40] kg
//   Bodyweight  [8] reps + [5] kg
//   Cardio      [30] min [0] s  [5] km
//   Duration    [1] min [30] s
// "which" is 'planned' or 'actual'.
export function SetInputs({ kind, set, which, onChange, highlighted }) {
  const { colors } = useTheme();
  const unit = [styles.unit, { color: colors.textSecondary }];
  const col = (field) => `${which}_${field}`;

  // A number box for one field
  const num = (field, width) => (
    <NumField
      value={set[col(field)]}
      onChange={(v) => onChange({ [col(field)]: v })}
      placeholder="0"
      width={width}
      integer={field === 'reps'}
      highlighted={highlighted}
    />
  );
  const duration = (
    <DurationField
      value={set[col('duration')]}
      onChange={(v) => onChange({ [col('duration')]: v })}
      highlighted={highlighted}
    />
  );

  return (
    <View style={styles.inputs}>
      {kind === 'weights' ? (
        <>
          {num('reps', 48)}
          <Text style={unit}>×</Text>
          {num('weight', 56)}
          <Text style={unit}>kg</Text>
        </>
      ) : kind === 'bodyweight' ? (
        <>
          {num('reps', 48)}
          <Text style={unit}>reps +</Text>
          {num('weight', 48)}
          <Text style={unit}>kg</Text>
        </>
      ) : kind === 'cardio' ? (
        <>
          {duration}
          {num('distance', 52)}
          <Text style={unit}>km</Text>
        </>
      ) : (
        duration
      )}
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

      {entry.sets.map((set, i) => (
        <View key={set.id} style={styles.setBlock}>
          <View style={styles.setRow}>
            <Text style={[styles.setNumber, { color: colors.textSecondary }]}>{i + 1}</Text>
            {showActual ? <Text numberOfLines={1} style={[styles.rowLabel, { color: colors.textSecondary }]}>Plan</Text> : null}
            <SetInputs kind={entry.kind} set={set} which="planned" onChange={(c) => onSetChange(set.id, c)} />
            <View style={{ flex: 1 }} />
            <IconButton icon="close" size={18} onPress={() => onRemoveSet(set.id)} />
          </View>
          {showActual ? (
            <View style={styles.setRow}>
              <Text style={styles.setNumber} />
              <Text numberOfLines={1} style={[styles.rowLabel, { color: colors.textSecondary }]}>Done</Text>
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
  setBlock: { gap: 6 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  setNumber: { width: 20, fontSize: 13, textAlign: 'center' },
  rowLabel: { width: 40, fontSize: 12 },
  inputs: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', flexShrink: 1, rowGap: 6 },
  unit: { fontSize: 13, marginHorizontal: 4 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  rest: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
