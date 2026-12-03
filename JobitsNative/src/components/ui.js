// Small building blocks reused everywhere: text, buttons, boxes, fields,
// popups. They carry the pixel look (square corners, thick borders, the
// pixel font), so the screens only say *what* to show.
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_ICONS, CHECK_ICON } from '../pixel/icons';
import { BORDER, categoryColors, colors, FONT } from '../theme';
import { PixelIcon } from './Pixel';

// ---------- Txt: text in the pixel font ----------
// size: font size (default 12). The line height follows it (1.6x), like the web version.
export function Txt({ style, size, color, children, ...rest }) {
  const flat = StyleSheet.flatten(style) || {};
  const fontSize = size ?? flat.fontSize ?? 12;
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[
        styles.text,
        style,
        {
          fontSize,
          lineHeight: flat.lineHeight ?? Math.round(fontSize * 1.6),
          color: color ?? flat.color ?? colors.text,
        },
      ]}
    >
      {children}
    </Text>
  );
}

// Section title (like h1/h2 in the web version)
export function Heading({ children, style }) {
  return <Txt size={16} color={colors.accent} style={[styles.heading, style]}>{children}</Txt>;
}

// Grey text for empty lists and explanations
export function Placeholder({ children, style, size = 12 }) {
  return <Txt size={size} color={colors.muted} style={style}>{children}</Txt>;
}

// ---------- Buttons ----------
// Each look: background, text colour, border colour
const BUTTON_LOOKS = {
  primary: { bg: colors.green, fg: colors.bg, border: colors.text },      // Save, Use
  secondary: { bg: colors.panel, fg: colors.text, border: colors.text },  // Cancel, Close
  danger: { bg: colors.pink, fg: colors.bg, border: colors.text },        // +, Replace
  plain: { bg: colors.bg, fg: colors.text, border: colors.text },         // Edit, Delete
  yellow: { bg: colors.accent, fg: colors.bg, border: colors.text },      // reward choices
  accentOutline: { bg: colors.bg, fg: colors.accent, border: colors.accent }, // Export, Import
  pinkOutline: { bg: colors.bg, fg: colors.pink, border: colors.pink },   // Reset, Delete note
  muted: { bg: colors.bg, fg: colors.muted, border: colors.muted },       // unselected filters
};

export function PixelButton({
  label, onPress, variant = 'secondary', disabled, style, textSize = 12, children, look,
}) {
  const colours = look || BUTTON_LOOKS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colours.bg, borderColor: colours.border },
        pressed && { opacity: 0.7 },
        disabled && { opacity: 0.35 },
        style,
      ]}
    >
      {children}
      {label ? <Txt size={textSize} color={colours.fg} style={styles.buttonText}>{label}</Txt> : null}
    </Pressable>
  );
}

// Two-tap safety check, used by Delete, Reset everything, Replace and Use.
// The first tap changes the button to askLabel (in pink); a second tap within
// 3 seconds runs onConfirm. Otherwise the button goes back to normal.
const CONFIRM_TIME = 3000; // milliseconds

export function ConfirmButton({
  label, askLabel = 'Sure?', onConfirm, variant = 'plain', confirmVariant = 'danger', ...rest
}) {
  const [confirming, setConfirming] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []); // stop the timer if the button goes away

  function handlePress() {
    if (confirming) {
      clearTimeout(timer.current);
      setConfirming(false);
      onConfirm();
      return;
    }
    setConfirming(true);
    timer.current = setTimeout(() => setConfirming(false), CONFIRM_TIME);
  }

  return (
    <PixelButton
      {...rest}
      label={confirming ? askLabel : label}
      variant={confirming ? confirmVariant : variant}
      onPress={handlePress}
    />
  );
}

// ---------- Box: a panel with a thick border ----------
export function Box({ children, style, borderColor = colors.text }) {
  return <View style={[styles.box, { borderColor }, style]}>{children}</View>;
}

// ---------- Progress bar ----------
export function ProgressBar({ fraction, color = colors.green, height = 24, style }) {
  const percent = `${Math.max(0, Math.min(fraction, 1)) * 100}%`;
  return (
    <View style={[styles.progress, { height }, style]}>
      <View style={{ width: percent, height: '100%', backgroundColor: color }} />
    </View>
  );
}

// ---------- Category label, e.g. [arm STR] ----------
const CATEGORY_SHORT = { strength: 'STR', mind: 'MIND', constitution: 'CON' };
export const CATEGORY_NAMES = { strength: 'Strength', mind: 'Mind', constitution: 'Constitution' };

// big: the larger version used for the stats badges under the adventurer
export function CategoryChip({ category, suffix = '', big = false, style }) {
  if (!category || !CATEGORY_ICONS[category]) return null;
  return (
    <View
      style={[
        styles.chip,
        big && styles.chipBig,
        { backgroundColor: categoryColors[category] },
        style,
      ]}
    >
      <PixelIcon rows={CATEGORY_ICONS[category]} size={big ? 16 : 12} color={colors.bg} />
      <Txt size={big ? 10 : 8} color={colors.bg} style={{ lineHeight: big ? 12 : 10 }}>
        {CATEGORY_SHORT[category]}{suffix}
      </Txt>
    </View>
  );
}

// ---------- Checkbox with a label ----------
export function Checkbox({ checked, onPress, label, style }) {
  return (
    <Pressable onPress={onPress} style={[styles.checkRow, style]} hitSlop={6}>
      <View style={[styles.checkBox, checked && { borderColor: colors.green }]}>
        {checked && <PixelIcon rows={CHECK_ICON} size={16} color={colors.green} />}
      </View>
      <Txt size={10}>{label}</Txt>
    </Pressable>
  );
}

// ---------- Text field ----------
export function Field({ style, multiline, ...rest }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      cursorColor={colors.bg}
      selectionColor={colors.muted}
      {...rest}
      multiline={multiline}
      onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
      style={[
        styles.field,
        multiline && styles.fieldMultiline,
        focused && { borderColor: colors.accent },
        style,
      ]}
    />
  );
}

// ---------- A field with a + button, to add an item to a list ----------
// The + is greyed out while the field is empty. After adding, the field
// empties and keeps the keyboard open, so you can keep adding.
export function AddRow({ placeholder, onAdd, maxLength = 40, style }) {
  const [text, setText] = useState('');
  const empty = text.trim() === '';

  function add() {
    if (empty) return;
    onAdd(text.trim());
    setText('');
  }

  return (
    <View style={[styles.addRow, style]}>
      <Field
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        maxLength={maxLength}
        onSubmitEditing={add}
        submitBehavior="submit"
        returnKeyType="done"
        style={styles.addField}
      />
      <PixelButton label="+" variant="danger" textSize={16} disabled={empty} onPress={add} style={styles.addButton} />
    </View>
  );
}

// ---------- A row of choices, one selected (like the web version's "kind" buttons) ----------
// options: [{ value, label }]
export function ChoiceRow({ options, value, onChange, wrap = false, textSize = 10 }) {
  return (
    <View style={[styles.choiceRow, wrap && styles.choiceWrap]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PixelButton
            key={option.value}
            label={option.label}
            textSize={textSize}
            onPress={() => onChange(option.value)}
            look={selected
              ? { bg: colors.text, fg: colors.bg, border: colors.text }
              : { bg: colors.panel, fg: colors.text, border: colors.text }}
            style={[styles.choice, wrap ? styles.choiceWrapped : { flex: 1 }]}
          />
        );
      })}
    </View>
  );
}

// ---------- Form pieces ----------
export function Label({ children, style }) {
  return <Txt size={10} style={[styles.label, style]}>{children}</Txt>;
}

export function Hint({ children, style }) {
  return <Txt size={8} color={colors.muted} style={[styles.hint, style]}>{children}</Txt>;
}

export function ErrorText({ children }) {
  return <Txt size={10} color={colors.pink} style={styles.error}>{children}</Txt>;
}

// Two buttons side by side at the bottom of a form, e.g. Cancel / Save
export function FormButtons({ children }) {
  return <View style={styles.formButtons}>{children}</View>;
}

// ---------- Popup ----------
// A dark see-through layer over the whole screen, with a box in the middle.
// The phone's Back button closes it (onRequestClose).
export function Popup({ visible, onClose, children, borderColor = colors.accent }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.overlay, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}
      >
        <View style={[styles.dialog, { borderColor }]}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.dialogContent}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: FONT,
    includeFontPadding: false,
  },
  heading: {
    marginTop: 20,
    marginBottom: 12,
  },
  button: {
    minHeight: 52,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  buttonText: {
    textAlign: 'center',
  },
  box: {
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    padding: 12,
  },
  progress: {
    borderWidth: BORDER,
    borderColor: colors.text,
    backgroundColor: colors.panel,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 2,
    paddingLeft: 4,
    paddingRight: 6,
  },
  chipBig: {
    paddingVertical: 4,
    paddingLeft: 6,
    paddingRight: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  checkBox: {
    width: 32,
    height: 32,
    borderWidth: BORDER,
    borderColor: colors.text,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    fontFamily: FONT,
    fontSize: 14,
    color: colors.bg,
    backgroundColor: colors.text,
    borderWidth: BORDER,
    borderColor: colors.muted,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  fieldMultiline: {
    fontSize: 12,
    lineHeight: 19,
    minHeight: 160,
    textAlignVertical: 'top',
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  addField: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 8,
  },
  addButton: {
    width: 52,
    minHeight: 48,
    paddingHorizontal: 0,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 8,
  },
  choiceWrap: {
    flexWrap: 'wrap',
  },
  choice: {
    minHeight: 44,
    paddingHorizontal: 6,
  },
  choiceWrapped: {
    paddingHorizontal: 10,
  },
  label: {
    marginTop: 16,
    marginBottom: 6,
  },
  hint: {
    marginTop: 8,
    minHeight: 26,
  },
  error: {
    marginTop: 16,
    minHeight: 16,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: colors.overlay,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '100%',
    backgroundColor: colors.bg,
    borderWidth: BORDER,
  },
  dialogContent: {
    padding: 16,
  },
});
