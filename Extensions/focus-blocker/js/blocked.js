// Shows a random Stoic quote and which site was blocked, and offers a way
// back to the site once the focus lock has ended.

import { providerForDomain } from '../lib/providers.js';
import { formatClock } from '../lib/format.js';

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
  if (status?.locked) {
    note.textContent = `${siteName} is blocked until ${formatClock(status.until)}.`;
  } else {
    note.replaceChildren('Your focus time is over. ');
    if (continueUrl) {
      const a = document.createElement('a');
      a.href = continueUrl;
      a.className = 'link';
      a.textContent = `Continue to ${siteName}`;
      note.append(a);
    }
  }
}

$('another').addEventListener('click', showQuote);

const res = await fetch(chrome.runtime.getURL('data/quotes.json'));
quotes = (await res.json()).quotes;
showQuote();
updateNote();
setInterval(updateNote, 20_000); // notice when the lock ends
