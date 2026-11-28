import React, { useEffect, useMemo, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowLeft, Calendar, Check, Clock, Hash, Landmark, MessageSquare, Pencil, Store, Tag, Trash2 } from 'lucide-react-native';
import { deleteExpense, ExpenseDetail, getExpense, updateExpense } from '../db';
import { Colors, radius, spacing, type } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { dateTimeLabel, formatINR } from '../utils/format';
import { iconFor } from '../utils/icons';
import { CATEGORY_LABELS, categoryFor, isCook } from '../utils/insights';
import type { RootStackParamList } from '../navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'Detail'>;

const MAX_NOTE = 120;
const REF = /\bref(?:erence)?(?:\s*no\.?)?\s*[:.]?\s*(\d{8,})/i;

const categoryLabel = (title: string): string =>
  isCook(title) ? 'Cook (M)' : CATEGORY_LABELS[categoryFor(title)];

export default function KharchaDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [expense, setExpense] = useState<ExpenseDetail | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState('');
  const [when, setWhen] = useState(new Date());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getExpense(id).then(found => {
      setExpense(found);
      if (found) {
        setNote(found.title);
        setWhen(new Date(found.occurredAt));
      }
      setLoaded(true);
    });
  }, [id]);

  const pickDateTime = () =>
    DateTimePickerAndroid.open({
      value: when,
      mode: 'date',
      maximumDate: new Date(),
      onChange: (event, day) => {
        if (event.type !== 'set' || !day) return;
        DateTimePickerAndroid.open({
          value: day,
          mode: 'time',
          onChange: (timeEvent, time) => {
            if (timeEvent.type !== 'set' || !time) return;
            const next = new Date(day);
            next.setHours(time.getHours(), time.getMinutes(), 0, 0);
            setWhen(next > new Date() ? new Date() : next);
          },
        });
      },
    });

  const save = async () => {
    if (!expense) return;
    if (!note.trim()) {
      Alert.alert('Add a note', 'Write where you spent this money.');
      return;
    }
    setBusy(true);
    try {
      await updateExpense(expense.id, { title: note, occurredAt: when.getTime() });
      navigation.goBack();
    } catch {
      setBusy(false);
      Alert.alert('Could not save', 'Something went wrong. Please try again.');
    }
  };

  const remove = () => {
    if (!expense) return;
    const isSms = expense.source === 'SMS';
    Alert.alert(
      isSms ? 'Ignore this expense?' : 'Delete this expense?',
      isSms
        ? 'It will not count towards your spending and will not be added again.'
        : 'It will be removed from your spending.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isSms ? 'Ignore' : 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteExpense(expense.id).then(() => navigation.goBack());
          },
        },
      ],
    );
  };

  const topBar = (
    <View style={styles.topBar}>
      <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
        <ArrowLeft size={24} color={colors.text} strokeWidth={1.5} />
      </Pressable>
      <Text style={styles.topTitle}>Kharcha Details</Text>
    </View>
  );

  if (!expense) {
    return (
      <SafeAreaView style={styles.screen}>
        {topBar}
        {loaded && <Text style={styles.missing}>This expense no longer exists.</Text>}
      </SafeAreaView>
    );
  }

  const isSms = expense.source === 'SMS';
  const Icon = iconFor(expense.title);
  const whole = formatINR(Math.floor(expense.amountPaise / 100) * 100);
  const fraction = String(expense.amountPaise % 100).padStart(2, '0');
  const ref = expense.rawSms ? REF.exec(expense.rawSms)?.[1] : undefined;

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {topBar}
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.badgeWrap}>
              <View style={styles.iconCircle}>
                <Icon size={28} color={colors.iconText} strokeWidth={1.5} />
              </View>
              {isSms && (
                <View style={styles.smsBadge}>
                  <MessageSquare size={12} color={colors.white} strokeWidth={2} />
                </View>
              )}
            </View>
            <View style={styles.amountRow}>
              <Text style={styles.amount}>{whole}</Text>
              <Text style={styles.fraction}>.{fraction}</Text>
            </View>
            <Text style={styles.merchant}>{expense.title}</Text>
            <Text style={styles.muted}>{dateTimeLabel(expense.occurredAt)}</Text>
            <View style={styles.statusPill}>
              {isSms ? (
                <MessageSquare size={14} color={colors.accent} strokeWidth={1.5} />
              ) : (
                <Pencil size={14} color={colors.accent} strokeWidth={1.5} />
              )}
              <Text style={styles.statusText}>{isSms ? 'Auto-logged from SMS' : 'Added manually'}</Text>
            </View>
          </View>

          {isSms && (
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <MessageSquare size={16} color={colors.accent} strokeWidth={1.5} />
                <Text style={styles.overline}>DETECTED FROM SMS</Text>
              </View>
              <View style={styles.smsBox}>
                <Text style={styles.smsText} selectable>
                  {expense.rawSms ?? 'The original message was not saved for this entry.'}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Landmark size={14} color={colors.textMuted} strokeWidth={1.5} />
                  <Text style={styles.muted} numberOfLines={1}>{expense.sender ?? 'Bank'}</Text>
                </View>
                {ref && (
                  <View style={styles.metaItem}>
                    <Hash size={14} color={colors.textMuted} strokeWidth={1.5} />
                    <Text style={styles.muted}>Ref {ref}</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          <View style={styles.card}>
            <View style={styles.cardHeadBetween}>
              <Text style={styles.overline}>LEDGER DETAILS</Text>
              <Text style={styles.accentNote}>Tap to edit</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.overline}>CATEGORY</Text>
              <View style={[styles.box, styles.boxStatic]}>
                <View style={styles.metaItem}>
                  <Tag size={18} color={colors.accent} strokeWidth={1.5} />
                  <Text style={styles.boxText}>{categoryLabel(note)}</Text>
                </View>
                <Text style={styles.autoTag}>AUTO</Text>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.overline}>WHERE DID YOU SPEND?</Text>
              <View style={styles.box}>
                <Store size={18} color={colors.textMuted} strokeWidth={1.5} />
                <TextInput
                  style={styles.input}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Add a quick note..."
                  placeholderTextColor={colors.textMuted}
                  maxLength={MAX_NOTE}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.overline}>SOURCE</Text>
              <View style={[styles.box, styles.boxStatic]}>
                <Text style={styles.boxText}>{isSms ? `SMS · ${expense.sender ?? 'Bank'}` : 'Manual entry'}</Text>
                <Text style={styles.autoTag}>{isSms ? 'AUTO' : 'MANUAL'}</Text>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.overline}>DATE & TIME</Text>
              <Pressable style={styles.box} onPress={pickDateTime}>
                <Clock size={18} color={colors.textMuted} strokeWidth={1.5} />
                <Text style={[styles.boxText, styles.flex]}>{dateTimeLabel(when.getTime())}</Text>
                <Calendar size={18} color={colors.textMuted} strokeWidth={1.5} />
              </Pressable>
            </View>
          </View>

          <Pressable style={[styles.saveBtn, busy && { opacity: 0.6 }]} onPress={save} disabled={busy}>
            <Check size={20} color={colors.white} strokeWidth={2} />
            <Text style={styles.saveText}>Save changes</Text>
          </Pressable>

          <Pressable style={styles.removeBtn} onPress={remove}>
            <Trash2 size={16} color={colors.textMuted} strokeWidth={1.5} />
            <Text style={styles.removeText}>{isSms ? 'Not an expense, ignore' : 'Delete this expense'}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg },
    topTitle: { ...type.headlineSm, color: colors.text, marginLeft: spacing.md },
    missing: { ...type.bodyMd, color: colors.textMuted, textAlign: 'center', marginTop: 48 },
    content: { padding: spacing.lg, paddingBottom: spacing.xl, gap: 12 },

    hero: { alignItems: 'center', paddingVertical: spacing.md },
    badgeWrap: { marginBottom: 8 },
    iconCircle: { width: 56, height: 56, borderRadius: radius.full, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
    smsBadge: { position: 'absolute', right: -4, bottom: -4, width: 22, height: 22, borderRadius: radius.full, backgroundColor: colors.accentStrong, alignItems: 'center', justifyContent: 'center' },
    amountRow: { flexDirection: 'row', alignItems: 'baseline' },
    amount: { fontSize: 34, lineHeight: 42, fontWeight: '700', color: colors.textPrimary },
    fraction: { ...type.headlineSm, color: colors.textMuted, marginLeft: 2 },
    merchant: { ...type.headlineSm, color: colors.text, marginTop: 4 },
    muted: { ...type.bodySm, color: colors.textMuted },
    statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, backgroundColor: colors.cardAlt, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 5 },
    statusText: { ...type.labelMd, color: colors.accent },

    card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 16, gap: 14 },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    cardHeadBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    overline: { ...type.labelSm, color: colors.textMuted, letterSpacing: 1, fontWeight: '600' },
    accentNote: { ...type.bodySm, color: colors.accent, fontWeight: '500' },

    smsBox: { backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 12 },
    smsText: { fontFamily: 'monospace', fontSize: 12, lineHeight: 18, color: colors.textMuted },
    metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },

    field: { gap: 6 },
    box: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12 },
    boxStatic: { justifyContent: 'space-between', backgroundColor: colors.cardAlt },
    boxText: { ...type.bodyMd, color: colors.text, fontWeight: '500' },
    input: { flex: 1, ...type.bodyMd, color: colors.text, paddingVertical: 0 },
    autoTag: { ...type.labelSm, color: colors.textMuted, backgroundColor: colors.tag, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },

    saveBtn: { height: 48, borderRadius: radius.lg, backgroundColor: colors.accentStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
    saveText: { ...type.headlineSm, color: colors.white },
    removeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
    removeText: { ...type.bodySm, color: colors.textMuted },
  });