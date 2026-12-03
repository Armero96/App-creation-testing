// The ⋮ menu on the Quests screen: things you rarely need.
// Backup (export / import), reminder settings, and Reset everything.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  Checkbox, ConfirmButton, Heading, Hint, PixelButton, Popup, Txt,
} from '../components/ui';
import { exportBackup, pickBackup } from '../backup';
import { data } from '../data';
import { notificationsAllowed } from '../notifications';
import { resetEverything, updateSettings } from '../store';
import { BORDER, colors } from '../theme';
import { ImportPopup } from './ImportPopup';

const TIME_STEP = 15; // the time buttons move by 15 minutes

// 1200 -> "20:00"
function formatTime(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function MenuPopup({ onClose }) {
  const [message, setMessage] = useState(''); // short messages, e.g. "Backup loaded"
  const [pendingBackup, setPendingBackup] = useState(null); // waiting for Replace or Merge
  const settings = data.settings;

  async function handleExport() {
    try {
      const fileName = await exportBackup();
      setMessage(`Saved ${fileName}`);
    } catch {
      setMessage('Export failed. Please try again.');
    }
  }

  async function handleImport() {
    try {
      const backup = await pickBackup();
      if (!backup) return; // the picker was closed without choosing
      setMessage('');
      setPendingBackup(backup);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <Popup visible onClose={onClose}>
      <Heading style={styles.first}>Backup</Heading>
      <Txt size={10} color={colors.muted}>
        Export saves all your data to a file (e.g. on Google Drive). Import loads one back, e.g. from the web version or a new phone.
      </Txt>
      <View style={styles.row}>
        <PixelButton label="Export" variant="accentOutline" textSize={10} onPress={handleExport} style={{ flex: 1 }} />
        <PixelButton label="Import" variant="accentOutline" textSize={10} onPress={handleImport} style={{ flex: 1 }} />
      </View>
      <Txt size={10} color={colors.muted} style={styles.message}>{message}</Txt>

      <Heading>Reminders</Heading>
      <ReminderSetting
        label="Evening nudge"
        help="If quests are still left today"
        on={settings.eveningOn}
        time={settings.eveningTime}
        onToggle={() => updateSettings({ eveningOn: !settings.eveningOn })}
        onTime={(time) => updateSettings({ eveningTime: time })}
      />
      <ReminderSetting
        label="Side quest deadlines"
        help="In the morning of the deadline day"
        on={settings.deadlineOn}
        time={settings.deadlineTime}
        onToggle={() => updateSettings({ deadlineOn: !settings.deadlineOn })}
        onTime={(time) => updateSettings({ deadlineTime: time })}
      />
      {!notificationsAllowed() && (
        <Hint>
          Notifications are turned off for Jobits. To get reminders, allow them in the phone's Settings → Apps → Jobits → Notifications.
        </Hint>
      )}

      {/* Kept apart from everything else, at the bottom (two taps) */}
      <Txt size={8} color={colors.pink} style={styles.danger}>DANGER ZONE</Txt>
      <ConfirmButton
        label="Reset everything"
        askLabel="Sure? Tap again"
        variant="pinkOutline"
        textSize={10}
        onConfirm={() => { resetEverything(); setMessage('Everything was reset.'); }}
      />

      <PixelButton label="Close" onPress={onClose} style={styles.close} />

      {pendingBackup && (
        <ImportPopup
          backup={pendingBackup}
          onDone={(text) => { setPendingBackup(null); setMessage(text); }}
          onCancel={() => setPendingBackup(null)}
        />
      )}
    </Popup>
  );
}

// One reminder: a checkbox to turn it on/off, and its time with ◀ ▶ buttons
function ReminderSetting({ label, help, on, time, onToggle, onTime }) {
  const day = 24 * 60;
  return (
    <View style={styles.reminder}>
      <Checkbox label={label} checked={on} onPress={onToggle} />
      <Txt size={8} color={colors.muted} style={styles.reminderHelp}>{help}</Txt>
      {on && (
        <View style={styles.timeRow}>
          <Pressable onPress={() => onTime((time - TIME_STEP + day) % day)} style={styles.timeButton} hitSlop={4}>
            <Txt size={14}>{'<'}</Txt>
          </Pressable>
          <Txt size={14} color={colors.accent} style={styles.time}>{formatTime(time)}</Txt>
          <Pressable onPress={() => onTime((time + TIME_STEP) % day)} style={styles.timeButton} hitSlop={4}>
            <Txt size={14}>{'>'}</Txt>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  first: {
    marginTop: 0,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  message: {
    marginTop: 12,
    minHeight: 16,
  },
  reminder: {
    marginBottom: 12,
  },
  reminderHelp: {
    marginLeft: 44,
    marginTop: -6,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginLeft: 44,
    marginTop: 8,
  },
  timeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.text,
  },
  time: {
    minWidth: 80,
    textAlign: 'center',
  },
  danger: {
    marginTop: 32,
    marginBottom: 6,
  },
  close: {
    marginTop: 12,
  },
});
