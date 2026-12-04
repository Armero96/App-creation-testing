# CLAUDE.md — Gainz

This file gives Claude the context for **Gainz**, my fitness tracker app (working name; I may rename it later, so keep the name in one place in the code). Read it fully before starting any task on it.
How I like to work (plan first, small steps, etc.) is in the **top-level `CLAUDE.md`** of this repository; those rules apply here too.
This is my **first native app** and my first time using Expo: explain each new concept (React Native, components, Expo Router, SQLite…) briefly the first time it comes up, and tell me exactly what to do **on my computer** and **on my phone** at each step.

---

## Project overview

A **fitness tracker for my Android phone**. I can:

- **Plan** training days: pick a date and add exercises (from a pre-made list or made up by me), each with planned sets.
- **Reuse** plans: copy a training day to another date, or save it as a **template** (e.g. "Push day") and apply it to any date.
- **Train** with a **live mode**: tick off sets as I do them, record what I actually did next to what I planned, and use a **rest timer** between sets.
- **See stats**: training **volume** (the most important), **training time** and **number of sessions** over time, overall and per exercise.

## Tech stack

- **Expo** (React Native), in **plain JavaScript**, not TypeScript.
- **Expo Router** for moving between screens (screens are files in the `app/` folder).
- **Storage:** on the phone only, with **SQLite** (`expo-sqlite`). No accounts, no cloud.
- **Android only.** No need to test on iPhone or the web.
- **Units:** metric only (kg, km, minutes/seconds).
- **Libraries:** only Expo's own packages and the ones listed here. Ask before adding anything else.
  - Installed: `expo-router` (+ its helpers), `expo-sqlite`, `expo-system-ui`, `@expo/vector-icons` (Ionicons) and `expo-font` (which the icons need), `@react-native-community/datetimepicker`, `expo-keep-awake`, `expo-notifications`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, `react-native-tab-view` and `react-native-pager-view` (swipeable tabs, see *Screens*), and `react-dom` (only to satisfy a dependency; pinned to the same version as `react`).
  - **Charts: no library.** Bar charts are drawn with plain views (`src/components/BarChart.js`).
- **Expo SDK 58.** Expo changes a lot between versions: check the docs for SDK 58 (`https://docs.expo.dev/versions/v58.0.0/`) before using an Expo API.
- **Testing during development:** Expo Go app on my phone, connected to `npx expo start` on the computer (use `--tunnel` if the network blocks the connection).
- **Everyday use:** a standalone `.apk` built with **EAS Build** (free Expo account) and installed on my phone.
- **Not hosted on GitHub Pages:** it's a native app, so it doesn't go on the website. The code still lives in this repository.

### Where I can work

- **Work computer:** I **can't install Node.js** here. On this computer we only do things that don't need it: planning, writing this spec, preparing data (like the exercise list), and design decisions.
- **Home computer:** where I install Node.js and do anything that needs to run the app (`npx`, `npm install`, `expo start`, builds).
- **GitHub Codespaces** (from the work computer): has Node, so I run installs and `npx expo start --tunnel` there. Workflow: I run `npx expo install …` in the Codespace and push → Claude pulls on the laptop and writes the code → I push, `git pull` in the Codespace, and test on my phone. Claude can't run commands in the Codespace; it tells me what to type.
- **Expo login in Codespaces:** the browser login redirects to `localhost` and fails; I log in with a token/terminal method instead.
- **Installing packages:** always `npx expo install <package>` from the `Gainz/` folder, then check for `npm error ERESOLVE`. If an install fails, `package.json` may list a package that isn't actually in `node_modules` (that happened with `@expo/vector-icons`; the cause was `react-dom`, now pinned to match `react`).
- **"Cannot find native module …" in Expo Go** after adding a package: force-stop Expo Go on the phone (Settings → Apps → Expo Go → Force stop) and scan again. It fixed `ExpoSQLite`.
- When starting a session, if it's unclear which computer I'm on, ask.

### Code layout

- `app/` — screens (Expo Router: each file is a screen). `(tabs)/` holds the four tabs; `day/[id].js`, `template/[id].js`, `live/[id].js`, `exercise-edit.js`, `pick-exercise.js`, `settings.js` open on top.
- `src/db/` — all database code (`database.js` has the tables and **migrations**: when the data changes shape, add a new step and raise `DATABASE_VERSION`; never edit an old step).
- `src/components/` — reusable pieces (`ui.js` buttons/fields/cards, `EntryCard.js`, `BarChart.js`…).
- `src/hooks/` — `usePlan` (exercises and sets of a day/template), `useRestTimer`.
- `src/data/exercises.js` — kinds, categories, pre-made exercises. `src/theme.js` — colours.
- Days and templates share the same code (`src/db/plans.js`, with `type` = `'day'` or `'template'`).

---

## Kinds of exercise

Every exercise has a **kind**, which decides what is recorded for each set:

| Kind | Recorded per set | Examples |
|---|---|---|
| **Weights** | reps × weight (kg) | Bench press, deadlift, bicep curl |
| **Bodyweight** | reps, plus optional extra weight in kg (e.g. a weighted vest) | Pull-ups, push-ups, sit-ups, burpees |
| **Cardio** | duration + distance (km) | Running, cycling, swimming |
| **Duration** | duration only | Plank, yoga, badminton, tennis |

- Sports and activities (badminton, tennis, climbing…) are **Duration** exercises, usually with one "set".
- I can **create my own exercises** of any kind (e.g. a sport that isn't on the list), and edit or delete the ones I created. Pre-made exercises can't be deleted, but can be hidden.
- Each exercise also has a **category**: Chest, Back, Legs, Shoulders, Arms, Core, Full body, Cardio, Sports.

## Data (what is stored)

- **Exercise:** name, kind, category, made by me or pre-made, hidden or not.
- **Training day:** date, optional name (e.g. "Leg day") and notes, status (*planned*, *in progress*, *done*), start and finish time.
- **Exercise in a day:** which exercise, its position in the day's list.
- **Set:** its position, **planned** values (reps/weight/duration/distance, depending on the kind), **actual** values, and whether it's done.
- **Template:** a name and a list of exercises with planned sets (no dates, no actual values).
- More than one training day can share a date (e.g. gym in the morning, tennis in the evening).

## Calculations

- **Volume** of a set = reps × weight. Only **done** sets count, using the **actual** values.
  For Bodyweight exercises, weight = **my body weight + any extra weight**. My body weight is set in Settings and is saved on each set when it's ticked, so changing it later doesn't change past stats.
- **Training time** of a day = finish time − start time from live mode. It can be edited by hand, for days I log without using live mode.
- **Sessions** = number of training days marked *done*.
- If my **body weight isn't set** in Settings, bodyweight sets count it as 0 kg; Settings shows a reminder.

---

## Screens

A **bottom tab bar** with four tabs, plus a few screens that open on top of them. Tabs switch by **tapping or swiping** left/right; while swiping, the tabs follow the finger. This uses Expo Router's swipeable tabs (`TopTabs` from `expo-router/js-top-tabs`, with its tab bar moved to the bottom), which need `react-native-tab-view` and `react-native-pager-view` (added 4 Dec 2026: the hand-made swipe had no animation, and a slightly diagonal swipe scrolled lists instead of switching tabs). The header with the title and gear is drawn in `app/(tabs)/_layout.js`. A **Settings gear** is in the top-right corner of every tab.

1. **Plan (calendar):** a week view (**arrows** to change week; weeks start on Monday, also in the date picker) showing the training days on each date. Tap a date to see its days or add one. *Today* is highlighted.
2. **Templates:** list of saved templates; create, edit, delete, or apply one to a date.
3. **Exercises:** the exercise library, with search and category filter. Add my own exercises here.
4. **Stats:** see *Stats*.
5. **Settings** (gear icon on the Plan tab): theme (light / dark / follow phone), my body weight (kg), default rest time, data backup.

Screens that open on top:

- **Training day editor:** name, date, notes; list of exercises with their planned sets; add exercise (from the library, or create a new one on the spot); remove or reorder exercises (**up/down arrows**, no drag and drop); add/remove sets. Buttons: **Start training**, **Copy to another date**, **Save as template**. Once a day has started, each set also shows its actual values and a tick box.
- **Templates:** applying a template to a date always **creates a new training day** (from the Plan tab's "From template" button, or "Use on a date" in the template). Saving a day as a template uses the day's name; rename it in the template editor.
- **Exercise filter** (search + category) is **not remembered** after closing the app.
- **Live training:** see below.

## Live training mode

- Opens from a training day with **Start training**; sets the day to *in progress* and records the start time.
- Set fields always show their units next to the boxes (e.g. `[10] × [40] kg`, `[30] min [0] s`).
- Shows the current exercise big and clear, with its sets as rows: planned values on the left, fields for **actual values** on the right, pre-filled with the planned ones so that a set done as planned takes **one tap** to tick.
- Ticking a set starts the **rest timer** (default 90 s, changeable in Settings and per exercise). It counts down on screen, with **+15 s / skip** buttons, and the phone **vibrates** when it ends.
- Move between exercises by swiping or with next/previous buttons. Sets can be added during training.
- If I leave the app during a rest, a **notification** tells me when the rest is over (it asks for notification permission the first time).
- **Finish training** records the finish time and marks the day *done*. Done days can still be **edited** afterwards (e.g. to fix a wrong weight). Leaving without finishing keeps it *in progress*, so I can come back.
- The screen should stay on during live mode.

## Stats

- **Overview:** volume per week, training time per week, and sessions per week, as simple bar charts, for the last 4 / 12 / 52 weeks.
- **Per exercise:** pick an exercise and see its evolution over time: volume per session and heaviest weight (Weights/Bodyweight), or duration and distance (Cardio/Duration).
- Charts only go back to the week of the first finished session; data starts on the left and bars stay narrow. The 4/12/52-week buttons appear only when there's more history than 4 weeks.
- **Body weight:** can be updated in Settings or during live training; each change is saved for that date (`body_weights` table) and shown as a dot-and-line chart in the overview.

## Design

- Modern, clean and efficient: large touch targets, little text, no decoration that doesn't help.
- **Discreet palette:** greys for most of the interface; **sky blue** for secondary highlights; **azure** for what must stand out (main buttons, the current set, the timer, today).
- **Light and dark mode**, plus "follow phone setting" (the default). All colours come from one theme file, so both modes stay consistent.
- Starting palette (can be tuned when we see it on the phone):

| Role | Light | Dark |
|---|---|---|
| Background | `#F5F7FA` | `#121417` |
| Card / surface | `#FFFFFF` | `#1E2227` |
| Border / divider | `#E1E5EA` | `#2C3238` |
| Text | `#1F2328` | `#E6E9ED` |
| Secondary text | `#6B7480` | `#9AA3AD` |
| Sky blue (secondary accent) | `#87CEEB` | `#6CB8D9` |
| Azure (main accent) | `#007FFF` | `#3D9BFF` |
| Danger (delete buttons only) | `#D64545` | `#F07070` |

- **Charts:** one measure per chart, bars in sky blue with the selected bar in azure; tap a bar to see its value; only a few date labels underneath.

---

## Pre-made exercise list (first version)

A short list of basics; more can be added later. Reference for names and descriptions: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain, 800+ exercises), in case we want more later.

- **Weights:** Bench press, Incline dumbbell press, Barbell squat, Deadlift, Romanian deadlift, Leg press, Overhead press, Dumbbell shoulder press, Lateral raise, Barbell row, Lat pulldown, Seated cable row, Bicep curl, Tricep pushdown, Hip thrust, Calf raise, Dumbbell lunge.
- **Bodyweight:** Push-ups, Pull-ups, Chin-ups, Dips, Bodyweight squat, Sit-ups, Crunches, Leg raises, Burpees, Mountain climbers, Jumping jacks.
- **Cardio:** Running, Walking, Cycling, Swimming, Rowing machine, Elliptical.
- **Duration:** Plank, Side plank, Yoga, Stretching, Climbing, Badminton, Tennis, Football.

---

## Scope / versions

Each version is a small step that ends with something I can test on my phone.

**Status (3 Dec 2026):** Versions 0–1b were built and tested step by step. Versions 1c–6 were then written in one go (one commit each) at my request, **not yet tested** on the phone; I'll test the whole app and list changes. The APK build (Version 6) still has to be run.

- **Version 0 — Setup** *(home computer)*: install Node.js; create the Expo project (JavaScript, Expo Router); run it on my phone with Expo Go; first commit with a correct `.gitignore`.
  *Can be done anywhere:* install **Expo Go** on my phone from the Play Store and create a free **Expo account**.
- **Version 1 — Basics:** tab bar with the four tabs (empty), theme file with light/dark mode, SQLite database set up, exercise library with the pre-made list, search, filter and creating my own exercises.
- **Version 2 — Planning:** Plan tab with the week view, training day editor (add/remove/reorder exercises and planned sets).
- **Version 3 — Reuse:** copy a training day to another date; templates (save, edit, delete, apply).
- **Version 4 — Live training:** live mode, actual values, rest timer with vibration, start/finish times.
- **Version 5 — Stats:** overview and per-exercise charts.
- **Version 6 — Install and backup:** build the APK with EAS and install it on my phone; export/import all data to a file.
  Build: in `Gainz/`, run `npx eas-cli@latest build -p android --profile preview` (settings in `eas.json`; Android package id `com.armero96.gainz` in `app.json`). The rest-timer notification may only work in the installed app, not in Expo Go.

### Ideas for later (not now)

- **Suggested plans:** ready-made templates (e.g. beginner full-body, push/pull/legs).
- More exercises imported from free-exercise-db, with descriptions.

---

## Open questions

- None at the moment. Add new ones here as they come up.
