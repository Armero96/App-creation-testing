# CLAUDE.md — Jobits (native app)

This file gives Claude the context for **JobitsNative**, the native Android version of Jobits. Read it fully before starting any task on it.
How I like to work (plan first, small steps, etc.) is in the **top-level `CLAUDE.md`** of this repository; those rules apply here too.

---

## Project overview

**Jobits** ("Jorge's habits") is my gamified habit tracker. It started as a PWA in `../Jobits/`; this folder is the **same app rebuilt as a native Android app**, for two reasons:

1. **Data safety:** the PWA keeps everything in the browser's `localStorage`, which clearing Chrome's data can erase. The native app keeps it in its own storage.
2. **Notifications:** reminders, which a PWA can't do reliably.

**The game is unchanged.** The screens, game rules, levels and gear, rewards, example scenarios and look and feel are exactly as described in **`../Jobits/CLAUDE.md`** (sections *Screens*, *Game rules*, *Example scenarios*, *Scope → Versions 1–6*, *Look and feel*). That file is the reference for how the game works; this file covers what's different in the native version. If the two disagree, this file wins for the native app.

The plan is to use both side by side for a while, then retire the PWA: export a backup from the PWA and import it here (the backup format is the same).

## Tech stack

- **Expo** (React Native), **SDK 58**, in **plain JavaScript** (no TypeScript), like Gainz. Check the docs for SDK 58 (`https://docs.expo.dev/versions/v58.0.0/`) before using an Expo API.
- **No Expo Router:** the app is one page with four screens side by side, so `src/App.js` handles everything (screens, bottom bar, popups).
- **Storage:** `expo-sqlite/kv-store`, a key–value store inside a SQLite database. It's used like `localStorage` (same keys, same JSON data as the PWA, e.g. `jobits.habits`), so the game logic moved over almost unchanged and PWA backups import directly.
- **Android only.**
- **Libraries:** only Expo's own packages and the ones listed here. Ask before adding anything else.
  - Installed: `expo-sqlite`, `expo-font` (the Press Start 2P pixel font), `expo-notifications`, `expo-file-system` (backup files, and its file picker for Import), `expo-sharing` (Export), `expo-splash-screen`, `expo-system-ui`, `expo-status-bar`, `react-native-safe-area-context`, and **`react-native-svg`** (draws the pixel art: the adventurer and all icons).
  - **`react-native-pager-view`** (swiping between screens): Android's own swipeable-pages component, used by `Pager` in `src/App.js`. Added on 4 Dec 2026 because a hand-made swipe (`PanResponder`) lost to vertical lists: a slightly diagonal swipe scrolled the list instead of switching screens. Native swiping gets the first say, so it doesn't.
- **Testing during development:** Expo Go on my phone, connected to `npx expo start` in this folder (add `--tunnel` if the network blocks it). Notifications may not work in Expo Go; test them in the installed app.
- **Everyday use:** a standalone `.apk` built with **EAS Build**: in `JobitsNative/`, run `npx eas-cli@latest build -p android --profile preview` (settings in `eas.json`; Android package id `com.armero96.jobits` in `app.json`). The first build asks to create the EAS project and links it in `app.json`.
- **Installing packages:** always `npx expo install <package>` from this folder.
- **Where I can work:** same as Gainz (see `../Gainz/CLAUDE.md`, *Where I can work*). My personal laptop has Node.js installed, so everything can be run there directly.

### Code layout

- `index.js` — starts the app (`src/App.js`).
- `src/App.js` — the whole app: start-up, the four screens in the `Pager`, the bottom bar, + buttons, popups, and the "new day while the app is open" check.
- `src/data.js` — loading and saving all data (kv-store keys), the data's shape, default settings.
- `src/store.js` — **every change to the data goes through here** (tick, save quest, rewards, notes, import...). Each action saves and calls `refresh()`, the native version of the PWA's `renderAll()`: it updates today's record, rewards, the goal, the "Level-up!" message, and redraws.
- `src/logic/game.js` — the game rules (due dates, levels, ascension, stats, calendar status, filters...), moved over from the PWA's `app.js`. `src/logic/dates.js` — date helpers.
- `src/screens/` — `NotesScreen`, `TodayScreen`, `QuestsScreen`, `RewardsScreen`.
- `src/popups/` — quest form + date picker, note form, goal form, calendar, stats, ⋮ menu + import, reward popups.
- `src/components/` — `ui.js` (text, buttons, fields, popups...), `Pixel.js` (pixel icons and the adventurer), `MonthGrid.js`, `TaskRow.js`.
- `src/pixel/` — the pixel pictures: `icons.js` (all small icons) and `art.js` (the adventurer and its gear).
- `src/backup.js` — export (share menu) and import (file picker + check).
- `src/notifications.js` — reminders.
- `src/theme.js` — colours and font.
- `assets/` — app icon (the PWA's sword icon), monochrome and notification icons (white sword, made from the same pixels), the pixel font.

---

## Differences from the PWA

- **Storage** is the app's own SQLite storage (see *Tech stack*). Android's automatic backup (`allowBackup` in `app.json`) can include it in my Google account backup.
- **Export** opens Android's share menu, to save the backup file to Google Drive, email it, etc. **Import** opens the phone's file picker (the one built into `expo-file-system`: in Expo Go, a separate picker's copy of the file can't be read). Both are in the ⋮ menu, as before. Backup files are the same format as the PWA's, both ways.
- **Dropdowns became tap buttons:** in the quest form, *Repeat* and *Time of day* are rows of tappable choices (like the *Type* choice), easier to tap than a dropdown.
- **No arrow keys** (phone only). Swiping and the bottom bar switch screens; while swiping, the screens follow the finger.
- **The phone's Back button** closes the popup on top (built into native popups). With no popup open, it leaves the app.
- **Reminders** (new, see below), with their settings in the ⋮ menu.

## Reminders (new in the native app)

Two kinds of notification:

1. **Evening nudge:** at a chosen time (default **20:00**), if today still has quests left: e.g. "3 quests left today — Gym, Read, Cook. Finish them to level up!". Not sent if the day is already complete.
2. **Side quest deadline:** at a chosen time (default **09:00**) on the deadline day of an unfinished side quest: e.g. "Side quest due today — Tax return".

- Each can be turned on/off and its time changed (in 15-minute steps) in the **⋮ menu → Reminders**. Settings are saved on the phone (`jobits.settings`), not in backups.
- **How it works:** Android only shows notifications scheduled in advance, with fixed text. So every time the app opens, comes back to the front, or something changes (tick, new quest, settings), all reminders are cancelled and scheduled again for the **next 14 days** from the current data. If I don't open the app for more than 14 days, reminders stop until I open it again.
- For future days the count is "everything that will be due" (nothing is ticked yet); as soon as I open the app on that day, it's recalculated.
- Times are "best effort": Android may deliver them a few minutes late to save battery.
- The app asks for notification permission the first time it starts. If I said no, the ⋮ menu explains how to allow it in the phone's Settings; the app notices when I come back.
- **No backup reminder** (decided: not needed).

---

## Open questions (ask me before building these parts)

- None right now. Add new ones here as they come up.

---

## Status

**3 Dec 2026:** all steps of the migration plan were written in one go at my request, **not yet tested on the phone**. I'll go through the test checklist and list changes. What was checked on the computer: the app bundles for Android without errors, `expo-doctor` passes, and the five *Example scenarios* (plus side quests, rewards, the goal and backup merge) pass in an automated run of the game logic.

**4 Dec 2026:** test checklist parts 1–8 passed in Expo Go (after fixing Import and swiping). Swiping switched to `react-native-pager-view`, because diagonal swipes scrolled the lists. First APK built; installed-app tests (parts 9–10) in progress.

**Later (don't build yet):**
- Nothing right now.

**Out of scope:** user accounts, syncing between devices, an app store release, multiple users, iPhone.
