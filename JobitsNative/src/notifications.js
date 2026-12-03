// ===== Reminders (notifications) =====
// Two kinds:
//   - Evening nudge: at the chosen time, if today still has quests left
//     ("3 quests left today: Gym, Read, Cook").
//   - Side quest deadline: in the morning of a side quest's deadline day.
//
// A phone can only show notifications that were scheduled in advance, with
// their text fixed at that moment. So every time the app opens or something
// changes (a tick, a new quest...), all reminders are cancelled and scheduled
// again for the next 14 days, from the latest data. When today is complete,
// today's evening nudge is simply not scheduled.
//
// Like in Gainz, everything is wrapped in try/catch: if notifications don't
// work somewhere (e.g. in Expo Go), the app just carries on without them.
import { data } from './data';
import { addDays, parseDate, todayString } from './logic/dates';
import {
  getStandingDueToday, getTodayTasks, isDone, isDoneOnDay, isDueOn, isTodayComplete,
} from './logic/game';

let Notifications = null;
try {
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

const CHANNEL_ID = 'reminders';
const DAYS_AHEAD = 14;
let ready = false;   // allowed to show notifications?
let asked = false;   // already asked for permission since the app started?

// The first time: prepares the Android channel and asks for permission.
// Later calls (e.g. when the app comes back to the front) only check whether
// notifications were allowed in the phone's Settings meanwhile, without asking again.
export async function setupNotifications() {
  if (!Notifications) return false;
  try {
    if (!asked) {
      asked = true;
      // Also show a reminder if the app happens to be open at that moment
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldPlaySound: false,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
      // Android groups notifications in "channels"; Jobits has one for reminders
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
      const { status } = await Notifications.requestPermissionsAsync();
      ready = status === 'granted';
    } else {
      const { status } = await Notifications.getPermissionsAsync();
      ready = status === 'granted';
    }
  } catch {
    ready = false;
  }
  return ready;
}

export function notificationsAllowed() {
  return ready;
}

// A Date for a day ("YYYY-MM-DD") at a time (minutes after midnight)
function dateAt(day, minutes) {
  const date = parseDate(day);
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}

// e.g. "Gym, Read, Cook" or "Gym, Read, Cook and 2 more"
function nameList(quests) {
  const names = quests.slice(0, 3).map((h) => h.name).join(', ');
  return quests.length > 3 ? `${names} and ${quests.length - 3} more` : names;
}

// The quests still to do on a day, as far as we can tell now.
// Today: what's actually left. Future days: everything that will be due
// (plus one-off quests that are still waiting), since nothing is ticked yet.
function questsLeftOn(day, today) {
  if (day === today) {
    if (isTodayComplete(today)) return [];
    const { carried, dueToday } = getTodayTasks(today);
    const standingDue = getStandingDueToday(today);
    return [...carried, ...dueToday, ...standingDue].filter((h) => !isDone(h, today));
  }
  return data.habits.filter((h) => {
    if (h.standing) return h.date === day && !isDone(h, today);
    if (h.repeat) return isDueOn(h, day);
    // one-off: due that day, or carried over from earlier and not done yet
    return h.date <= day && !isDone(h, today);
  });
}

// Cancel all reminders and schedule them again from the current data
export async function rescheduleReminders() {
  if (!ready) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const settings = data.settings;
    const today = todayString();
    const now = new Date();

    for (let i = 0; i < DAYS_AHEAD; i++) {
      const day = addDays(today, i);

      // Evening nudge
      if (settings.eveningOn) {
        const at = dateAt(day, settings.eveningTime);
        const left = at > now ? questsLeftOn(day, today) : [];
        if (left.length > 0) {
          const n = left.length;
          await schedule(at,
            `${n} quest${n === 1 ? '' : 's'} left today`,
            `${nameList(left)}. Finish them to level up!`);
        }
      }

      // Side quest deadlines
      if (settings.deadlineOn) {
        const at = dateAt(day, settings.deadlineTime);
        const due = data.habits.filter(
          (h) => h.standing && h.date === day && !isDone(h, today) && !isDoneOnDay(h.id, day)
        );
        if (at > now && due.length > 0) {
          const n = due.length;
          await schedule(at,
            n === 1 ? 'Side quest due today' : `${n} side quests due today`,
            `${nameList(due)}. The day can't be completed until ${n === 1 ? "it's" : "they're"} done.`);
        }
      }
    }
  } catch (error) {
    console.warn('Could not schedule reminders:', error);
  }
}

function schedule(date, title, body) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: CHANNEL_ID,
    },
  });
}
