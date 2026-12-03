// The "New goal" / "Edit goal" form.
// edit = true: change the current goal (its start date stays, so exp earned
// so far still counts); otherwise a new goal, pre-filled with suggestion
// (e.g. the target of the goal just reached).
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import {
  ConfirmButton, ErrorText, Field, FormButtons, Heading, Hint, Label, PixelButton, Popup,
} from '../components/ui';
import { data } from '../data';
import { formatDate } from '../logic/dates';
import { removeGoal, saveGoal } from '../store';

export function GoalForm({ edit, suggestion, onClose }) {
  const goal = data.rewards.goal;
  const editing = edit && goal !== null;
  const [target, setTarget] = useState(editing ? String(goal.target) : suggestion ? String(suggestion) : '');
  const [reward, setReward] = useState(editing ? goal.reward : '');
  const [error, setError] = useState('');

  function save() {
    const targetValue = Number(target);
    if (!Number.isInteger(targetValue) || targetValue < 1) {
      setError('Target must be a whole number of 1 or more.');
      return;
    }
    if (reward.trim() === '') {
      setError('Please enter a reward.');
      return;
    }
    onClose();
    saveGoal(targetValue, reward.trim(), editing);
  }

  return (
    <Popup visible onClose={onClose}>
      <Heading style={styles.title}>{editing ? 'Edit goal' : 'New goal'}</Heading>

      <Label>Target exp</Label>
      <Field value={target} onChangeText={setTarget} keyboardType="number-pad" maxLength={6} autoFocus={!editing} />

      <Label>Reward</Label>
      <Field value={reward} onChangeText={setReward} maxLength={40} placeholder="e.g. Weekend trip" />

      {/* Says from when exp counts */}
      <Hint>
        {editing
          ? `Exp counts from ${formatDate(goal.start)}, when the goal was set.`
          : 'Exp from all quests ticked from today on counts towards it.'}
      </Hint>
      <ErrorText>{error}</ErrorText>

      <FormButtons>
        <PixelButton label="Cancel" onPress={onClose} style={{ flex: 1 }} />
        {/* Greyed out until both fields are filled in */}
        <PixelButton
          label="Save"
          variant="primary"
          disabled={target === '' || reward.trim() === ''}
          onPress={save}
          style={{ flex: 1 }}
        />
      </FormButtons>

      {/* Remove the goal (two taps); earned rewards stay in the inventory */}
      {editing && (
        <ConfirmButton
          label="Remove goal"
          askLabel="Sure? Tap again"
          variant="pinkOutline"
          textSize={10}
          onConfirm={() => { onClose(); removeGoal(); }}
          style={styles.delete}
        />
      )}
    </Popup>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 0,
    marginBottom: 0,
  },
  delete: {
    marginTop: 12,
  },
});
