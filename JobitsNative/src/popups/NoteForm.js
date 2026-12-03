// The "New note" / "Edit note" form.
// note = null: a new note (its kind can be chosen); otherwise editing one
// (title, icon and text; the kind can't be changed, and it can be deleted).
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PixelIcon } from '../components/Pixel';
import {
  ChoiceRow, ConfirmButton, ErrorText, Field, FormButtons, Heading, Label, PixelButton, Popup,
} from '../components/ui';
import { NOTE_ICONS } from '../pixel/icons';
import { addNote, deleteNote, updateNote } from '../store';
import { BORDER, colors } from '../theme';

const NOTE_KINDS = [
  { value: 'text', label: 'Free text' },
  { value: 'checklist', label: 'Checklist' },
];

export function NoteForm({ note, onClose }) {
  const editing = note !== null;
  const [title, setTitle] = useState(editing ? note.title : '');
  const [icon, setIcon] = useState(editing ? note.icon || null : null);
  const [kind, setKind] = useState(editing && note.kind === 'checklist' ? 'checklist' : 'text');
  const [text, setText] = useState(editing ? note.text || '' : '');
  const [error, setError] = useState('');

  function save() {
    const trimmed = title.trim();
    if (trimmed === '') {
      setError('Please enter a title.');
      return;
    }
    const fields = { title: trimmed, icon }; // icon null = no icon
    if (kind === 'text') fields.text = text;
    if (editing) updateNote(note.id, fields);
    else addNote(kind, fields);
    onClose();
  }

  return (
    <Popup visible onClose={onClose}>
      <Heading style={styles.title}>{editing ? 'Edit note' : 'New note'}</Heading>

      <Label>Title</Label>
      <Field value={title} onChangeText={setTitle} maxLength={40} autoFocus={!editing} />

      {/* Icon: tap one to choose it, tap it again to clear it */}
      <Label>Icon (optional)</Label>
      <View style={styles.icons}>
        {Object.entries(NOTE_ICONS).map(([name, rows]) => {
          const selected = icon === name;
          return (
            <Pressable
              key={name}
              accessibilityLabel={name}
              onPress={() => setIcon(selected ? null : name)}
              style={[styles.iconOption, selected && styles.iconSelected]}
            >
              <PixelIcon rows={rows} size={24} color={selected ? colors.bg : colors.accent} />
            </Pressable>
          );
        })}
      </View>

      {/* Kind of note: only chosen when creating it */}
      {!editing && (
        <>
          <Label>Kind</Label>
          <ChoiceRow options={NOTE_KINDS} value={kind} onChange={setKind} />
        </>
      )}

      {/* Free-text notes only: checklist items are added on the note's card */}
      {kind === 'text' && (
        <>
          <Label>Text</Label>
          <Field value={text} onChangeText={setText} multiline />
        </>
      )}

      <ErrorText>{error}</ErrorText>

      <FormButtons>
        <PixelButton label="Cancel" onPress={onClose} style={{ flex: 1 }} />
        {/* Greyed out until the note has a title */}
        <PixelButton label="Save" variant="primary" disabled={title.trim() === ''} onPress={save} style={{ flex: 1 }} />
      </FormButtons>

      {/* Only when editing an existing note (two taps) */}
      {editing && (
        <ConfirmButton
          label="Delete note"
          askLabel="Sure? Tap again"
          variant="pinkOutline"
          textSize={10}
          onConfirm={() => { deleteNote(note.id); onClose(); }}
          style={styles.delete}
        />
      )}
    </Popup>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 0,
    marginBottom: 0,
  },
  icons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconOption: {
    width: '22%',
    flexGrow: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.muted,
  },
  iconSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  delete: {
    marginTop: 12,
  },
});
