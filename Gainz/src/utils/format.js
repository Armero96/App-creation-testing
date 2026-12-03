// Turning numbers into readable text: durations, weights, sets.

const pad = (n) => String(n).padStart(2, '0');

// 12 → '12', 12.5 → '12.5', null → '–'
export function formatNumber(n) {
  if (n == null) return '–';
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

// Seconds → '1:30' or '1:02:00'
export function formatDuration(seconds) {
  if (seconds == null) return '–';
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

// Minutes → '45 min' or '1 h 05 min'
export function formatMinutes(min) {
  if (min == null) return '–';
  const m = Math.round(min);
  return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)} min` : `${m} min`;
}

// Big numbers → '12 345' (space as thousands separator)
export function formatBig(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

// One set as short text, e.g. '10 × 40 kg', '8 reps +5 kg', '30:00 · 5 km'.
// "which" is 'planned' or 'actual'.
export function describeSet(kind, set, which = 'planned') {
  const reps = set[`${which}_reps`];
  const weight = set[`${which}_weight`];
  const duration = set[`${which}_duration`];
  const distance = set[`${which}_distance`];
  switch (kind) {
    case 'weights':
      return `${formatNumber(reps)} × ${formatNumber(weight)} kg`;
    case 'bodyweight':
      return weight ? `${formatNumber(reps)} reps +${formatNumber(weight)} kg` : `${formatNumber(reps)} reps`;
    case 'cardio':
      return distance != null ? `${formatDuration(duration)} · ${formatNumber(distance)} km` : formatDuration(duration);
    default:
      return formatDuration(duration);
  }
}
