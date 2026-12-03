// Shown after a backup file is picked: replace or merge?
import { StyleSheet, View } from 'react-native';
import { ConfirmButton, Heading, PixelButton, Popup, Txt } from '../components/ui';
import { backupSummary } from '../backup';
import { mergeBackup, replaceWithBackup } from '../store';
import { colors } from '../theme';

export function ImportPopup({ backup, onDone, onCancel }) {
  return (
    <Popup visible onClose={onCancel}>
      <Heading style={styles.title}>Import backup</Heading>
      <Txt size={10}>{backupSummary(backup)}</Txt>
      <Txt size={10} color={colors.muted} style={styles.help}>
        <Txt size={10}>Replace:</Txt> delete what's on this phone and load the backup.{'\n'}
        <Txt size={10}>Merge:</Txt> add the backup to what's on this phone.
      </Txt>
      <View style={styles.buttons}>
        {/* Replace deletes data: two taps */}
        <ConfirmButton
          label="Replace"
          variant="danger"
          confirmVariant="yellow"
          onConfirm={() => onDone(replaceWithBackup(backup))}
        />
        <PixelButton label="Merge" variant="primary" onPress={() => onDone(mergeBackup(backup))} />
        <PixelButton label="Cancel" onPress={onCancel} />
      </View>
    </Popup>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 0,
  },
  help: {
    marginTop: 12,
  },
  buttons: {
    gap: 12,
    marginTop: 16,
  },
});
