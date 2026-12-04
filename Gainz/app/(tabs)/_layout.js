// Tab layout: the four tabs and the tab bar at the bottom. Each <TopTabs.Screen>
// matches a file in this folder (index.js, templates.js, exercises.js, stats.js).
//
// "TopTabs" is Expo Router's swipeable tabs layout (it's called "top" tabs
// because its tab bar usually sits at the top; here it's moved to the bottom).
// The swiping is done by Android itself (react-native-pager-view), so the
// screens follow the finger, and a slightly diagonal swipe still switches
// tabs instead of scrolling the list.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname } from 'expo-router';
import { TopTabs } from 'expo-router/js-top-tabs';
import { Header } from 'expo-router/react-navigation';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '../../src/components/ui';
import { useTheme } from '../../src/theme';

// Title shown in the header for each tab, by its address
const TITLES = { '/': 'Plan', '/templates': 'Templates', '/exercises': 'Exercises', '/stats': 'Stats' };

// Small helper: returns a function that draws a tab's icon.
// "focused" is true for the selected tab, which gets the filled version of the icon.
function tabIcon(name) {
  return ({ color, focused }) => (
    <Ionicons name={focused ? name : `${name}-outline`} size={24} color={color} />
  );
}

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname(); // which tab is showing, e.g. "/templates"

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header (title bar at the top), shared by the four tabs.
          Swipeable tabs have no header of their own, so it's drawn here. */}
      <Header
        title={TITLES[pathname] ?? 'Gainz'}
        headerStyle={{ backgroundColor: colors.surface }}
        headerTintColor={colors.text}
        headerShadowVisible={false}
        // Gear button in the top-right corner, opens Settings
        headerRight={() => (
          <IconButton icon="settings-outline" onPress={() => router.push('/settings')} style={{ marginRight: 12 }} />
        )}
      />

      <TopTabs
        tabBarPosition="bottom"
        screenOptions={{
          // Tab bar at the bottom: icon above label, like before
          tabBarShowIcon: true,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom, // keep clear of the phone's navigation bar
            elevation: 0,                 // no shadow
          },
          tabBarActiveTintColor: colors.azure,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarLabelStyle: { fontSize: 12, textTransform: 'none', margin: 0 },
          tabBarItemStyle: { paddingVertical: 6 },
          tabBarPressColor: 'transparent', // no grey ripple when tapping a tab
          // Thin line above the selected tab; it slides along while swiping
          tabBarIndicatorStyle: { backgroundColor: colors.azure, top: 0 },
        }}
      >
        <TopTabs.Screen name="index" options={{ title: 'Plan', tabBarIcon: tabIcon('calendar') }} />
        <TopTabs.Screen name="templates" options={{ title: 'Templates', tabBarIcon: tabIcon('copy') }} />
        <TopTabs.Screen name="exercises" options={{ title: 'Exercises', tabBarIcon: tabIcon('barbell') }} />
        <TopTabs.Screen name="stats" options={{ title: 'Stats', tabBarIcon: tabIcon('stats-chart') }} />
      </TopTabs>
    </View>
  );
}
