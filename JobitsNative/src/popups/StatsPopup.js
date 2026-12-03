// The stats popup, opened by tapping the adventurer: this month's STR / MIND
// / CON in detail, with arrows to look back at previous months, and the
// adventurer as it looked that month.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MonthNav } from '../components/MonthGrid';
import { AdventurerArt } from '../components/Pixel';
import { CATEGORY_NAMES, CategoryChip, Hint, PixelButton, Popup, ProgressBar, Txt } from '../components/ui';
import { dateToString, formatMonthTitle, monthKey, parseDate, todayString } from '../logic/dates';
import {
  CATEGORY_KEYS, EXP_PER_STAT_LEVEL, firstTrackedDay, gearOn, gearText, monthStats, statLevel,
} from '../logic/game';
import { categoryColors, colors } from '../theme';

export function StatsPopup({ onClose }) {
  const today = todayString();
  const start = parseDate(today);
  const [year, setYear] = useState(start.getFullYear());
  const [month, setMonth] = useState(start.getMonth());

  function changeMonth(step) {
    const date = new Date(year, month + step, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth());
  }

  const key = monthKey(year, month);
  // The adventurer at the end of that month (today, for the current month).
  // "Day 0 of next month" is the last day of this month.
  const lastDay = dateToString(new Date(year, month + 1, 0));
  const gear = gearOn(lastDay < today ? lastDay : today);
  const stats = monthStats(key);

  // No going into the future, or back before the first month anything was ticked
  const thisMonth = today.slice(0, 7);
  const first = firstTrackedDay();
  const firstMonth = first ? first.slice(0, 7) : thisMonth;

  return (
    <Popup visible onClose={onClose}>
      <MonthNav
        title={formatMonthTitle(year, month)}
        onPrev={() => changeMonth(-1)}
        onNext={() => changeMonth(1)}
        prevDisabled={key <= firstMonth}
        nextDisabled={key >= thisMonth}
      />
      <View style={styles.art}>
        <AdventurerArt gear={gear} scale={5} />
      </View>
      <Txt size={8} color={colors.muted} style={styles.gear}>{gearText(gear)}</Txt>

      {CATEGORY_KEYS.map((category) => (
        <StatBlock key={category} category={category} exp={stats[category]} />
      ))}

      <Hint>Every 100 exp in a category gives +1 level. Stats start again on the 1st of each month.</Hint>
      <PixelButton label="Close" onPress={onClose} style={styles.close} />
    </Popup>
  );
}

// One block per stat: label, level, exp, and a bar towards the next level
function StatBlock({ category, exp }) {
  const level = statLevel(exp);
  const intoLevel = exp % EXP_PER_STAT_LEVEL;    // exp earned since the last level
  const toNext = EXP_PER_STAT_LEVEL - intoLevel; // exp still needed for the next one
  return (
    <View style={styles.block}>
      <View style={styles.blockHeader}>
        <View style={styles.blockName}>
          <CategoryChip category={category} />
          <Txt size={10}>{CATEGORY_NAMES[category]}</Txt>
        </View>
        <Txt size={10} color={colors.accent}>Level {level}</Txt>
      </View>
      <ProgressBar fraction={intoLevel / EXP_PER_STAT_LEVEL} color={categoryColors[category]} height={16} />
      <Txt size={8} color={colors.muted} style={styles.blockExp}>
        {exp} exp · {toNext} to level {level + 1}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  art: {
    alignItems: 'center',
  },
  gear: {
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  block: {
    marginBottom: 16,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  blockName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  blockExp: {
    marginTop: 6,
  },
  close: {
    marginTop: 12,
  },
});
