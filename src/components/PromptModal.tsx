import React, {useEffect, useMemo, useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';

export type PromptField = {key: string; label: string; placeholder?: string; maxLength?: number};
export type PromptValues = Record<string, string>;

type Props = {
  visible: boolean;
  title: string;
  fields: PromptField[];
  initial: PromptValues;
  hint?: string;
  validate?: (values: PromptValues) => string | null;
  onSave: (values: PromptValues) => void | Promise<void>;
  onClose: () => void;
  onDelete?: () => void;
};

export default function PromptModal({visible, title, fields, initial, hint, validate, onSave, onClose, onDelete}: Props) {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [values, setValues] = useState<PromptValues>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // start from the given values each time the popup opens
  useEffect(() => {
    if (visible) {
      setValues(initial);
      setError(null);
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const change = (key: string, text: string) => {
    setValues(v => ({...v, [key]: text}));
    setError(null);
  };

  const save = async () => {
    const problem = validate ? validate(values) : null;
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      await onSave(values);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}

          {fields.map((f, i) => (
            <View key={f.key} style={styles.field}>
              <Text style={styles.label}>{f.label}</Text>
              <TextInput
                style={styles.input}
                value={values[f.key] ?? ''}
                onChangeText={text => change(f.key, text)}
                placeholder={f.placeholder}
                placeholderTextColor={colors.textMuted}
                maxLength={f.maxLength}
                autoFocus={i === 0}
              />
            </View>
          ))}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <Pressable style={styles.ghostBtn} onPress={onClose}>
              <Text style={styles.ghostText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.saveBtn, busy && {opacity: 0.6}]} onPress={save} disabled={busy}>
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          </View>

          {onDelete ? (
            <Pressable onPress={onDelete} style={styles.removeBtn}>
              <Text style={styles.removeText}>Remove</Text>
            </Pressable>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', paddingTop: 100, paddingHorizontal: spacing.lg},
    card: {backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg},
    title: {...type.headlineSm, color: colors.text},
    hint: {...type.bodySm, color: colors.textMuted, marginTop: 6},
    field: {marginTop: spacing.md},
    label: {...type.labelMd, color: colors.textMuted, marginBottom: 6},
    input: {backgroundColor: colors.cardAlt, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 12, ...type.bodyMd, color: colors.text},
    error: {...type.bodySm, color: colors.danger, marginTop: 10},
    actions: {flexDirection: 'row', gap: 10, marginTop: spacing.md},
    ghostBtn: {flex: 1, height: 44, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center'},
    ghostText: {...type.labelMd, color: colors.text},
    saveBtn: {flex: 1, height: 44, borderRadius: radius.lg, backgroundColor: colors.accentStrong, alignItems: 'center', justifyContent: 'center'},
    saveText: {...type.labelMd, color: colors.white},
    removeBtn: {alignItems: 'center', paddingTop: spacing.md},
    removeText: {...type.labelMd, color: colors.danger},
  });