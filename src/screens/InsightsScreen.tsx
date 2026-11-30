import React, {useCallback, useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import {loadTags} from '../db/tags';
import type {Tag as TagItem} from '../utils/tags';
import {
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  Lock,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  Utensils,
  Zap,
} from 'lucide-react-native';
import {Expense, listByMonth} from '../db';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';
import {formatINR, monthTitle} from '../utils/format';
import {buildInsights, CATEGORY_LABELS, CategoryKey, Source} from '../utils/insights';

const CATEGORY_ICONS: Record<CategoryKey, typeof Receipt> = {
  food: Utensils,
  groceries: ShoppingBasket,
  travel: Car,
  bills: Zap,
  shopping: ShoppingBag,
  other: Tag,
};
const SOURCE_LABELS: Record<Source, string> = {SMS: 'SMS', MANUAL: 'Manual', MIXED: 'SMS + Manual'};
const BAR_AREA = 96;
const BAR_OPACITY = [1, 0.85, 0.7, 0.55, 0.42, 0.32];

export default function InsightsScreen() {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [items, setItems] = useState<Expense[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  useFocusEffect(
    useCallback(() => {
      void listByMonth(year, month).then(setItems);
      void loadTags().then(setTags);
    }, [year, month]),
  );

  const data = useMemo(() => buildInsights(items, year, month, tags), [items, year, month, tags]);
  const changeMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const monthShort = monthTitle(year, month).slice(0, 3);
  const peakAmount = data.peak?.amount ?? 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.appBar}>
        <Text style={styles.appTitle}>Insights</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.monthRow}>
          <View style={styles.monthPicker}>
            <Pressable hitSlop={8} onPress={() => changeMonth(-1)}>
              <ChevronLeft size={18} color={colors.textMuted} strokeWidth={1.5} />
            </Pressable>
            <Text style={styles.monthText}>{monthTitle(year, month)}</Text>
            <Pressable hitSlop={8} disabled={isCurrentMonth} onPress={() => changeMonth(1)}>
              <ChevronRight size={18} color={isCurrentMonth ? colors.border : colors.textMuted} strokeWidth={1.5} />
            </Pressable>
          </View>
          <View style={styles.totalPill}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatINR(data.total)}</Text>
          </View>
        </View>

        <View style={styles.tiles}>
          <View style={styles.tile}>
            <View>
              <Text style={styles.overline}>DAILY AVG</Text>
              <Text style={styles.tileValue}>{formatINR(data.dailyAvg)} / day</Text>
            </View>
            <Calendar size={18} color={colors.accent} strokeWidth={1.5} />
          </View>
          <View style={styles.tile}>
            <View>
              <Text style={styles.overline}>TRANSACTIONS</Text>
              <Text style={styles.tileValue}>{data.count} logged</Text>
            </View>
            <Receipt size={18} color={colors.accent} strokeWidth={1.5} />
          </View>
        </View>

        {data.count === 0 && (
          <View style={styles.card}>
            <Text style={styles.hint}>No expenses in {monthTitle(year, month)} yet.</Text>
          </View>
        )}

        {data.count > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.overline}>CATEGORY BREAKDOWN</Text>
              <Text style={styles.muted}>{data.categories.length} categories</Text>
            </View>
            {data.categories.length === 0 && <Text style={styles.hint}>Only tagged entries this month.</Text>}
            {data.categories.map((c, i) => {
              const Icon = CATEGORY_ICONS[c.key];
              return (
                <View key={c.key} style={styles.catRow}>
                  <View style={styles.rowBetween}>
                    <View style={styles.catLeft}>
                      <View style={styles.catIcon}>
                        <Icon size={14} color={colors.accent} strokeWidth={1.5} />
                      </View>
                      <Text style={styles.catName}>{CATEGORY_LABELS[c.key]}</Text>
                    </View>
                    <View style={styles.catRight}>
                      <Text style={styles.amount}>{formatINR(c.amount)}</Text>
                      <Text style={styles.muted}>{c.percent.toFixed(1)}%</Text>
                    </View>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[styles.fill, {width: `${Math.max(2, c.percent)}%`, opacity: BAR_OPACITY[i] ?? 0.3}]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {data.tagSections.map(section => (
          <View key={section.tag.id} style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.cookTitle}>
                <Tag size={16} color={colors.accent} strokeWidth={1.5} />
                <Text style={styles.overline}>
                  {section.tag.label.toUpperCase()} {section.tag.marker}
                </Text>
              </View>
              <Text style={styles.muted}>{section.sharePercent}% of spending</Text>
            </View>
            <Text style={styles.cookAmount}>{formatINR(section.total)}</Text>
            <Text style={styles.muted}>
              this month · {section.count} {section.count === 1 ? 'entry' : 'entries'}
            </Text>
            <View style={styles.cookList}>
              {section.types.map((t, i) => (
                <View key={t.label} style={[styles.cookRow, i > 0 && styles.cookRowBorder]}>
                  <View>
                    <Text style={styles.catName}>{t.label}</Text>
                    <Text style={styles.muted}>
                      {t.count} {t.count === 1 ? 'time' : 'times'}
                    </Text>
                  </View>
                  <Text style={styles.amount}>{formatINR(t.amount)}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}

        {data.tagSections.length === 0 && (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.cookTitle}>
                <Tag size={16} color={colors.accent} strokeWidth={1.5} />
                <Text style={styles.overline}>TAGS</Text>
              </View>
            </View>
            <Text style={styles.hint}>
              {tags.length === 0
                ? 'Track things like a cook or a driver separately. Create a tag in Settings.'
                : `No tagged entries this month. Add ${tags[0].marker} to a note, like “Dinner ${tags[0].marker}”, to see ${tags[0].label} here.`}
            </Text>
          </View>
        )}

        {data.count > 0 && (
          <View style={styles.card}>
            <Text style={styles.overline}>DAILY SPENDING</Text>
            {data.peak && (
              <Text style={styles.muted}>
                Average {formatINR(data.dailyAvg)}/day • Peak {formatINR(data.peak.amount)} on {data.peak.day} {monthShort}
              </Text>
            )}
            <View style={styles.bars}>
              {data.daily.map((amount, i) => {
                const isPeak = data.peak?.day === i + 1;
                const height = amount > 0 ? Math.max(3, (amount / peakAmount) * BAR_AREA) : 2;
                return (
                  <View
                    key={i}
                    style={[styles.bar, {height}, amount === 0 && styles.barEmpty, isPeak && styles.barPeak]}
                  />
                );
              })}
            </View>
            <View style={styles.axis}>
              <Text style={styles.muted}>1</Text>
              <Text style={styles.muted}>10</Text>
              <Text style={styles.muted}>20</Text>
              <Text style={styles.muted}>{data.daysInMonth}</Text>
            </View>
          </View>
        )}

        {data.merchants.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.overline}>TOP MERCHANTS</Text>
              <Text style={styles.accentNote}>Ranked by amount</Text>
            </View>
            {data.merchants.map((m, i) => (
              <View key={m.name} style={styles.merchantRow}>
                <Text style={[styles.rank, i === 0 && {color: colors.accent}]}>{i + 1}</Text>
                <View style={styles.merchantInfo}>
                  <Text style={styles.merchantName} numberOfLines={1}>
                    {m.name}
                  </Text>
                  <View style={styles.merchantMeta}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {m.count} {m.count === 1 ? 'transaction' : 'transactions'}
                      </Text>
                    </View>
                    <Text style={styles.badgeText}>• {SOURCE_LABELS[m.source]}</Text>
                  </View>
                </View>
                <Text style={styles.amount}>{formatINR(m.amount)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.footer}>
          <Lock size={14} color={colors.textMuted} strokeWidth={1.5} />
          <Text style={styles.muted}>Stored only on this phone</Text>
        </View>
      </ScrollView>
      
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {flex: 1, backgroundColor: colors.background},
    appBar: {height: 56, paddingHorizontal: spacing.lg, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border},
    appTitle: {...type.headlineLg, color: colors.text},
    content: {padding: spacing.lg, paddingBottom: spacing.xl, gap: 12},

    monthRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
    monthPicker: {flexDirection: 'row', alignItems: 'center', gap: 6},
    monthText: {...type.headlineSm, color: colors.text},
    totalPill: {flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.cardAlt, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 5},
    totalLabel: {...type.bodySm, color: colors.textMuted},
    totalValue: {...type.labelMd, color: colors.accent, fontWeight: '600', fontVariant: ['tabular-nums']},

    tiles: {flexDirection: 'row', gap: 10},
    tile: {flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14},
    tileValue: {...type.labelMd, color: colors.text, fontWeight: '600', marginTop: 2, fontVariant: ['tabular-nums']},

    card: {backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 16},
    cardHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
    overline: {...type.labelSm, color: colors.textMuted, letterSpacing: 1, fontWeight: '600'},
    muted: {...type.bodySm, color: colors.textMuted},
    hint: {...type.bodyMd, color: colors.textMuted},
    note: {...type.bodySm, color: colors.textMuted, marginTop: 4},
    accentNote: {...type.bodySm, color: colors.accent, fontWeight: '500'},
    amount: {...type.labelMd, color: colors.text, fontWeight: '600', fontVariant: ['tabular-nums']},
    rowBetween: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},

    catRow: {marginBottom: 14},
    catLeft: {flexDirection: 'row', alignItems: 'center', gap: 8},
    catIcon: {width: 24, height: 24, borderRadius: radius.sm + 2, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center'},
    catName: {...type.bodyMd, color: colors.text, fontWeight: '500'},
    catRight: {flexDirection: 'row', alignItems: 'baseline', gap: 6},
    track: {height: 8, borderRadius: radius.full, backgroundColor: colors.tag, overflow: 'hidden', marginTop: 6},
    fill: {height: 8, borderRadius: radius.full, backgroundColor: colors.accentStrong},

    cookTitle: {flexDirection: 'row', alignItems: 'center', gap: 6},
    cookAmount: {...type.display, color: colors.textPrimary, fontVariant: ['tabular-nums']},
    cookList: {marginTop: 12},
    cookRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10},
    cookRowBorder: {borderTopWidth: 1, borderTopColor: colors.border},

    bars: {flexDirection: 'row', alignItems: 'flex-end', height: BAR_AREA, gap: 2, marginTop: 16},
    bar: {flex: 1, backgroundColor: colors.tag, borderTopLeftRadius: 2, borderTopRightRadius: 2},
    barEmpty: {backgroundColor: colors.border},
    barPeak: {backgroundColor: colors.accentStrong},
    axis: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 8},

    merchantRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 10},
    rank: {...type.labelMd, color: colors.textMuted, width: 22, fontWeight: '600'},
    merchantInfo: {flex: 1, marginRight: 8},
    merchantName: {...type.bodyMd, color: colors.text, fontWeight: '500'},
    merchantMeta: {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2},
    badge: {backgroundColor: colors.tag, borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 1},
    badgeText: {...type.labelSm, color: colors.tagText},

    footer: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 4},
  });