// Settings stored in the database: theme, body weight, default rest time.
import { Appearance } from 'react-native';

// Values used until I change them in Settings
export const DEFAULT_SETTINGS = {
  theme: 'auto', // 'auto' (follow phone), 'light' or 'dark'
  body_weight: null, // kg, used for the volume of bodyweight exercises
  rest_seconds: 90, // default rest between sets
};

export async function getSettings(db) {
  const rows = await db.getAllAsync('SELECT key, value FROM settings');
  const settings = { ...DEFAULT_SETTINGS };
  for (const row of rows) settings[row.key] = JSON.parse(row.value);
  return settings;
}

export function setSetting(db, key, value) {
  return db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, JSON.stringify(value));
}

// Overrides the phone's light/dark mode inside the app ('auto' = follow the phone).
export function applyTheme(theme) {
  Appearance.setColorScheme(theme === 'light' || theme === 'dark' ? theme : 'auto');
}
