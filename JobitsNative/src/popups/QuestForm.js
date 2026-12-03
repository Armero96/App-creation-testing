// The "New quest" / "Edit quest" form.
// habit = null: a blank form for a new quest; otherwise its fields are
// filled in for editing.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PixelIcon } from '../components/Pixel';
import {
  CATEGORY_NAMES, ChoiceRow, ErrorText, Field, FormButtons, Heading, Hint, Label, PixelButton, Popup, Txt,
} from '../components/ui';
import { formatLongDate, todayString } from '../logic/dates';
import { CATEGORY_KEYS } from '../logic/game';
import { CATEGORY_ICONS } from '../pixel/icons';
import { saveQuest } from '../store';
import { BORDER, categoryColors, colors } from '../theme';
import { DatePicker } from './DatePicker';

const QUEST_TYPES = [
  { value: 'oneoff', label: 'One-off' },
  { value: 'repeating', label: 'Repeating' },
  { value: 'side', label: 'Side quest' },
];

// The line under the type buttons, explaining the choice
const QUEST_TYPE_HINTS = {
  oneoff: 'Done once, on its date. If missed, it carries over to the next day.',
  repeating: 'Comes back on a schedule, e.g. every day.',
  side: 'No exp and no fixed day: do it whenever. It only blocks the day if it has a deadline and that day comes.',
};

const REPEAT_OPTIONS = [
  { value: 'daily', label: 'Every day' },
  { value: 'workdays', label: 'Work days' },
  { value: 'every2days', label: 'Every 2nd day' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
];

const TIMING_OPTIONS = [
  { value: 'anytime', label: 'Any time' },
  { value: 'morning', label: 'Morning' },
  { value: 'noon', label: 'Noon' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
];

const CATEGORY_SHORT = { strength: 'STR', mind: 'MIND', constitution: 'CON' };

export function QuestForm({ habit, onClose }) {
  const editing = habit !== null;
  // The form's fields, filled in from the quest when editing
  const [name, setName] = useState(editing ? habit.name : '');
  // "oneoff", "repeating" or "side" (in the stored data, a side quest has standing: true)
  const [type, setType] = useState(
    editing ? (habit.standing ? 'side' : habit.repeat ? 'repeating' : 'oneoff') : 'oneoff'
  );
  const [exp, setExp] = useState(editing && !habit.standing ? String(habit.exp) : '');
  const [date, setDate] = useState(editing ? habit.date || '' : todayString());
  const [repeat, setRepeat] = useState(editing && habit.repeat ? habit.repeat : 'daily');
  const [timing, setTiming] = useState(editing ? habit.timing || 'anytime' : 'anytime');
  const [category, setCategory] = useState(editing ? habit.category || null : null);
  const [error, setError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const side = type === 'side';

  // Tapping a type button. The date changes meaning between types:
  // side quests have an optional deadline, the others need a date.
  function chooseType(newType) {
    const wasSide = side;
    setType(newType);
    if (newType === 'side' && !wasSide && !editing) setDate('');  // new side quest: no deadline yet
    else if (newType !== 'side' && date === '') setDate(todayString()); // others need a date
  }

  function save() {
    const trimmed = name.trim();
    if (trimmed === '') {
      setError('Please enter a name.');
      return;
    }

    // Side quest (stored as "standing"): only the name is required
    if (side) {
      saveQuest(editing ? habit.id : null, {
        name: trimmed,
        exp: 0,             // side quests give no exp
        date: date || null, // the deadline, or null for "no deadline"
        repeat: null,
        timing: 'anytime',
        category,
        standing: true,
      });
      onClose();
      return;
    }

    const expValue = Number(exp);
    if (!Number.isInteger(expValue) || expValue < 1) {
      setError('Exp must be a whole number of 1 or more.');
      return;
    }
    if (date === '') {
      setError('Please pick a date.');
      return;
    }
    saveQuest(editing ? habit.id : null, {
      name: trimmed,
      exp: expValue,
      date,
      repeat: type === 'repeating' ? repeat : null, // null = one-off quest
      timing,
      category, // null = no category
      standing: false,
    });
    onClose();
  }

  const dateLabel = side ? 'Deadline (optional)' : type === 'repeating' ? 'Start date' : 'Date';
  const dateText = date ? formatLongDate(date) : side ? 'No deadline' : 'Pick a date';

  return (
    <Popup visible onClose={onClose}>
      <Heading style={styles.title}>{editing ? 'Edit quest' : 'New quest'}</Heading>

      <Label>Name</Label>
      {/* For a new quest the keyboard opens straight away; when editing it
          doesn't, so it won't cover the form if you only change e.g. the category */}
      <Field value={name} onChangeText={setName} maxLength={40} autoFocus={!editing} />

      <Label>Type</Label>
      <ChoiceRow options={QUEST_TYPES} value={type} onChange={chooseType} textSize={8} />
      <Hint>{QUEST_TYPE_HINTS[type]}</Hint>

      {!side && (
        <>
          <Label>Exp</Label>
          <Field value={exp} onChangeText={setExp} keyboardType="number-pad" maxLength={5} />
        </>
      )}

      <Label>{dateLabel}</Label>
      {/* The date "field": shows the chosen date, opens Jobits' own date picker */}
      <Pressable onPress={() => setPickerOpen(true)} style={styles.dateButton}>
        <Txt size={12} color={date ? colors.bg : colors.muted}>{dateText}</Txt>
      </Pressable>
      {side && (
        <PixelButton label="No deadline" textSize={10} onPress={() => setDate('')} style={styles.noDeadline} />
      )}

      {type === 'repeating' && (
        <>
          <Label>Repeat</Label>
          <ChoiceRow options={REPEAT_OPTIONS} value={repeat} onChange={setRepeat} wrap textSize={8} />
        </>
      )}

      {!side && (
        <>
          <Label>Time of day</Label>
          <ChoiceRow options={TIMING_OPTIONS} value={timing} onChange={setTiming} wrap textSize={8} />
        </>
      )}

      {/* Category: tap a sticker to choose it, tap it again to clear it */}
      <Label>Category (optional)</Label>
      <View style={styles.categories}>
        {CATEGORY_KEYS.map((key) => {
          const selected = category === key;
          const colour = categoryColors[key];
          return (
            <Pressable
              key={key}
              accessibilityLabel={CATEGORY_NAMES[key]}
              onPress={() => setCategory(selected ? null : key)}
              style={[styles.sticker, { borderColor: colour }, selected && { backgroundColor: colour }]}
            >
              <PixelIcon rows={CATEGORY_ICONS[key]} size={24} color={selected ? colors.bg : colour} />
              <Txt size={10} color={selected ? colors.bg : colour}>{CATEGORY_SHORT[key]}</Txt>
            </Pressable>
          );
        })}
      </View>

      <ErrorText>{error}</ErrorText>

      <FormButtons>
        <PixelButton label="Cancel" onPress={onClose} style={{ flex: 1 }} />
        {/* Greyed out until the quest has a name */}
        <PixelButton label="Save" variant="primary" disabled={name.trim() === ''} onPress={save} style={{ flex: 1 }} />
      </FormButtons>

      {pickerOpen && (
        <DatePicker
          value={date}
          onPick={(day) => { setDate(day); setPickerOpen(false); }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </Popup>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 0,
    marginBottom: 0,
  },
  dateButton: {
    padding: 10,
    backgroundColor: colors.text,
    borderWidth: BORDER,
    borderColor: colors.muted,
  },
  noDeadline: {
    alignSelf: 'flex-start',
    minHeight: 40,
    marginTop: 8,
    paddingHorizontal: 12,
  },
  categories: {
    flexDirection: 'row',
    gap: 8,
  },
  sticker: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    minHeight: 72,
    paddingVertical: 8,
    paddingHorizontal: 4,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
  },
});
