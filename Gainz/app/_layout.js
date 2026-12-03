// Root layout: the frame around every screen in the app.
// A "Stack" shows screens on top of each other: the tabs at the bottom of the
// pile, and screens like the exercise editor or training day editor on top.
// Every file in app/ that isn't inside (tabs) becomes one of these screens.
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { DATABASE_NAME, initDb } from '../src/db/database';
import { useTheme } from '../src/theme';

export default function RootLayout() {
  const { colors } = useTheme();

  return (
    // SQLiteProvider opens the database and runs initDb before showing any screen.
    // Every screen inside it can then use the database with useSQLiteContext().
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDb}>
      {/* Status bar (clock, battery…): dark icons in light mode, light icons in dark mode */}
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}
      >
        {/* The tabs draw their own header, so the Stack's header is hidden */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </SQLiteProvider>
  );
}
