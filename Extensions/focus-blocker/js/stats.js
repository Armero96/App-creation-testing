// Statistics page (part of the settings page). Asks background.js for the
// history and draws number tiles and simple bar charts with plain HTML/CSS.

import {
  lastDays, startOfWeek, focusBetween, focusThisWeek, firstRecordedDay, attemptTotals,
} from '../lib/history.js';
import { limitTarget } from '../lib/limits.js';
import { formatDuration } from '../lib/format.js';

const $ = (id) => document.getElementById(id);
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
let rangeDays = 7; // chosen period: 7, 30 or 90

/** Small helper to create an element with a class and text. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** "1 h 20 min" from milliseconds. */
const fmt = (ms) => formatDuration(Math.round(ms / 60_000));

/** "Mon 30 Nov" */
function dayName(date) {
  return `${DAY_SHORT[date.getDay()]} ${date.getDate()} ${date.toLocaleString('en', { month: 'short' })}`;
}

/** A round top value for a time chart's scale: 30 min, 1 h, 2 h, 3 h… */
function niceMax(ms) {
  const minutes = ms / 60_000;
  if (minutes <= 30) return 30 * 60_000;
  return Math.ceil(minutes / 60) * 60 * 60_000;
}

/** A round top value for a count chart's scale: 5, 10, 20, 50, 100… */
function niceCount(n) {
  for (const step of [5, 10, 20, 50, 100, 200, 500]) if (n <= step) return step;
  return Math.ceil(n / 1000) * 1000;
}

// How a chart turns its values into a scale and text: times or counts.
const TIME = { top: niceMax, format: fmt };
const COUNT = { top: niceCount, format: String };

/** The label under a day's bar, or '' to keep the axis readable. */
function axisLabel(date, count) {
  if (count <= 7) return DAY_SHORT[date.getDay()];
  if (count <= 30) return date.getDay() === 1 ? `${date.getDate()}/${date.getMonth() + 1}` : ''; // Mondays
  return date.getDate() === 1 ? date.toLocaleString('en', { month: 'short' }) : ''; // 1st of each month
}

/**
 * A bar chart. `bars` is one item per day:
 * { date, value, cap (optional allowance line), over (bool), empty (bool), tip }
 * `kind` is TIME (values in ms) or COUNT (plain numbers).
 */
function barChart(bars, kind = TIME) {
  const top = kind.top(Math.max(1, ...bars.map((b) => Math.max(b.value, b.cap ?? 0))));
  const chart = el('div', 'chart');
  chart.append(el('span', 'scale', kind.format(top)), el('span', 'zero', '0'));

  const row = el('div', 'bars');
  const labels = el('div', 'labels');
  for (const b of bars) {
    const slot = el('div', 'slot');
    slot.title = b.tip;
    const bar = el('div', 'bar' + (b.over ? ' over' : '') + (b.empty ? ' empty' : ''));
    bar.style.height = `${(b.value / top) * 100}%`;
    slot.append(bar);
    if (b.cap) {
      const cap = el('div', 'cap');
      cap.style.bottom = `${(b.cap / top) * 100}%`;
      slot.append(cap);
    }
    row.append(slot);
    labels.append(el('span', '', axisLabel(b.date, bars.length)));
  }
  chart.append(row, labels);
  return chart;
}

function tile(label, ms) {
  const t = el('div', 'tile');
  t.append(el('span', 'label', label), el('span', 'value', fmt(ms)));
  return t;
}

// --- Focus time -----------------------------------------------------------

function renderFocus(history, now, days) {
  const thisWeek = startOfWeek(now);
  const lastWeek = new Date(thisWeek);
  lastWeek.setDate(lastWeek.getDate() - 7);

  // Average only over days since recording started, so the first weeks aren't
  // pulled down by days before the extension kept statistics.
  const first = firstRecordedDay(history);
  const recorded = days.filter((d) => first && d.key >= first);
  const total = days.reduce((sum, d) => sum + (d.entry?.focusMs ?? 0), 0);
  const average = recorded.length ? total / recorded.length : 0;

  $('focus-tiles').replaceChildren(
    tile('This week', focusThisWeek(history, now)),
    tile('Last week', focusBetween(history, lastWeek.getTime(), thisWeek)),
    tile(`Last ${days.length} days`, total),
    tile('Daily average', average),
  );

  const bars = days.map((d) => {
    const value = d.entry?.focusMs ?? 0;
    return { date: d.date, value, empty: !d.entry, tip: `${dayName(d.date)}: ${d.entry ? fmt(value) : 'no data'}` };
  });
  $('focus-chart').replaceChildren(barChart(bars));
}

// --- Daily limits ---------------------------------------------------------

function renderLimits(days) {
  // Every limit that appears at least once in the chosen period.
  const keys = [...new Set(days.flatMap((d) => Object.keys(d.entry?.limits ?? {})))];
  const container = $('limit-charts');
  container.replaceChildren();
  if (keys.length === 0) {
    container.append(el('p', 'hint', 'No daily limits in this period.'));
    return;
  }

  for (const key of keys) {
    const name = siteName(key);
    const recordedDays = days.filter((d) => d.entry?.limits?.[key]);
    const usedUpCount = recordedDays.filter((d) => d.entry.limits[key].usedUp).length;

    const box = el('div', 'limit-chart');
    const title = el('h3', '', name + ' ');
    title.append(el('span', 'meta', `· used up on ${usedUpCount} of ${recordedDays.length} days`));
    box.append(title);

    const bars = days.map((d) => {
      const rec = d.entry?.limits?.[key];
      if (!rec) return { date: d.date, value: 0, empty: true, tip: `${dayName(d.date)}: no limit` };
      return {
        date: d.date,
        value: rec.usedMs,
        cap: rec.minutes * 60_000,
        over: rec.usedUp,
        tip: `${dayName(d.date)}: ${fmt(rec.usedMs)} of ${formatDuration(rec.minutes)}`,
      };
    });
    box.append(barChart(bars));
    container.append(box);
  }
}

// --- Blocked attempts -----------------------------------------------------

const siteName = (key) => limitTarget(key)?.name ?? key.replace(/^\w+:/, '');

function renderAttempts(days) {
  const bars = days.map((d) => {
    const count = Object.values(d.entry?.blocked ?? {}).reduce((a, b) => a + b, 0);
    const tip = d.entry ? `${dayName(d.date)}: ${count} attempt${count === 1 ? '' : 's'}` : `${dayName(d.date)}: no data`;
    return { date: d.date, value: count, empty: !d.entry, tip };
  });
  $('attempt-chart').replaceChildren(barChart(bars, COUNT));

  // Top 10 sites in the period, each with a bar relative to the first one.
  const totals = attemptTotals(days).slice(0, 10);
  const list = $('attempt-top');
  list.replaceChildren();
  if (totals.length === 0) {
    list.append(el('li', 'empty', 'No blocked attempts in this period.'));
    return;
  }
  const most = totals[0][1];
  for (const [key, count] of totals) {
    const track = el('span', 'track');
    const fill = el('span', 'fill');
    fill.style.display = 'block';
    fill.style.width = `${(count / most) * 100}%`;
    track.append(fill);
    const li = el('li');
    li.append(el('span', 'name', siteName(key)), track, el('span', 'count', String(count)));
    list.append(li);
  }
}

// --- Page -----------------------------------------------------------------

/** Fetches the history and redraws the whole page. Called by options.js. */
export async function renderStats() {
  const res = await chrome.runtime.sendMessage({ type: 'getHistory' });
  if (!res?.ok) return;
  const { history, now } = res;
  const days = lastDays(history, now, rangeDays);

  renderFocus(history, now, days);
  renderLimits(days);
  renderAttempts(days);

  const first = firstRecordedDay(history);
  $('stats-since').textContent = first
    ? `Statistics are kept for 90 days. Recording started on ${dayName(new Date(first + 'T12:00'))}.`
    : 'Nothing recorded yet. Statistics start as soon as a lock or a daily limit is active.';
}

// Period buttons: 7 / 30 / 90 days.
for (const button of document.querySelectorAll('.range button')) {
  button.addEventListener('click', () => {
    rangeDays = Number(button.dataset.days);
    for (const b of document.querySelectorAll('.range button')) {
      b.setAttribute('aria-pressed', String(b === button));
    }
    renderStats();
  });
}
