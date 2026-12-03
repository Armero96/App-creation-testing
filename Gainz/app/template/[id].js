// Template editor: name, exercises and planned sets, and a button to use the
// template on a date (which creates a new training day).
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import EntryCard from '../../src/components/EntryCard';
import { Button, Card, Field, SectionTitle } from '../../src/components/ui';
import { DEFAULT_SETTINGS, getSettings } from '../../src/db/settings';
import { applyTemplate, deleteTemplate, getTemplate, renameTemplate } from '../../src/db/templates';
import { usePlan } from '../../src/hooks/usePlan';
import { useTheme } from '../../src/theme';
import { pickDate } from '../../src/utils/pickDate';

export default function TemplateScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams();
  const templateId = Number(id);

  const [template, setTemplate] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const plan = usePlan('template', templateId);

  useFocusEffect(
    useCallback(() => {
      getTemplate(db, templateId).then(setTemplate);
      getSettings(db).then(setSettings);
    }, [db, templateId])
  );

  function rename(name) {
    setTemplate((t) => ({ ...t, name }));
    renameTemplate(db, templateId, name);
  }

  async function useOnDate() {
    const date = await pickDate();
    if (!date) return;
    const dayId = await applyTemplate(db, templateId, date);
    router.replace(`/day/${dayId}`); // open the new day instead of this template
  }

  function confirmDelete() {
    Alert.alert('Delete template?', 'Training days already made from it are kept.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTemplate(db, templateId);
          router.back();
        },
      },
    ]);
  }

  if (!template) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: template.name || 'Template' }} />

      <Card>
        <Field label="Template name" value={template.name} onChangeText={rename} placeholder="e.g. Push day" />
      </Card>

      <Button title="Use on a date" icon="calendar-outline" onPress={useOnDate} disabled={plan.entries.length === 0} />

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
          showActual={false}
          defaultRest={settings.rest_seconds || 90}
          onSetChange={plan.patchSet}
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
        onPress={() => router.push({ pathname: '/pick-exercise', params: { type: 'template', parentId: templateId } })}
      />

      <View style={{ marginTop: 24 }}>
        <Button title="Delete template" icon="trash-outline" variant="danger" onPress={confirmDelete} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 48 },
});
