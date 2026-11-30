// Background service worker: the "brain" of the extension.
// It decides whether a focus lock is active (manual session or schedule),
// installs or removes the browser's blocking rules, and answers messages
// from the popup, setup page and blocked page.

import { providerDomains } from './lib/providers.js';
import { normalizeDomain, hostMatches } from './lib/domains.js';
import { activeWindows, nextBoundary, validateSchedule } from './lib/schedule.js';

const MAX_SESSION_MINUTES = 12 * 60; // guard against typos like 100 hours
const MAX_SCHEDULES = 20;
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
};

function loadState() {
  return chrome.storage.local.get(DEFAULTS);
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

/** Rules only affect new page loads, so tabs already open on a blocked site are redirected too. */
async function redirectOpenTabs(domains) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    const url = tab.pendingUrl || tab.url;
    if (!url || !/^https?:/i.test(url)) continue;
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      continue;
    }
    const domain = domains.find((d) => hostMatches(host, d));
    if (!domain) continue;
    const target = `${BLOCKED_PAGE}?site=${encodeURIComponent(domain)}&url=${encodeURIComponent(url)}`;
    chrome.tabs.update(tab.id, { url: target }).catch(() => {});
  }
}

/** Little countdown on the toolbar icon, e.g. "42m" or "3h". */
async function updateBadge(info, now) {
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

/** Sets an alarm for the next moment the lock could switch on or off. */
async function scheduleTransition(state, now) {
  const candidates = [nextBoundary(state.schedules, now)];
  if (state.sessionEndsAt > now) candidates.push(state.sessionEndsAt);
  const times = candidates.filter((t) => t !== null);
  if (times.length === 0) {
    await chrome.alarms.clear(TRANSITION_ALARM);
  } else {
    await chrome.alarms.create(TRANSITION_ALARM, { when: Math.min(...times) + 500 });
  }
}

async function doRefresh() {
  const state = await loadState();
  const now = Date.now();
  const info = lockInfo(state, now);
  const domains = info.locked ? blockedDomains(state) : [];
  await applyRules(domains);
  if (domains.length) await redirectOpenTabs(domains);
  await updateBadge(info, now);
  await scheduleTransition(state, now);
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
  const now = Date.now();
  return {
    ok: true,
    now,
    ...lockInfo(state, now),
    customDomains: state.customDomains,
    enabledProviders: state.enabledProviders,
    schedules: state.schedules,
    blockedCount: blockedDomains(state).length,
    maxSessionMinutes: MAX_SESSION_MINUTES,
  };
}

/** Reads state, lets `change` modify it (or throw), saves it and re-applies the rules. */
function mutate(change) {
  return serialized(async () => {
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
};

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
chrome.storage.onChanged.addListener(() => refresh());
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
