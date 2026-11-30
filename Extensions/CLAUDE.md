# CLAUDE.md — Chrome and Edge extensions

This file gives Claude the context for the browser extension(s) in this folder. Read it fully before starting any task on them.
How I like to work (plan first, small steps, etc.) is in the **top-level `CLAUDE.md`** of this repository; those rules apply here too.

---

## Idea overview

I would like to create a set of extension(s) that would allow me to block certain sites on both, google chrome and microsoft edge, during time I would like to remain focused on work. The extension should prompt the user for an extension of time for which the sites should be blocked, and it should not allow these sites to be visited during this time.

The list would be pre-filled on a set-up page, where the whole set of pages deriving from a certain provider should fail to provide a result. For example, if I wanted to block youtube, I should not be able to go around the block by searching for a specific video.

Instead of showing the webpage, the browser should return a blank page, with the inclusion of a stoic quote, extracted from a long set of famous quotes.

---

## Stoic Focus (`focus-blocker/`)

The first extension. Its `README.md` has install steps, the project layout, a test checklist and known limits.

### Tech stack

- **Manifest V3** extension, one folder that works in both **Chrome and Edge**.
- **Plain HTML, CSS and vanilla JavaScript** (ES modules). No frameworks, no build step, no libraries.
- **Blocking** uses the browser's `declarativeNetRequest` API, so the browser enforces it even while the background worker sleeps.
- **Storage:** `chrome.storage.local`, on this computer only. No accounts, no servers.
- **Testing:** "Load unpacked" in developer mode (see the README), then the reload ↻ icon after each change.
- New **permissions** are a big deal for an extension (stores ask about each one), so any new permission must be mentioned in the plan before adding it.

### What it does (version 1, built)

1. **Block list (setup page):** my own sites, plus **preset bundles** (YouTube, Reddit, …). Blocking a domain blocks all its subdomains; presets also include each service's video, image and short-link domains, so search results, short links and embeds are blocked too.
2. **Focus sessions (popup):** pick a duration (25 min, 1 h, 2 h, 4 h, or custom; at most 12 h), confirm with **Lock it in**. The toolbar badge counts down.
3. **Schedules (setup page):** recurring windows, e.g. weekdays 09:00–13:00; overnight windows work.
4. **Strict lock:** while a session or schedule is running, it can't be stopped or shortened, only extended. Sites and presets can be added but not removed; running schedules can't be edited or deleted.
5. **Settings page layout:** a side menu (a row of tabs in narrow windows) with one page per feature: *Block list* (own sites + presets), *Daily limits*, *Schedules*. Each page has its own address (`options.html#limits`), so the popup can link straight to it. New features get their own menu entry.
6. **Quote page:** blocked pages show a Stoic quote (from `data/quotes.json`, public-domain translations) with an "Another quote" button. Tabs already open on a blocked site switch to it when a lock starts. After the lock ends it offers "Continue to …".

### Testing approach

I test things **gradually as I use the extension**, rather than all at once. When I report a problem, fix it as its own small step. The README's test checklist is the reference for what "working" means.

---

## Next steps

Work through these **one at a time, in this order**. Each one gets a plan first.

### 1. Daily limits (built, not yet tested)

Give specific sites a **daily time allowance**, e.g. *1 hour of YouTube per day*. Once the day's time is used up, the site is blocked (quote page) until the next day.

What's decided:

- Limits are set on the **setup page**, for a preset (e.g. YouTube, counting all its domains together) or for one of my own domains.
- When the allowance runs out, the site behaves exactly as if it were blocked by a lock: quote page, open tabs switch to it, embeds blocked. The quote page says the **daily limit** was reached, and when it resets.
- The popup shows how much time is left today for each limited site.
- Usage is counted on this computer only; Chrome and Edge each keep their own count.
- **What counts as use:** time while the site's tab is the visible tab of a window, **or** while it's playing audio in the background (e.g. music on YouTube). Several tabs of the same site count once, as time, not per tab.
- **Reset:** at **midnight**, local time.
- **Changing limits:** making a limit stricter (new limit, lower limit) works **immediately**. Loosening it (raising or removing) takes effect **from tomorrow**; the setup page shows the pending change.
- **Warning:** no pop-ups. In the last 5 minutes, the toolbar badge shows the minutes left on that site.
- **Focus locks:** while a lock blocks the site, no time is used (it can't be visited anyway).

### 2. Focus statistics (built, not yet tested)

A **Statistics** page in the settings page's side menu, with simple bar charts. Its code goes in its own file (`js/stats.js`). The popup shows a one-line summary, e.g. "This week: 6 h 20 min focused".

What's decided:

- **History:** one entry per day, kept for **90 days**; older days are deleted automatically. Statistics start from the day this is built (nothing was recorded before).
- **Focus time:** how long a lock (session or schedule) was active each day, while the browser was open. Shown per day, with weekly totals.
- **Daily-limit use:** time spent on each limited site per day, against that day's allowance, and whether it was used up.
- **Blocked attempts:** how often I tried to open a blocked site, and which sites. Tabs switched to the quote page automatically (when a lock starts) and reloads of the quote page don't count.
- **Focus goal streak:** days in a row reaching a **daily focus goal**. The goal and the **days that count** (e.g. Mon–Fri) are set on the stats page. Days that don't count neither extend nor break the streak; today only breaks it once it's over. Shows the current and the best streak. A counting day with no data (browser not opened) breaks the streak. Defaults: 2 h goal, Mon–Fri. On the focus chart, a line marks the goal on counting days.
- Range picker on the Statistics page: last 7, 30 or 90 days.
- The popup's summary line links straight to it (`options.html#stats`).
- Charts are plain HTML/CSS, no chart library.

### 3. Favourite quotes (later)

Save quotes from the quote page and see them in a list. Details to be decided.

### 4. Friction before loosening the block list (later)

E.g. a waiting time or a typed sentence before removing a site or raising a limit, even when no lock is running. Details to be decided.

---

## Open questions

- None at the moment. Add new ones here as they come up.
