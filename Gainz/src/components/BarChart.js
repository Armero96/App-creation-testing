// Simple charts drawn with plain boxes (no chart library). One measure per chart.
// - BarChart: amounts (volume, time, sessions). Bars start at zero.
// - LineChart: values that change a little around a level (body weight), as dots
//   joined by a line; the scale fits the values instead of starting at zero.
// Tap a bar/dot to see its value; the latest one is selected at first.
// Data starts on the left; with few points, bars stay narrow instead of stretching.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Card } from './ui';

const CHART_HEIGHT = 120;
const GAP = 2; // space between bars
const MAX_BAR = 28; // widest a bar can be
const LABEL_WIDTH = 48;
const DOT = 10;

// The parts both charts share: title, selected value, plot area, date labels.
function ChartFrame({ title, data, formatValue, selected, onWidth, centers, width, children }) {
  const { colors } = useTheme();
  const current = data[selected];

  // Date labels: start from the latest and go left, skipping any label that
  // would touch the one next to it. They can never overlap.
  const labels = [];
  let nextLeftEdge = Infinity;
  for (let i = data.length - 1; i >= 0 && width > 0; i--) {
    const left = Math.min(Math.max(0, centers[i] - LABEL_WIDTH / 2), width - LABEL_WIDTH);
    if (left + LABEL_WIDTH + 8 <= nextLeftEdge) {
      labels.push({ i, left });
      nextLeftEdge = left;
    }
  }

  return (
    <Card style={styles.card}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.value, { color: colors.text }]}>
        {current ? formatValue(current.value) : '–'}
        <Text style={{ fontSize: 13, color: colors.textSecondary }}>{current ? `  ${current.label}` : ''}</Text>
      </Text>
      <View
        style={[styles.plot, { borderBottomColor: colors.border }]}
        onLayout={(e) => onWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 ? children : null}
      </View>
      <View style={styles.labels}>
        {labels.map(({ i, left }) => (
          <Text
            key={i}
            numberOfLines={1}
            style={[styles.label, { color: colors.textSecondary, left, width: LABEL_WIDTH }]}
          >
            {data[i].label}
          </Text>
        ))}
      </View>
    </Card>
  );
}

// Selected point: the latest one, reset when the number of points changes
function useSelected(data) {
  const [selected, setSelected] = useState(data.length - 1);
  useEffect(() => setSelected(data.length - 1), [data.length]);
  return [selected, setSelected];
}

export default function BarChart({ title, data, formatValue }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0); // measured once the chart is on screen
  const [selected, setSelected] = useSelected(data);

  const max = Math.max(...data.map((d) => d.value), 0);
  const fit = data.length ? (width - GAP * (data.length - 1)) / data.length : 0;
  const barWidth = Math.max(1, Math.min(MAX_BAR, fit));
  const centers = data.map((_, i) => i * (barWidth + GAP) + barWidth / 2);
  const radius = Math.min(4, barWidth / 2);

  return (
    <ChartFrame {...{ title, data, formatValue, selected, centers, width }} onWidth={setWidth}>
      {data.map((d, i) => (
        <Pressable
          key={i}
          onPress={() => setSelected(i)}
          hitSlop={{ left: GAP, right: GAP }}
          style={{ width: barWidth, height: CHART_HEIGHT, justifyContent: 'flex-end', marginRight: GAP }}
        >
          <View
            style={{
              height: max > 0 ? (d.value / max) * CHART_HEIGHT : 0,
              backgroundColor: i === selected ? colors.azure : colors.skyBlue,
              borderTopLeftRadius: radius,
              borderTopRightRadius: radius,
            }}
          />
        </Pressable>
      ))}
    </ChartFrame>
  );
}

export function LineChart({ title, data, formatValue }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useSelected(data);

  // Vertical scale: from just below the lowest value to just above the highest
  const values = data.map((d) => d.value);
  const low = Math.min(...values) - 1;
  const high = Math.max(...values) + 1;
  const y = (v) => CHART_HEIGHT - DOT / 2 - ((v - low) / (high - low)) * (CHART_HEIGHT - DOT);

  // Horizontal: evenly spaced from the left, at most 40 points apart
  const step = data.length > 1 ? Math.min(40, (width - DOT) / (data.length - 1)) : 0;
  const centers = data.map((_, i) => DOT / 2 + i * step);

  // Line segments between neighbouring dots: thin boxes, rotated to the right angle
  const segments = data.slice(1).map((d, i) => {
    const x1 = centers[i];
    const y1 = y(data[i].value);
    const x2 = centers[i + 1];
    const y2 = y(d.value);
    const length = Math.hypot(x2 - x1, y2 - y1);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    return (
      <View
        key={`s${i}`}
        style={{
          position: 'absolute',
          left: (x1 + x2) / 2 - length / 2,
          top: (y1 + y2) / 2 - 1,
          width: length,
          height: 2,
          backgroundColor: colors.skyBlue,
          transform: [{ rotate: `${angle}rad` }],
        }}
      />
    );
  });

  return (
    <ChartFrame {...{ title, data, formatValue, selected, centers, width }} onWidth={setWidth}>
      {segments}
      {data.map((d, i) => (
        <Pressable
          key={i}
          onPress={() => setSelected(i)}
          hitSlop={12}
          style={{
            position: 'absolute',
            left: centers[i] - DOT / 2,
            top: y(d.value) - DOT / 2,
            width: DOT,
            height: DOT,
            borderRadius: DOT / 2,
            backgroundColor: i === selected ? colors.azure : colors.skyBlue,
          }}
        />
      ))}
    </ChartFrame>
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
