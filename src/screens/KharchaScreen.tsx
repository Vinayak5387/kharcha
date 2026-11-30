import React, {useCallback, useMemo, useState} from 'react';
import {Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import type {CompositeScreenProps} from '@react-navigation/native';
import type {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ChevronLeft, ChevronRight, Search, X} from 'lucide-react-native';
import {deleteExpense, Expense, listByMonth} from '../db';
import {loadTags} from '../db/tags';
import DayGroupCard from '../components/DayGroupCard';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';
import {dayLabel, formatINR, monthTitle} from '../utils/format';
import {DayGroup, groupByDay} from '../utils/group';
import {findTag} from '../utils/tags';
import type {Tag} from '../utils/tags';
import type {RootStackParamList, TabParamList} from '../navigation';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Kharcha'>,
  NativeStackScreenProps<RootStackParamList>
>;

// 'ALL', 'SMS', 'MANUAL', or 'tag:<id>' for one of the user's tags
function matches(e: Expense, filter: string, query: string, tags: Tag[]): boolean {
  if (filter === 'SMS' && e.source !== 'SMS') return false;
  if (filter === 'MANUAL' && e.source !== 'MANUAL') return false;
  if (filter.startsWith('tag:')) {
    const tag = tags.find(t => `tag:${t.id}` === filter);
    if (!tag || findTag(e.title, [tag]) === null) return false;
  }
  return query === '' || e.title.toLowerCase().includes(query);
}

export default function KharchaScreen({navigation}: Props) {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [items, setItems] = useState<Expense[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  const load = useCallback(async () => {
    setItems(await listByMonth(year, month));
  }, [year, month]);

  useFocusEffect(
    useCallback(() => {
      void load();
      void loadTags().then(list => {
        setTags(list);
        // a tag that was removed in Settings can no longer be the active filter
        setFilter(f => (f.startsWith('tag:') && !list.some(t => `tag:${t.id}` === f) ? 'ALL' : f));
      });
    }, [load]),
  );

  const filters = useMemo(
    () => [
      {key: 'ALL', label: 'All'},
      {key: 'SMS', label: 'SMS'},
      {key: 'MANUAL', label: 'Manual'},
      ...tags.map(t => ({key: `tag:${t.id}`, label: `${t.label} ${t.marker}`})),
    ],
    [tags],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(e => matches(e, filter, q, tags));
  }, [items, filter, query, tags]);

  const groups = useMemo(() => groupByDay(filtered, dayLabel), [filtered]);
  const total = useMemo(() => filtered.reduce((sum, e) => sum + e.amountPaise, 0), [filtered]);

  const changeMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const confirmDelete = (item: Expense) => {
    Alert.alert('Delete expense?', `${item.title} · ${formatINR(item.amountPaise)}`, [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: () => deleteExpense(item.id).then(load)},
    ]);
  };

  const renderGroup = ({item}: {item: DayGroup}) => (
    <DayGroupCard
      group={item}
      onPress={e => navigation.navigate('Detail', {id: e.id})}
      onLongPress={confirmDelete}
    />
  );

  const emptyText =
    items.length === 0 ? `No expenses in ${monthTitle(year, month)}.` : 'Nothing matches your search.';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.appBar}>
        <Text style={styles.appTitle}>Kharcha</Text>
      </View>

      <View style={styles.top}>
        <View style={styles.monthPicker}>
          <Pressable hitSlop={8} onPress={() => changeMonth(-1)}>
            <ChevronLeft size={18} color={colors.textMuted} strokeWidth={1.5} />
          </Pressable>
          <Text style={styles.monthText}>{monthTitle(year, month)}</Text>
          <Pressable hitSlop={8} disabled={isCurrentMonth} onPress={() => changeMonth(1)}>
            <ChevronRight size={18} color={isCurrentMonth ? colors.border : colors.textMuted} strokeWidth={1.5} />
          </Pressable>
        </View>

        <View style={styles.search}>
          <Search size={18} color={colors.textMuted} strokeWidth={1.5} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search expenses"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
          />
          {query !== '' && (
            <Pressable hitSlop={8} onPress={() => setQuery('')}>
              <X size={18} color={colors.textMuted} strokeWidth={1.5} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}>
          {filters.map(f => {
            const active = filter === f.key;
            return (
              <Pressable key={f.key} style={[styles.chip, active && styles.chipActive]} onPress={() => setFilter(f.key)}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.summary}>
          <Text style={styles.overline}>
            {filtered.length} {filtered.length === 1 ? 'ENTRY' : 'ENTRIES'}
          </Text>
          <Text style={styles.summaryTotal} numberOfLines={1}>{formatINR(total)}</Text>
        </View>
      </View>

      <FlatList
        data={groups}
        keyExtractor={g => g.key}
        renderItem={renderGroup}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
        ListFooterComponent={
          filtered.length > 0 ? <Text style={styles.footer}>Long-press an entry to delete it</Text> : null
        }
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {flex: 1, backgroundColor: colors.background},
    appBar: {height: 56, paddingHorizontal: spacing.lg, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border},
    appTitle: {...type.headlineLg, color: colors.text},

    top: {paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: 12},
    monthPicker: {flexDirection: 'row', alignItems: 'center', gap: 6},
    monthText: {...type.headlineSm, color: colors.text},

    search: {flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 12},
    searchInput: {flex: 1, ...type.bodyMd, color: colors.text, paddingVertical: 10},

    chipScroll: {flexGrow: 0},
    chips: {flexDirection: 'row', gap: 8},
    chip: {paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card},
    chipActive: {backgroundColor: colors.accentStrong, borderColor: colors.accentStrong},
    chipText: {...type.labelMd, color: colors.textMuted},
    chipTextActive: {color: colors.white},

    summary: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4},
    overline: {...type.labelSm, color: colors.textMuted, letterSpacing: 1, fontWeight: '600'},
    summaryTotal: {...type.labelMd, color: colors.accent, fontWeight: '600', flexShrink: 0, marginLeft: 12},

    content: {paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg},
    empty: {...type.bodyMd, color: colors.textMuted, textAlign: 'center', marginTop: 48},
    footer: {...type.bodySm, color: colors.textMuted, textAlign: 'center', marginTop: 4},
  });