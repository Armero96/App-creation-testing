// One month as a grid of days, weeks starting on Monday.
// Shared by the calendar and the date picker: each one decides what a day
// looks like by passing in its own renderDay function.
import { Pressable, StyleSheet, View } from 'react-native';
import { dateToString } from '../logic/dates';
import { colors } from '../theme';
import { Txt } from './ui';

const WEEKDAY_HEADERS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

// month: 0 = January ... 11 = December (like JavaScript's Date)
export function MonthGrid({ year, month, renderDay }) {
  // Empty squares before the 1st, so it lands under the right weekday.
  // getDay() counts from Sunday (0); "+ 6) % 7" makes Monday 0 instead.
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  // "Day 0 of next month" is the last day of this month
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  WEEKDAY_HEADERS.forEach((name) => cells.push(
    <View key={name} style={styles.cell}>
      <Txt size={8} color={colors.muted} style={styles.center}>{name}</Txt>
    </View>
  ));
  for (let i = 0; i < blanks; i++) cells.push(<View key={`blank${i}`} style={styles.cell} />);
  for (let day = 1; day <= daysInMonth; day++) {
    const dateString = dateToString(new Date(year, month, day));
    cells.push(<View key={dateString} style={styles.cell}>{renderDay(dateString)}</View>);
  }
  return <View style={styles.grid}>{cells}</View>;
}

// One square day button.
// look: { bg, fg, border } colours; selected: an off-white frame around it.
export function DayButton({ label, look, selected, disabled, onPress }) {
  return (
    <View style={[styles.frame, selected && { borderColor: colors.text }]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={[styles.day, { backgroundColor: look.bg, borderColor: look.border }]}
      >
        <Txt size={10} color={look.fg}>{label}</Txt>
      </Pressable>
    </View>
  );
}

// Arrows and the month's name: "<  November 2026  >"
export function MonthNav({ title, onPrev, onNext, prevDisabled, nextDisabled }) {
  return (
    <View style={styles.nav}>
      <Pressable onPress={onPrev} disabled={prevDisabled} style={[styles.arrow, prevDisabled && styles.arrowOff]}>
        <Txt size={14}>{'<'}</Txt>
      </Pressable>
      <Txt size={12} color={colors.accent}>{title}</Txt>
      <Pressable onPress={onNext} disabled={nextDisabled} style={[styles.arrow, nextDisabled && styles.arrowOff]}>
        <Txt size={14}>{'>'}</Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    padding: 2,
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  frame: {
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  day: {
    flex: 1,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  arrow: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panel,
    borderWidth: 4,
    borderColor: colors.text,
  },
  arrowOff: {
    opacity: 0.3,
  },
});
