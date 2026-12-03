# Jobits native — test checklist

Go through this on your phone and tick each box (`[x]`) as you go. Note anything that looks wrong or feels off under **Feedback** at the bottom (the step number is enough). Then send me the list and I'll fix things in one round.

Parts 1–8 use **Expo Go** (quick, no build). Parts 9–10 need the **installed APK**, because notifications and the app icon only work properly there.

---

## 1. Start it (laptop + phone)

- [ ] In VS Code, open a terminal in `App-creation-testing/JobitsNative` and run `npx expo start` (if your phone can't connect, use `npx expo start --tunnel`).
- [ ] On your phone, open **Expo Go** and scan the QR code. Jobits opens on the **Today** screen.
- [ ] If Expo Go shows "Cannot find native module…", force-stop Expo Go (Settings → Apps → Expo Go → Force stop) and scan again.
- [ ] It asks to allow notifications. Say **Allow**. (In Expo Go they may not actually show; that gets tested in part 10.)

## 2. First look

- [ ] Navy background, pixel font everywhere, bright 8-bit colours, like the web version.
- [ ] Top line: date with the little calendar icon (left), "Ascension: 0" (right).
- [ ] Pixel adventurer in a box, "Level 1", three badges (STR / MIND / CON 1).
- [ ] With no quests: "No quests yet…" and a pink **+ Add your first quest** button.
- [ ] Bottom bar: Notes · Today · Quests · Rewards with pixel icons; Today highlighted in yellow.
- [ ] Nothing is hidden behind the status bar (top) or the phone's navigation bar (bottom).

## 3. Bring your real data over (from the web version)

- [ ] On the phone, open the **web** Jobits → Quests → ⋮ → **Export**. The backup file is saved to Downloads.
- [ ] In the **native** app: Quests → ⋮ → **Import** → pick that file. The popup says how many quests, days of ticks and notes it has.
- [ ] Tap **Replace** (it asks "Sure?", tap again). The message says "Backup loaded (replaced)."
- [ ] Today shows your real quests, level, ascension, stats and gear, the same as the web version shows right now.
- [ ] A file that isn't a backup (any other file) is refused with "That file isn't a Jobits backup." and nothing changes.

## 4. Today screen

- [ ] Quests are grouped in MORNING / NOON / AFTERNOON / EVENING slots (faint dashed line above each), "ANY TIME" only if it has quests.
- [ ] Tapping a quest ticks it: green border, crossed swords in the box, the bar and "x / y exp" go up. Tapping again un-ticks.
- [ ] Ticking the last quest of the day: **"Level-up!"** pops under the level, the sword upgrades, and a **"Day complete!"** popup offers your daily rewards.
- [ ] Un-ticking a quest after that: the level goes back down, and the unused daily reward disappears from the inventory.
- [ ] Carried-over quests (one-offs from earlier days) appear under **Carried over**, with their time of day.
- [ ] Side quests appear at the bottom. One with today's deadline shows "1 side quest due today" under the bar and blocks the day until ticked. An overdue one has a pink **Overdue** label.
- [ ] Goal bar under the day bar ("Goal: x / y exp" and "→ reward"). Tapping it opens Rewards. Without a goal, a dashed "+ Set a goal…" box appears instead.
- [ ] **Tap the date:** the calendar opens. Weeks start on Monday, completed days are green, missed days pink, today has a yellow outline. Tapping a day shows what was ticked. The arrows change month.
- [ ] **Tap the adventurer:** the stats popup shows a bigger adventurer, gear names, and 3 stat bars. **<** goes to earlier months (greyed out at your first month), **>** is greyed out on this month.
- [ ] "Since your last visit" card: shows on a new day if days were missed (test it tomorrow if you skip a day). ✕ hides it.

## 5. Quests screen

- [ ] Filters: Category (All · STR · MIND · CON · None) and Type (All · One-off · Repeating · Side quest). Only the chosen one is coloured. They combine.
- [ ] "Show completed" shows the done one-off and side quests again.
- [ ] Close the app completely and reopen: the filters you chose are remembered.
- [ ] **Delete** asks "Sure?" (pink) and deletes on the second tap. It goes back to normal after 3 seconds if you don't tap again.
- [ ] **+** opens **New quest**: the keyboard opens on the Name field. **Save** stays greyed out until there's a name.
- [ ] Type choice One-off · Repeating · Side quest: the fields and the hint line underneath change to match. Side quest: no Exp or Time of day, the date becomes "Deadline (optional)" with a **No deadline** button.
- [ ] The date opens Jobits' own date picker (Monday first, today outlined, chosen day yellow, **Today** button).
- [ ] Repeat and Time of day are rows of tap buttons (these were dropdowns in the web version).
- [ ] Category stickers: tap to choose, tap again to clear.
- [ ] **Edit** opens the form filled in, **without** opening the keyboard.
- [ ] Wrong input shows a pink message (e.g. exp 0 → "Exp must be a whole number of 1 or more.").
- [ ] The phone's **Back** button closes the form, and the date picker on top of it.

## 6. Notes screen

- [ ] Swipe right from Today (or tap Notes). **+** opens **New note**: title, 8 pixel icons, kind (Free text / Checklist).
- [ ] Free-text note: the card shows the first lines. Tapping it edits. **Delete note** needs two taps.
- [ ] Checklist: add items on the card (the keyboard stays open to add several), tap to tick (crossed out, "2/5" count), ✕ deletes. Tapping the title edits title/icon.

## 7. Rewards screen

- [ ] Add daily and weekly rewards in their lists. The + is greyed out while the field is empty. ✕ deletes.
- [ ] Inventory: earned rewards with a Day / Week / Goal label and date. **Use** takes two taps and moves the reward to "Show used".
- [ ] "Choose later" in the Day complete popup leaves a "Not chosen yet" entry with a **Choose** button.
- [ ] **Set a goal** (e.g. a small target to test): when it's reached, **Goal reached!** pops up, and "Set the next goal" opens the form with the same target.

## 8. Moving around

- [ ] Swiping left/right switches screens, and the screens follow your finger. Scrolling up/down still works normally.
- [ ] Short or vertical drags don't switch screens by accident (e.g. while scrolling a long quest list).
- [ ] Switching screens closes the keyboard.
- [ ] The **+** button only shows on Notes and Quests, and doesn't hide the last item in the list.

## 9. Build and install the real app (APK)

- [ ] In `JobitsNative/`, run `npx eas-cli@latest build -p android --profile preview`. The first time, answer **Yes** to creating the EAS project (it adds an id to `app.json`; commit that).
- [ ] Open the link or QR code from the build page on your phone, download the APK and install it (allow "unknown apps", same as Gainz).
- [ ] App icon: the yellow sword on navy, named **Jobits**. On Android 13+, with themed icons turned on, it shows as a single-colour sword.
- [ ] The splash screen shows the sword on navy, then the app.
- [ ] The installed app starts empty (it's separate from Expo Go). Import your backup again, as in part 3.
- [ ] Close the app completely (swipe it away), reopen it: everything is still there.

## 10. Reminders (in the installed app)

- [ ] On first start it asks to allow notifications. Say **Allow**.
- [ ] ⋮ → Reminders shows **Evening nudge** (20:00) and **Side quest deadlines** (09:00), both on. The < > buttons change the time in 15-minute steps.
- [ ] **Evening test:** leave a quest unticked, set the evening time to a few minutes from now, and close the app. A notification arrives ("N quests left today" with their names). It may be a few minutes late.
- [ ] Set it a few minutes ahead again, then tick everything so the day is complete. **No** notification arrives.
- [ ] **Deadline test:** make a side quest with today's deadline and set the deadline time a few minutes ahead. "Side quest due today" arrives.
- [ ] Turning a reminder off stops it.
- [ ] Set the times back to what you want to use.

## 11. Switch over (after a week or so of using both)

- [ ] Export from the web version one last time, import with **Merge** in the native app (it keeps the phone's version of quests that exist in both).
- [ ] From then on, use only the native app. Remove the web version from the home screen when you're happy.

---

## Feedback

(Write here: step number + what happened / what you'd like changed.)

-
