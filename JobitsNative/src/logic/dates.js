// Small date helpers. Dates are stored as "YYYY-MM-DD" text, in *local* time.
// Such strings can be compared with < and > directly, because they sort in
// the same order as the dates they stand for.
//
// The names of days and months are written out here instead of using
// toLocaleDateString(), so the text looks the same on every phone.

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// Turn a Date object into "YYYY-MM-DD" (local time)
export function dateToString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0'); // months start at 0
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Today's date as "YYYY-MM-DD" in local time.
// (toISOString() would give the date in UTC, which can be yesterday or tomorrow.)
export function todayString() {
  return dateToString(new Date());
}

// Turn "2026-11-20" into a Date object at local midnight
export function parseDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// The day after / before a date, e.g. addDays("2026-11-30", 1) -> "2026-12-01"
export function addDays(dateString, days) {
  const date = parseDate(dateString);
  date.setDate(date.getDate() + days);
  return dateToString(date);
}

// e.g. "Sat 21 Nov" (top of the Main screen)
export function formatDayLabel(dateString) {
  const d = parseDate(dateString);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

// e.g. "20 Nov 2026"
export function formatDate(dateString) {
  const d = parseDate(dateString);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

// e.g. "Sat 21 Nov 2026" (the quest form's date button)
export function formatLongDate(dateString) {
  const d = parseDate(dateString);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

// e.g. (2026, 10) -> "November 2026". month: 0 = January, like JavaScript dates
export function formatMonthTitle(year, month) {
  return `${MONTHS_LONG[month]} ${year}`;
}

// e.g. (2026, 10) -> "2026-11"
export function monthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

// Whole days from date a to date b (both "YYYY-MM-DD").
// Done in UTC so summer/winter clock changes can't make a day 23 or 25 hours.
export function daysBetween(a, b) {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return (Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000;
}

// The Monday of the week that a date falls in, as "YYYY-MM-DD"
export function weekStart(dateString) {
  const date = parseDate(dateString);
  const daysSinceMonday = (date.getDay() + 6) % 7; // Mon = 0, ..., Sun = 6
  date.setDate(date.getDate() - daysSinceMonday);
  return dateToString(date);
}

// A unique id for each quest, note or reward, so we can find it later
export function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
