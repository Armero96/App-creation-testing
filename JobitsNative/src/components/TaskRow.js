// One tappable quest row on the Main screen. Tapping it ticks / un-ticks it.
// Ticked quests turn green and show two crossed swords in their box.
import { Pressable, StyleSheet, View } from 'react-native';
import { formatDate } from '../logic/dates';
import { isDone, TIMING_LABELS } from '../logic/game';
import { CROSSED_SWORDS } from '../pixel/icons';
import { toggleDone } from '../store';
import { BORDER, colors } from '../theme';
import { PixelIcon } from './Pixel';
import { CategoryChip, Txt } from './ui';

// The small text under a side quest's name
function standingDetailsText(habit, today) {
  if (!habit.date) return 'no deadline';
  if (habit.date === today) return 'due today';
  if (habit.date < today) return formatDate(habit.date); // shown after "Overdue"
  return `by ${formatDate(habit.date)}`;
}

// showTiming: whether to print the time of day (not needed inside a slot,
// since the slot's label already says it)
export function TaskRow({ habit, today, showTiming }) {
  const done = isDone(habit, today);
  const overdue = habit.standing && habit.date && habit.date < today && !done;

  let details;
  if (habit.standing) details = standingDetailsText(habit, today);
  else details = showTiming ? `${habit.exp} exp · ${TIMING_LABELS[habit.timing]}` : `${habit.exp} exp`;

  return (
    <Pressable
      onPress={() => toggleDone(habit)}
      style={({ pressed }) => [styles.task, done && styles.doneBorder, pressed && { opacity: 0.8 }]}
    >
      <View style={[styles.box, done && styles.doneBorder]}>
        {done && <PixelIcon rows={CROSSED_SWORDS} size={24} palette={{ B: colors.text, H: colors.accent }} />}
      </View>
      <View style={styles.text}>
        <Txt color={done ? colors.green : colors.text}>{habit.name}</Txt>
        <View style={styles.details}>
          <CategoryChip category={habit.category} />
          {overdue && (
            <View style={styles.overdue}>
              <Txt size={8} color={colors.bg} style={{ lineHeight: 10 }}>Overdue</Txt>
            </View>
          )}
          <Txt size={10} color={colors.muted}>{details}</Txt>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.text,
  },
  box: {
    width: 32,
    height: 32,
    borderWidth: BORDER,
    borderColor: colors.text,
    backgroundColor: colors.bg,
  },
  doneBorder: {
    borderColor: colors.green,
  },
  text: {
    flex: 1,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  overdue: {
    backgroundColor: colors.pink,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
});
