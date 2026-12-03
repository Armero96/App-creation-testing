// Plan tab: a week view (swipe left/right to change week), and the training
// days of the selected date, with buttons to add a new one.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Chip, IconButton, SectionTitle, Tag } from '../../src/components/ui';
import { createDay, getDaysBetween, STATUS_LABELS } from '../../src/db/days';
import { applyTemplate, listTemplates } from '../../src/db/templates';
import { useTheme } from '../../src/theme';
import {
  addDays,
  formatDay,
  formatWeekRange,
  fromKey,
  startOfWeek,
  todayKey,
  toKey,
  weekdayName,
} from '../../src/utils/dates';

export default function PlanScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date())); // Monday
  const [selected, setSelected] = useState(todayKey()); // selected date
  const [days, setDays] = useState([]); // training days of this week
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState([]);

  // Load this week's training days whenever the screen is shown or the week changes
  useFocusEffect(
    useCallback(() => {
      getDaysBetween(db, toKey(weekStart), toKey(addDays(weekStart, 6))).then(setDays);
    }, [db, weekStart])
  );

  // Move one week forwards (+1) or backwards (-1), keeping the same weekday selected
  function changeWeek(direction) {
    setWeekStart((w) => addDays(w, 7 * direction));
    setSelected((k) => toKey(addDays(fromKey(k), 7 * direction)));
  }

  function goToToday() {
    setWeekStart(startOfWeek(new Date()));
    setSelected(todayKey());
  }

  // Swipe detection: a mostly-horizontal drag of more than 40 points changes week
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -40) changeWeek(1);
        else if (g.dx > 40) changeWeek(-1);
      },
    })
  ).current;

  async function newDay() {
    const id = await createDay(db, selected);
    router.push(`/day/${id}`);
  }

  async function toggleTemplates() {
    if (!showTemplates) setTemplates(await listTemplates(db));
    setShowTemplates(!showTemplates);
  }

  async function fromTemplate(templateId) {
    const id = await applyTemplate(db, templateId, selected);
    setShowTemplates(false);
    router.push(`/day/${id}`);
  }

  const today = todayKey();
  const daysOnSelected = days.filter((d) => d.date === selected);
  const weekDates = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(weekStart, i));

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]} {...swipe.panHandlers}>
      {/* Week header: arrows and date range */}
      <View style={styles.weekHeader}>
        <IconButton icon="chevron-back" onPress={() => changeWeek(-1)} />
        <Text style={[styles.weekTitle, { color: colors.text }]}>{formatWeekRange(weekStart)}</Text>
        <IconButton icon="chevron-forward" onPress={() => changeWeek(1)} />
      </View>

      {/* The 7 days of the week */}
      <View style={styles.week}>
        {weekDates.map((date) => {
          const key = toKey(date);
          const isSelected = key === selected;
          const isToday = key === today;
          const dayList = days.filter((d) => d.date === key);
          const allDone = dayList.length > 0 && dayList.every((d) => d.status === 'done');
          return (
            <Pressable
              key={key}
              onPress={() => setSelected(key)}
              style={[
                styles.dayCell,
                { backgroundColor: isSelected ? colors.azure : colors.surface },
                { borderColor: isToday ? colors.skyBlue : isSelected ? colors.azure : colors.border },
                isToday && { borderWidth: 2 },
              ]}
            >
              <Text style={{ fontSize: 12, color: isSelected ? colors.onAzure : colors.textSecondary }}>
                {weekdayName(date)}
              </Text>
              <Text style={[styles.dayNumber, { color: isSelected ? colors.onAzure : colors.text }]}>
                {date.getDate()}
              </Text>
              {/* Dot: there's training this day (sky blue when all done) */}
              <View
                style={[
                  styles.dot,
                  dayList.length > 0 && {
                    backgroundColor: isSelected ? colors.onAzure : allDone ? colors.skyBlue : colors.azure,
                  },
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      {selected !== today ? (
        <Button title="Today" variant="ghost" small onPress={goToToday} style={{ alignSelf: 'center' }} />
      ) : null}

      {/* Training days of the selected date */}
      <ScrollView contentContainerStyle={styles.list}>
        <SectionTitle>{formatDay(selected)}</SectionTitle>
        {daysOnSelected.length === 0 ? (
          <Text style={{ color: colors.textSecondary, marginBottom: 8 }}>No training planned.</Text>
        ) : null}
        {daysOnSelected.map((d) => (
          <Pressable key={d.id} onPress={() => router.push(`/day/${d.id}`)}>
            <Card style={styles.dayCard} highlighted={d.status === 'in_progress'}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.dayName, { color: colors.text }]}>{d.name || 'Training'}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  {d.exercise_count} exercise{d.exercise_count === 1 ? '' : 's'}
                </Text>
              </View>
              <Tag label={STATUS_LABELS[d.status]} tone={d.status === 'planned' ? 'grey' : 'azure'} />
            </Card>
          </Pressable>
        ))}

        <Button title="New training day" icon="add" onPress={newDay} />
        <Button
          title={showTemplates ? 'Hide templates' : 'From template'}
          icon="bookmark-outline"
          variant="secondary"
          onPress={toggleTemplates}
        />

        {/* List of templates, shown after tapping "From template" */}
        {showTemplates ? (
          templates.length === 0 ? (
            <Text style={{ color: colors.textSecondary }}>No templates yet. Make one in the Templates tab.</Text>
          ) : (
            <View style={styles.templateChips}>
              {templates.map((t) => (
                <Chip key={t.id} label={t.name} onPress={() => fromTemplate(t.id)} />
              ))}
            </View>
          )
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  weekHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  weekTitle: { fontSize: 16, fontWeight: '600' },
  week: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingVertical: 12 },
  dayCell: { flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingVertical: 8, gap: 2 },
  dayNumber: { fontSize: 17, fontWeight: '600' },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  list: { padding: 16, gap: 10, paddingBottom: 48 },
  dayCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayName: { fontSize: 16, fontWeight: '600' },
  templateChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
