// Background service worker: the "brain" of the extension.
// It decides whether a focus lock is active (manual session or schedule),
// installs or removes the browser's blocking rules, and answers messages
// from the popup, setup page and blocked page.

import { providerDomains } from './lib/providers.js';
import { normalizeDomain, hostMatches } from './lib/domains.js';
import { activeWindows, nextBoundary, validateSchedule } from './lib/schedule.js';
import {
  dayKey, nextMidnight, limitKey, keysForHost, applyPendingChanges,
  changeLimit, scheduleRemoval, cancelPending, trackedSince, elapsedSince, describeLimits,
} from './lib/limits.js';
import { emptyEntry, pruneHistory, focusThisWeek, attemptKey } from './lib/history.js';

const MAX_SESSION_MINUTES = 12 * 60; // guard against typos like 100 hours
const MAX_SCHEDULES = 20;
const MAX_LIMITS = 30;
const LIMIT_WARNING_MS = 5 * 60_000; // badge warns in the last 5 minutes of a limit
const TICK_ALARM = 'tick'; // runs every minute as a safety net
const TRANSITION_ALARM = 'transition'; // fires exactly when a lock starts/ends
const SUBRESOURCE_RULE_ID = 1; // blocks embeds, videos, images, scripts
const BLOCKED_PAGE = chrome.runtime.getURL('blocked.html');

// Everything the extension stores. Missing keys fall back to these values.
const DEFAULTS = {
  customDomains: [], // domains typed by the user, e.g. "example.com"
  enabledProviders: [], // ids from lib/providers.js, e.g. "youtube"
  schedules: [], // see lib/schedule.js
  sessionEndsAt: 0, // timestamp (ms) when the manual session ends
  limits: [], // daily limits, see lib/limits.js
  usage: { day: '', ms: {} }, // time used today per limit, see lib/limits.js
  history: {}, // statistics, one entry per day, see lib/history.js
  streakGoalMinutes: 120, // daily focus goal for the streak
  streakDays: [1, 2, 3, 4, 5], // weekdays that count for the streak (0 = Sunday)
};

// Keys that doRefresh writes itself. Changes to them must not trigger
// another refresh, or it would run in an endless loop.
// (Streak settings are skipped too: they don't affect blocking.)
const SELF_WRITTEN = new Set(['usage', 'history', 'streakGoalMinutes', 'streakDays']);

function loadState() {
  return chrome.storage.local.get(DEFAULTS);
}

/**
 * Which limited sites were in use, and since when. Kept in session storage,
 * which the browser clears when it closes, so closed-browser time never counts.
 */
async function loadTracking() {
  return (await chrome.storage.session.get({ tracking: null })).tracking;
}

/** All domains to block: the user's own list plus every enabled preset. */
function blockedDomains(state) {
  const set = new Set(state.customDomains);
  for (const d of providerDomains(state.enabledProviders)) set.add(d);
  return [...set].sort();
}

/** Is a lock active right now, why, and until when? */
function lockInfo(state, now) {
  const sessionActive = state.sessionEndsAt > now;
  const windows = activeWindows(state.schedules, now);
  return {
    locked: sessionActive || windows.length > 0,
    until: Math.max(0, sessionActive ? state.sessionEndsAt : 0, ...windows.map((w) => w.end)),
    sessionActive,
    sessionEndsAt: sessionActive ? state.sessionEndsAt : 0,
    activeScheduleIds: windows.map((w) => w.id),
  };
}

// ---------------------------------------------------------------------------
// Blocking rules (declarativeNetRequest). The browser enforces these itself,
// so they keep working even while this service worker is asleep.
// ---------------------------------------------------------------------------

function buildRules(domains) {
  if (domains.length === 0) return [];
  const rules = [
    // Everything that isn't a whole page (embedded players, video streams,
    // thumbnails, scripts) is simply refused.
    {
      id: SUBRESOURCE_RULE_ID,
      priority: 1,
      action: { type: 'block' },
      condition: { requestDomains: domains }, // omitting resourceTypes = all except main_frame
    },
  ];
  // Whole pages are sent to the quote page. One rule per domain so the quote
  // page knows which site was blocked. requestDomains also covers subdomains.
  domains.forEach((domain, i) => {
    rules.push({
      id: i + 2,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { extensionPath: '/blocked.html?site=' + encodeURIComponent(domain) },
      },
      condition: { requestDomains: [domain], resourceTypes: ['main_frame'] },
    });
  });
  return rules;
}

async function applyRules(domains) {
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const current = existing.find((r) => r.id === SUBRESOURCE_RULE_ID)?.condition.requestDomains ?? [];
  if (JSON.stringify(current) === JSON.stringify(domains)) return; // nothing changed
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((r) => r.id),
    addRules: buildRules(domains),
  });
}

/** The host of a normal web page ("www.youtube.com"), or null for anything else. */
function webHost(url) {
  if (!url || !/^https?:/i.test(url)) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/** Rules only affect new page loads, so tabs already open on a blocked site are redirected too. */
async function redirectOpenTabs(domains) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    const url = tab.pendingUrl || tab.url;
    const host = webHost(url);
    if (!host) continue;
    const domain = domains.find((d) => hostMatches(host, d));
    if (!domain) continue;
    const target = `${BLOCKED_PAGE}?site=${encodeURIComponent(domain)}&url=${encodeURIComponent(url)}`;
    chrome.tabs.update(tab.id, { url: target }).catch(() => {});
  }
}

/**
 * Little countdown on the toolbar icon, e.g. "42m" or "3h", while a lock is
 * active. Otherwise, in the last minutes of a daily limit that's in use, the
 * minutes left on that site, in red.
 */
async function updateBadge(info, now, limitInfo) {
  const ending = limitInfo
    .filter((l) => l.inUse && !l.exhausted && l.leftMs <= LIMIT_WARNING_MS)
    .sort((a, b) => a.leftMs - b.leftMs)[0];
  if (!info.locked && ending) {
    const minutes = Math.ceil(ending.leftMs / 60_000);
    await chrome.action.setBadgeBackgroundColor({ color: '#a33a2c' });
    await chrome.action.setBadgeText({ text: `${minutes}m` });
    await chrome.action.setTitle({ title: `Stoic Focus: ${minutes} min left on ${ending.name} today` });
    return;
  }
  if (!info.locked) {
    await chrome.action.setBadgeText({ text: '' });
    await chrome.action.setTitle({ title: 'Stoic Focus' });
    return;
  }
  const minutes = Math.ceil((info.until - now) / 60_000);
  const text = minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`;
  await chrome.action.setBadgeBackgroundColor({ color: '#8a5a2b' });
  await chrome.action.setBadgeText({ text });
  const until = new Date(info.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  await chrome.action.setTitle({ title: `Stoic Focus: blocking until ${until}` });
}

/**
 * Limits whose site is in use right now: its tab is the visible tab of a
 * window that isn't minimised, or it's playing sound. Blocked sites don't count.
 */
async function keysInUse(limits, blocked) {
  if (limits.length === 0) return [];
  const [tabs, windows] = await Promise.all([chrome.tabs.query({}), chrome.windows.getAll()]);
  const minimized = new Set(windows.filter((w) => w.state === 'minimized').map((w) => w.id));
  const keys = new Set(); // a Set, so several tabs of one site count once
  for (const tab of tabs) {
    const visible = tab.active && !minimized.has(tab.windowId);
    if (!visible && !tab.audible) continue;
    const host = webHost(tab.url);
    if (!host || blocked.some((d) => hostMatches(host, d))) continue;
    for (const key of keysForHost(limits, host)) keys.add(key);
  }
  return [...keys];
}

/**
 * Sets an alarm for the next moment something could change: a lock starting
 * or ending, a limit in use running out, or midnight (when limits reset).
 */
async function scheduleTransition(state, now, limitInfo) {
  const candidates = [nextBoundary(state.schedules, now)];
  if (state.sessionEndsAt > now) candidates.push(state.sessionEndsAt);
  if (state.limits.length) candidates.push(nextMidnight(now));
  for (const l of limitInfo) if (l.inUse) candidates.push(now + l.leftMs);
  const times = candidates.filter((t) => t !== null);
  if (times.length === 0) {
    await chrome.alarms.clear(TRANSITION_ALARM);
  } else {
    await chrome.alarms.create(TRANSITION_ALARM, { when: Math.min(...times) + 500 });
  }
}

async function doRefresh() {
  const now = Date.now();
  const state = await loadState();
  const tracking = await loadTracking();
  const updates = {};

  // 1. A new day: apply pending loosenings and start counting from zero.
  const today = dayKey(now);
  if (state.usage.day !== today) {
    state.limits = applyPendingChanges(state.limits, today);
    state.usage = { day: today, ms: {} };
    updates.limits = state.limits;
    updates.usage = state.usage;
  }

  // 2. Add the time the limited sites were used since the last check.
  const elapsed = trackedSince(tracking, now);
  if (elapsed > 0) {
    const ms = { ...state.usage.ms };
    for (const key of tracking.keys) ms[key] = (ms[key] ?? 0) + elapsed;
    state.usage = { day: today, ms };
    updates.usage = state.usage;
  }

  // 3. Statistics: add focus time (if a lock was active since the last
  // check) and copy today's limit use into today's history entry.
  const info = lockInfo(state, now);
  const limitInfo = describeLimits(state.limits, state.usage, null, now);
  const history = pruneHistory(state.history, now);
  const before = history[today] ?? emptyEntry();
  const entry = { ...before };
  if (tracking?.locked) entry.focusMs = (entry.focusMs ?? 0) + elapsedSince(tracking.since, now);
  entry.limits = Object.fromEntries(
    limitInfo.map((l) => [l.key, { usedMs: l.usedMs, minutes: l.minutes, usedUp: l.exhausted }]),
  );
  history[today] = entry;
  const historyChanged =
    JSON.stringify(entry) !== JSON.stringify(before) ||
    Object.keys(history).length !== Object.keys(state.history).length; // old days removed
  if (historyChanged) {
    state.history = history;
    updates.history = history;
  }
  if (Object.keys(updates).length) await chrome.storage.local.set(updates);

  // 4. Block: the block list while a lock is active, plus limits that ran out.
  const limitDomains = limitInfo.filter((l) => l.exhausted).flatMap((l) => l.domains);
  const lockDomains = info.locked ? blockedDomains(state) : [];
  const domains = [...new Set([...lockDomains, ...limitDomains])].sort();
  await applyRules(domains);
  if (domains.length) await redirectOpenTabs(domains);

  // 5. Remember which limited sites are in use, and whether a lock is
  // active, from now on (the next check counts time from here).
  const keys = await keysInUse(state.limits, domains);
  await chrome.storage.session.set({ tracking: { since: now, keys, locked: info.locked } });
  for (const l of limitInfo) l.inUse = keys.includes(l.key);

  await updateBadge(info, now, limitInfo);
  await scheduleTransition(state, now, limitInfo);
}

// Run one task at a time so two events can't overwrite each other's changes.
let chain = Promise.resolve();
function serialized(task) {
  const result = chain.then(task);
  chain = result.catch(() => {});
  return result;
}
function refresh() {
  return serialized(doRefresh).catch((err) => console.error('Refresh failed:', err));
}

// ---------------------------------------------------------------------------
// Messages from the extension's own pages. All changes go through here so
// the lock rules ("you can add, but not remove") are enforced in one place.
// ---------------------------------------------------------------------------

async function getStatus() {
  const state = await loadState();
  const tracking = await loadTracking();
  const now = Date.now();
  return {
    ok: true,
    now,
    ...lockInfo(state, now),
    customDomains: state.customDomains,
    enabledProviders: state.enabledProviders,
    schedules: state.schedules,
    blockedCount: blockedDomains(state).length,
    lockDomains: blockedDomains(state), // what a lock blocks (lets the quote page say why)
    limits: describeLimits(state.limits, state.usage, tracking, now),
    weekFocusMs: focusThisWeek(state.history, now), // for the popup's summary line
    maxSessionMinutes: MAX_SESSION_MINUTES,
  };
}

/** Reads state, lets `change` modify it (or throw), saves it and re-applies the rules. */
function mutate(change) {
  return serialized(async () => {
    await doRefresh(); // first bring the day and today's counts up to date
    const state = await loadState();
    const info = lockInfo(state, Date.now());
    const updates = change(state, info);
    await chrome.storage.local.set(updates);
    await doRefresh();
  }).then(getStatus);
}

const LOCKED = 'A focus lock is active. You can add to the block list, but not remove from it until the lock ends.';

const handlers = {
  getStatus,

  // The quote page reports that someone tried to open a blocked site.
  recordAttempt: ({ site }) =>
    serialized(async () => {
      const domain = normalizeDomain(site);
      if (!domain) return { ok: false, error: 'Unknown site.' };
      const now = Date.now();
      const today = dayKey(now);
      const { history } = await loadState();
      const entry = { ...emptyEntry(), ...history[today] };
      const key = attemptKey(domain);
      entry.blocked = { ...entry.blocked, [key]: (entry.blocked?.[key] ?? 0) + 1 };
      await chrome.storage.local.set({ history: { ...history, [today]: entry } });
      return { ok: true };
    }),

  // For the Statistics page: the whole history (at most 90 small entries).
  getHistory: async () => {
    const { history, streakGoalMinutes, streakDays } = await loadState();
    return { ok: true, now: Date.now(), history, streakGoalMinutes, streakDays };
  },

  // Focus goal streak settings (Statistics page). Just statistics, so they
  // can be changed at any time, even during a lock.
  setStreakSettings: async ({ goalMinutes, days }) => {
    if (!Number.isInteger(goalMinutes) || goalMinutes < 1 || goalMinutes > 24 * 60 - 1) {
      return { ok: false, error: 'The daily goal must be between 1 minute and 23 h 59 min.' };
    }
    const clean = [...new Set((days ?? []).map(Number))]
      .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      .sort();
    if (clean.length === 0) return { ok: false, error: 'Pick at least one day that counts.' };
    await chrome.storage.local.set({ streakGoalMinutes: goalMinutes, streakDays: clean });
    return { ok: true };
  },

  startSession: ({ minutes }) =>
    mutate((state) => {
      if (!Number.isInteger(minutes) || minutes < 1) throw new Error('Choose a duration of at least 1 minute.');
      if (blockedDomains(state).length === 0) {
        throw new Error('Your block list is empty. Add some sites on the setup page first.');
      }
      const now = Date.now();
      const end = Math.max(now, state.sessionEndsAt) + minutes * 60_000; // extends a running session
      if (end - now > MAX_SESSION_MINUTES * 60_000) {
        throw new Error('A session can run at most 12 hours from now.');
      }
      return { sessionEndsAt: end };
    }),

  addDomain: ({ input }) =>
    mutate((state) => {
      const domain = normalizeDomain(input);
      if (!domain) throw new Error("That doesn't look like a website address, e.g. example.com");
      if (state.customDomains.includes(domain)) throw new Error(`${domain} is already on your list.`);
      return { customDomains: [...state.customDomains, domain].sort() };
    }),

  removeDomain: ({ domain }) =>
    mutate((state, info) => {
      if (info.locked) throw new Error(LOCKED);
      return { customDomains: state.customDomains.filter((d) => d !== domain) };
    }),

  setProviders: ({ ids, enabled }) =>
    mutate((state, info) => {
      const set = new Set(state.enabledProviders);
      for (const id of ids) {
        if (enabled) set.add(id);
        else if (set.has(id)) {
          if (info.locked) throw new Error(LOCKED);
          set.delete(id);
        }
      }
      return { enabledProviders: [...set] };
    }),

  saveSchedule: ({ schedule }) =>
    mutate((state, info) => {
      const clean = validateSchedule(schedule);
      const schedules = [...state.schedules];
      if (clean.id) {
        if (info.activeScheduleIds.includes(clean.id)) {
          throw new Error('This schedule is running right now. You can change it after it ends.');
        }
        const i = schedules.findIndex((s) => s.id === clean.id);
        if (i === -1) throw new Error('That schedule no longer exists.');
        schedules[i] = clean;
      } else {
        if (schedules.length >= MAX_SCHEDULES) throw new Error(`You can have up to ${MAX_SCHEDULES} schedules.`);
        schedules.push({ ...clean, id: crypto.randomUUID() });
      }
      return { schedules };
    }),

  deleteSchedule: ({ id }) =>
    mutate((state, info) => {
      if (info.activeScheduleIds.includes(id)) {
        throw new Error('This schedule is running right now. You can delete it after it ends.');
      }
      return { schedules: state.schedules.filter((s) => s.id !== id) };
    }),

  // Daily limits. Stricter changes apply now; looser ones from tomorrow
  // (the rules live in lib/limits.js). A focus lock doesn't change this.
  setLimit: ({ target, minutes }) =>
    mutate((state) => {
      const key = limitKey(target);
      const exists = state.limits.some((l) => l.key === key);
      if (!exists && state.limits.length >= MAX_LIMITS) {
        throw new Error(`You can have up to ${MAX_LIMITS} daily limits.`);
      }
      return { limits: changeLimit(state.limits, key, minutes, tomorrow()) };
    }),

  removeLimit: ({ key }) => mutate((state) => ({ limits: scheduleRemoval(state.limits, key, tomorrow()) })),

  cancelLimitChange: ({ key }) => mutate((state) => ({ limits: cancelPending(state.limits, key) })),
};

/** Tomorrow's date, e.g. "2026-12-01". */
function tomorrow() {
  return dayKey(nextMidnight(Date.now()));
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handler = handlers[msg?.type];
  if (!handler) return false;
  Promise.resolve()
    .then(() => handler(msg))
    .then(sendResponse, (err) => sendResponse({ ok: false, error: err.message }));
  return true; // we answer asynchronously
});

// ---------------------------------------------------------------------------
// Wake-up events
// ---------------------------------------------------------------------------

chrome.alarms.onAlarm.addListener(() => refresh());
// Settings changed (but not just the counts that refresh writes itself).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && Object.keys(changes).some((k) => !SELF_WRITTEN.has(k))) refresh();
});
// Tab changes start or stop the clock on limited sites.
chrome.tabs.onActivated.addListener(() => refresh());
chrome.tabs.onRemoved.addListener(() => refresh());
chrome.tabs.onUpdated.addListener((_tabId, change) => {
  if (change.url || 'audible' in change) refresh(); // new page, or sound started/stopped
});
chrome.windows.onFocusChanged.addListener(() => refresh()); // also fires when minimising
chrome.runtime.onStartup.addListener(() => refresh());
chrome.runtime.onInstalled.addListener(({ reason }) => {
  // On a fresh install, open the setup page so the user can build a block list.
  if (reason === 'install') chrome.runtime.openOptionsPage();
  refresh();
});

// Every time the worker starts: make sure the 1-minute safety tick exists.
chrome.alarms.get(TICK_ALARM).then((alarm) => {
  if (!alarm) chrome.alarms.create(TICK_ALARM, { periodInMinutes: 1 });
});
refresh();
