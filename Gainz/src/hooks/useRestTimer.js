// Rest timer used in live training: counts down, vibrates at the end, and
// schedules a notification in case I leave the app.
import { useEffect, useRef, useState } from 'react';
import { Vibration } from 'react-native';
import { cancelRestNotification, scheduleRestNotification } from '../notifications';

export function useRestTimer() {
  const [endsAt, setEndsAt] = useState(null); // time the rest ends (ms), or null when not resting
  const [now, setNow] = useState(Date.now());
  const notificationId = useRef(null);

  // While resting, update the countdown 4 times a second
  useEffect(() => {
    if (!endsAt) return;
    const interval = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endsAt) {
        // Only vibrate if we're on time (not when coming back to the app long after)
        if (t - endsAt < 2000) Vibration.vibrate([0, 400, 200, 400]);
        setEndsAt(null);
      }
    }, 250);
    return () => clearInterval(interval); // stop the old interval when endsAt changes
  }, [endsAt]);

  // Cancel any pending notification when leaving the live training screen
  useEffect(() => () => cancelRestNotification(notificationId.current), []);

  async function scheduleNotification(end) {
    await cancelRestNotification(notificationId.current);
    notificationId.current = await scheduleRestNotification((end - Date.now()) / 1000);
  }

  function start(seconds) {
    const end = Date.now() + seconds * 1000;
    setNow(Date.now());
    setEndsAt(end);
    scheduleNotification(end);
  }

  function addTime(seconds) {
    if (!endsAt) return;
    const end = endsAt + seconds * 1000;
    setEndsAt(end);
    scheduleNotification(end);
  }

  function skip() {
    setEndsAt(null);
    cancelRestNotification(notificationId.current);
    notificationId.current = null;
  }

  const remaining = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  return { running: endsAt != null, remaining, start, addTime, skip };
}
