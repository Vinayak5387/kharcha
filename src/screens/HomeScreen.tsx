import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, AppState, FlatList, PermissionsAndroid, Pressable, StyleSheet, Text, View } from 'react-native';
import { syncSms } from '../sms/sync';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronLeft, ChevronRight, MessageSquare, Moon, Plus, Sun, X } from 'lucide-react-native';
import { deleteExpense, Expense, getSetting, listByMonth, setSetting, statsBetween, sumByMonth } from '../db';
import TransactionRow from '../components/TransactionRow';
import BudgetModal from '../components/BudgetModal';
import { Colors, radius, spacing, type } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { dayLabel, formatINR, monthTitle } from '../utils/format';
import { DayGroup, groupByDay } from '../utils/group';
import type { RootStackParamList, TabParamList } from '../navigation';
import KharchaLogo from '../assets/kharcha_logo.svg';
import DayGroupCard from '../components/DayGroupCard';



type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;
type Stat = { total: number; count: number };
const EMPTY_STAT: Stat = { total: 0, count: 0 };

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen({ navigation }: Props) {
  const { colors, mode, toggle } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [items, setItems] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [today, setToday] = useState<Stat>(EMPTY_STAT);
  const [week, setWeek] = useState<Stat>(EMPTY_STAT);
  const [budget, setBudget] = useState(0);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [smsGranted, setSmsGranted] = useState(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [userName, setUserName] = useState('');

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysElapsed = isCurrentMonth ? now.getDate() : daysInMonth;
  const dailyAvg = Math.round(total / daysElapsed);

  const load = useCallback(async () => {
    const t = new Date();
    const dayStart = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    const dayEnd = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1).getTime();
    // week starts on Monday
    const weekStart = new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7)).getTime();

        const [list, sum, todayStat, weekStat, budgetRaw, nameRaw] = await Promise.all([
      listByMonth(year, month),
      sumByMonth(year, month),
      statsBetween(dayStart, dayEnd),
      statsBetween(weekStart, dayEnd),
      getSetting('budget_paise'),
      getSetting('user_name'),
    ]);
    setItems(list);
    setTotal(sum);
    setToday(todayStat);
    setWeek(weekStat);
    setBudget(Number(budgetRaw ?? 0));
    setUserName(nameRaw ?? '');
  }, [year, month]);

    const syncAndLoad = useCallback(async () => {
    await syncSms();
    await load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
      void PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS).then(setSmsGranted);
      void syncAndLoad();
    }, [load, syncAndLoad]),
  );

  // scan again whenever the app comes back to the foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void syncAndLoad();
    });
    return () => sub.remove();
  }, [syncAndLoad]);

  const groups = useMemo(() => groupByDay(items, dayLabel), [items]);

  const changeMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

    const requestSms = async () => {
    const res = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
    ]);
    const granted = res[PermissionsAndroid.PERMISSIONS.READ_SMS] === 'granted';
    setSmsGranted(granted);
    if (granted) void syncAndLoad();
  };

  const saveBudget = async (paise: number) => {
    await setSetting('budget_paise', String(paise));
    setBudget(paise);
    setBudgetOpen(false);
  };

  const confirmDelete = (item: Expense) => {
    Alert.alert('Delete expense?', `${item.title} · ${formatINR(item.amountPaise)}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteExpense(item.id).then(load) },
    ]);
  };

    const openDetail = (item: Expense) => navigation.navigate('Detail', { id: item.id });

  const renderGroup = ({ item: group }: { item: DayGroup }) => (
    <DayGroupCard group={group} onPress={openDetail} onLongPress={confirmDelete} />
  );

  const tile = (label: string, value: number, sub: string, subColor?: string) => (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>{formatINR(value)}</Text>
      <Text style={[styles.tileSub, subColor ? { color: subColor } : null]}>{sub}</Text>
    </View>
  );

  const itemsText = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;
  const percentUsed = budget > 0 ? Math.round((total / budget) * 100) : 0;
  const remaining = budget - total;
  const onPace = dailyAvg * daysInMonth <= budget;

  const header = (
    <View>
      <View style={styles.subHeader}>
        <View>
          <Text style={styles.overline}>LEDGER VIEW</Text>
          <Text style={styles.overview} numberOfLines={1}>
  {userName ? `${greeting()}, ${userName}` : greeting()}
</Text>       </View>
        <View style={styles.monthPicker}>
          <Pressable hitSlop={8} onPress={() => changeMonth(-1)}>
            <ChevronLeft size={18} color={colors.textMuted} strokeWidth={1.5} />
          </Pressable>
          <Text style={styles.monthText}>{monthTitle(year, month)}</Text>
          <Pressable hitSlop={8} disabled={isCurrentMonth} onPress={() => changeMonth(1)}>
            <ChevronRight size={18} color={isCurrentMonth ? colors.border : colors.textMuted} strokeWidth={1.5} />
          </Pressable>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Text style={styles.overline}>SPENT THIS MONTH</Text>
          {budget > 0 && (
            <View style={styles.pill}>
              <Text style={[styles.pillText, percentUsed > 100 && { color: colors.danger }]}>
  {percentUsed}% used
</Text>
            </View>
          )}
        </View>
        <Text style={styles.heroAmount}>{formatINR(total)}</Text>

        {budget > 0 ? (
          <>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(100, percentUsed)}%` }, remaining < 0 && { backgroundColor: colors.danger }]} />
            </View>
            <View style={styles.heroBottom}>
              <Text style={[styles.remaining, remaining < 0 && { color: colors.danger }]}>
                {remaining >= 0 ? `${formatINR(remaining)} remaining` : `${formatINR(-remaining)} over budget`}
              </Text>
              <Pressable hitSlop={8} onPress={() => setBudgetOpen(true)}>
                <Text style={styles.budgetText}>Budget: {formatINR(budget)}</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <Pressable style={styles.setBudget} onPress={() => setBudgetOpen(true)}>
            <Text style={styles.setBudgetText}>+ Set monthly budget</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.tiles}>
        {tile('TODAY', today.total, itemsText(today.count))}
        {tile('THIS WEEK', week.total, itemsText(week.count))}
        {tile(
          'DAILY AVG',
          dailyAvg,
          budget > 0 ? (onPace ? 'Safe pace' : 'Over pace') : 'per day',
          budget > 0 ? (onPace ? colors.accent : colors.danger) : undefined,
        )}
      </View>

      {!smsGranted && !bannerDismissed && (
        <View style={styles.banner}>
          <View style={styles.bannerIcon}>
            <MessageSquare size={18} color={colors.accent} strokeWidth={1.5} />
          </View>
          <Text style={styles.bannerText} numberOfLines={2}>
            Allow SMS access to track spending automatically
          </Text>
          <Pressable style={styles.allowBtn} onPress={requestSms}>
            <Text style={styles.allowText}>Allow</Text>
          </Pressable>
          <Pressable hitSlop={8} onPress={() => setBannerDismissed(true)}>
            <X size={18} color={colors.textMuted} strokeWidth={1.5} />
          </Pressable>
        </View>
      )}

      <View style={styles.sectionRow}>
        <Text style={styles.overline}>RECENT KHARCHA</Text>
        <Text style={styles.sectionCount}>{items.length} {items.length === 1 ? 'entry' : 'entries'}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.appBar}>
        <KharchaLogo width={120} height={52} />
        <Pressable style={styles.themeBtn} hitSlop={8} onPress={toggle}>
          {mode === 'dark' ? (
            <Sun size={18} color={colors.textMuted} strokeWidth={1.5} />
          ) : (
            <Moon size={18} color={colors.textMuted} strokeWidth={1.5} />
          )}
        </Pressable>
      </View>
      <FlatList
        data={groups}
        keyExtractor={g => g.key}
        renderItem={renderGroup}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.empty}>No expenses this month.{'\n'}Tap + to add one.</Text>}
        contentContainerStyle={styles.content}
      />
      <Pressable style={styles.fab} onPress={() => navigation.navigate('Add')}>
        <Plus size={28} color={colors.white} strokeWidth={1.75} />
      </Pressable>
      <BudgetModal visible={budgetOpen} currentPaise={budget} onClose={() => setBudgetOpen(false)} onSave={saveBudget} />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  appBar: { height: 56, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border },
  themeBtn: { width: 32, height: 32, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: 110 },

  subHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, marginBottom: 12 },
  overline: { ...type.labelSm, color: colors.textMuted, letterSpacing: 1, fontWeight: '600' },
  overview: { ...type.headlineSm, color: colors.text },
  monthPicker: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 6 },
  monthText: { ...type.labelMd, color: colors.text, marginHorizontal: 6 },

  hero: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 20, marginBottom: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { backgroundColor: colors.cardAlt, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2 },
  pillText: { ...type.labelSm, color: colors.accent },
  heroAmount: { ...type.display, color: colors.textPrimary, marginTop: 4 },
  track: { height: 8, borderRadius: radius.full, backgroundColor: colors.tag, overflow: 'hidden', marginTop: 12, marginBottom: 8 },
  fill: { height: 8, borderRadius: radius.full, backgroundColor: colors.accentStrong },
  heroBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  remaining: { ...type.bodySm, fontWeight: '500', color: colors.accent },
  budgetText: { ...type.bodySm, color: colors.textMuted },
  setBudget: { marginTop: 12, alignSelf: 'flex-start' },
  setBudgetText: { ...type.labelMd, color: colors.accent },

  tiles: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  tile: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 12 },
  tileLabel: { ...type.labelSm, color: colors.textMuted, letterSpacing: 0.8, marginBottom: 4 },
  tileValue: { ...type.headlineMd, color: colors.text, fontVariant: ['tabular-nums'] },
  tileSub: { ...type.bodySm, color: colors.textMuted, marginTop: 4 },

  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14, marginBottom: 20 },
  bannerIcon: { width: 32, height: 32, borderRadius: radius.md, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  bannerText: { ...type.labelMd, color: colors.text, flex: 1, marginHorizontal: 12 },
  allowBtn: { backgroundColor: colors.accentStrong, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.md, marginRight: 8 },
  allowText: { ...type.labelMd, color: colors.white },

  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 12 },
  sectionCount: { ...type.labelSm, color: colors.textMuted },
  group: { marginBottom: spacing.md },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 8 },
  groupLabel: { ...type.labelSm, color: colors.textMuted },
  groupCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, overflow: 'hidden' },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.md },
  empty: { ...type.bodyMd, color: colors.textMuted, textAlign: 'center', marginTop: 48 },
  fab: { position: 'absolute', right: 24, bottom: 24, width: 56, height: 56, borderRadius: radius.full, backgroundColor: colors.accentStrong, alignItems: 'center', justifyContent: 'center', elevation: 6 },
});