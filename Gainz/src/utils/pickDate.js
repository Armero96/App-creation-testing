// Opens Android's own date picker and returns the chosen date as a key
// ('2026-12-03'), or null if cancelled. Weeks in the picker start on Monday.
import { DateTimePickerAndroid, DAY_OF_WEEK_ANDROID } from '@react-native-community/datetimepicker';
import { fromKey, toKey } from './dates';

export function pickDate(initialKey) {
  // A Promise lets the caller "await" the answer: const date = await pickDate(...)
  return new Promise((resolve) => {
    DateTimePickerAndroid.open({
      value: initialKey ? fromKey(initialKey) : new Date(),
      mode: 'date',
      firstDayOfWeek: DAY_OF_WEEK_ANDROID?.MONDAY,
      onChange: (event, date) => resolve(event.type === 'set' && date ? toKey(date) : null),
    });
  });
}
