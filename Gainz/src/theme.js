// All the app's colours live here, so light and dark mode stay consistent.
// Screens never write colour codes directly: they ask useTheme() for them.
import { useColorScheme } from 'react-native';

// Palette from the spec (CLAUDE.md → Design).
const light = {
  background: '#F5F7FA', // screen background
  surface: '#FFFFFF', // cards, tab bar, header
  border: '#E1E5EA', // lines and dividers
  text: '#1F2328', // main text
  textSecondary: '#6B7480', // labels, hints, inactive icons
  skyBlue: '#87CEEB', // secondary highlights
  azure: '#007FFF', // what must stand out (main buttons, active tab, today)
  onAzure: '#FFFFFF', // text drawn on top of azure
  danger: '#D64545', // only for "delete" actions
};

const dark = {
  background: '#121417',
  surface: '#1E2227',
  border: '#2C3238',
  text: '#E6E9ED',
  textSecondary: '#9AA3AD',
  skyBlue: '#6CB8D9',
  azure: '#3D9BFF',
  onAzure: '#FFFFFF',
  danger: '#F07070',
};

// A "hook" is a function that a screen calls to get live information.
// This one returns the right colours for the current mode, and makes the screen
// redraw automatically when the mode changes. The mode is the phone's setting,
// unless it's overridden in Settings (see src/db/settings.js → applyTheme).
export function useTheme() {
  const scheme = useColorScheme(); // 'light' or 'dark'
  const isDark = scheme === 'dark';
  return { colors: isDark ? dark : light, isDark };
}
