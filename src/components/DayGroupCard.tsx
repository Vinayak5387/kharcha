import React, {useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {Expense} from '../db';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';
import {formatINR} from '../utils/format';
import type {DayGroup} from '../utils/group';
import TransactionRow from './TransactionRow';

type Props = {
  group: DayGroup;
  onPress: (item: Expense) => void;
  onLongPress: (item: Expense) => void;
};

export default function DayGroupCard({group, onPress, onLongPress}: Props) {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.group}>
      <View style={styles.header}>
        <Text style={styles.label}>{group.label}</Text>
        <Text style={styles.label}>{formatINR(group.total)}</Text>
      </View>
      <View style={styles.card}>
        {group.items.map((e, i) => (
          <View key={e.id}>
            {i > 0 && <View style={styles.divider} />}
            <TransactionRow item={e} onPress={onPress} onLongPress={onLongPress} />
          </View>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    group: {marginBottom: spacing.md},
    header: {flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 8},
    label: {...type.labelSm, color: colors.textMuted},
    card: {backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, overflow: 'hidden'},
    divider: {height: 1, backgroundColor: colors.border, marginHorizontal: spacing.md},
  });