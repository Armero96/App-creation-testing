// Stats tab: an overview per week (volume, training time, sessions) and the
// evolution of a single exercise over time.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import BarChart, { LineChart } from '../../src/components/BarChart';
import { Card, Chip, SectionTitle } from '../../src/components/ui';
import {
  bodyWeightHistory,
  exerciseHistory,
  exercisesWithHistory,
  weeklyStats,
  weeksOfHistory,
} from '../../src/db/stats';
import { useTabSwipe } from '../../src/hooks/useTabSwipe';
import { useTheme } from '../../src/theme';
import { formatShort, fromKey } from '../../src/utils/dates';
import { formatBig, formatDuration, formatMinutes, formatNumber } from '../../src/utils/format';

const RANGES = [4, 12, 52]; // weeks

// A headline number with a small label (e.g. "12 400 kg · Volume")
function StatTile({ label, value }) {
  const { colors } = useTheme();
  return (
    <Card style={styles.tile}>
      <Text style={[styles.tileValue, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{label}</Text>
    </Card>
  );
}

export default function StatsScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [view, setView] = useState('overview'); // 'overview' or 'exercise'
  const [weeks, setWeeks] = useState(12);
  const [weekly, setWeekly] = useState([]);
  const [historyWeeks, setHistoryWeeks] = useState(0); // weeks since the first finished session
  const [bodyWeights, setBodyWeights] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [exerciseId, setExerciseId] = useState(null);
  const [history, setHistory] = useState([]);
  const swipe = useTabSwipe(3); // swipe left/right to change tab

  // Reload whenever the tab is shown or a choice changes
  useFocusEffect(
    useCallback(() => {
      weeklyStats(db, weeks).then(setWeekly);
      weeksOfHistory(db).then(setHistoryWeeks);
      bodyWeightHistory(db).then(setBodyWeights);
      exercisesWithHistory(db).then((list) => {
        setExercises(list);
        // Pick the first exercise if none is chosen yet
        setExerciseId((current) => current ?? list[0]?.id ?? null);
      });
    }, [db, weeks])
  );

  useFocusEffect(
    useCallback(() => {
      if (exerciseId) exerciseHistory(db, exerciseId).then(setHistory);
    }, [db, exerciseId])
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} {...swipe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.chips}>
          <Chip label="Overview" selected={view === 'overview'} onPress={() => setView('overview')} />
          <Chip label="Per exercise" selected={view === 'exercise'} onPress={() => setView('exercise')} />
        </View>

        {view === 'overview' ? (
          <Overview
            weekly={weekly}
            weeks={weeks}
            setWeeks={setWeeks}
            historyWeeks={historyWeeks}
            bodyWeights={bodyWeights}
          />
        ) : (
          <PerExercise
            exercises={exercises}
            exerciseId={exerciseId}
            setExerciseId={setExerciseId}
            history={history}
          />
        )}
      </ScrollView>
    </View>
  );
}

// Body weight over time (shown in the overview if anything was recorded)
function BodyWeightChart({ bodyWeights }) {
  if (bodyWeights.length === 0) return null;
  return (
    <>
      <SectionTitle style={{ marginTop: 8 }}>Body weight (tap a dot)</SectionTitle>
      <LineChart
        title="Body weight"
        data={bodyWeights.map((b) => ({ label: formatShort(fromKey(b.date)), value: b.kg }))}
        formatValue={(v) => `${formatNumber(v)} kg`}
      />
    </>
  );
}

function Overview({ weekly, weeks, setWeeks, historyWeeks, bodyWeights }) {
  const { colors } = useTheme();

  // Nothing finished yet: explain, and still show body weight if there is any
  if (weekly.length === 0) {
    return (
      <>
        <Text style={{ color: colors.textSecondary }}>
          No finished training yet. Finish a training day and your stats will show up here.
        </Text>
        <BodyWeightChart bodyWeights={bodyWeights} />
      </>
    );
  }

  const totals = weekly.reduce(
    (t, w) => ({ volume: t.volume + w.volume, minutes: t.minutes + w.minutes, sessions: t.sessions + w.sessions }),
    { volume: 0, minutes: 0, sessions: 0 }
  );
  const label = (w) => formatShort(w.start);

  return (
    <>
      {/* Range buttons only make sense once there's more history than the shortest range */}
      {historyWeeks > RANGES[0] ? (
        <View style={styles.chips}>
          {RANGES.filter((r, i) => i === 0 || historyWeeks > RANGES[i - 1]).map((r) => (
            <Chip key={r} label={`${r} weeks`} selected={weeks === r} onPress={() => setWeeks(r)} />
          ))}
        </View>
      ) : null}

      <View style={styles.tiles}>
        <StatTile label="Volume" value={`${formatBig(totals.volume)} kg`} />
        <StatTile label="Training time" value={formatMinutes(totals.minutes)} />
        <StatTile label="Sessions" value={String(totals.sessions)} />
      </View>

      <SectionTitle style={{ marginTop: 8 }}>Per week (tap a bar)</SectionTitle>
      <BarChart
        title="Volume"
        data={weekly.map((w) => ({ label: label(w), value: w.volume }))}
        formatValue={(v) => `${formatBig(v)} kg`}
      />
      <BarChart
        title="Training time"
        data={weekly.map((w) => ({ label: label(w), value: w.minutes }))}
        formatValue={formatMinutes}
      />
      <BarChart
        title="Sessions"
        data={weekly.map((w) => ({ label: label(w), value: w.sessions }))}
        formatValue={(v) => `${v} session${v === 1 ? '' : 's'}`}
      />
      <BodyWeightChart bodyWeights={bodyWeights} />
    </>
  );
}

function PerExercise({ exercises, exerciseId, setExerciseId, history }) {
  const { colors } = useTheme();

  if (exercises.length === 0) {
    return (
      <Text style={{ color: colors.textSecondary }}>
        No data yet. Tick some sets in live training or in a training day, and they’ll show up here.
      </Text>
    );
  }

  const exercise = exercises.find((e) => e.id === exerciseId) ?? exercises[0];
  const label = (h) => formatShort(fromKey(h.date));
  const series = (key) => history.map((h) => ({ label: label(h), value: h[key] || 0 }));
  const isLifting = exercise.kind === 'weights' || exercise.kind === 'bodyweight';

  return (
    <>
      {/* Only exercises with recorded sets are listed */}
      <View style={styles.wrapChips}>
        {exercises.map((e) => (
          <Chip key={e.id} label={e.name} selected={e.id === exercise.id} onPress={() => setExerciseId(e.id)} />
        ))}
      </View>

      <View style={styles.tiles}>
        <StatTile label="Sessions" value={String(history.length)} />
        {isLifting ? (
          <StatTile label="Heaviest set" value={`${formatNumber(Math.max(0, ...history.map((h) => h.max_weight || 0)))} kg`} />
        ) : (
          <StatTile label="Total time" value={formatDuration(history.reduce((t, h) => t + (h.duration || 0), 0))} />
        )}
      </View>

      <SectionTitle style={{ marginTop: 8 }}>Per session (tap a bar)</SectionTitle>
      {isLifting ? (
        <>
          <BarChart key={`v${exercise.id}`} title="Volume" data={series('volume')} formatValue={(v) => `${formatBig(v)} kg`} />
          <BarChart key={`w${exercise.id}`} title="Heaviest set" data={series('max_weight')} formatValue={(v) => `${formatNumber(v)} kg`} />
          <BarChart key={`r${exercise.id}`} title="Total reps" data={series('reps')} formatValue={(v) => `${formatNumber(v)} reps`} />
        </>
      ) : (
        <>
          <BarChart key={`d${exercise.id}`} title="Time" data={series('duration')} formatValue={formatDuration} />
          {exercise.kind === 'cardio' ? (
            <BarChart key={`k${exercise.id}`} title="Distance" data={series('distance')} formatValue={(v) => `${formatNumber(v)} km`} />
          ) : null}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  chips: { flexDirection: 'row', gap: 8 },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, gap: 2, paddingVertical: 12, paddingHorizontal: 10 },
  tileValue: { fontSize: 18, fontWeight: '700' },
});
