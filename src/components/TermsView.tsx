import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Colors, radius, spacing, type } from '../theme';
import { useTheme } from '../theme/ThemeContext';

const SECTIONS: { title: string; body: string }[] = [
    {
        title: '1. What this app is',
        body: 'Kharcha is a personal expense tracker. It helps you record and view your spending. It is not a bank, and it does not give financial, tax or legal advice.',
    },
    {
        title: '2. Your data stays on your phone',
        body: 'Your expenses, notes and settings are saved only in the app\'s database on this phone. There is no account and no server, and the app does not send your data anywhere.',
    },
    {
        title: '3. SMS access',
        body: 'If you allow SMS permission, the app reads the messages on your phone to find bank and UPI spends. It saves the amount, merchant, time and the text of the messages it recognises as spending, so you can see the original. Other messages are not saved. You can remove the permission at any time in your phone settings.',
    },
    {
        title: '4. Accuracy',
        body: 'Messages are read automatically, so the app can make mistakes, such as a wrong name or amount, or a missed payment. Please check important entries yourself. Your bank statement is the official record.',
    },
    {
        title: '5. Your responsibility',
        body: 'Keep your phone secure. If you uninstall the app or clear its data, your expenses are deleted and cannot be recovered.',
    },
    {
        title: '6. No warranty',
        body: 'The app is provided as it is, without any warranty. The developer is not responsible for any loss or damage from using it.',
    },
    {
        title: '7. Changes',
        body: 'These terms may change in future versions of the app. You may be asked to accept them again.',
    },
];

type Props = { onClose: () => void };

export default function TermsView({ onClose }: Props) {
    const { colors } = useTheme();
    const styles = useMemo(() => makeStyles(colors), [colors]);

    return (
        <SafeAreaView style={styles.screen}>
            <View style={styles.topBar}>
                <Pressable hitSlop={12} onPress={onClose}>
                    <ArrowLeft size={24} color={colors.text} strokeWidth={1.5} />
                </Pressable>
                <Text style={styles.topTitle}>Terms & Conditions</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.updated}>Last updated: 30 November 2026</Text>
                {SECTIONS.map(s => (
                    <View key={s.title} style={styles.section}>
                        <Text style={styles.sectionTitle}>{s.title}</Text>
                        <Text style={styles.body}>{s.body}</Text>
                    </View>
                ))}
            </ScrollView>

            <View style={styles.footer}>
                <Pressable style={styles.button} onPress={onClose}>
                    <Text style={styles.buttonText}>Back</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const makeStyles = (colors: Colors) =>
    StyleSheet.create({
        screen: { flex: 1, backgroundColor: colors.background },
        topBar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg },
        topTitle: { ...type.headlineSm, color: colors.text, marginLeft: spacing.md },
        content: { padding: spacing.lg, gap: 16 },
        updated: { ...type.bodySm, color: colors.textMuted },
        section: { gap: 4 },
        sectionTitle: { ...type.headlineSm, color: colors.text },
        body: { ...type.bodyMd, color: colors.textMuted },
        footer: { padding: spacing.lg },
        button: { height: 48, borderRadius: radius.lg, backgroundColor: colors.accentStrong, alignItems: 'center', justifyContent: 'center' },
        buttonText: { ...type.headlineSm, color: colors.white },
    });