# Stoic Focus

A Chrome and Edge extension that blocks distracting sites while you work. Start a focus session from the toolbar, or set schedules that run automatically. While a lock is active, blocked sites show a quiet page with a Stoic quote instead.

- **Strict lock:** a session can't be stopped or shortened once it starts. It can only be extended, up to 12 hours from now.
- **Whole providers:** blocking `youtube.com` also blocks every subdomain. Presets also cover each service's video, image and short-link domains, so search results, short links and embedded players are blocked too.
- **Schedules:** recurring time windows, such as weekdays 09:00–13:00. Overnight windows are supported.
- **Daily limits:** a daily allowance for a site, such as 1 h of YouTube. Once it's used up, the site is blocked until midnight.
- **No accounts, no servers:** everything stays in your browser.

## Install (developer mode)

The same folder works in both browsers.

**Chrome**
1. Go to `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `focus-blocker` folder.

**Edge**
1. Go to `edge://extensions`.
2. Turn on **Developer mode** (left sidebar).
3. Click **Load unpacked** and choose the `focus-blocker` folder.

The setup page opens on first install. To keep the icon visible, pin it from the puzzle-piece menu.

To use it in Incognito (Chrome) or InPrivate (Edge) windows, open the extension's **Details** page and turn on **Allow in Incognito** / **Allow in InPrivate**. Without this, private windows are not blocked.

After editing the code, click the **reload ↻** icon on the extension's card.

## How to use

1. **Settings page** (popup → *Settings*): a menu on the left leads to *Block list* (your own sites and preset services), *Daily limits*, *Schedules* and *Statistics*.
2. **Popup** (toolbar icon): pick a duration (25 min, 1 h, 2 h, 4 h, or type a custom time), press Start, then **Lock it in**.
3. While locked:
   - The icon badge counts down.
   - You can add sites and presets, but you can't remove them.
   - Running schedules can't be edited or deleted.
4. **Daily limits** (settings page): pick a preset or type a site, and set hours and minutes.
   - Time counts while the site's tab is the visible tab of a window that isn't minimised, or while it plays sound. Several tabs of the same site count once.
   - The popup shows the time left today. In the last 5 minutes on a site, the badge shows the minutes left in red.
   - When the time is used up, the site shows the quote page until midnight.
   - A new or lower limit applies straight away. A higher limit, or removing one, only applies from tomorrow.
5. **Statistics** (popup → *Stats*, or the settings menu): focus time per day and per week, daily-limit use per site, and blocked attempts (with the most tempting sites), for the last 7, 30 or 90 days. At the top, a **focus goal streak**: set a daily goal (default 2 h) and the days that count (default Mon–Fri) to see your current and best streak. History is kept for 90 days. Hover over a bar to see its exact value.

## Project layout

| File | What it does |
|---|---|
| `manifest.json` | Describes the extension and its permissions to the browser |
| `background.js` | The "brain": decides whether a lock is active, installs the blocking rules, enforces the lock |
| `popup.html`, `js/popup.js` | Start or extend a session, see the countdown |
| `options.html`, `js/options.js` | Settings page: side menu with block list (sites, presets), daily limits, schedules |
| `blocked.html`, `js/blocked.js` | The quote page shown instead of a blocked site |
| `lib/providers.js` | Preset bundles and their domains |
| `lib/schedule.js` | Schedule maths (which windows are running, when the next one starts) |
| `lib/limits.js` | Daily limit maths (time used and left, when changes apply) |
| `js/stats.js`, `lib/history.js` | Statistics page charts, and the history maths (90 days, weekly totals) |
| `lib/domains.js`, `lib/format.js` | Small helpers for domains and times |
| `data/quotes.json` | The Stoic quotes (public-domain translations) |
| `tools/make-icons.ps1` | Redraws the icons in `icons/` |

How blocking works: the extension uses the browser's `declarativeNetRequest` API. While a lock is active, `background.js` installs rules that send whole pages on blocked domains to `blocked.html` and refuse everything else from them (embeds, video streams, images). The browser enforces these rules itself, even while the extension's background worker is asleep. When the lock ends, the rules are removed.

## Test checklist

Run through this in **both Chrome and Edge** after changes.

**Blocking**
- [ ] With a session running, `youtube.com`, `m.youtube.com` and `youtu.be/<id>` show the quote page
- [ ] Clicking a YouTube result in a Google or Bing search shows the quote page
- [ ] A page with an embedded YouTube video shows the player as blocked
- [ ] A tab already open on a blocked site switches to the quote page when the lock starts
- [ ] "Another quote" shows a different quote
- [ ] After the lock ends, the quote page offers "Continue to …" and the site loads again

**Popup**
- [ ] Typing in the custom boxes selects *Custom* automatically
- [ ] Start is disabled, with a reason shown, for 0 minutes, more than 12 h, or an empty block list
- [ ] Cancel on the confirmation step starts nothing
- [ ] During a session the picker says "Extend…" and extending moves the end time later
- [ ] The badge and countdown match

**Setup page**
- [ ] `https://www.example.org/x` is saved as `example.org`; `hello` is rejected
- [ ] During a lock: Remove buttons and ticked presets are disabled, and adding still works
- [ ] A schedule covering *now* shows "Running now", locks immediately, and can't be edited or deleted
- [ ] An overnight schedule (22:00–02:00) shows the "next day" note and blocks after midnight

**Daily limits**
- [ ] A 2-minute limit on a site: after about 2 minutes of use it shows the quote page with the "daily limit" message (up to ~30 s late is normal)
- [ ] Time counts while the site plays sound in a background tab, and stops when it's in a background tab without sound or in a minimised window
- [ ] The popup's "Left today" counts down while the site is in use, and shows "Used up" afterwards
- [ ] In the last 5 minutes, the badge shows the minutes left in red
- [ ] Raising a limit shows "… from tomorrow"; Remove shows "Removed from tomorrow"; Keep current undoes either
- [ ] Lowering a limit applies straight away
- [ ] After midnight, the counts are back to zero and pending changes have been applied

**Statistics**
- [ ] During a 5-minute session, today's focus bar grows (it updates about once a minute), and the popup's "This week" line matches
- [ ] Time on a limited site shows on that site's chart, with the allowance line; a used-up day is red
- [ ] The 7 / 30 / 90 days buttons change the charts; hovering over a bar shows the date and value
- [ ] Popup → Stats opens the Statistics page, reusing an open settings tab
- [ ] Opening a blocked site adds 1 blocked attempt (youtube.com and youtu.be both count as YouTube)
- [ ] Reloading the quote page, or tabs switched automatically when a lock starts, don't add attempts
- [ ] Set the goal to a few minutes and run a session that long: *Today* shows "Goal reached ✓" and the current streak goes up by 1
- [ ] Untick today in "Days that count": *Today* shows "Day off" and the streak is unchanged
- [ ] The focus chart shows the goal line only on days that count; a bad goal (0 min, no days) shows an error

**Robustness**
- [ ] Close and reopen the browser during a session: sites are still blocked and the end time is unchanged
- [ ] A session ends on time even if the popup was never reopened

## Known limits

- **You can still disable or remove the extension** at `chrome://extensions`. Browsers don't let extensions prevent this. A true hard lock needs Windows Group Policy to force-install the extension.
- **Changing the computer's clock** changes when sessions and schedules end, and when daily limits reset.
- **Daily limits count per browser.** Chrome and Edge each keep their own count.
- **Private windows** are only blocked if you allow the extension in Incognito/InPrivate (see Install).
- **Domains are blocked as a whole.** A path inside a shared site can't be blocked on its own, so Prime Video pages on `amazon.com` aren't covered, only `primevideo.com`.

## Publishing (optional, later)

- **Chrome Web Store:** a one-time developer fee. Upload a zip of this folder.
- **Microsoft Edge Add-ons:** free. Upload the same zip through Partner Center.

Both stores ask why the extension needs its permissions:
- `declarativeNetRequest` and host access, to block and redirect sites
- `tabs`, to move already-open tabs to the quote page
- `storage`, to save settings
- `alarms`, to end sessions on time
