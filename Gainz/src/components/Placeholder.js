// A reusable "component": a building block we can use on several screens.
// This one fills the screen with a title and a short note, until the real screen is built.
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

export default function Placeholder({ title, note }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.note, { color: colors.textSecondary }]}>{note}</Text>
    </View>
  );
}

// Layout and sizes (colours come from the theme above)
const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 8 },
  note: { fontSize: 15, textAlign: 'center' },
});
