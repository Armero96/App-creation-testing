// Root layout: the frame around every screen in the app.
// A "Stack" shows screens on top of each other (later: the training day editor,
// live training…). For now it only holds the tab screens.
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { DATABASE_NAME, migrateDb } from '../src/db/database';
import { useTheme } from '../src/theme';

export default function RootLayout() {
  const { colors } = useTheme();

  return (
    // SQLiteProvider opens the database and runs migrateDb before showing any screen.
    // Every screen inside it can then use the database with useSQLiteContext().
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDb}>
      {/* Status bar (clock, battery…): dark icons in light mode, light icons in dark mode */}
      <StatusBar style="auto" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
        {/* The tabs draw their own header, so the Stack's header is hidden */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </SQLiteProvider>
  );
}
