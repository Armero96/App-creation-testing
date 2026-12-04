// ===== Jobits: the whole app =====
// Four screens side by side (Notes · Today · Quests · Rewards). You switch
// between them by swiping, or with the bottom bar. Popups (forms, calendar,
// stats...) open on top. The app always opens on the Today screen.
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState, Keyboard, Pressable, ScrollView, StyleSheet, View,
} from 'react-native';
import PagerView from 'react-native-pager-view';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { PixelIcon } from './components/Pixel';
import { Txt } from './components/ui';
import { todayString } from './logic/dates';
import { rescheduleReminders, setupNotifications } from './notifications';
import { TAB_ICONS } from './pixel/icons';
import { CalendarPopup } from './popups/CalendarPopup';
import { GoalForm } from './popups/GoalForm';
import { MenuPopup } from './popups/MenuPopup';
import { NoteForm } from './popups/NoteForm';
import { QuestForm } from './popups/QuestForm';
import { GoalReachedPopup, RewardPopup } from './popups/RewardPopups';
import { StatsPopup } from './popups/StatsPopup';
import { NotesScreen } from './screens/NotesScreen';
import { QuestsScreen } from './screens/QuestsScreen';
import { RewardsScreen } from './screens/RewardsScreen';
import { TodayScreen } from './screens/TodayScreen';
import { closeRewardPopup, forgetShownLevel, refresh, ui, updateVisit, useStoreVersion } from './store';
import { BORDER, colors } from './theme';

// Keep the splash screen up until the pixel font has loaded
SplashScreen.preventAutoHideAsync().catch(() => {});
// The colour behind everything (seen e.g. while the keyboard opens)
SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});

const NOTES_SCREEN = 0;
const MAIN_SCREEN = 1;
const QUESTS_SCREEN = 2;
const REWARDS_SCREEN = 3;

const TABS = [
  { label: 'Notes', icon: TAB_ICONS.notes },
  { label: 'Today', icon: TAB_ICONS.today },
  { label: 'Quests', icon: TAB_ICONS.quests },
  { label: 'Rewards', icon: TAB_ICONS.rewards },
];

// ----- Start-up (runs once, when the app is loaded) -----
// Like the web version: check what happened since the last visit, then
// work everything out from the saved data. Nothing relies on the app being
// open at midnight or on Monday.
updateVisit(); // a new day since the last visit? (for the "Since your last visit" card)
refresh();

export default function App() {
  const [fontsLoaded] = useFonts({
    PressStart2P: require('../assets/fonts/PressStart2P-Regular.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <Jobits />
    </SafeAreaProvider>
  );
}

function Jobits() {
  const version = useStoreVersion(); // changes whenever the data changes (redraws everything)
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState(MAIN_SCREEN);

  // Which popups are open (null = closed)
  const [questForm, setQuestForm] = useState(null); // { habit } (habit null = new quest)
  const [noteForm, setNoteForm] = useState(null);   // { note } (note null = new note)
  const [goalForm, setGoalForm] = useState(null);   // { edit, suggestion }
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Notifications: ask for permission once, then schedule the reminders
  useEffect(() => {
    setupNotifications().then(() => rescheduleReminders());
  }, []);

  // ----- A new day while the app is open -----
  // Everything (level, carry-over, missed days, Monday reset) is worked out
  // from the saved data and today's date, so when the date changes we only
  // need to refresh. We check every 30 seconds, and whenever the app comes
  // back to the front (phones pause apps in the background).
  const shownDay = useRef(todayString());
  useEffect(() => {
    function checkForNewDay() {
      const today = todayString();
      if (today === shownDay.current) return;
      shownDay.current = today;
      forgetShownLevel(); // a new day: don't treat the level change as a level-up
      updateVisit();      // e.g. open over midnight: yesterday may have been missed
      refresh();
    }
    const timer = setInterval(checkForNewDay, 30 * 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkForNewDay();
        // e.g. after notifications were allowed in the phone's Settings
        setupNotifications().then(() => rescheduleReminders());
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  // Switching screens closes the keyboard, so it doesn't stay up on the new screen
  function showScreen(index) {
    if (index < 0 || index >= TABS.length) return;
    Keyboard.dismiss();
    setScreen(index);
  }

  const popup = ui.popup; // a reward popup opened by the game itself

  // The four screens. They're only rebuilt when the data changes, not when
  // you switch screens or open a popup: rebuilding them all is slow, and it
  // delayed the bottom bar's update after a swipe.
  const pages = useMemo(() => [
    <NotesScreen key="notes" onEditNote={(note) => setNoteForm({ note })} />,
    <TodayScreen
      key="today"
      levelUp={ui.levelUp}
      onOpenCalendar={() => setCalendarOpen(true)}
      onOpenStats={() => setStatsOpen(true)}
      onAddQuest={() => setQuestForm({ habit: null })}
      onGoToRewards={() => showScreen(REWARDS_SCREEN)}
    />,
    <QuestsScreen key="quests" onEdit={(habit) => setQuestForm({ habit })} onOpenMenu={() => setMenuOpen(true)} />,
    <RewardsScreen key="rewards" onOpenGoalForm={(edit) => setGoalForm({ edit, suggestion: null })} />,
  ], [version]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />

      <Pager index={screen} onChange={showScreen}>{pages}</Pager>

      {/* The + buttons: each only on its own screen */}
      {screen === NOTES_SCREEN && (
        <AddButton bottom={insets.bottom} onPress={() => setNoteForm({ note: null })} />
      )}
      {screen === QUESTS_SCREEN && (
        <AddButton bottom={insets.bottom} onPress={() => setQuestForm({ habit: null })} />
      )}

      <TabBar current={screen} onSelect={showScreen} bottom={insets.bottom} />

      {/* Popups */}
      {questForm && <QuestForm habit={questForm.habit} onClose={() => setQuestForm(null)} />}
      {noteForm && <NoteForm note={noteForm.note} onClose={() => setNoteForm(null)} />}
      {goalForm && (
        <GoalForm edit={goalForm.edit} suggestion={goalForm.suggestion} onClose={() => setGoalForm(null)} />
      )}
      {calendarOpen && <CalendarPopup onClose={() => setCalendarOpen(false)} />}
      {statsOpen && <StatsPopup onClose={() => setStatsOpen(false)} />}
      {menuOpen && <MenuPopup onClose={() => setMenuOpen(false)} />}
      {popup && popup.type === 'reward' && <RewardPopup key={popup.entry.id} entry={popup.entry} />}
      {popup && popup.type === 'goalReached' && (
        <GoalReachedPopup
          entry={popup.entry}
          onSetNextGoal={() => {
            closeRewardPopup();
            setGoalForm({ edit: false, suggestion: ui.lastGoalTarget });
          }}
        />
      )}
    </View>
  );
}

// ----- The four screens side by side, moved left/right -----
// PagerView is Android's own swipeable-pages component. Because Android
// handles the swipe itself, it can tell a sideways swipe from a vertical
// scroll straight away, even when the swipe isn't perfectly straight.
function Pager({ index, onChange, children }) {
  const pagerRef = useRef(null);
  // The page the pager is showing (or sliding to) right now
  const shownPage = useRef(index);

  // The bottom bar changed the screen: slide there
  useEffect(() => {
    if (index !== shownPage.current) {
      shownPage.current = index;
      pagerRef.current?.setPage(index);
    }
  }, [index]);

  return (
    <PagerView
      ref={pagerRef}
      style={styles.pager}
      initialPage={index}
      offscreenPageLimit={children.length - 1} // keep all screens ready, so swiping never waits
      keyboardDismissMode="on-drag"            // swiping closes the keyboard
      onPageSelected={(event) => {
        // A swipe changed the screen: tell the app
        const page = event.nativeEvent.position;
        shownPage.current = page;
        onChange(page);
      }}
    >
      {children.map((child, i) => (
        <View key={i} style={styles.page}>
          <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
            {child}
          </ScrollView>
        </View>
      ))}
    </PagerView>
  );
}

// ----- Bottom bar: one tab per screen, with a pixel icon and a label -----
function TabBar({ current, onSelect, bottom }) {
  return (
    <View style={[styles.tabBar, { paddingBottom: bottom, height: 64 + bottom }]}>
      {TABS.map((tab, i) => {
        const active = i === current;
        const colour = active ? colors.accent : colors.muted;
        return (
          <Pressable
            key={tab.label}
            onPress={() => onSelect(i)}
            style={[styles.tab, active && styles.tabActive]}
          >
            <PixelIcon rows={tab.icon} size={16} color={colour} />
            <Txt size={8} color={colour}>{tab.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

// Big + button in the bottom-right, above the bottom bar
function AddButton({ onPress, bottom }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.addButton, { bottom: 80 + bottom }, pressed && { opacity: 0.7 }]}
    >
      <Txt size={24} color={colors.bg} style={{ lineHeight: 28 }}>+</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  screen: {
    padding: 16,
    paddingBottom: 160, // room for the + button above the bottom bar
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.panel,
    borderTopWidth: BORDER,
    borderTopColor: colors.text,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: BORDER,
    borderTopColor: 'transparent',
  },
  tabActive: {
    backgroundColor: colors.bg,
    borderTopColor: colors.accent,
  },
  addButton: {
    position: 'absolute',
    right: 16,
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.pink,
    borderWidth: BORDER,
    borderColor: colors.text,
  },
});
