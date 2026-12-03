// ===== Screen 0: Notes =====
// Quick notes, e.g. a grocery list. Free-text notes open their form when
// tapped; checklists are managed right on their card. The + button that adds
// a note lives in App.js.
import { Pressable, StyleSheet, View } from 'react-native';
import { PixelIcon } from '../components/Pixel';
import { AddRow, Heading, Placeholder, Txt } from '../components/ui';
import { data } from '../data';
import { CHECK_ICON, NOTE_ICONS } from '../pixel/icons';
import { addChecklistItem, removeChecklistItem, toggleChecklistItem } from '../store';
import { BORDER, colors } from '../theme';

export function NotesScreen({ onEditNote }) {
  return (
    <View>
      <Heading style={styles.title}>Notes</Heading>
      {data.notes.length === 0 && <Placeholder>No notes yet</Placeholder>}
      {data.notes.map((note) =>
        note.kind === 'checklist'
          ? <ChecklistCard key={note.id} note={note} onEdit={() => onEditNote(note)} />
          : <TextNoteCard key={note.id} note={note} onEdit={() => onEditNote(note)} />
      )}
    </View>
  );
}

// The icon and title line of a note card (plus "2/5" for checklists)
function NoteHeader({ note }) {
  const items = note.items || [];
  return (
    <View style={styles.header}>
      {note.icon && NOTE_ICONS[note.icon] && (
        <PixelIcon rows={NOTE_ICONS[note.icon]} size={24} color={colors.accent} />
      )}
      <Txt style={styles.headerTitle}>{note.title}</Txt>
      {note.kind === 'checklist' && (
        <Txt size={10} color={colors.muted}>{items.filter((i) => i.done).length}/{items.length}</Txt>
      )}
    </View>
  );
}

// Free-text note: the whole card opens the form, and shows the first few lines
function TextNoteCard({ note, onEdit }) {
  return (
    <Pressable onPress={onEdit} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
      <NoteHeader note={note} />
      {note.text ? (
        <Txt size={10} color={colors.muted} numberOfLines={4} style={styles.preview}>{note.text}</Txt>
      ) : null}
    </Pressable>
  );
}

// Checklist: the header opens the form (title, icon, delete); items are
// ticked, deleted and added right on the card
function ChecklistCard({ note, onEdit }) {
  return (
    <View style={styles.card}>
      <Pressable onPress={onEdit}>
        <NoteHeader note={note} />
      </Pressable>
      <View style={styles.list}>
        {(note.items || []).map((entry) => (
          <View key={entry.id} style={styles.item}>
            {/* Tap the item to tick or un-tick it */}
            <Pressable onPress={() => toggleChecklistItem(note, entry.id)} style={styles.itemToggle}>
              <View style={[styles.checkBox, entry.done && { borderColor: colors.green }]}>
                {entry.done && <PixelIcon rows={CHECK_ICON} size={12} color={colors.green} />}
              </View>
              <Txt
                size={10}
                color={entry.done ? colors.muted : colors.text}
                style={[styles.itemText, entry.done && styles.crossedOut]}
              >
                {entry.text}
              </Txt>
            </Pressable>
            {/* ✕ deletes the item straight away (it's quick to add back) */}
            <Pressable onPress={() => removeChecklistItem(note, entry.id)} style={styles.remove} hitSlop={4}>
              <Txt size={12} color={colors.muted}>✕</Txt>
            </Pressable>
          </View>
        ))}
      </View>
      <AddRow placeholder="Add item" maxLength={60} onAdd={(text) => addChecklistItem(note, text)} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
  },
  card: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.panel,
    borderWidth: BORDER,
    borderColor: colors.text,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    flex: 1,
  },
  preview: {
    marginTop: 8,
  },
  list: {
    marginTop: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingVertical: 4,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderWidth: BORDER,
    borderColor: colors.text,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    flex: 1,
  },
  crossedOut: {
    textDecorationLine: 'line-through',
  },
  remove: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
