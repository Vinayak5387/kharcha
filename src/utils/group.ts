import type {Expense} from '../db';

export type DayGroup = {key: string; label: string; total: number; items: Expense[]};

// Expects items sorted newest first
export function groupByDay(items: Expense[], labelOf: (ts: number) => string): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const item of items) {
    const d = new Date(item.occurredAt);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = {key, label: labelOf(item.occurredAt), total: 0, items: []};
      groups.push(group);
    }
    group.items.push(item);
    group.total += item.amountPaise;
  }
  return groups;
}