// Shows a random Stoic quote and which site was blocked (by a focus lock or a
// daily limit), and offers a way back to the site once it's no longer blocked.

import { providerForDomain } from '../lib/providers.js';
import { formatClock, formatDuration } from '../lib/format.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const site = params.get('site') || '';
const siteName = providerForDomain(site)?.name || site || 'This site';

// Where "continue" goes after the lock: the exact page if we know it, else the site's home.
const original = params.get('url');
const continueUrl = original && /^https?:\/\//i.test(original) ? original : site ? `https://${site}/` : null;

let quotes = [];
let lastIndex = -1;

function showQuote() {
  if (quotes.length === 0) return;
  let i;
  do i = Math.floor(Math.random() * quotes.length);
  while (quotes.length > 1 && i === lastIndex);
  lastIndex = i;
  const q = quotes[i];
  $('quote-text').textContent = q.text;
  $('quote-author').textContent = q.author;
  $('quote-source').textContent = q.source || '';
  $('quote').hidden = false;
}

async function updateNote() {
  const note = $('note');
  let status;
  try {
    status = await chrome.runtime.sendMessage({ type: 'getStatus' });
  } catch {
    return;
  }
  // Why is this site blocked: a focus lock, or a daily limit that ran out?
  const limit = status?.limits?.find((l) => l.domains.includes(site));
  if (status?.locked && status.lockDomains.includes(site)) {
    note.textContent = `${siteName} is blocked until ${formatClock(status.until)}.`;
  } else if (limit?.exhausted) {
    note.textContent =
      `You've used today's ${formatDuration(limit.minutes)} on ${limit.name}. It opens again at midnight.`;
  } else {
    note.replaceChildren(`${limit?.name || siteName} is no longer blocked. `);
    if (continueUrl) {
      const a = document.createElement('a');
      a.href = continueUrl;
      a.className = 'link';
      a.textContent = `Continue to ${siteName}`;
      note.append(a);
    }
  }
}

/**
 * Counts this visit as a blocked attempt for the statistics, unless:
 * - the tab was switched here automatically when a lock started (those
 *   addresses carry "&url=…", real attempts arrive without it), or
 * - this is a reload of the quote page, or a visit via Back/Forward.
 */
function reportAttempt() {
  if (!site || original) return;
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type !== 'navigate') return; // 'reload' or 'back_forward'
  chrome.runtime.sendMessage({ type: 'recordAttempt', site }).catch(() => {});
}

$('another').addEventListener('click', showQuote);
reportAttempt();

const res = await fetch(chrome.runtime.getURL('data/quotes.json'));
quotes = (await res.json()).quotes;
showQuote();
updateNote();
setInterval(updateNote, 20_000); // notice when the lock ends
