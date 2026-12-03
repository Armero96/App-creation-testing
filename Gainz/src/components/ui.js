// Small building blocks reused on every screen: buttons, cards, chips, input fields.
// Keeping them here means the whole app looks the same, and a style change
// only needs to be made once.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme';

// ---------- Button ----------
// variant: 'primary' (azure, for the main action), 'secondary' (outlined),
//          'danger' (red outline, for delete), 'ghost' (just text)
export function Button({ title, onPress, variant = 'primary', icon, disabled, small, style }) {
  const { colors } = useTheme();
  const look = {
    primary: { bg: colors.azure, fg: colors.onAzure, border: colors.azure },
    secondary: { bg: 'transparent', fg: colors.azure, border: colors.skyBlue },
    danger: { bg: 'transparent', fg: colors.danger, border: colors.danger },
    ghost: { bg: 'transparent', fg: colors.textSecondary, border: 'transparent' },
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: look.bg, borderColor: look.border },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.7 },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={small ? 16 : 18} color={look.fg} />}
      {title ? (
        <Text style={[styles.buttonText, small && styles.buttonTextSmall, { color: look.fg }]}>
          {title}
        </Text>
      ) : null}
    </Pressable>
  );
}

// ---------- IconButton: just an icon you can tap ----------
export function IconButton({ icon, onPress, color, size = 22, disabled, style }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, (pressed || disabled) && { opacity: 0.4 }, style]}
    >
      <Ionicons name={icon} size={size} color={color || colors.textSecondary} />
    </Pressable>
  );
}

// ---------- Card: a rounded box ----------
export function Card({ children, style, highlighted }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: highlighted ? colors.azure : colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// ---------- Chip: a small pill you can select (filters, choices) ----------
export function Chip({ label, selected, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: colors.azure, borderColor: colors.azure }
          : { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Text style={{ color: selected ? colors.onAzure : colors.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

// ---------- Tag: a small coloured label (not tappable) ----------
export function Tag({ label, tone = 'azure' }) {
  const { colors } = useTheme();
  const color = tone === 'grey' ? colors.textSecondary : colors.azure;
  const border = tone === 'grey' ? colors.border : colors.skyBlue;
  return <Text style={[styles.tag, { color, borderColor: border }]}>{label}</Text>;
}

// ---------- Section title (small grey capitals above a group) ----------
export function SectionTitle({ children, style }) {
  const { colors } = useTheme();
  return <Text style={[styles.sectionTitle, { color: colors.textSecondary }, style]}>{children}</Text>;
}

// ---------- Text field with a label ----------
export function Field({ label, value, onChangeText, placeholder, multiline, autoFocus }) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      {label ? <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        multiline={multiline}
        autoFocus={autoFocus}
        style={[
          styles.input,
          multiline && { minHeight: 70, textAlignVertical: 'top' },
          { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      />
    </View>
  );
}

// ---------- Number field ----------
// Turns what's typed into a number (or null when empty). Accepts "," as decimal
// separator too, since many phone keyboards in Europe use it.
export function parseNumber(text) {
  const s = String(text).replace(',', '.').trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function NumField({ value, onChange, placeholder, width = 64, integer, highlighted }) {
  const { colors } = useTheme();
  // The field keeps its own text, so half-typed numbers like "12." aren't lost.
  const [text, setText] = useState(value == null ? '' : String(value));

  // If the value is changed from outside (e.g. pre-filled), show the new value.
  useEffect(() => {
    if (parseNumber(text) !== value) setText(value == null ? '' : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function handleChange(t) {
    setText(t);
    onChange(parseNumber(t));
  }

  return (
    <TextInput
      value={text}
      onChangeText={handleChange}
      placeholder={placeholder}
      placeholderTextColor={colors.textSecondary}
      keyboardType={integer ? 'number-pad' : 'decimal-pad'}
      selectTextOnFocus
      style={[
        styles.numInput,
        {
          width,
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: highlighted ? colors.azure : colors.border,
        },
      ]}
    />
  );
}

// ---------- Duration field: minutes + seconds, stored as seconds ----------
export function DurationField({ value, onChange, highlighted }) {
  const { colors } = useTheme();
  const min = value == null ? null : Math.floor(value / 60);
  const sec = value == null ? null : Math.round(value % 60);

  function combine(m, s) {
    if (m == null && s == null) return null;
    return (m || 0) * 60 + (s || 0);
  }

  const unit = { color: colors.textSecondary, fontSize: 13, marginHorizontal: 4 };
  return (
    <View style={styles.row}>
      <NumField value={min} onChange={(m) => onChange(combine(m, sec))} placeholder="0" width={44} integer highlighted={highlighted} />
      <Text style={unit}>min</Text>
      <NumField value={sec} onChange={(s) => onChange(combine(min, s))} placeholder="0" width={40} integer highlighted={highlighted} />
      <Text style={unit}>s</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  buttonSmall: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  buttonTextSmall: { fontSize: 14 },
  iconButton: { padding: 4 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14 },
  chip: { borderWidth: 1, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12 },
  tag: {
    fontSize: 12,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8 },
  field: { gap: 6 },
  label: { fontSize: 13 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  numInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, fontSize: 15, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
});
