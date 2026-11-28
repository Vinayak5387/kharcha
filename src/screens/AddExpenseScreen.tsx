import React, { useMemo, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Calendar, ChevronRight, Delete, X } from 'lucide-react-native';
import { addExpense } from '../db';

import { dayLabel } from '../utils/format';
import type { RootStackParamList } from '../navigation';
import { Colors, radius, spacing, type } from '../theme';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Add'>;

const MAX_TITLE = 120;
const MAX_AMOUNT_LENGTH = 8;
const SUGGESTIONS = ['Dinner (M)', 'Breakfast (M)', 'Breakfast', 'Lunch', 'Dinner', 'Groceries',];
const KEY_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'back'],
];

function Caret({ color }: { color: string }) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      style={{ width: 2, height: 38, marginLeft: 4, backgroundColor: color, opacity }}
    />
  );
}

export default function AddExpenseScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date());
  const [noteFocused, setNoteFocused] = useState(false);
  const [saving, setSaving] = useState(false);

  const pressKey = (key: string) => {
    setAmount(prev => {
      if (key === 'back') return prev.slice(0, -1);
      if (key === '.') {
        if (prev.includes('.')) return prev;
        return prev === '' ? '0.' : prev + '.';
      }
      if (prev.length >= MAX_AMOUNT_LENGTH) return prev;
      if (prev === '0') return key;
      const dot = prev.indexOf('.');
      if (dot !== -1 && prev.length - dot > 2) return prev; // max 2 decimals
      return prev + key;
    });
  };

  const pickDate = () =>
    DateTimePickerAndroid.open({
      value: date,
      mode: 'date',
      maximumDate: new Date(),
      onChange: (event, selected) => {
        if (event.type === 'set' && selected) setDate(selected);
      },
    });

  const save = async () => {
    const value = parseFloat(amount);
    if (!value || value <= 0) {
      return Alert.alert('Enter an amount', 'Amount must be more than 0.');
    }
    if (!title.trim()) {
      return Alert.alert('Add a note', 'Write where you spent this money.');
    }

    // picked date + current time of day, so same-day entries sort correctly
    const when = new Date(date);
    const n = new Date();
    when.setHours(n.getHours(), n.getMinutes(), n.getSeconds(), 0);

    setSaving(true);
    try {
      await addExpense({
        amountPaise: Math.round(value * 100),
        title,
        source: 'MANUAL',
        occurredAt: when.getTime(),
      });
      navigation.goBack();
    } catch {
      setSaving(false);
      Alert.alert('Could not save', 'Something went wrong. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <View style={styles.topBar}>
          <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
            <X size={24} color={colors.text} strokeWidth={1.5} />
          </Pressable>
          <Text style={styles.topTitle}>Add expense</Text>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled">
          <Pressable style={styles.amountBlock} onPress={Keyboard.dismiss}>
            <Text style={styles.overline}>AMOUNT</Text>
            <View style={styles.amountRow}>
              <Text style={styles.rupee}>₹</Text>
              <Text style={[styles.amount, amount === '' && { color: colors.textMuted }]}>
                {amount === '' ? '0' : amount}
              </Text>
              {!noteFocused && <Caret color={colors.accentStrong} />}
            </View>
          </Pressable>

          <Text style={styles.label}>Where did you spend?</Text>
          <View style={styles.noteCard}>
            <TextInput
              style={styles.noteInput}
              value={title}
              onChangeText={setTitle}
              onFocus={() => setNoteFocused(true)}
              onBlur={() => setNoteFocused(false)}
              placeholder="Add where you spent this money"
              placeholderTextColor={colors.textMuted}
              maxLength={MAX_TITLE}
              returnKeyType="done"
            />
            <Text style={styles.counter}>
              {title.length}/{MAX_TITLE}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.chipScroll}
            contentContainerStyle={styles.chipRow}>
            {SUGGESTIONS.map(s => (
              <Pressable key={s} style={styles.chip} onPress={() => setTitle(s)}>
                <Text style={styles.chipText}>{s}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable style={styles.dateCard} onPress={pickDate}>
            <View style={styles.dateIcon}>
              <Calendar size={20} color={colors.iconText} strokeWidth={1.5} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.dateLabel}>Date</Text>
              <Text style={styles.dateValue}>{dayLabel(date.getTime())}</Text>
            </View>
            <ChevronRight size={20} color={colors.textMuted} strokeWidth={1.5} />
          </Pressable>

          {!noteFocused && (
            <View style={styles.keypad}>
              {KEY_ROWS.map((row, i) => (
                <View key={i} style={styles.keyRow}>
                  {row.map(k => (
                    <Pressable
                      key={k}
                      style={({ pressed }) => [styles.key, pressed && { backgroundColor: colors.tag }]}
                      onPress={() => pressKey(k)}>
                      {k === 'back' ? (
                        <Delete size={24} color={colors.textPrimary} strokeWidth={1.5} />
                      ) : (
                        <Text style={styles.keyText}>{k === '.' ? '·' : k}</Text>
                      )}
                    </Pressable>
                  ))}
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={save}
            disabled={saving}>
            <Text style={styles.saveText}>Save</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  topTitle: { ...type.headlineSm, color: colors.text, marginLeft: spacing.md },
  body: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },

  amountBlock: { alignItems: 'center', paddingVertical: spacing.md },
  overline: { ...type.labelSm, color: colors.textMuted, letterSpacing: 1, marginBottom: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  rupee: { fontSize: 44, lineHeight: 56, fontWeight: '600', color: colors.accentStrong, marginRight: 4 },
  amount: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  caret: { width: 2, height: 38, marginLeft: 4, backgroundColor: colors.accentStrong },

  label: { ...type.labelMd, color: colors.textMuted, marginBottom: 4, paddingHorizontal: 4 },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  noteInput: { flex: 1, ...type.bodyMd, color: colors.textLight, paddingVertical: 10 },
  counter: { ...type.bodySm, color: colors.textMuted, marginLeft: spacing.sm },

  chipScroll: { flexGrow: 0, marginVertical: spacing.sm },
  chipRow: { gap: 6, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { ...type.labelSm, color: colors.iconText },

  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dateIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.tag,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  dateLabel: { ...type.labelSm, color: colors.textMuted },
  dateValue: { ...type.bodyMd, fontWeight: '500', color: colors.text },

  keypad: { flexGrow: 1, marginTop: spacing.md, gap: 8 },
  keyRow: { flexGrow: 1, flexDirection: 'row', gap: 8 },
  key: {
    flex: 1,
    minHeight: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { ...type.headlineMd, color: colors.textPrimary, fontWeight: '500' },

  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  saveBtn: {
    height: 52,
    backgroundColor: colors.accentStrong,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { ...type.headlineSm, color: colors.white },
});