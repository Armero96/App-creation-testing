// The calendar popup, opened by tapping today's date on the Main screen.
// Completed days are green, missed days pink, today has a yellow outline.
// Tapping a day (not in the future) shows its result and the quests ticked.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DayButton, MonthGrid, MonthNav } from '../components/MonthGrid';
import { PixelButton, Placeholder, Popup, Txt } from '../components/ui';
import { data } from '../data';
import { formatDayLabel, formatMonthTitle, parseDate, todayString } from '../logic/dates';
import { dayStatus, STATUS_LABELS } from '../logic/game';
import { colors } from '../theme';

// The colours of a day square, by status
function dayLook(status, isToday) {
  const looks = {
    completed: { bg: colors.green, fg: colors.bg, border: colors.green },
    missed: { bg: colors.pink, fg: colors.bg, border: colors.pink },
    today: { bg: colors.panel, fg: colors.text, border: colors.panel },
    future: { bg: 'transparent', fg: colors.muted, border: 'transparent' },
    untracked: { bg: 'transparent', fg: colors.muted, border: 'transparent' },
  };
  const look = { ...looks[status] };
  if (isToday) look.border = colors.accent; // yellow outline, also on top of green
  return look;
}

export function CalendarPopup({ onClose }) {
  const today = todayString();
  const start = parseDate(today);
  const [year, setYear] = useState(start.getFullYear());
  const [month, setMonth] = useState(start.getMonth());
  const [selected, setSelected] = useState(today); // show today's details to start with

  function changeMonth(step) {
    const date = new Date(year, month + step, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth());
  }

  // The quests ticked on the selected day (deleted quests have their ticks removed too)
  const ticked = (data.completions[selected] || [])
    .map((id) => data.habits.find((h) => h.id === id))
    .filter((h) => h !== undefined);

  return (
    <Popup visible onClose={onClose}>
      <MonthNav title={formatMonthTitle(year, month)} onPrev={() => changeMonth(-1)} onNext={() => changeMonth(1)} />
      <MonthGrid
        year={year}
        month={month}
        renderDay={(day) => {
          const status = dayStatus(day, today);
          return (
            <DayButton
              label={Number(day.slice(8))}
              look={dayLook(status, day === today)}
              selected={day === selected}
              disabled={status === 'future'}
              onPress={() => setSelected(day)}
            />
          );
        }}
      />

      {/* Small coloured squares explaining the colours */}
      <View style={styles.legend}>
        <View style={[styles.swatch, { backgroundColor: colors.green }]} />
        <Txt size={8} color={colors.muted}>Completed</Txt>
        <View style={[styles.swatch, { backgroundColor: colors.pink, marginLeft: 8 }]} />
        <Txt size={8} color={colors.muted}>Missed</Txt>
      </View>

      {/* Details of the tapped day */}
      <View style={styles.details}>
        <Txt size={10} color={colors.accent} style={styles.detailsTitle}>
          {formatDayLabel(selected)} · {STATUS_LABELS[dayStatus(selected, today)]}
        </Txt>
        {ticked.length === 0
          ? <Placeholder size={10}>Nothing ticked</Placeholder>
          : ticked.map((habit) => <Txt key={habit.id} size={10}>• {habit.name}</Txt>)}
      </View>

      <PixelButton label="Close" onPress={onClose} style={styles.close} />
    </Popup>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  swatch: {
    width: 10,
    height: 10,
  },
  details: {
    minHeight: 64,
    marginTop: 12,
  },
  detailsTitle: {
    marginBottom: 6,
  },
  close: {
    marginTop: 12,
  },
});
