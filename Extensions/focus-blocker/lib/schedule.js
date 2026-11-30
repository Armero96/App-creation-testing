// Recurring schedules. A schedule is { id, label, days: [0-6, Sunday = 0],
// start: "HH:MM", end: "HH:MM", enabled }. When end <= start, the window runs
// overnight into the next day. `days` refers to the day the window starts.

const HM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function toMinutes(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

function durationMinutes(schedule) {
  const d = toMinutes(schedule.end) - toMinutes(schedule.start);
  return d > 0 ? d : d + 24 * 60;
}

/** Concrete time windows of one schedule for days in [from - daysBack, from + daysForward]. */
function windowsOf(schedule, from, daysBack, daysForward) {
  if (!schedule.enabled) return [];
  const startMin = toMinutes(schedule.start);
  const dur = durationMinutes(schedule);
  const base = new Date(from);
  base.setHours(0, 0, 0, 0);

  const out = [];
  for (let offset = -daysBack; offset <= daysForward; offset++) {
    const day = new Date(base);
    day.setDate(base.getDate() + offset);
    if (!schedule.days.includes(day.getDay())) continue;
    const start = new Date(day);
    start.setHours(0, startMin, 0, 0);
    const end = new Date(day);
    end.setHours(0, startMin + dur, 0, 0); // Date handles overflow and DST
    out.push({ start: start.getTime(), end: end.getTime() });
  }
  return out;
}

/** Schedules running right now, with the time each one ends. */
export function activeWindows(schedules, now) {
  const active = [];
  for (const s of schedules) {
    for (const w of windowsOf(s, now, 1, 0)) {
      if (w.start <= now && now < w.end) active.push({ id: s.id, end: w.end });
    }
  }
  return active;
}

/** Next moment any schedule starts or ends, or null if none in the coming week. */
export function nextBoundary(schedules, now) {
  let next = null;
  for (const s of schedules) {
    for (const w of windowsOf(s, now, 1, 7)) {
      for (const t of [w.start, w.end]) {
        if (t > now && (next === null || t < next)) next = t;
      }
    }
  }
  return next;
}

/** Validates and cleans a schedule from the setup page. Throws on bad input. */
export function validateSchedule(input) {
  const days = [...new Set((input?.days ?? []).map(Number))]
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    .sort();
  if (days.length === 0) throw new Error('Pick at least one day.');
  if (!HM_RE.test(input.start ?? '') || !HM_RE.test(input.end ?? '')) {
    throw new Error('Enter a start and an end time.');
  }
  if (input.start === input.end) throw new Error('Start and end times must be different.');
  return {
    id: typeof input.id === 'string' ? input.id : undefined,
    label: String(input.label ?? '').trim().slice(0, 40),
    days,
    start: input.start,
    end: input.end,
    enabled: input.enabled !== false,
  };
}

export function isOvernight(schedule) {
  return toMinutes(schedule.end) <= toMinutes(schedule.start);
}
