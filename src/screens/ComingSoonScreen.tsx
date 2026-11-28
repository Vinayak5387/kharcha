import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { Colors, type } from '../theme';
import { useTheme } from '../theme/ThemeContext';

export default function ComingSoonScreen() {
    const { colors } = useTheme();
    const styles = useMemo(() => makeStyles(colors), [colors]);
    const route = useRoute();

    return (
        <SafeAreaView style={styles.screen} edges={['top']}>
            <View style={styles.center}>
                <Text style={styles.title}>{route.name}</Text>
                <Text style={styles.sub}>Coming soon</Text>
            </View>
        </SafeAreaView>
    );
}

const makeStyles = (colors: Colors) =>
    StyleSheet.create({
        screen: { flex: 1, backgroundColor: colors.background },
        center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
        title: { ...type.headlineLg, color: colors.text },
        sub: { ...type.bodyMd, color: colors.textMuted, marginTop: 4 },
    });