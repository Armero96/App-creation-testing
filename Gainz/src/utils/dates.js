// Date helpers. Dates are stored as text keys like '2026-12-03' (year-month-day),
// which sort correctly and avoid time-zone surprises.

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n) => String(n).padStart(2, '0');

// Date object → '2026-12-03'
export function toKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// '2026-12-03' → Date object (at midnight, local time)
export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey() {
  return toKey(new Date());
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

// 0 = Monday … 6 = Sunday (weeks start on Monday)
export function weekdayIndex(date) {
  return (date.getDay() + 6) % 7;
}

// The Monday of the week that contains this date
export function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return addDays(d, -weekdayIndex(d));
}

export function weekdayName(date) {
  return DAY_NAMES[weekdayIndex(date)];
}

// '2026-12-03' → 'Thu 3 Dec' (adds the year if it isn't this year)
export function formatDay(key) {
  const d = fromKey(key);
  const year = d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : '';
  return `${weekdayName(d)} ${d.getDate()} ${MONTHS[d.getMonth()]}${year}`;
}

// '3 Dec' (short, for chart labels)
export function formatShort(date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

// Monday → '30 Nov – 6 Dec 2026'
export function formatWeekRange(monday) {
  const sunday = addDays(monday, 6);
  return `${formatShort(monday)} – ${formatShort(sunday)} ${sunday.getFullYear()}`;
}
