// ===== Screen 3: Rewards =====
// The inventory of earned rewards, the big goal, and the daily / weekly
// lists to choose rewards from.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  AddRow, Checkbox, ConfirmButton, Heading, Hint, PixelButton, Placeholder, ProgressBar, Txt,
} from '../components/ui';
import { data } from '../data';
import { formatDate } from '../logic/dates';
import { goalExp } from '../logic/game';
import { addPoolReward, markRewardUsed, openRewardChooser, removePoolReward } from '../store';
import { BORDER, colors } from '../theme';

// The small label on each earned reward: Day (green), Week (yellow), Goal (pink)
const REWARD_KINDS = {
  day: { label: 'Day', colour: colors.green },
  week: { label: 'Week', colour: colors.accent },
  goal: { label: 'Goal', colour: colors.pink },
};

export function RewardsScreen({ onOpenGoalForm }) {
  const [showUsed, setShowUsed] = useState(false);
  const rewards = data.rewards;

  // Unused rewards, newest first (the newest are at the end of the list)
  const unused = rewards.inventory.filter((r) => !r.used).reverse();
  // Used rewards: most recently used first
  const used = rewards.inventory.filter((r) => r.used)
    .sort((a, b) => (a.used < b.used ? 1 : a.used > b.used ? -1 : 0));

  return (
    <View>
      <Heading style={styles.title}>Rewards</Heading>

      <Heading>Inventory</Heading>
      {unused.length === 0 && <Placeholder style={styles.gap}>No rewards yet. Complete a day to earn one!</Placeholder>}
      {unused.map((entry) => <RewardItem key={entry.id} entry={entry} />)}
      {used.length > 0 && (
        <Checkbox label="Show used" checked={showUsed} onPress={() => setShowUsed(!showUsed)} style={styles.gap} />
      )}
      {showUsed && used.map((entry) => <RewardItem key={entry.id} entry={entry} />)}

      <Heading>Goal</Heading>
      <GoalCard onOpenGoalForm={onOpenGoalForm} />

      <Heading>Daily rewards</Heading>
      <Hint style={styles.help}>Small treats. You pick one each time you complete a day.</Hint>
      <Pool listName="dailyList" placeholder="Add a daily reward" />

      <Heading>Weekly rewards</Heading>
      <Hint style={styles.help}>Bigger treats. You pick one for each perfect week (+1 ascension).</Hint>
      <Pool listName="weeklyList" placeholder="Add a weekly reward" />
    </View>
  );
}

// One earned reward in the inventory (or in the "used" history)
function RewardItem({ entry }) {
  const kind = REWARD_KINDS[entry.kind];
  return (
    <View style={[styles.reward, entry.used && styles.rewardUsed]}>
      <View style={styles.rewardText}>
        <View style={styles.rewardTop}>
          <View style={[styles.kind, { backgroundColor: kind.colour }]}>
            <Txt size={8} color={colors.bg} style={{ lineHeight: 10 }}>{kind.label}</Txt>
          </View>
          <Txt size={8} color={colors.muted}>
            {entry.used ? `used ${formatDate(entry.used)}` : formatDate(entry.earned)}
          </Txt>
        </View>
        <Txt>{entry.name || 'Not chosen yet'}</Txt>
      </View>
      {/* Not chosen yet ("Choose later" was tapped): choose it now */}
      {!entry.used && !entry.name && (
        <PixelButton label="Choose" variant="primary" textSize={10} onPress={() => openRewardChooser(entry)} style={styles.use} />
      )}
      {/* "Use" (two taps): for when you actually enjoy the reward */}
      {!entry.used && entry.name && (
        <ConfirmButton
          label="Use"
          variant="primary"
          confirmVariant="yellow"
          textSize={10}
          onConfirm={() => markRewardUsed(entry)}
          style={styles.use}
        />
      )}
    </View>
  );
}

// The goal card: the current goal with Edit, or a "Set a goal" button
function GoalCard({ onOpenGoalForm }) {
  const goal = data.rewards.goal;
  if (!goal) {
    return (
      <View style={styles.goalCard}>
        <Placeholder size={10} style={styles.gap}>
          No goal yet. Set an exp target and a bigger reward to work towards.
        </Placeholder>
        <PixelButton label="Set a goal" variant="yellow" textSize={10} onPress={() => onOpenGoalForm(false)} style={styles.small} />
      </View>
    );
  }
  const exp = goalExp(goal);
  return (
    <View style={styles.goalCard}>
      <Txt style={styles.goalReward}>{goal.reward}</Txt>
      <ProgressBar fraction={exp / goal.target} color={colors.accent} height={16} />
      <Txt size={8} color={colors.muted} style={styles.goalDetails}>
        {Math.min(exp, goal.target)} / {goal.target} exp · since {formatDate(goal.start)}
      </Txt>
      <PixelButton label="Edit" variant="plain" textSize={10} onPress={() => onOpenGoalForm(true)} style={styles.goalEdit} />
    </View>
  );
}

// One of the two lists to choose from (daily or weekly).
// Choosing a reward doesn't remove it: it can be chosen again another day.
function Pool({ listName, placeholder }) {
  const pool = data.rewards[listName];
  return (
    <View style={styles.pool}>
      {pool.length === 0 && <Placeholder size={10} style={styles.poolEmpty}>Nothing here yet</Placeholder>}
      {pool.map((reward) => (
        <View key={reward.id} style={styles.poolItem}>
          <Txt size={10} style={{ flex: 1 }}>{reward.name}</Txt>
          {/* ✕ deletes it from the list (rewards already earned are kept) */}
          <Pressable onPress={() => removePoolReward(listName, reward.id)} style={styles.remove} hitSlop={4}>
            <Txt size={12} color={colors.muted}>✕</Txt>
          </Pressable>
        </View>
      ))}
      <AddRow placeholder={placeholder} onAdd={(name) => addPoolReward(listName, name)} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
    marginBottom: 0,
  },
  gap: {
    marginBottom: 12,
  },
  help: {
    marginTop: -8,
    marginBottom: 12,
  },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.accent,
  },
  rewardUsed: {
    opacity: 0.6,
    borderColor: colors.muted,
  },
  rewardText: {
    flex: 1,
    gap: 4,
  },
  rewardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kind: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  use: {
    minWidth: 80,
    minHeight: 44,
  },
  goalCard: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.accent,
  },
  goalReward: {
    marginBottom: 8,
  },
  goalDetails: {
    marginTop: 8,
  },
  goalEdit: {
    alignSelf: 'flex-end',
    minWidth: 96,
    minHeight: 44,
    marginTop: 12,
  },
  small: {
    minHeight: 44,
  },
  pool: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.text,
  },
  poolEmpty: {
    marginBottom: 4,
  },
  poolItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
  },
  remove: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
