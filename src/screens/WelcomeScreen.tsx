import React, {useEffect, useMemo, useState} from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Check, Lock} from 'lucide-react-native';
import {setSetting} from '../db';
import TermsView from '../components/TermsView';
import {Colors, radius, spacing, type} from '../theme';
import {useTheme} from '../theme/ThemeContext';
import KharchaLogo from '../assets/kharcha_logo.svg';

type Props = {onDone: () => void};

export default function WelcomeScreen({onDone}: Props) {
  const {colors} = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [name, setName] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const canContinue = name.trim().length > 0 && accepted && !busy;

  // the phone's back button closes the terms page instead of leaving the app
  useEffect(() => {
    if (!termsOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setTermsOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [termsOpen]);

  const submit = async () => {
    if (!canContinue) return;
    setBusy(true);
    try {
      await setSetting('user_name', name.trim());
      await setSetting('terms_accepted', '1');
      onDone();
    } catch {
      setBusy(false);
      Alert.alert('Could not continue', 'Something went wrong. Please try again.');
    }
  };

  if (termsOpen) return <TermsView onClose={() => setTermsOpen(false)} />;

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.logo}>
            <KharchaLogo width={150} height={40} />
          </View>

          <Text style={styles.title}>Welcome to Kharcha</Text>
          <Text style={styles.sub}>Track your spending, privately. Everything stays on this phone.</Text>

          <Text style={styles.label}>What should we call you?</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={colors.textMuted}
            maxLength={30}
            autoCapitalize="words"
            returnKeyType="done"
          />

          <Pressable
            style={styles.termsRow}
            onPress={() => setAccepted(a => !a)}
            accessibilityRole="checkbox"
            accessibilityState={{checked: accepted}}>
            <View style={[styles.checkbox, accepted && styles.checkboxOn]}>
              {accepted && <Check size={14} color={colors.white} strokeWidth={3} />}
            </View>
            <Text style={styles.termsText}>
              I agree to the{' '}
              <Text style={styles.link} onPress={() => setTermsOpen(true)}>
                Terms & Conditions
              </Text>
            </Text>
          </Pressable>

          <Pressable
            style={[styles.button, !canContinue && styles.buttonOff]}
            onPress={submit}
            disabled={!canContinue}>
            <Text style={styles.buttonText}>Continue</Text>
          </Pressable>

          <View style={styles.note}>
            <Lock size={14} color={colors.textMuted} strokeWidth={1.5} />
            <Text style={styles.muted}>No account or password needed</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    flex: {flex: 1},
    screen: {flex: 1, backgroundColor: colors.background},
    content: {flexGrow: 1, justifyContent: 'center', padding: spacing.lg + 4},
    logo: {alignItems: 'flex-start', marginBottom: 28},
    title: {...type.headlineLg, color: colors.text},
    sub: {...type.bodyMd, color: colors.textMuted, marginTop: 6, marginBottom: 32},
    label: {...type.labelMd, color: colors.textMuted, marginBottom: 8},
    input: {backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 14, ...type.bodyMd, color: colors.text},
    termsRow: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, marginBottom: 24},
    checkbox: {width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center'},
    checkboxOn: {backgroundColor: colors.accentStrong, borderColor: colors.accentStrong},
    termsText: {...type.bodyMd, color: colors.text, flex: 1},
    link: {color: colors.accent, fontWeight: '600', textDecorationLine: 'underline'},
    button: {height: 52, borderRadius: radius.lg, backgroundColor: colors.accentStrong, alignItems: 'center', justifyContent: 'center'},
    buttonOff: {opacity: 0.4},
    buttonText: {...type.headlineSm, color: colors.white},
    note: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20},
    muted: {...type.bodySm, color: colors.textMuted},
  });