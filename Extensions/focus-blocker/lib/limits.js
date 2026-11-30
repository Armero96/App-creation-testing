// Daily limits: a time allowance per day for a preset or for one of your own sites.
// This file only does calculations; background.js stores the data and does the blocking.
//
// A limit is { key, minutes, nextMinutes?, nextFrom? }:
//   key          "provider:youtube" or "domain:example.com"
//   minutes      today's allowance
//   nextMinutes  a pending loosening: a higher allowance, or 0 = remove the limit.
//   nextFrom     the day ("YYYY-MM-DD") on which that loosening takes effect.
//
// Usage is { day: "YYYY-MM-DD", ms: { [key]: milliseconds used that day } }.
// Tracking is { since: timestamp, keys: [...] }: the limits in use since `since`.

import { PROVIDERS_BY_ID } from './providers.js';
import { normalizeDomain, hostMatches } from './domains.js';

export const MAX_LIMIT_MINUTES = 24 * 60 - 1;

// Time is added in small steps (every tab change, and at least once a minute).
// One step never counts more than this, so time while the computer slept, or the
// browser was closed, isn't counted by mistake.
const MAX_COUNT_STEP = 2 * 60_000;

const pad = (n) => String(n).padStart(2, '0');

/** "2026-11-30" for the local day containing `ts`. */
export function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** The coming midnight, when the counts reset. */
export function nextMidnight(ts) {
  const d = new Date(ts);
  d.setHours(24, 0, 0, 0); // Date rolls over to the next day (and handles DST)
  return d.getTime();
}

/** The friendly name and domains behind a key, or null if it's unknown. */
export function limitTarget(key) {
  const [kind, id] = String(key).split(/:(.*)/s);
  if (kind === 'provider') {
    const provider = PROVIDERS_BY_ID.get(id);
    return provider ? { name: provider.name, domains: provider.domains } : null;
  }
  if (kind === 'domain' && id) return { name: id, domains: [id] };
  return null;
}

/** Turns the setup page's choice ({ key } or { domain }) into a key. Throws on bad input. */
export function limitKey(target) {
  if (target?.domain !== undefined) {
    const domain = normalizeDomain(target.domain);
    if (!domain) throw new Error("That doesn't look like a website address, e.g. example.com");
    return 'domain:' + domain;
  }
  if (!limitTarget(target?.key)) throw new Error('Choose a site for the limit.');
  return target.key;
}

/** Keys of all limits that cover this host (e.g. "www.youtube.com"). */
export function keysForHost(limits, host) {
  return limits
    .filter((l) => limitTarget(l.key)?.domains.some((d) => hostMatches(host, d)))
    .map((l) => l.key);
}

/** On a new day, pending loosenings whose day has come are applied. */
export function applyPendingChanges(limits, today) {
  const out = [];
  for (const l of limits) {
    if (l.nextFrom && l.nextFrom <= today) {
      if (l.nextMinutes > 0) out.push({ key: l.key, minutes: l.nextMinutes });
      // nextMinutes === 0 means "remove", so it's simply left out
    } else {
      out.push(l);
    }
  }
  return out;
}

/**
 * Adds or changes a limit. Stricter (new or lower) applies now and cancels
 * any pending loosening; looser (higher) waits until `tomorrow`.
 */
export function changeLimit(limits, key, minutes, tomorrow) {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_LIMIT_MINUTES) {
    throw new Error('A daily limit must be between 1 minute and 23 h 59 min.');
  }
  const current = limits.find((l) => l.key === key);
  let updated;
  if (!current || minutes <= current.minutes) {
    updated = { key, minutes };
  } else {
    updated = { key, minutes: current.minutes, nextMinutes: minutes, nextFrom: tomorrow };
  }
  return current ? limits.map((l) => (l.key === key ? updated : l)) : [...limits, updated];
}

/** Removing a limit is a loosening, so it waits until tomorrow. */
export function scheduleRemoval(limits, key, tomorrow) {
  return limits.map((l) =>
    l.key === key ? { key, minutes: l.minutes, nextMinutes: 0, nextFrom: tomorrow } : l,
  );
}

/** Cancels a pending loosening (that's stricter, so it applies now). */
export function cancelPending(limits, key) {
  return limits.map((l) => (l.key === key ? { key, minutes: l.minutes } : l));
}

/** Milliseconds from `since` to `now`, counting only today and at most one step. */
export function elapsedSince(since, now) {
  const from = Math.max(since, startOfDay(now));
  return Math.min(Math.max(0, now - from), MAX_COUNT_STEP);
}

/** Milliseconds of use since tracking last saved, counting only today. */
export function trackedSince(tracking, now) {
  if (!tracking || tracking.keys.length === 0) return 0;
  return elapsedSince(tracking.since, now);
}

/**
 * Everything the pages need to show about each limit, including time that's
 * being used right now but isn't saved yet.
 */
export function describeLimits(limits, usage, tracking, now) {
  const today = dayKey(now);
  const newDay = usage.day !== today; // background hasn't reset the counts yet
  const current = newDay ? applyPendingChanges(limits, today) : limits;
  const running = trackedSince(tracking, now);

  return current.flatMap((l) => {
    const target = limitTarget(l.key);
    if (!target) return [];
    const inUse = Boolean(tracking?.keys.includes(l.key));
    const used = (newDay ? 0 : usage.ms[l.key] ?? 0) + (inUse ? running : 0);
    const allowed = l.minutes * 60_000;
    return [{
      key: l.key,
      name: target.name,
      domains: target.domains,
      minutes: l.minutes,
      nextMinutes: l.nextMinutes, // undefined when nothing is pending
      usedMs: Math.min(used, allowed),
      leftMs: Math.max(0, allowed - used),
      exhausted: used >= allowed,
      inUse,
    }];
  });
}
