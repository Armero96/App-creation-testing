// Templates tab: list of saved templates, and a button to create a new one.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card } from '../../src/components/ui';
import { createTemplate, listTemplates } from '../../src/db/templates';
import { useTabSwipe } from '../../src/hooks/useTabSwipe';
import { useTheme } from '../../src/theme';

export default function TemplatesScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [templates, setTemplates] = useState([]);
  const swipe = useTabSwipe(1); // swipe left/right to change tab

  useFocusEffect(
    useCallback(() => {
      listTemplates(db).then(setTemplates);
    }, [db])
  );

  async function newTemplate() {
    const id = await createTemplate(db, 'New template');
    router.push(`/template/${id}`);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} {...swipe}>
      <ScrollView contentContainerStyle={styles.content}>
        {templates.length === 0 ? (
          <Text style={{ color: colors.textSecondary }}>
            No templates yet. Create one here, or use “Save as template” on a training day.
          </Text>
        ) : null}
  
        {templates.map((t) => (
          <Pressable key={t.id} onPress={() => router.push(`/template/${t.id}`)}>
            <Card>
              <Text style={[styles.name, { color: colors.text }]}>{t.name}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {t.exercise_count} exercise{t.exercise_count === 1 ? '' : 's'}
              </Text>
            </Card>
          </Pressable>
        ))}
  
        <View style={{ marginTop: 8 }}>
          <Button title="New template" icon="add" onPress={newTemplate} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, paddingBottom: 48 },
  name: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
});
