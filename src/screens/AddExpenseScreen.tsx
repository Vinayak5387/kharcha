import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {DateTimePickerAndroid} from '@react-native-community/datetimepicker';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Calendar, ChevronRight, X} from 'lucide-react-native';
import {addExpense} from '../db';
import {loadSuggestions} from '../db/suggestions';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';
import {dayLabel} from '../utils/format';
import type {RootStackParamList} from '../navigation';
import {GestureHandlerRootView} from 'react-native-gesture-handler';

type Props = NativeStackScreenProps<RootStackParamList, 'Add'>;

const MAX_TITLE = 120;

export default function AddExpenseScreen({navigation}: Props) {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const noteRef = useRef<TextInput>(null);
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date());
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadSuggestions().then(setSuggestions);
  }, []);

  const onAmountChange = (text: string) => {
    // some keyboards type a comma as the decimal mark
    const clean = text.replace(',', '.');
    // digits and one dot, max 2 decimals
    if (/^\d*\.?\d{0,2}$/.test(clean)) setAmount(clean);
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
          <View style={styles.amountBlock}>
            <Text style={styles.overline}>AMOUNT</Text>
            <View style={styles.amountRow}>
              <Text style={styles.rupee}>₹</Text>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={onAmountChange}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                maxLength={10}
                autoFocus
                returnKeyType="next"
                onSubmitEditing={() => noteRef.current?.focus()}
                selectionColor={colors.accentStrong}
              />
            </View>
          </View>

          <Text style={styles.label}>Where did you spend?</Text>
          <View style={styles.noteCard}>
            <TextInput
              ref={noteRef}
              style={styles.noteInput}
              value={title}
              onChangeText={setTitle}
              placeholder="Add where you spent this money"
              placeholderTextColor={colors.textMuted}
              maxLength={MAX_TITLE}
              returnKeyType="done"
            />
            <Text style={styles.counter}>
              {title.length}/{MAX_TITLE}
            </Text>
          </View>

          {suggestions.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.chipScroll}
              contentContainerStyle={styles.chipRow}>
              {suggestions.map(s => (
                <Pressable key={s} style={styles.chip} onPress={() => setTitle(s)}>
                  <Text style={styles.chipText}>{s}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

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
        </ScrollView>

        <View style={styles.footer}>
          <Pressable style={[styles.saveBtn, saving && {opacity: 0.6}]} onPress={save} disabled={saving}>
            <Text style={styles.saveText}>Save</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    flex: {flex: 1},
    screen: {flex: 1, backgroundColor: colors.background},
    topBar: {height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg},
    topTitle: {...type.headlineSm, color: colors.text, marginLeft: spacing.md},
    body: {flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.md},

    amountBlock: {alignItems: 'center', paddingVertical: spacing.lg},
    overline: {...type.labelSm, color: colors.textMuted, letterSpacing: 1, marginBottom: 4},
    amountRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
    rupee: {fontSize: 44, lineHeight: 56, fontWeight: '600', color: colors.accentStrong, marginRight: 4},
    amountInput: {
      minWidth: 48,
      height: 64,
      padding: 0,
      fontSize: 48,
      fontWeight: '600',
      color: colors.textPrimary,
      textAlign: 'center',
    },

    label: {...type.labelMd, color: colors.textMuted, marginBottom: 4, paddingHorizontal: 4},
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
    noteInput: {flex: 1, ...type.bodyMd, color: colors.text, paddingVertical: 10},
    counter: {...type.bodySm, color: colors.textMuted, marginLeft: spacing.sm},

    chipScroll: {flexGrow: 0, marginVertical: spacing.sm},
    chipRow: {gap: 6, paddingVertical: 4},
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: radius.full,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipText: {...type.labelSm, color: colors.iconText},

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
    dateLabel: {...type.labelSm, color: colors.textMuted},
    dateValue: {...type.bodyMd, fontWeight: '500', color: colors.text},

    footer: {paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md},
    saveBtn: {height: 52, backgroundColor: colors.accentStrong, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center'},
    saveText: {...type.headlineSm, color: colors.white},
  });