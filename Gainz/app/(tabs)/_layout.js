// Tab layout: the bottom tab bar. Each <Tabs.Screen> matches a file in this folder
// (index.js, templates.js, exercises.js, stats.js).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import { IconButton } from '../../src/components/ui';
import { useTheme } from '../../src/theme';

// Small helper: returns a function that draws a tab's icon.
// "focused" is true for the selected tab, which gets the filled version of the icon.
function tabIcon(name) {
  return ({ color, size, focused }) => (
    <Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} />
  );
}

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        // Header (title bar at the top of each tab)
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        // Tab bar at the bottom
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.azure,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Plan',
          tabBarIcon: tabIcon('calendar'),
          // Gear button in the top-right corner, opens Settings
          headerRight: () => (
            <IconButton icon="settings-outline" onPress={() => router.push('/settings')} style={{ marginRight: 12 }} />
          ),
        }}
      />
      <Tabs.Screen name="templates" options={{ title: 'Templates', tabBarIcon: tabIcon('copy') }} />
      <Tabs.Screen name="exercises" options={{ title: 'Exercises', tabBarIcon: tabIcon('barbell') }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats', tabBarIcon: tabIcon('stats-chart') }} />
    </Tabs>
  );
}
