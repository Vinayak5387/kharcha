import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Linking,
  PermissionsAndroid,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import {
  ChevronRight,
  FileText,
  MessageSquare,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  User,
  Wallet,
} from 'lucide-react-native';
import BudgetModal from '../components/BudgetModal';
import PromptModal, {PromptField, PromptValues} from '../components/PromptModal';
import TermsView from '../components/TermsView';
import {deleteAllExpenses, getSetting, setSetting} from '../db';
import {loadSuggestions, saveSuggestions} from '../db/suggestions';
import {loadTags, saveTags} from '../db/tags';
import {rescanThisMonth, syncSms} from '../sms/sync';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';
import {formatINR} from '../utils/format';
import {MAX_SUGGESTION_LENGTH, MAX_SUGGESTIONS, validateSuggestion} from '../utils/suggestions';
import {findTag, MAX_TAGS, newTagId, validateTag} from '../utils/tags';
import type {Tag as TagItem} from '../utils/tags';

type ModalState =
  | {kind: 'name'}
  | {kind: 'tag'; tag: TagItem | null}
  | {kind: 'suggestion'; text: string | null}
  | null;

type PromptConfig = {title: string; fields: PromptField[]; initial: PromptValues; hint?: string};

const NAME_FIELDS: PromptField[] = [{key: 'name', label: 'Your name', placeholder: 'Your name', maxLength: 30}];
const TAG_FIELDS: PromptField[] = [
  {key: 'label', label: 'Name', placeholder: 'Cook', maxLength: 20},
  {key: 'marker', label: 'Marker you type in the note', placeholder: '(M)', maxLength: 12},
];
const SUGGESTION_FIELDS: PromptField[] = [
  {key: 'text', label: 'Suggestion', placeholder: 'Dinner (M)', maxLength: MAX_SUGGESTION_LENGTH},
];
const TAG_HINT = 'Add the marker to an expense note, like “Dinner (M)”, and Insights will total it separately.';
const SUGGESTION_HINT =
  'It shows as a chip on the Add expense screen. Include a tag marker, like (M), to put the expense straight into that tag.';

function promptConfig(modal: Exclude<ModalState, null>, name: string): PromptConfig {
  if (modal.kind === 'name') return {title: 'Your name', fields: NAME_FIELDS, initial: {name}};
  if (modal.kind === 'tag') {
    return {
      title: modal.tag ? 'Edit tag' : 'New tag',
      fields: TAG_FIELDS,
      initial: {marker: modal.tag?.marker ?? '', label: modal.tag?.label ?? ''},
      hint: TAG_HINT,
    };
  }
  return {
    title: modal.text === null ? 'New suggestion' : 'Edit suggestion',
    fields: SUGGESTION_FIELDS,
    initial: {text: modal.text ?? ''},
    hint: SUGGESTION_HINT,
  };
}

type RowOptions = {value?: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean; first?: boolean};

export default function SettingsScreen() {
  const {colors, mode, toggle} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [name, setName] = useState('');
  const [budget, setBudget] = useState(0);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [smsGranted, setSmsGranted] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [scanning, setScanning] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [savedName, savedBudget, savedTags, savedSuggestions, granted] = await Promise.all([
          getSetting('user_name'),
          getSetting('budget_paise'),
          loadTags(),
          loadSuggestions(),
          PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS),
        ]);
        setName(savedName ?? '');
        setBudget(Number(savedBudget ?? 0));
        setTags(savedTags);
        setSuggestions(savedSuggestions);
        setSmsGranted(granted);
      })();
    }, []),
  );

  // the phone's back button closes the terms page instead of leaving the app
  useEffect(() => {
    if (!termsOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setTermsOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [termsOpen]);

  const saveTagList = async (next: TagItem[]) => {
    await saveTags(next);
    setTags(next);
  };

  const saveSuggestionList = async (next: string[]) => {
    await saveSuggestions(next);
    setSuggestions(next);
  };

  const submitModal = async (values: PromptValues) => {
    if (!modal) return;
    if (modal.kind === 'name') {
      const next = values.name.trim();
      await setSetting('user_name', next);
      setName(next);
    } else if (modal.kind === 'tag') {
      const marker = values.marker.trim();
      const label = values.label.trim();
      const editing = modal.tag;
      const next = editing
        ? tags.map(t => (t.id === editing.id ? {...t, marker, label} : t))
        : [...tags, {id: newTagId(), marker, label}];
      await saveTagList(next);
    } else {
      const text = values.text.trim();
      const original = modal.text;
      const next =
        original === null ? [...suggestions, text] : suggestions.map(s => (s === original ? text : s));
      await saveSuggestionList(next);
    }
    setModal(null);
  };

  const validateModal = (values: PromptValues): string | null => {
    if (!modal) return null;
    if (modal.kind === 'name') return values.name.trim() ? null : 'Please enter your name.';
    if (modal.kind === 'tag') return validateTag(values.marker, values.label, tags, modal.tag?.id);
    return validateSuggestion(values.text, suggestions, modal.text ?? undefined);
  };

  const removeTag = (tag: TagItem) =>
    Alert.alert(`Remove “${tag.label}”?`, 'Your expenses stay as they are. They just stop being grouped under this tag.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setModal(null);
          void saveTagList(tags.filter(t => t.id !== tag.id));
        },
      },
    ]);

  const removeSuggestion = (text: string) =>
    Alert.alert(`Remove “${text}”?`, 'It will no longer show on the Add expense screen.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setModal(null);
          void saveSuggestionList(suggestions.filter(s => s !== text));
        },
      },
    ]);

  const saveBudget = async (paise: number) => {
    await setSetting('budget_paise', String(paise));
    setBudget(paise);
    setBudgetOpen(false);
  };

  const allowSms = async () => {
    const res = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
    ]);
    const result = res[PermissionsAndroid.PERMISSIONS.READ_SMS];
    setSmsGranted(result === 'granted');
    if (result === 'granted') {
      void syncSms();
    } else if (result === 'never_ask_again') {
      Alert.alert('Permission blocked', 'Open your phone settings to allow SMS access for Kharcha.', [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Open settings', onPress: () => void Linking.openSettings()},
      ]);
    }
  };

  const rescan = async () => {
    if (!smsGranted) {
      await allowSms();
      return;
    }
    setScanning(true);
    try {
      await rescanThisMonth();
      Alert.alert('Done', 'Your messages from this month were read again.');
    } finally {
      setScanning(false);
    }
  };

  const confirmDeleteAll = () =>
    Alert.alert(
      'Delete all expenses?',
      'Every expense will be deleted from this phone. This cannot be undone. Your name, budget, tags and suggestions are kept.',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Delete all', style: 'destructive', onPress: () => void deleteAllExpenses()},
      ],
    );

  if (termsOpen) return <TermsView onClose={() => setTermsOpen(false)} />;

  const row = (key: string, icon: React.ReactNode, label: string, opts: RowOptions = {}) => (
    <Pressable
      key={key}
      style={[styles.row, !opts.first && styles.rowBorder]}
      onPress={opts.onPress}
      disabled={!opts.onPress}>
      <View style={styles.iconBox}>{icon}</View>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, opts.danger && {color: colors.danger}]}>{label}</Text>
        {opts.value !== undefined && (
          <Text style={styles.rowValue} numberOfLines={2}>
            {opts.value}
          </Text>
        )}
      </View>
      {opts.right}
    </Pressable>
  );

  const chevron = <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.5} />;
  const icon = (Icon: typeof Tag, danger = false) => (
    <Icon size={18} color={danger ? colors.danger : colors.accent} strokeWidth={1.5} />
  );

  const prompt: PromptConfig = modal ? promptConfig(modal, name) : {title: '', fields: NAME_FIELDS, initial: {name}};
  const editingTag = modal?.kind === 'tag' ? modal.tag : null;
  const editingSuggestion = modal?.kind === 'suggestion' ? modal.text : null;
  let onDelete: (() => void) | undefined;
  if (editingTag) onDelete = () => removeTag(editingTag);
  else if (editingSuggestion !== null) onDelete = () => removeSuggestion(editingSuggestion);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.appBar}>
        <Text style={styles.appTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.overline}>PROFILE</Text>
        <View style={styles.card}>
          {row('name', icon(User), 'Name', {
            first: true,
            value: name || 'Not set',
            onPress: () => setModal({kind: 'name'}),
            right: chevron,
          })}
        </View>

        <Text style={styles.overline}>APPEARANCE</Text>
        <View style={styles.card}>
          {row('dark', icon(Moon), 'Dark mode', {
            first: true,
            right: (
              <Switch
                value={mode === 'dark'}
                onValueChange={toggle}
                trackColor={{false: colors.border, true: colors.accentStrong}}
                thumbColor={colors.white}
              />
            ),
          })}
        </View>

        <Text style={styles.overline}>BUDGET</Text>
        <View style={styles.card}>
          {row('budget', icon(Wallet), 'Monthly budget', {
            first: true,
            value: budget > 0 ? formatINR(budget) : 'Not set',
            onPress: () => setBudgetOpen(true),
            right: chevron,
          })}
        </View>

        <Text style={styles.overline}>TAGS</Text>
        <Text style={styles.help}>
          Track things separately, like a cook, a driver or a hobby. Add a tag's marker to an expense note and Insights
          shows its total in its own card.
        </Text>
        <View style={styles.card}>
          {tags.map((t, i) =>
            row(t.id, icon(Tag), t.label, {
              first: i === 0,
              onPress: () => setModal({kind: 'tag', tag: t}),
              right: (
                <View style={styles.markerPill}>
                  <Text style={styles.markerText}>{t.marker}</Text>
                </View>
              ),
            }),
          )}
          {tags.length < MAX_TAGS &&
            row('add-tag', icon(Plus), 'Add a tag', {
              first: tags.length === 0,
              onPress: () => setModal({kind: 'tag', tag: null}),
            })}
        </View>

        <Text style={styles.overline}>QUICK SUGGESTIONS</Text>
        <Text style={styles.help}>
          These chips show on the Add expense screen. Include a tag's marker, like “Dinner (M)”, and tapping the chip puts
          the expense straight into that tag.
        </Text>
        <View style={styles.card}>
          {suggestions.map((s, i) => {
            const tag = findTag(s, tags);
            return row(`s:${s}`, icon(Pencil), s, {
              first: i === 0,
              value: tag ? `Counts under ${tag.label}` : undefined,
              onPress: () => setModal({kind: 'suggestion', text: s}),
            });
          })}
          {suggestions.length < MAX_SUGGESTIONS &&
            row('add-suggestion', icon(Plus), 'Add a suggestion', {
              first: suggestions.length === 0,
              onPress: () => setModal({kind: 'suggestion', text: null}),
            })}
        </View>

        <Text style={styles.overline}>SMS</Text>
        <View style={styles.card}>
          {row('sms', icon(MessageSquare), 'SMS access', {
            first: true,
            value: smsGranted ? 'Allowed. Bank and UPI spends are added automatically.' : 'Not allowed',
            right: smsGranted ? undefined : (
              <Pressable style={styles.allowBtn} onPress={allowSms}>
                <Text style={styles.allowText}>Allow</Text>
              </Pressable>
            ),
          })}
          {row('rescan', icon(RefreshCw), 'Read messages again', {
            value: 'Looks through this month’s messages once more',
            onPress: scanning ? undefined : rescan,
            right: scanning ? <ActivityIndicator color={colors.accent} /> : undefined,
          })}
        </View>

        <Text style={styles.overline}>DATA</Text>
        <View style={styles.card}>
          {row('delete', icon(Trash2, true), 'Delete all expenses', {
            first: true,
            danger: true,
            value: 'Removes every expense from this phone',
            onPress: confirmDeleteAll,
          })}
        </View>

        <Text style={styles.overline}>ABOUT</Text>
        <View style={styles.card}>
          {row('terms', icon(FileText), 'Terms & Conditions', {first: true, onPress: () => setTermsOpen(true), right: chevron})}
        </View>
        <Text style={styles.footer}>Your data stays on this phone. No account, no internet.</Text>
      </ScrollView>

      <PromptModal
        visible={modal !== null}
        title={prompt.title}
        fields={prompt.fields}
        initial={prompt.initial}
        hint={prompt.hint}
        validate={validateModal}
        onSave={submitModal}
        onClose={() => setModal(null)}
        onDelete={onDelete}
      />
      <BudgetModal visible={budgetOpen} currentPaise={budget} onClose={() => setBudgetOpen(false)} onSave={saveBudget} />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {flex: 1, backgroundColor: colors.background},
    appBar: {height: 56, paddingHorizontal: spacing.lg, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border},
    appTitle: {...type.headlineLg, color: colors.text},
    content: {padding: spacing.lg, paddingBottom: spacing.xl, gap: 8},

    overline: {...type.labelSm, color: colors.textMuted, letterSpacing: 1, fontWeight: '600', marginTop: 12, paddingHorizontal: 4},
    help: {...type.bodySm, color: colors.textMuted, paddingHorizontal: 4},
    card: {backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, overflow: 'hidden'},
    row: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14},
    rowBorder: {borderTopWidth: 1, borderTopColor: colors.border},
    iconBox: {width: 32, height: 32, borderRadius: radius.md, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center'},
    rowText: {flex: 1},
    rowLabel: {...type.bodyMd, color: colors.text, fontWeight: '500'},
    rowValue: {...type.bodySm, color: colors.textMuted, marginTop: 2},

    markerPill: {backgroundColor: colors.tag, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3},
    markerText: {...type.labelMd, color: colors.tagText},
    allowBtn: {backgroundColor: colors.accentStrong, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.md},
    allowText: {...type.labelMd, color: colors.white},
    footer: {...type.bodySm, color: colors.textMuted, textAlign: 'center', marginTop: 12},
  });