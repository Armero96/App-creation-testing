// ===== Screen 2: Quests =====
// All quests, with filters, Edit / Delete, and the ⋮ menu (backup,
// reminders, reset). The + button that adds a quest lives in App.js.
import { Pressable, StyleSheet, View } from 'react-native';
import { PixelIcon } from '../components/Pixel';
import {
  CategoryChip, Checkbox, ConfirmButton, Heading, PixelButton, Placeholder, Txt,
} from '../components/ui';
import { data } from '../data';
import { formatDate, todayString } from '../logic/dates';
import { matchesFilters, REPEAT_LABELS, TIMING_LABELS } from '../logic/game';
import { MENU_DOTS } from '../pixel/icons';
import { deleteHabit, setFilter } from '../store';
import { BORDER, categoryColors, colors } from '../theme';

const CATEGORY_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'strength', label: 'STR' },
  { value: 'mind', label: 'MIND' },
  { value: 'constitution', label: 'CON' },
  { value: 'none', label: 'None' },
];

const TYPE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'oneoff', label: 'One-off' },
  { value: 'repeating', label: 'Repeating' },
  { value: 'standing', label: 'Side quest' },
];

export function QuestsScreen({ onEdit, onOpenMenu }) {
  const today = todayString();
  const habits = data.habits;
  const shown = habits.filter((habit) => matchesFilters(habit, today));

  return (
    <View>
      {/* Title, with the ⋮ menu on the right */}
      <View style={styles.header}>
        <Heading style={styles.title}>Quests</Heading>
        <Pressable onPress={onOpenMenu} style={styles.menuButton} hitSlop={8}>
          <PixelIcon rows={MENU_DOTS} size={24} color={colors.text} />
        </Pressable>
      </View>

      {/* Filters: hidden while there are no quests (nothing to filter yet) */}
      {habits.length > 0 && (
        <View style={styles.filters}>
          <FilterRow label="Category" group="category" options={CATEGORY_FILTERS} />
          <FilterRow label="Type" group="type" options={TYPE_FILTERS} />
          <Checkbox
            label="Show completed"
            checked={data.filters.showCompleted}
            onPress={() => setFilter('showCompleted', !data.filters.showCompleted)}
          />
        </View>
      )}

      {habits.length === 0 && <Placeholder>No quests yet</Placeholder>}
      {habits.length > 0 && shown.length === 0 && <Placeholder>No quests match these filters</Placeholder>}

      {shown.map((habit) => (
        <View key={habit.id} style={styles.item}>
          <Txt style={styles.name}>{habit.name}</Txt>
          <View style={styles.details}>
            <CategoryChip category={habit.category} />
            <Txt size={10} color={colors.muted}>{detailsText(habit)}</Txt>
          </View>
          <View style={styles.actions}>
            <PixelButton label="Edit" variant="plain" textSize={10} onPress={() => onEdit(habit)} style={styles.action} />
            <ConfirmButton label="Delete" textSize={10} onConfirm={() => deleteHabit(habit.id)} style={styles.action} />
          </View>
        </View>
      ))}
    </View>
  );
}

// e.g. "5 exp · every day · morning", or "Side quest · by 3 Dec 2026"
function detailsText(habit) {
  if (habit.standing) {
    return habit.date ? `Side quest · by ${formatDate(habit.date)}` : 'Side quest · no deadline';
  }
  const when = habit.repeat ? REPEAT_LABELS[habit.repeat] : formatDate(habit.date);
  return `${habit.exp} exp · ${when} · ${TIMING_LABELS[habit.timing]}`;
}

// One row of filter options. Unselected options are grey; the chosen one is
// filled with its colour (the category's colour, or off-white).
function FilterRow({ label, group, options }) {
  return (
    <View style={styles.filterRow}>
      <Txt size={8} color={colors.muted} style={styles.filterLabel}>{label.toUpperCase()}</Txt>
      <View style={styles.filterOptions}>
        {options.map((option) => {
          const selected = data.filters[group] === option.value;
          const colour = categoryColors[option.value] || colors.text;
          return (
            <PixelButton
              key={option.value}
              label={option.label}
              textSize={10}
              onPress={() => setFilter(group, option.value)}
              look={selected
                ? { bg: colour, fg: colors.bg, border: colour }
                : { bg: colors.bg, fg: colors.muted, border: colors.muted }}
              style={styles.filterOption}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    marginTop: 8,
  },
  menuButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filters: {
    marginBottom: 20,
  },
  filterRow: {
    marginBottom: 12,
  },
  filterLabel: {
    marginBottom: 6,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterOption: {
    minHeight: 40,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  item: {
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.text,
    padding: 12,
    marginBottom: 12,
  },
  name: {
    marginBottom: 8,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  action: {
    minWidth: 96,
    minHeight: 44,
  },
});
