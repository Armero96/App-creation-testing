// ===== Screen 1: Main screen (today) =====
// From top to bottom: date + ascension, "Since your last visit" card, the
// adventurer with level and stats, the day's progress bar, the goal bar,
// carried-over quests, today's quests by time of day, and side quests.
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { AdventurerArt, PixelIcon } from '../components/Pixel';
import { TaskRow } from '../components/TaskRow';
import { CategoryChip, Heading, PixelButton, Placeholder, ProgressBar, Txt } from '../components/ui';
import { data } from '../data';
import { formatDayLabel, todayString } from '../logic/dates';
import {
  CATEGORY_KEYS, gearOn, getAscension, getLevel, getStandingDueToday, getStandingQuests,
  getTodayExp, getTodayTasks, goalExp, isDoneOnDay, monthStats, sortByDeadline, sortByTiming,
  statLevel, TIMING_LABELS, TIMING_ORDER, undoneQuestsOn,
} from '../logic/game';
import { CALENDAR_ICON } from '../pixel/icons';
import { dismissVisit, visitMissedDays } from '../store';
import { BORDER, colors } from '../theme';

const VISIT_MAX_DAYS = 7; // list at most this many days, then "and N more"
const LEVEL_UP_TIME = 3000; // how long the "Level-up!" message stays, in milliseconds

export function TodayScreen({ levelUp, onOpenCalendar, onOpenStats, onAddQuest, onGoToRewards }) {
  const today = todayString();
  const level = getLevel(today);
  const ascension = getAscension();
  const gear = gearOn(today);
  const stats = monthStats(today.slice(0, 7));

  const { carried, dueToday } = getTodayTasks(today);
  const standing = getStandingQuests(today);
  const standingDueLeft = getStandingDueToday(today).filter((h) => !isDoneOnDay(h.id, today));
  const { total, earned } = getTodayExp(today);
  const noQuests = data.habits.length === 0;
  const goal = data.rewards.goal;

  return (
    <View>
      {/* Top line: today's date (opens the calendar) on the left, ascension on the right */}
      <View style={styles.topLine}>
        <Pressable onPress={onOpenCalendar} style={styles.todayDate} hitSlop={8}>
          <PixelIcon rows={CALENDAR_ICON} size={16} color={colors.accent} />
          <Txt size={10}>{formatDayLabel(today)}</Txt>
        </Pressable>
        <Txt size={10} color={colors.accent}>Ascension: {ascension}</Txt>
      </View>

      <VisitCard today={today} />

      {/* The adventurer: tapping it opens the stats popup */}
      <Pressable onPress={onOpenStats} style={({ pressed }) => [styles.adventurer, pressed && { opacity: 0.8 }]}>
        <AdventurerArt gear={gear} scale={4} />
      </Pressable>

      <Txt size={14} color={colors.accent} style={styles.center}>Level {level}</Txt>
      {/* This month's STR / MIND / CON levels */}
      <View style={styles.stats}>
        {CATEGORY_KEYS.map((category) => (
          <CategoryChip key={category} category={category} suffix={` ${statLevel(stats[category])}`} big />
        ))}
      </View>
      <LevelUpMessage levelUp={levelUp} />

      {/* Day progress bar: exp of ticked quests out of the exp of all of today's quests */}
      <ProgressBar fraction={total === 0 ? 0 : earned / total} />
      <Txt size={10} style={styles.progressLabel}>
        {total === 0 ? 'No quests today' : `${earned} / ${total} exp`}
      </Txt>
      {standingDueLeft.length > 0 && (
        <Txt size={10} color={colors.pink} style={styles.standingDue}>
          {standingDueLeft.length} side quest{standingDueLeft.length === 1 ? '' : 's'} due today
        </Txt>
      )}

      {/* The big goal (opens the Rewards screen), or reminders to set up rewards */}
      {goal && (
        <Pressable onPress={onGoToRewards} style={styles.goalBar}>
          <Txt size={10} color={colors.accent}>
            Goal: {Math.min(goalExp(goal), goal.target)} / {goal.target} exp
          </Txt>
          <ProgressBar fraction={goalExp(goal) / goal.target} color={colors.accent} height={16} style={styles.goalProgress} />
          <Txt size={10} color={colors.muted}>→ {goal.reward}</Txt>
        </Pressable>
      )}
      {!noQuests && !goal && (
        <Reminder text="+ Set a goal to work towards" onPress={onGoToRewards} />
      )}
      {!noQuests && data.rewards.dailyList.length === 0 && (
        <Reminder text="No daily rewards yet — add some" onPress={onGoToRewards} />
      )}

      {/* One-off quests from earlier days that aren't done yet */}
      {carried.length > 0 && (
        <View>
          <Heading>Carried over</Heading>
          {sortByTiming(carried).map((habit) => (
            <TaskRow key={habit.id} habit={habit} today={today} showTiming />
          ))}
        </View>
      )}

      {noQuests ? (
        // No quests at all yet: a quick way to get started
        <View style={styles.firstQuest}>
          <Placeholder size={10} style={styles.center}>No quests yet. Add one to start your adventure!</Placeholder>
          <PixelButton label="+ Add your first quest" variant="danger" onPress={onAddQuest} style={styles.firstQuestButton} />
        </View>
      ) : (
        <View>
          <Heading>Today's quests</Heading>
          {/* One slot per time of day; the four day slots always, "any time" only if needed */}
          {TIMING_ORDER.map((timing) => {
            const tasksInSlot = dueToday.filter((h) => h.timing === timing);
            if (timing === 'anytime' && tasksInSlot.length === 0) return null;
            return (
              <View key={timing} style={styles.slot}>
                <DashedLine />
                <Txt size={8} color={colors.muted} style={styles.slotLabel}>{TIMING_LABELS[timing].toUpperCase()}</Txt>
                {tasksInSlot.map((habit) => (
                  <TaskRow key={habit.id} habit={habit} today={today} showTiming={false} />
                ))}
              </View>
            );
          })}
        </View>
      )}

      {/* Side quests ("standing" in the code): "at some point" to-dos, no exp */}
      {standing.length > 0 && (
        <View>
          <Heading>Side quests</Heading>
          {sortByDeadline(standing).map((habit) => (
            <TaskRow key={habit.id} habit={habit} today={today} showTiming={false} />
          ))}
        </View>
      )}
    </View>
  );
}

// "Level-up!" / "Ascension!": pops up under the level for a few seconds.
// It always takes up its space, so nothing jumps around.
function LevelUpMessage({ levelUp }) {
  const [shown, setShown] = useState(null);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Only fresh messages (not one left over from before the screen appeared)
    if (!levelUp || Date.now() - levelUp.key > LEVEL_UP_TIME) return undefined;
    setShown(levelUp.text);
    // A jumpy pop, like an old game: small -> big -> normal, in a few steps
    scale.setValue(0.4);
    const jumpy = (t) => Math.ceil(t * 3) / 3;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.3, duration: 300, easing: jumpy, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 200, easing: jumpy, useNativeDriver: true }),
    ]).start();
    const timer = setTimeout(() => setShown(null), LEVEL_UP_TIME);
    return () => clearTimeout(timer);
  }, [levelUp?.key]);

  return (
    <Animated.View style={[styles.levelUp, { transform: [{ scale }] }]}>
      <Txt color={colors.green} style={[styles.center, { opacity: shown ? 1 : 0 }]}>{shown || ' '}</Txt>
    </Animated.View>
  );
}

// A faint dashed line at the top of each time slot, like a mark on a timeline.
// (Drawn as little dashes, since Android can't dash just one side of a border.)
function DashedLine() {
  return (
    <View style={styles.dashes}>
      {Array.from({ length: 40 }, (_, i) => <View key={i} style={styles.dash} />)}
    </View>
  );
}

// Quiet dashed box that leads to the Rewards screen
function Reminder({ text, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.reminder}>
      <Txt size={10} color={colors.accent}>{text}</Txt>
    </Pressable>
  );
}

// "Since your last visit": shown on a new day if days were missed since the
// app was last opened, with the quests left undone on each
function VisitCard({ today }) {
  const missed = visitMissedDays();
  if (missed.length === 0) return null;
  const n = missed.length;
  const rest = n - VISIT_MAX_DAYS;
  return (
    <View style={styles.visitCard}>
      <View style={styles.visitHeader}>
        <Txt size={10} color={colors.pink} style={{ flex: 1 }}>
          Since your last visit: {n} day{n === 1 ? '' : 's'} missed
        </Txt>
        <Pressable onPress={dismissVisit} style={styles.visitDismiss} hitSlop={8}>
          <Txt size={12}>✕</Txt>
        </Pressable>
      </View>
      {missed.slice(0, VISIT_MAX_DAYS).map((day) => {
        const names = undoneQuestsOn(day).map((h) => h.name);
        const text = names.length > 0 ? `missed: ${names.join(', ')}` : 'no quests were planned';
        return (
          <Txt key={day} size={8} color={colors.muted} style={styles.visitLine}>
            <Txt size={8}>{formatDayLabel(day)}</Txt> — {text}
          </Txt>
        );
      })}
      {rest > 0 && (
        <Txt size={8} color={colors.muted} style={styles.visitLine}>
          and {rest} more day{rest === 1 ? '' : 's'}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    textAlign: 'center',
  },
  topLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 32,
  },
  todayDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 32,
  },
  adventurer: {
    alignSelf: 'center',
    marginTop: 24,
    marginBottom: 12,
    padding: 6,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.text,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  levelUp: {
    marginTop: 8,
    marginBottom: 12,
  },
  progressLabel: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  standingDue: {
    textAlign: 'center',
    marginTop: -16,
    marginBottom: 24,
  },
  goalBar: {
    marginTop: -8,
    marginBottom: 24,
  },
  goalProgress: {
    marginVertical: 6,
  },
  reminder: {
    minHeight: 44,
    marginTop: -8,
    marginBottom: 24,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: BORDER,
    borderStyle: 'dashed',
    borderColor: colors.muted,
    justifyContent: 'center',
  },
  firstQuest: {
    marginTop: 8,
  },
  firstQuestButton: {
    minHeight: 64,
    marginTop: 8,
  },
  slot: {
    marginTop: 12,
  },
  dashes: {
    flexDirection: 'row',
    gap: 6,
    height: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  dash: {
    width: 8,
    height: 2,
    backgroundColor: 'rgba(139, 155, 180, 0.35)',
  },
  slotLabel: {
    marginBottom: 8,
    opacity: 0.8,
  },
  visitCard: {
    marginTop: 12,
    padding: 12,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.pink,
  },
  visitHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 4,
  },
  visitDismiss: {
    width: 32,
    height: 32,
    marginTop: -8,
    marginRight: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitLine: {
    lineHeight: 14,
  },
});
