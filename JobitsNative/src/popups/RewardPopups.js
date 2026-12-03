// The popups that open by themselves while playing:
//  - "Day complete!" / "Perfect week!": choose a reward from the matching list
//  - "Goal reached!": the goal's reward went into the inventory
import { StyleSheet, View } from 'react-native';
import { AddRow, PixelButton, Placeholder, Popup, Txt } from '../components/ui';
import { data } from '../data';
import { addPoolReward, chooseReward, closeRewardPopup } from '../store';
import { colors } from '../theme';

// What the popup says, and which list it chooses from, for each kind
const REWARD_POPUPS = {
  day: {
    title: 'Day complete!',
    text: 'Choose a reward from your daily list:',
    listName: 'dailyList',
  },
  week: {
    title: 'Perfect week!',
    text: '+1 ascension! Choose a reward from your weekly list:',
    listName: 'weeklyList',
  },
};

// entry: the inventory entry being chosen for.
// "Choose later" (or Back) leaves it in the inventory, not chosen yet.
export function RewardPopup({ entry }) {
  const popup = REWARD_POPUPS[entry.kind];
  const pool = data.rewards[popup.listName];
  const big = entry.kind === 'week'; // a perfect week gets a bigger, pinker popup
  const colour = big ? colors.pink : colors.green;

  return (
    <Popup visible onClose={closeRewardPopup} borderColor={colour}>
      <Txt size={big ? 20 : 16} color={colour} style={styles.title}>{popup.title}</Txt>
      <Txt size={10} color={colors.muted} style={styles.center}>{popup.text}</Txt>

      {/* One big button per reward in the list */}
      <View style={styles.choices}>
        {pool.length === 0 && (
          <Placeholder size={10} style={styles.center}>This list is empty. Add a reward below!</Placeholder>
        )}
        {pool.map((reward) => (
          <PixelButton
            key={reward.id}
            label={reward.name}
            variant="yellow"
            onPress={() => chooseReward(entry, reward.name)}
          />
        ))}
      </View>

      {/* Add a new reward to the list right here */}
      <AddRow placeholder="Add a new reward" onAdd={(name) => addPoolReward(popup.listName, name)} />
      <PixelButton label="Choose later" onPress={closeRewardPopup} style={styles.later} />
    </Popup>
  );
}

// onSetNextGoal: "Set the next goal" opens the goal form, pre-filled
export function GoalReachedPopup({ entry, onSetNextGoal }) {
  return (
    <Popup visible onClose={closeRewardPopup} borderColor={colors.pink}>
      <Txt size={20} color={colors.pink} style={styles.title}>Goal reached!</Txt>
      <Txt size={10} color={colors.muted} style={styles.center}>You earned:</Txt>
      <Txt size={16} color={colors.accent} style={styles.goalName}>{entry.name}</Txt>
      <Txt size={10} color={colors.muted} style={styles.center}>It's waiting in your inventory.</Txt>
      <View style={styles.buttons}>
        <PixelButton label="Set the next goal" variant="primary" onPress={onSetNextGoal} />
        <PixelButton label="Later" onPress={closeRewardPopup} />
      </View>
    </Popup>
  );
}

const styles = StyleSheet.create({
  title: {
    textAlign: 'center',
    marginBottom: 12,
  },
  center: {
    textAlign: 'center',
  },
  choices: {
    gap: 8,
    marginTop: 16,
    marginBottom: 4,
  },
  later: {
    marginTop: 12,
  },
  goalName: {
    textAlign: 'center',
    marginVertical: 12,
  },
  buttons: {
    gap: 12,
    marginTop: 16,
  },
});
