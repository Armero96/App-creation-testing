// Settings screen: theme, body weight and default rest time.
// Every change is saved straight away.
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Chip, NumField, SectionTitle } from '../src/components/ui';
import { applyTheme, getSettings, setSetting } from '../src/db/settings';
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
    setSetting(db, key, value);
    if (key === 'theme') applyTheme(value);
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
