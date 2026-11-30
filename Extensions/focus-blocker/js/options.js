// Settings page, with a side menu of pages. Every change is sent to background.js, which applies the lock
// rules (during a lock you can add, but not remove). This page only draws
// whatever the background reports back.

import { PRESET_GROUPS } from '../lib/providers.js';
import { formatClock, formatDays, formatDuration, WEEK_ORDER, DAY_SHORT } from '../lib/format.js';
import { isOvernight } from '../lib/schedule.js';
import { renderStats } from './stats.js';

const $ = (id) => document.getElementById(id);
let status = null;
let editingId = null; // id of the schedule being edited, or null when adding

async function send(msg) {
  const res = await chrome.runtime.sendMessage(msg);
  if (!res?.ok) throw new Error(res?.error || 'Something went wrong.');
  return res;
}

function showError(id, message) {
  $(id).textContent = message || '';
  $(id).hidden = !message;
}

/** Small helper to create an element with a class and text. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// --- Side menu ------------------------------------------------------------
// The part of the address after "#" (e.g. #limits) says which page to show.
// Clicking a menu link changes it, and the browser fires "hashchange".

const PAGES = ['blocklist', 'limits', 'schedules', 'stats'];

/** The page named in the address, or the first page if it's unknown. */
function currentPage() {
  const wanted = location.hash.slice(1);
  return PAGES.includes(wanted) ? wanted : PAGES[0];
}

function showPage() {
  const page = currentPage();
  if (page === 'stats') renderStats(); // statistics are only fetched when shown
  for (const name of PAGES) $('page-' + name).hidden = name !== page;
  for (const link of document.querySelectorAll('.menu a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', showPage);

// --- Lock banner ----------------------------------------------------------

function renderBanner() {
  const banner = $('lock-banner');
  banner.hidden = !status.locked;
  if (status.locked) {
    banner.textContent =
      `Focus lock active until ${formatClock(status.until)}. ` +
      "You can add sites and presets now, but you can't remove them until the lock ends.";
  }
}

// --- Your sites -----------------------------------------------------------

function renderDomains() {
  const list = $('domain-list');
  list.replaceChildren();
  if (status.customDomains.length === 0) {
    list.append(el('li', 'empty', 'No sites added yet.'));
    return;
  }
  for (const domain of status.customDomains) {
    const li = el('li');
    li.append(el('span', 'grow', domain));
    const remove = el('button', 'small', 'Remove');
    remove.type = 'button';
    remove.disabled = status.locked;
    if (status.locked) remove.title = 'Locked until the focus time ends';
    remove.addEventListener('click', () => update({ type: 'removeDomain', domain }, 'domain-error'));
    li.append(remove);
    list.append(li);
  }
}

$('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = $('domain-input');
  if (!input.value.trim()) return;
  if (await update({ type: 'addDomain', input: input.value }, 'domain-error')) {
    input.value = '';
  }
  input.focus();
});

// --- Preset bundles -------------------------------------------------------

function renderPresets() {
  const enabled = new Set(status.enabledProviders);
  const container = $('presets');
  container.replaceChildren();

  for (const group of PRESET_GROUPS) {
    const ids = group.providers.map((p) => p.id);
    const onCount = ids.filter((id) => enabled.has(id)).length;
    const allOn = onCount === ids.length;

    const box = el('section', 'group');
    const head = el('div', 'group-head');
    head.append(el('h3', '', group.name), el('span', 'count', `${onCount} of ${ids.length} on`));

    // One button to switch the whole group on (or off, when not locked).
    const toggleAll = el('button', 'small', allOn ? 'Turn all off' : 'Turn all on');
    toggleAll.type = 'button';
    toggleAll.disabled = allOn && status.locked;
    toggleAll.addEventListener('click', () =>
      update({ type: 'setProviders', ids, enabled: !allOn }, 'preset-error'),
    );
    head.append(toggleAll);
    box.append(head);

    const grid = el('div', 'providers');
    for (const provider of group.providers) {
      const label = el('label', 'provider');
      const box2 = document.createElement('input');
      box2.type = 'checkbox';
      box2.checked = enabled.has(provider.id);
      box2.disabled = status.locked && box2.checked; // can't switch off during a lock
      box2.addEventListener('change', () =>
        update({ type: 'setProviders', ids: [provider.id], enabled: box2.checked }, 'preset-error'),
      );
      const text = el('span');
      text.append(provider.name, el('span', 'domains', provider.domains.join(', ')));
      label.append(box2, text);
      grid.append(label);
    }
    box.append(grid);
    container.append(box);
  }
}

// --- Daily limits ---------------------------------------------------------

const OTHER_SITE = 'other'; // the "Another site (type its address)" choice in the Site menu

/** Fills the Site menu once: "type an address" first (and chosen), then every preset, grouped. */
function buildLimitTargets() {
  const select = $('l-target');
  select.append(new Option('Another site (type its address)', OTHER_SITE, true, true));
  for (const group of PRESET_GROUPS) {
    const optgroup = document.createElement('optgroup');
    optgroup.label = group.name;
    for (const p of group.providers) optgroup.append(new Option(p.name, 'provider:' + p.id));
    select.append(optgroup);
  }
  updateDomainField(); // show the address box for the default choice
}

/** Shows the address box only when "Another site" is chosen. */
function updateDomainField() {
  $('l-domain-field').hidden = $('l-target').value !== OTHER_SITE;
}

function renderLimits() {
  const list = $('limit-list');
  list.replaceChildren();
  if (status.limits.length === 0) {
    list.append(el('li', 'empty', 'No daily limits yet.'));
    return;
  }
  for (const l of status.limits) {
    const li = el('li');
    const usedMin = Math.floor(l.usedMs / 60_000);
    const info = el('span', 'grow');
    info.append(l.name, el('span', 'meta', `${formatDuration(usedMin)} of ${formatDuration(l.minutes)} used today`));
    li.append(info);

    if (l.exhausted) li.append(el('span', 'tag reached', 'Used up until midnight'));
    const pending = l.nextMinutes !== undefined;
    if (pending) {
      const text = l.nextMinutes === 0 ? 'Removed from tomorrow' : `${formatDuration(l.nextMinutes)} from tomorrow`;
      li.append(el('span', 'tag off', text));
    }

    const change = el('button', 'small', 'Change');
    change.type = 'button';
    change.addEventListener('click', () => fillLimitForm(l));
    li.append(change);

    if (pending) {
      // Undo a pending loosening: that's stricter, so it applies now.
      const keep = el('button', 'small', 'Keep current');
      keep.type = 'button';
      keep.addEventListener('click', () => update({ type: 'cancelLimitChange', key: l.key }, 'limit-error'));
      li.append(keep);
    } else {
      const remove = el('button', 'small', 'Remove');
      remove.type = 'button';
      remove.addEventListener('click', () => {
        if (confirm(`Remove the daily limit for ${l.name}? It will stay in place until midnight.`)) {
          update({ type: 'removeLimit', key: l.key }, 'limit-error');
        }
      });
      li.append(remove);
    }
    list.append(li);
  }
}

/** "Change" puts a limit's current values into the form. */
function fillLimitForm(l) {
  const isDomain = l.key.startsWith('domain:');
  $('l-target').value = isDomain ? OTHER_SITE : l.key;
  $('l-domain').value = isDomain ? l.name : '';
  $('l-hours').value = Math.floor(l.minutes / 60);
  $('l-minutes').value = l.minutes % 60;
  updateDomainField();
  $('limit-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

$('limit-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const choice = $('l-target').value;
  const target = choice === OTHER_SITE ? { domain: $('l-domain').value } : { key: choice };
  const minutes = Number($('l-hours').value || 0) * 60 + Number($('l-minutes').value || 0);
  if (await update({ type: 'setLimit', target, minutes }, 'limit-error')) {
    $('l-domain').value = '';
  }
});

$('l-target').addEventListener('change', updateDomainField);

// --- Schedules ------------------------------------------------------------

function timeRange(s) {
  return `${s.start}–${s.end}${isOvernight(s) ? ' (next day)' : ''}`;
}

function renderSchedules() {
  const list = $('schedule-list');
  list.replaceChildren();
  if (status.schedules.length === 0) {
    list.append(el('li', 'empty', 'No schedules yet.'));
    return;
  }
  for (const s of status.schedules) {
    const running = status.activeScheduleIds.includes(s.id);
    const li = el('li');

    const info = el('span', 'grow');
    info.append(s.label || 'Focus block', el('span', 'meta', `${formatDays(s.days)} · ${timeRange(s)}`));
    li.append(info);

    if (running) li.append(el('span', 'tag', 'Running now'));
    else if (!s.enabled) li.append(el('span', 'tag off', 'Off'));

    // On/off switch
    const toggle = el('button', 'small', s.enabled ? 'Turn off' : 'Turn on');
    toggle.type = 'button';
    toggle.disabled = running;
    toggle.addEventListener('click', () =>
      update({ type: 'saveSchedule', schedule: { ...s, enabled: !s.enabled } }, 'schedule-error'),
    );

    const edit = el('button', 'small', 'Edit');
    edit.type = 'button';
    edit.disabled = running;
    edit.addEventListener('click', () => startEditing(s));

    const del = el('button', 'small', 'Delete');
    del.type = 'button';
    del.disabled = running;
    del.addEventListener('click', () => {
      if (confirm(`Delete the schedule "${s.label || 'Focus block'}"?`)) {
        update({ type: 'deleteSchedule', id: s.id }, 'schedule-error');
        if (editingId === s.id) resetForm();
      }
    });

    if (running) li.title = "This schedule is running. It can be changed after it ends.";
    li.append(toggle, edit, del);
    list.append(li);
  }
}

/** Builds the Mon–Sun day buttons once. */
function buildDayPicker() {
  for (const d of WEEK_ORDER) {
    const label = el('label', 'day');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = String(d);
    label.append(input, el('span', '', DAY_SHORT[d]));
    $('s-days').append(label);
  }
}

function setFormDays(days) {
  for (const input of $('s-days').querySelectorAll('input')) {
    input.checked = days.includes(Number(input.value));
  }
}

function updateOvernightHint() {
  const start = $('s-start').value;
  const end = $('s-end').value;
  $('overnight-hint').hidden = !(start && end && end <= start);
}

function resetForm() {
  editingId = null;
  $('schedule-form-title').textContent = 'Add a schedule';
  $('s-save').textContent = 'Add schedule';
  $('s-cancel').hidden = true;
  $('s-label').value = '';
  $('s-start').value = '09:00';
  $('s-end').value = '13:00';
  setFormDays([1, 2, 3, 4, 5]); // weekdays by default
  updateOvernightHint();
  showError('schedule-error', '');
}

function startEditing(s) {
  editingId = s.id;
  $('schedule-form-title').textContent = 'Edit schedule';
  $('s-save').textContent = 'Save changes';
  $('s-cancel').hidden = false;
  $('s-label').value = s.label;
  $('s-start').value = s.start;
  $('s-end').value = s.end;
  setFormDays(s.days);
  updateOvernightHint();
  $('schedule-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

$('schedule-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const days = [...$('s-days').querySelectorAll('input:checked')].map((i) => Number(i.value));
  const existing = status.schedules.find((s) => s.id === editingId);
  const schedule = {
    id: editingId ?? undefined,
    label: $('s-label').value,
    days,
    start: $('s-start').value,
    end: $('s-end').value,
    enabled: existing ? existing.enabled : true,
  };
  if (await update({ type: 'saveSchedule', schedule }, 'schedule-error')) resetForm();
});

$('s-cancel').addEventListener('click', resetForm);
$('s-start').addEventListener('input', updateOvernightHint);
$('s-end').addEventListener('input', updateOvernightHint);

// --- Loading and saving ---------------------------------------------------

function render() {
  renderBanner();
  renderDomains();
  renderPresets();
  renderLimits();
  renderSchedules();
}

/** Sends a change; shows the error (and redraws) if the background refuses it. */
async function update(msg, errorId) {
  try {
    status = await send(msg);
    showError(errorId, '');
    render();
    return true;
  } catch (err) {
    showError(errorId, err.message);
    render(); // puts checkboxes back the way they really are
    return false;
  }
}

async function load() {
  try {
    status = await send({ type: 'getStatus' });
    render();
    if (currentPage() === 'stats') renderStats(); // keep the charts up to date too
  } catch (err) {
    showError('domain-error', err.message);
  }
}

showPage();
buildDayPicker();
buildLimitTargets();
resetForm();
load();
// Stay in sync with the popup and with locks starting or ending.
chrome.storage.onChanged.addListener(load);
setInterval(load, 15_000);
