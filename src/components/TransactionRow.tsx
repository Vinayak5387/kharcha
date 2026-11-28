import React, {useMemo} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {Expense} from '../db';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';
import {formatINR, formatTime} from '../utils/format';
import {iconFor} from '../utils/icons';

type Props = {
  item: Expense;
  onPress: (item: Expense) => void;
  onLongPress: (item: Expense) => void;
};

export default function TransactionRow({item, onPress, onLongPress}: Props) {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const Icon = iconFor(item.title);

  return (
    <Pressable
      style={({pressed}) => [styles.row, pressed && {backgroundColor: colors.cardAlt}]}
      onPress={() => onPress(item)}
      onLongPress={() => onLongPress(item)}>
      <View style={styles.left}>
        <View style={styles.iconBox}>
          <Icon size={20} color={colors.iconText} strokeWidth={1.5} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          <View style={styles.meta}>
            <Text style={styles.time}>{formatTime(item.occurredAt)} ·</Text>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{item.source === 'SMS' ? 'SMS' : 'Manual'}</Text>
            </View>
          </View>
        </View>
      </View>
      <Text style={styles.amount}>-{formatINR(item.amountPaise)}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    row: {padding: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
    left: {flexDirection: 'row', alignItems: 'center', flex: 1},
    iconBox: {width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center'},
    texts: {marginLeft: 12, flex: 1},
    title: {...type.headlineSm, color: colors.text},
    meta: {flexDirection: 'row', alignItems: 'center', marginTop: 2},
    time: {...type.bodySm, color: colors.textMuted, marginRight: 6},
    tag: {backgroundColor: colors.tag, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm},
    tagText: {...type.labelSm, color: colors.tagText},
    amount: {...type.headlineSm, color: colors.danger, paddingLeft: spacing.sm},
  });