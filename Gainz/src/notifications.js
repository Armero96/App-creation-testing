// "Rest is over" notification, for when I leave the app during a rest.
//
// Notifications can behave differently in Expo Go than in the installed app,
// so everything here is wrapped in try/catch: if something isn't supported,
// the app simply carries on without the notification instead of crashing.
let Notifications = null;
try {
  // require() inside try: if loading the package fails, we just skip notifications
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

const CHANNEL_ID = 'rest-timer';
let ready = false;

// Asks for permission (only the first time) and prepares the Android channel.
export async function setupNotifications() {
  if (!Notifications || ready) return ready;
  try {
    // While the app is open, don't show the notification: the screen already
    // shows the timer and the phone vibrates.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: false,
        shouldShowList: false,
      }),
    });
    // Android groups notifications in "channels"; this one is for the rest timer
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Rest timer',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 400, 200, 400],
    });
    const { status } = await Notifications.requestPermissionsAsync();
    ready = status === 'granted';
  } catch {
    ready = false;
  }
  return ready;
}

// Schedules the notification in N seconds. Returns its id (to cancel it), or null.
export async function scheduleRestNotification(seconds) {
  if (!ready) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Rest is over', body: 'Time for your next set 💪' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
        channelId: CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

export async function cancelRestNotification(id) {
  if (!ready || !id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // nothing to do
  }
}
