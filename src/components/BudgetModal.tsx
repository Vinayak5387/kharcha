import React, {useEffect, useMemo, useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';

type Props = {
  visible: boolean;
  currentPaise: number;
  onClose: () => void;
  onSave: (paise: number) => void;
};

export default function BudgetModal({visible, currentPaise, onClose, onSave}: Props) {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [text, setText] = useState('');

  useEffect(() => {
    if (visible) setText(currentPaise > 0 ? String(currentPaise / 100) : '');
  }, [visible, currentPaise]);

  const onChange = (value: string) => {
    if (/^\d*\.?\d{0,2}$/.test(value)) setText(value);
  };

  const save = () => {
    const rupees = parseFloat(text);
    onSave(rupees > 0 ? Math.round(rupees * 100) : 0);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>Monthly budget</Text>
          <View style={styles.inputRow}>
            <Text style={styles.rupee}>₹</Text>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={onChange}
              placeholder="25000"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              maxLength={10}
              autoFocus
            />
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.ghostBtn} onPress={onClose}>
              <Text style={styles.ghostText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.saveBtn} onPress={save}>
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          </View>
          {currentPaise > 0 && (
            <Pressable onPress={() => onSave(0)} style={styles.removeBtn}>
              <Text style={styles.removeText}>Remove budget</Text>
            </Pressable>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', paddingTop: 120, paddingHorizontal: spacing.lg},
    card: {backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg},
    title: {...type.headlineSm, color: colors.text, marginBottom: spacing.md},
    inputRow: {flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardAlt, borderRadius: radius.lg, paddingHorizontal: 14},
    rupee: {...type.headlineMd, color: colors.textMuted, marginRight: 8},
    input: {flex: 1, ...type.headlineMd, color: colors.textPrimary, paddingVertical: 12},
    actions: {flexDirection: 'row', gap: 10, marginTop: spacing.md},
    ghostBtn: {flex: 1, height: 44, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center'},
    ghostText: {...type.labelMd, color: colors.text},
    saveBtn: {flex: 1, height: 44, borderRadius: radius.lg, backgroundColor: colors.accentStrong, alignItems: 'center', justifyContent: 'center'},
    saveText: {...type.labelMd, color: colors.white},
    removeBtn: {alignItems: 'center', paddingTop: spacing.md},
    removeText: {...type.labelMd, color: colors.danger},
  });