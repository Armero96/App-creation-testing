// Training day editor: name, date, notes, and the list of exercises with their sets.
// The [id] in the file name means the address contains the day's id, e.g. /day/12.
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import EntryCard from '../../src/components/EntryCard';
import { Button, Card, Field, NumField, SectionTitle, Tag } from '../../src/components/ui';
import { copyDay, deleteDay, getDay, STATUS_LABELS, updateDay } from '../../src/db/days';
import { doneChanges } from '../../src/db/plans';
import { DEFAULT_SETTINGS, getSettings } from '../../src/db/settings';
import { saveDayAsTemplate } from '../../src/db/templates';
import { usePlan } from '../../src/hooks/usePlan';
import { useTheme } from '../../src/theme';
import { formatDay } from '../../src/utils/dates';
import { pickDate } from '../../src/utils/pickDate';

export default function DayScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams();
  const dayId = Number(id);

  const [day, setDay] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const plan = usePlan('day', dayId); // the day's exercises and sets

  useFocusEffect(
    useCallback(() => {
      getDay(db, dayId).then(setDay);
      getSettings(db).then(setSettings);
    }, [db, dayId])
  );

  // Updates the screen and saves to the database
  function change(changes) {
    setDay((d) => ({ ...d, ...changes }));
    updateDay(db, dayId, changes);
  }

  async function changeDate() {
    const date = await pickDate(day.date);
    if (date) change({ date });
  }

  async function copyToDate() {
    const date = await pickDate(day.date);
    if (!date) return;
    const newId = await copyDay(db, dayId, date);
    Alert.alert('Copied', `Copied to ${formatDay(date)}.`, [
      { text: 'Stay here', style: 'cancel' },
      { text: 'Open copy', onPress: () => router.replace(`/day/${newId}`) },
    ]);
  }

  async function saveAsTemplate() {
    const templateId = await saveDayAsTemplate(db, dayId);
    Alert.alert('Template saved', 'You can rename it in the Templates tab.', [
      { text: 'OK', style: 'cancel' },
      { text: 'Open template', onPress: () => router.push(`/template/${templateId}`) },
    ]);
  }

  function confirmDelete() {
    Alert.alert('Delete training day?', 'This day and everything recorded in it will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteDay(db, dayId);
          router.back();
        },
      },
    ]);
  }

  if (!day) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  const showActual = day.status !== 'planned';
  const defaultRest = settings.rest_seconds || 90;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: day.name || 'Training day' }} />

      {/* Details of the day */}
      <Card style={styles.details}>
        <View style={styles.dateRow}>
          <View>
            <Text style={[styles.date, { color: colors.text }]}>{formatDay(day.date)}</Text>
            <Tag label={STATUS_LABELS[day.status]} tone={day.status === 'planned' ? 'grey' : 'azure'} />
          </View>
          <Button title="Change date" icon="calendar-outline" variant="secondary" small onPress={changeDate} />
        </View>
        <Field label="Name" value={day.name} onChangeText={(name) => change({ name })} placeholder="e.g. Leg day" />
        <Field label="Notes" value={day.notes} onChangeText={(notes) => change({ notes })} multiline />
        {day.status === 'done' ? (
          <View style={styles.timeRow}>
            <Text style={{ color: colors.textSecondary }}>Training time</Text>
            <NumField value={day.duration_min} onChange={(v) => change({ duration_min: v })} integer />
            <Text style={{ color: colors.textSecondary }}>min</Text>
          </View>
        ) : null}
      </Card>

      {/* Start or continue live training (not for days that are done) */}
      {day.status !== 'done' ? (
        <Button
          title={day.status === 'in_progress' ? 'Continue training' : 'Start training'}
          icon="play"
          onPress={() => router.push(`/live/${dayId}`)}
          disabled={plan.entries.length === 0}
        />
      ) : null}

      {/* Exercises */}
      <SectionTitle style={{ marginTop: 8 }}>Exercises</SectionTitle>
      {plan.entries.length === 0 ? (
        <Text style={{ color: colors.textSecondary }}>No exercises yet. Add the first one below.</Text>
      ) : null}
      {plan.entries.map((entry, i) => (
        <EntryCard
          key={entry.id}
          entry={entry}
          isFirst={i === 0}
          isLast={i === plan.entries.length - 1}
          showActual={showActual}
          defaultRest={defaultRest}
          onSetChange={plan.patchSet}
          onToggleDone={(set) => plan.patchSet(set.id, doneChanges(set, !set.done, settings.body_weight))}
          onAddSet={() => plan.addSet(entry.id)}
          onRemoveSet={plan.deleteSet}
          onMove={(dir) => plan.move(entry.id, dir)}
          onRemove={() => plan.remove(entry.id)}
          onRestChange={(sec) => plan.setRest(entry.id, sec)}
        />
      ))}
      <Button
        title="Add exercise"
        icon="add"
        variant="secondary"
        onPress={() => router.push({ pathname: '/pick-exercise', params: { type: 'day', parentId: dayId } })}
      />

      {/* Actions for the whole day */}
      <View style={styles.actions}>
        <Button title="Copy to another date" icon="copy-outline" variant="secondary" onPress={copyToDate} />
        <Button title="Save as template" icon="bookmark-outline" variant="secondary" onPress={saveAsTemplate} />
        <Button title="Delete training day" icon="trash-outline" variant="danger" onPress={confirmDelete} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  details: { gap: 14 },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { fontSize: 20, fontWeight: '600', marginBottom: 6 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actions: { gap: 12, marginTop: 24 },
});
