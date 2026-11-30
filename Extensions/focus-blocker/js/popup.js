// Popup: shows the current lock and the time left on daily limits, lets you
// pick a duration, and asks for confirmation before starting (or extending) a session.

import { formatClock, formatRemaining, formatDuration } from '../lib/format.js';

const $ = (id) => document.getElementById(id);
let status = null; // latest answer from the background worker
let selected = null; // minutes as a number, or 'custom'
let loadedAt = 0; // when `status` arrived (for the daily-limit countdowns)

/** Sends a message to background.js and throws its error message, if any. */
async function send(msg) {
  const res = await chrome.runtime.sendMessage(msg);
  if (!res?.ok) throw new Error(res?.error || 'Something went wrong.');
  return res;
}

function showError(message) {
  $('error').textContent = message || '';
  $('error').hidden = !message;
}

/** Minutes chosen in the picker, or 0 if nothing valid is chosen. */
function chosenMinutes() {
  if (selected === 'custom') {
    const h = parseInt($('custom-h').value, 10) || 0;
    const m = parseInt($('custom-m').value, 10) || 0;
    return Math.max(0, h * 60 + m);
  }
  return selected ?? 0;
}

/** When the manual session would end if started now with `minutes`. */
function sessionEndFor(minutes) {
  return Math.max(Date.now(), status.sessionEndsAt) + minutes * 60_000;
}

// --- Rendering ------------------------------------------------------------

function renderStatus() {
  const el = $('status');
  el.replaceChildren();

  if (!status.locked) {
    el.className = 'status';
    el.append(line('No focus session running.'));
    if (status.blockedCount === 0) {
      el.append(line('Your block list is empty, so there is nothing to block yet.', 'sub'));
    } else {
      el.append(line(`${status.blockedCount} domains will be blocked.`, 'sub'));
    }
    return;
  }

  el.className = 'status locked';
  el.append(line(`Focused until ${formatClock(status.until)}`, 'sub'));
  const countdown = line('', 'big');
  countdown.id = 'countdown';
  el.append(countdown);

  // Why we're locked: manual session and/or named schedules
  const reasons = [];
  if (status.sessionActive) reasons.push('Focus session');
  for (const id of status.activeScheduleIds) {
    const s = status.schedules.find((x) => x.id === id);
    reasons.push(s?.label ? `Schedule: ${s.label}` : 'Schedule');
  }
  el.append(line(reasons.join(' · '), 'sub'));
  tick();
}

/** "Left today": each daily limit with its remaining time. */
function renderLimits() {
  $('limits').hidden = status.limits.length === 0;
  const list = $('limit-list');
  list.replaceChildren();
  for (const l of status.limits) {
    const li = document.createElement('li');
    li.className = l.exhausted ? 'used-up' : l.inUse ? 'in-use' : '';
    const name = document.createElement('span');
    name.textContent = l.name;
    const left = document.createElement('span');
    left.className = 'left';
    left.dataset.key = l.key; // lets tick() update it every second
    li.append(name, left);
    list.append(li);
  }
  tickLimits();
}

/** Time left on each limit; the one(s) in use count down while the popup is open. */
function tickLimits() {
  const elapsed = Date.now() - loadedAt;
  for (const l of status?.limits ?? []) {
    const el = document.querySelector(`.limits .left[data-key="${CSS.escape(l.key)}"]`);
    if (!el) continue;
    const left = l.inUse ? l.leftMs - elapsed : l.leftMs;
    el.textContent = l.exhausted ? 'Used up' : left > 0 ? formatRemaining(left) : '0:00';
    if (l.inUse && left <= 0 && !l.exhausted) load(); // ran out: get the new state
  }
}

function line(text, className) {
  const p = document.createElement('p');
  p.textContent = text;
  if (className) p.className = className;
  return p;
}

/** Updates the countdown every second; reloads status when it reaches zero. */
function tick() {
  const el = $('countdown');
  if (!el) return;
  const left = status.until - Date.now();
  el.textContent = formatRemaining(left);
  if (left <= 0) load();
}

function renderPicker() {
  const extending = status.sessionActive;
  $('picker-title').textContent = extending ? 'Extend the session by…' : 'Block sites for…';

  for (const chip of $('chips').children) {
    const value = chip.dataset.min === 'custom' ? 'custom' : Number(chip.dataset.min);
    chip.setAttribute('aria-pressed', String(value === selected));
  }
  $('custom').classList.toggle('active', selected === 'custom');

  const minutes = chosenMinutes();
  const tooLong = minutes > 0 && sessionEndFor(minutes) - Date.now() > status.maxSessionMinutes * 60_000;

  // Work out why Start can't be pressed (if it can't), and always say so.
  let problem = '';
  if (status.blockedCount === 0) {
    problem = 'Your block list is empty, so there is nothing to block. Add sites via the link below.';
  } else if (selected === null) {
    problem = 'Pick a duration above.';
  } else if (minutes < 1) {
    problem = 'Enter at least 1 minute.';
  } else if (tooLong) {
    problem = 'A session can run at most 12 hours from now.';
  }

  $('start').disabled = problem !== '';
  $('start').textContent = minutes >= 1
    ? `${extending ? 'Extend' : 'Start'}: ${formatDuration(minutes)}`
    : extending ? 'Extend session' : 'Start focus';
  showError(problem);
}

function render() {
  renderStatus();
  renderLimits();
  renderPicker();
  $('week-summary').textContent = `This week: ${formatDuration(Math.round(status.weekFocusMs / 60_000))} focused`;
}

async function load() {
  try {
    status = await send({ type: 'getStatus' });
    loadedAt = Date.now();
    render();
  } catch (err) {
    showError(err.message);
  }
}

// --- Events ---------------------------------------------------------------

$('chips').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  selected = chip.dataset.min === 'custom' ? 'custom' : Number(chip.dataset.min);
  renderPicker();
});
// Clicking or typing in the custom boxes selects "Custom" automatically.
function selectCustom() {
  selected = 'custom';
  renderPicker();
}
$('custom').addEventListener('focusin', selectCustom);
$('custom').addEventListener('input', selectCustom);

// Show the confirmation step instead of starting right away.
$('start').addEventListener('click', () => {
  const minutes = chosenMinutes();
  const until = Math.max(sessionEndFor(minutes), status.until);
  $('confirm-text').textContent =
    `Block ${status.blockedCount} domains until ${formatClock(until)}?`;
  $('picker').hidden = true;
  $('confirm').hidden = false;
  $('go').focus();
});

$('cancel').addEventListener('click', () => {
  $('confirm').hidden = true;
  $('picker').hidden = false;
});

$('go').addEventListener('click', async () => {
  $('go').disabled = true;
  try {
    status = await send({ type: 'startSession', minutes: chosenMinutes() });
    selected = null;
    $('confirm').hidden = true;
    $('picker').hidden = false;
    render();
  } catch (err) {
    showError(err.message);
  } finally {
    $('go').disabled = false;
  }
});

$('open-setup').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});

// Opens the settings page on its Statistics page, reusing a settings tab if one is open.
$('open-stats').addEventListener('click', async () => {
  const base = chrome.runtime.getURL('options.html');
  const tab = (await chrome.tabs.query({})).find((t) => t.url?.startsWith(base));
  if (tab) {
    await chrome.tabs.update(tab.id, { url: base + '#stats', active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: base + '#stats' });
  }
  window.close();
});

setInterval(() => {
  tick();
  tickLimits();
}, 1000);
load();
