// Live training: one exercise per page (swipe or use the arrows), sets with
// planned values on the left and actual values on the right, a tick per set,
// and a rest timer that starts when a set is ticked.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SetInputs } from '../../src/components/EntryCard';
import { Button, Card, IconButton, NumField, Tag } from '../../src/components/ui';
import { KINDS } from '../../src/data/exercises';
import { finishDay, getDay, startDay } from '../../src/db/days';
import { doneChanges } from '../../src/db/plans';
import { DEFAULT_SETTINGS, getSettings, setBodyWeight } from '../../src/db/settings';
import { usePlan } from '../../src/hooks/usePlan';
import { useRestTimer } from '../../src/hooks/useRestTimer';
import { setupNotifications } from '../../src/notifications';
import { useTheme } from '../../src/theme';
import { describeSet, formatDuration } from '../../src/utils/format';

// For display: empty actual values show the planned ones (so one tap ticks a set done as planned)
function withPlannedDefaults(set) {
  return {
    ...set,
    actual_reps: set.actual_reps ?? set.planned_reps,
    actual_weight: set.actual_weight ?? set.planned_weight,
    actual_duration: set.actual_duration ?? set.planned_duration,
    actual_distance: set.actual_distance ?? set.planned_distance,
  };
}

export default function LiveScreen() {
  useKeepAwake(); // keep the screen on while this screen is open

  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams();
  const dayId = Number(id);

  const [day, setDay] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [page, setPage] = useState(0); // which exercise is shown
  const [, setTick] = useState(0); // forces a redraw every second for the elapsed time
  const listRef = useRef(null);
  const plan = usePlan('day', dayId);
  const timer = useRestTimer();

  // When the screen opens: mark the day as started (if it wasn't), load settings,
  // and ask for notification permission (only asked the first time).
  useEffect(() => {
    async function open() {
      let d = await getDay(db, dayId);
      if (d.status === 'planned') {
        await startDay(db, dayId);
        d = await getDay(db, dayId);
      }
      setDay(d);
      setSettings(await getSettings(db));
      setupNotifications();
    }
    open();
  }, [db, dayId]);

  // Redraw every second, so the elapsed training time stays current
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  function goTo(index) {
    if (index < 0 || index >= plan.entries.length) return;
    listRef.current?.scrollToIndex({ index, animated: true });
    setPage(index);
  }

  function toggleSet(entry, set) {
    const done = !set.done;
    plan.patchSet(set.id, doneChanges(set, done, settings.body_weight));
    if (done) timer.start(entry.rest_seconds || settings.rest_seconds || 90);
  }

  // New body weight: used for the sets ticked from now on, and saved to the history
  function changeBodyWeight(kg) {
    setSettings((s) => ({ ...s, body_weight: kg }));
    setBodyWeight(db, kg);
  }

  function confirmFinish() {
    Alert.alert('Finish training?', 'The day will be marked as done and the training time saved.', [
      { text: 'Not yet', style: 'cancel' },
      {
        text: 'Finish',
        onPress: async () => {
          timer.skip();
          await finishDay(db, dayId);
          router.back();
        },
      },
    ]);
  }

  if (!day) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  const elapsed = day.started_at ? (Date.now() - day.started_at) / 1000 : 0;

  // One page = one exercise
  function renderPage({ item: entry, index }) {
    const nextSetIndex = entry.sets.findIndex((s) => !s.done); // the set to do now
    return (
      <ScrollView style={{ width }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={[styles.counter, { color: colors.textSecondary }]}>
          Exercise {index + 1} of {plan.entries.length}
        </Text>
        <Text style={[styles.exerciseName, { color: colors.text }]}>{entry.name}</Text>
        <Tag label={KINDS[entry.kind]} />

        <View style={styles.sets}>
          {entry.sets.map((set, i) => (
            <Card key={set.id} style={styles.setCard} highlighted={i === nextSetIndex}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  Set {i + 1} · plan {describeSet(entry.kind, set, 'planned')}
                </Text>
                <SetInputs
                  kind={entry.kind}
                  set={withPlannedDefaults(set)}
                  which="actual"
                  onChange={(c) => plan.patchSet(set.id, c)}
                  highlighted={!!set.done}
                />
              </View>
              <IconButton
                icon={set.done ? 'checkmark-circle' : 'ellipse-outline'}
                color={set.done ? colors.azure : colors.textSecondary}
                size={40}
                onPress={() => toggleSet(entry, set)}
              />
            </Card>
          ))}
        </View>

        <Button title="Add set" icon="add" variant="secondary" small onPress={() => plan.addSet(entry.id)} />
      </ScrollView>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: day.name || 'Training' }} />

      {/* Top bar: elapsed time, and body weight (can be updated here; saved to the history) */}
      <View style={styles.topBar}>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Training time {formatDuration(elapsed)}</Text>
        <View style={styles.bodyWeight}>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Body weight</Text>
          <NumField value={settings.body_weight} onChange={changeBodyWeight} placeholder="kg" width={60} />
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>kg</Text>
        </View>
      </View>

      {plan.entries.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          This day has no exercises yet. Go back and add some first.
        </Text>
      ) : (
        // Horizontal list with "paging": each swipe moves exactly one exercise
        <FlatList
          ref={listRef}
          data={plan.entries}
          keyExtractor={(e) => String(e.id)}
          renderItem={renderPage}
          extraData={settings} // redraw the pages when settings finish loading
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        />
      )}

      {/* Bottom bar: the rest timer while resting, otherwise navigation + finish */}
      <View style={[styles.bottom, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {timer.running ? (
          <View style={styles.timerRow}>
            <View>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Rest</Text>
              <Text style={[styles.timer, { color: colors.azure }]}>{formatDuration(timer.remaining)}</Text>
            </View>
            <View style={styles.timerButtons}>
              <Button title="+15 s" variant="secondary" small onPress={() => timer.addTime(15)} />
              <Button title="Skip" variant="secondary" small onPress={timer.skip} />
            </View>
          </View>
        ) : (
          <View style={styles.navRow}>
            <IconButton icon="chevron-back" size={30} onPress={() => goTo(page - 1)} disabled={page === 0} />
            <Button title="Finish training" icon="flag-outline" onPress={confirmFinish} />
            <IconButton
              icon="chevron-forward"
              size={30}
              onPress={() => goTo(page + 1)}
              disabled={page >= plan.entries.length - 1}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  bodyWeight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empty: { padding: 24, textAlign: 'center' },
  page: { padding: 16, gap: 8, paddingBottom: 32 },
  counter: { fontSize: 13 },
  exerciseName: { fontSize: 26, fontWeight: '700' },
  sets: { gap: 10, marginTop: 12, marginBottom: 8 },
  setCard: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bottom: { borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 12 },
  timerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timer: { fontSize: 40, fontWeight: '700', fontVariant: ['tabular-nums'] },
  timerButtons: { flexDirection: 'row', gap: 8 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
