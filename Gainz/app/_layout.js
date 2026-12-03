// Root layout: the frame around every screen in the app.
// A "Stack" shows screens on top of each other (later: the training day editor,
// live training…). For now it only holds the tab screens.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../src/theme';

export default function RootLayout() {
  const { colors } = useTheme();

  return (
    <>
      {/* Status bar (clock, battery…): dark icons in light mode, light icons in dark mode */}
      <StatusBar style="auto" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
        {/* The tabs draw their own header, so the Stack's header is hidden */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
