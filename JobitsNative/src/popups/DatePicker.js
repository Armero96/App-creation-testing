// Jobits' own date picker (opened from the quest form), so weeks start on
// Monday whatever the phone's settings. Today is outlined; the chosen day is
// filled in yellow.
import { useState } from 'react';
import { DayButton, MonthGrid, MonthNav } from '../components/MonthGrid';
import { FormButtons, PixelButton, Popup } from '../components/ui';
import { formatMonthTitle, parseDate, todayString } from '../logic/dates';
import { colors } from '../theme';

// value: the chosen date ("YYYY-MM-DD" or ""); onPick(date) when a day is tapped
export function DatePicker({ value, onPick, onClose }) {
  // Open on the month of the chosen date (or this month, if none yet)
  const start = parseDate(value || todayString());
  const [year, setYear] = useState(start.getFullYear());
  const [month, setMonth] = useState(start.getMonth());
  const today = todayString();

  // Move a month back (-1) or forward (+1). new Date() handles the year change.
  function changeMonth(step) {
    const date = new Date(year, month + step, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth());
  }

  return (
    <Popup visible onClose={onClose}>
      <MonthNav
        title={formatMonthTitle(year, month)}
        onPrev={() => changeMonth(-1)}
        onNext={() => changeMonth(1)}
      />
      <MonthGrid
        year={year}
        month={month}
        renderDay={(day) => {
          const chosen = day === value;
          const look = chosen
            ? { bg: colors.accent, fg: colors.bg, border: colors.accent }
            : { bg: colors.panel, fg: colors.text, border: day === today ? colors.accent : colors.panel };
          return <DayButton label={Number(day.slice(8))} look={look} onPress={() => onPick(day)} />;
        }}
      />
      <FormButtons>
        <PixelButton label="Cancel" onPress={onClose} style={{ flex: 1, marginTop: 8 }} />
        <PixelButton label="Today" variant="primary" onPress={() => onPick(today)} style={{ flex: 1, marginTop: 8 }} />
      </FormButtons>
    </Popup>
  );
}
