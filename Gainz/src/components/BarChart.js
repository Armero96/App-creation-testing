// A simple bar chart drawn with plain boxes (no chart library).
// One measure per chart. Tap a bar to see its value; the last bar is selected
// at first. Only a few date labels are shown underneath, so they never overlap.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Card } from './ui';

const CHART_HEIGHT = 120;
const GAP = 2; // space between bars

export default function BarChart({ title, data, formatValue }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0); // measured once the chart is on screen
  const [selected, setSelected] = useState(data.length - 1);

  // When the number of bars changes (e.g. another range is chosen), select the last bar again
  useEffect(() => setSelected(data.length - 1), [data.length]);

  const max = Math.max(...data.map((d) => d.value), 0);
  const barWidth = data.length ? Math.max(1, (width - GAP * (data.length - 1)) / data.length) : 0;
  const current = data[selected];

  // Show at most 4 labels: evenly spread, always including the first and last
  const labelEvery = Math.max(1, Math.ceil(data.length / 4));
  const showLabel = (i) => i === data.length - 1 || (i % labelEvery === 0 && data.length - 1 - i >= labelEvery / 2);

  return (
    <Card style={styles.card}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

      {/* Value of the selected bar */}
      <Text style={[styles.value, { color: colors.text }]}>
        {current ? formatValue(current.value) : '–'}
        <Text style={{ fontSize: 13, color: colors.textSecondary }}>{current ? `  ${current.label}` : ''}</Text>
      </Text>

      {/* The bars, sitting on a baseline */}
      <View
        style={[styles.plot, { borderBottomColor: colors.border }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 &&
          data.map((d, i) => {
            const height = max > 0 ? (d.value / max) * CHART_HEIGHT : 0;
            const radius = Math.min(4, barWidth / 2);
            return (
              <Pressable
                key={i}
                onPress={() => setSelected(i)}
                hitSlop={{ left: GAP, right: GAP }} // the whole column is tappable, not just the bar
                style={{ width: barWidth, height: CHART_HEIGHT, justifyContent: 'flex-end', marginRight: i < data.length - 1 ? GAP : 0 }}
              >
                <View
                  style={{
                    height,
                    backgroundColor: i === selected ? colors.azure : colors.skyBlue,
                    borderTopLeftRadius: radius,
                    borderTopRightRadius: radius,
                  }}
                />
              </Pressable>
            );
          })}
      </View>

      {/* Date labels under some of the bars */}
      <View style={styles.labels}>
        {width > 0 &&
          data.map((d, i) =>
            showLabel(i) ? (
              <Text
                key={i}
                numberOfLines={1}
                style={[
                  styles.label,
                  { color: colors.textSecondary, left: Math.min(i * (barWidth + GAP), width - 48), width: 48 },
                ]}
              >
                {d.label}
              </Text>
            ) : null
          )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6 },
  title: { fontSize: 15, fontWeight: '600' },
  value: { fontSize: 22, fontWeight: '700', marginBottom: 6 },
  plot: { flexDirection: 'row', alignItems: 'flex-end', height: CHART_HEIGHT, borderBottomWidth: 1 },
  labels: { height: 18, marginTop: 4 },
  label: { position: 'absolute', fontSize: 11 },
});
