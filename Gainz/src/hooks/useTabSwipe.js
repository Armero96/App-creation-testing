// Swipe left/right on a tab to go to the next/previous tab.
// Usage in a tab screen: <View {...useTabSwipe(1)}> where 1 is the tab's position.
// Horizontal lists inside the screen (like the category chips) still scroll
// normally, because they claim the swipe before this does.
import { router } from 'expo-router';
import { useRef } from 'react';
import { PanResponder } from 'react-native';

// Addresses of the tabs, in the order they appear in the tab bar
const TAB_ROUTES = ['/', '/templates', '/exercises', '/stats'];

export function useTabSwipe(index) {
  const responder = useRef(
    PanResponder.create({
      // Only react to clearly horizontal drags, so vertical scrolling still works
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 25 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderRelease: (_, g) => {
        const next = g.dx < -60 ? index + 1 : g.dx > 60 ? index - 1 : index;
        if (next !== index && next >= 0 && next < TAB_ROUTES.length) {
          router.navigate(TAB_ROUTES[next]);
        }
      },
    })
  ).current;
  return responder.panHandlers;
}
