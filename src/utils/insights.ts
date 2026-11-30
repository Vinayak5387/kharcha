import type {Expense} from '../db';
import {findTag, stripMarker} from './tags';
import type {Tag} from './tags';

export type CategoryKey = 'food' | 'groceries' | 'travel' | 'bills' | 'shopping' | 'other';

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  food: 'Food & Dining',
  groceries: 'Groceries',
  travel: 'Travel & Fuel',
  bills: 'Bills & Utilities',
  shopping: 'Shopping',
  other: 'Other Kharcha',
};

// First matching rule wins, so "Swiggy Instamart" lands in groceries, not food.
// Words of 4 letters or fewer must match as whole words ("bus" should not match "business").
const RULES: {key: CategoryKey; words: string[]}[] = [
  {key: 'groceries', words: ['bigbasket', 'blinkit', 'zepto', 'instamart', 'dmart', 'grocer', 'vegetable', 'sabzi', 'milk', 'kirana', 'mart', 'fruit']},
  {key: 'food', words: ['swiggy', 'zomato', 'food', 'restaurant', 'pizza', 'burger', 'breakfast', 'lunch', 'dinner', 'chai', 'tea', 'coffee', 'cafe', 'snack', 'samosa', 'biryani', 'dominos', 'mcdonald', 'kfc', 'starbucks', 'bakery', 'juice', 'ice cream']},
  {key: 'travel', words: ['uber', 'ola', 'rapido', 'auto', 'taxi', 'cab', 'metro', 'bus', 'train', 'irctc', 'flight', 'petrol', 'diesel', 'fuel', 'hpcl', 'bpcl', 'iocl', 'toll', 'fastag', 'parking']},
  {key: 'bills', words: ['jio', 'airtel', 'vodafone', 'recharge', 'broadband', 'wifi', 'electricity', 'bill', 'bills', 'gas', 'water', 'rent', 'emi', 'insurance', 'netflix', 'subscription']},
  {key: 'shopping', words: ['amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'shopping', 'clothes', 'shoes', 'mall']},
];

const COMPILED = RULES.map(rule => ({
  key: rule.key,
  pattern: new RegExp('\\b(?:' + rule.words.map(w => (w.length <= 4 ? w + '\\b' : w)).join('|') + ')', 'i'),
}));

export function categoryFor(title: string): CategoryKey {
  return COMPILED.find(rule => rule.pattern.test(title))?.key ?? 'other';
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type Source = 'SMS' | 'MANUAL' | 'MIXED';

export type TagSection = {
  tag: Tag;
  total: number;
  count: number;
  sharePercent: number;
  types: {label: string; count: number; amount: number}[];
};

export type Insights = {
  total: number;
  count: number;
  dailyAvg: number;
  daysInMonth: number;
  categories: {key: CategoryKey; amount: number; percent: number}[];
  tagSections: TagSection[];
  daily: number[];
  peak: {day: number; amount: number} | null;
  merchants: {name: string; count: number; amount: number; source: Source}[];
};

type SectionDraft = {tag: Tag; total: number; count: number; types: Map<string, {label: string; count: number; amount: number}>};

export function buildInsights(
  items: Expense[],
  year: number,
  month: number,
  tags: Tag[],
  now = new Date(),
): Insights {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const daysElapsed = isCurrentMonth ? now.getDate() : daysInMonth;

  let total = 0;
  let taggedTotal = 0;
  const daily = new Array<number>(daysInMonth).fill(0);
  const categoryTotals = new Map<CategoryKey, number>();
  const sections = new Map<string, SectionDraft>();
  const merchants = new Map<string, {name: string; count: number; amount: number; source: Source}>();

  for (const e of items) {
    total += e.amountPaise;
    daily[new Date(e.occurredAt).getDate() - 1] += e.amountPaise;

    const tag = findTag(e.title, tags);
    if (tag) {
      taggedTotal += e.amountPaise;
      const section = sections.get(tag.id) ?? {tag, total: 0, count: 0, types: new Map()};
      section.total += e.amountPaise;
      section.count += 1;
      const label = capitalise(stripMarker(e.title, tag.marker) || 'Entry');
      const type = section.types.get(label.toLowerCase()) ?? {label, count: 0, amount: 0};
      type.count += 1;
      type.amount += e.amountPaise;
      section.types.set(label.toLowerCase(), type);
      sections.set(tag.id, section);
      continue;
    }

    const key = categoryFor(e.title);
    categoryTotals.set(key, (categoryTotals.get(key) ?? 0) + e.amountPaise);

    const merchantKey = e.title.trim().toLowerCase();
    const merchant = merchants.get(merchantKey) ?? {name: e.title.trim(), count: 0, amount: 0, source: e.source};
    merchant.count += 1;
    merchant.amount += e.amountPaise;
    if (merchant.source !== e.source) merchant.source = 'MIXED';
    merchants.set(merchantKey, merchant);
  }

  const untaggedTotal = total - taggedTotal;
  const categories = [...categoryTotals.entries()]
    .map(([key, amount]) => ({
      key,
      amount,
      percent: untaggedTotal > 0 ? Math.round((amount / untaggedTotal) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // one section per tag that has entries this month, in the order the tags are listed
  const tagSections: TagSection[] = tags
    .map(tag => sections.get(tag.id))
    .filter((s): s is SectionDraft => s !== undefined)
    .map(s => ({
      tag: s.tag,
      total: s.total,
      count: s.count,
      sharePercent: total > 0 ? Math.round((s.total / total) * 100) : 0,
      types: [...s.types.values()].sort((a, b) => b.amount - a.amount),
    }));

  let peak: Insights['peak'] = null;
  daily.forEach((amount, i) => {
    if (amount > 0 && (!peak || amount > peak.amount)) peak = {day: i + 1, amount};
  });

  return {
    total,
    count: items.length,
    dailyAvg: Math.round(total / daysElapsed),
    daysInMonth,
    categories,
    tagSections,
    daily,
    peak,
    merchants: [...merchants.values()].sort((a, b) => b.amount - a.amount).slice(0, 5),
  };
}