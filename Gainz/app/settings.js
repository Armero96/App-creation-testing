// Settings screen: theme, body weight, default rest time and backup.
// Every change is saved straight away.
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Chip, NumField, SectionTitle } from '../src/components/ui';
import { exportBackup, pickBackup, restoreBackup } from '../src/db/backup';
import { applyTheme, getSettings, setBodyWeight, setSetting } from '../src/db/settings';
import { useTheme } from '../src/theme';

const THEMES = [
  { key: 'auto', label: 'Automatic' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    getSettings(db).then(setSettings);
  }, [db]);

  function change(key, value) {
    setSettings((s) => ({ ...s, [key]: value }));
    if (key === 'body_weight') setBodyWeight(db, value); // also kept in the history
    else setSetting(db, key, value);
    if (key === 'theme') applyTheme(value);
  }

  async function handleExport() {
    try {
      await exportBackup(db);
    } catch (e) {
      Alert.alert('Backup failed', String(e.message || e));
    }
  }

  async function handleImport() {
    let data;
    try {
      data = await pickBackup();
    } catch (e) {
      Alert.alert('Can’t restore', String(e.message || e));
      return;
    }
    if (!data) return; // cancelled

    const date = data.exportedAt ? data.exportedAt.slice(0, 10) : 'an unknown date';
    Alert.alert(
      'Replace all data?',
      `Everything in the app will be replaced by the backup from ${date}. This can’t be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replace',
          style: 'destructive',
          onPress: async () => {
            try {
              await restoreBackup(db, data);
              const restored = await getSettings(db);
              setSettings(restored);
              applyTheme(restored.theme);
              Alert.alert('Restored', 'Your data has been restored from the backup.');
            } catch (e) {
              Alert.alert('Restore failed', `Nothing was changed. (${String(e.message || e)})`);
            }
          },
        },
      ]
    );
  }

  if (!settings) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  const hint = [styles.hint, { color: colors.textSecondary }];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: 'Settings' }} />

      <View>
        <SectionTitle>Appearance</SectionTitle>
        <Card style={styles.card}>
          <View style={styles.chips}>
            {THEMES.map((t) => (
              <Chip key={t.key} label={t.label} selected={settings.theme === t.key} onPress={() => change('theme', t.key)} />
            ))}
          </View>
          <Text style={hint}>Automatic follows your phone’s light or dark mode.</Text>
        </Card>
      </View>

      <View>
        <SectionTitle>Body weight</SectionTitle>
        <Card style={styles.card}>
          <View style={styles.row}>
            <NumField value={settings.body_weight} onChange={(v) => change('body_weight', v)} placeholder="kg" width={80} />
            <Text style={{ color: colors.text }}>kg</Text>
          </View>
          <Text style={hint}>
            {settings.body_weight == null
              ? 'Not set yet: bodyweight exercises (pull-ups, push-ups…) count as 0 kg in your volume until you set it.'
              : 'Used for the volume of bodyweight exercises. It’s saved with each set when you tick it, so changing it later doesn’t change past stats.'}
          </Text>
        </Card>
      </View>

      <View>
        <SectionTitle>Rest between sets</SectionTitle>
        <Card style={styles.card}>
          <View style={styles.row}>
            <NumField value={settings.rest_seconds} onChange={(v) => change('rest_seconds', v)} placeholder="90" width={80} integer />
            <Text style={{ color: colors.text }}>seconds</Text>
          </View>
          <Text style={hint}>Default rest timer. Each exercise can have its own rest time too.</Text>
        </Card>
      </View>

      <View>
        <SectionTitle>Backup</SectionTitle>
        <Card style={styles.card}>
          <Text style={hint}>
            Your data is only stored on this phone. Save a backup now and then (e.g. to Google Drive or email).
          </Text>
          <Button title="Save a backup" icon="share-outline" onPress={handleExport} />
          <Button title="Restore from a backup" icon="download-outline" variant="secondary" onPress={handleImport} />
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 24, paddingBottom: 48 },
  card: { gap: 10 },
  chips: { flexDirection: 'row', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hint: { fontSize: 13 },
});
