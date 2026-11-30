import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StatusBar, View} from 'react-native';
import {DefaultTheme, NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {getSetting, initDb} from './src/db';
import TabNavigator from './src/TabNavigator';
import AddExpenseScreen from './src/screens/AddExpenseScreen';
import KharchaDetailScreen from './src/screens/KharchaDetailScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import {darkColors} from './src/theme';
import {Mode, ThemeProvider, useTheme} from './src/theme/ThemeContext';
import type {RootStackParamList} from './src/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

type RootProps = {onboarded: boolean; onFinish: () => void};

function Root({onboarded, onFinish}: RootProps) {
  const {mode, colors} = useTheme();
  const navTheme = {
    ...DefaultTheme,
    colors: {...DefaultTheme.colors, background: colors.background},
  };

  return (
    <>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
      {onboarded ? (
        <NavigationContainer theme={navTheme}>
          <Stack.Navigator
            screenOptions={{headerShown: false, contentStyle: {backgroundColor: colors.background}}}>
            <Stack.Screen name="Tabs" component={TabNavigator} />
            <Stack.Screen name="Add" component={AddExpenseScreen} options={{animation: 'slide_from_bottom'}} />
            <Stack.Screen name="Detail" component={KharchaDetailScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <WelcomeScreen onDone={onFinish} />
      )}
    </>
  );
}

export default function App() {
  const [initialMode, setInitialMode] = useState<Mode | null>(null);
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    void (async () => {
      await initDb();
      const [theme, name, accepted] = await Promise.all([
        getSetting('theme'),
        getSetting('user_name'),
        getSetting('terms_accepted'),
      ]);
      setInitialMode(theme === 'light' ? 'light' : 'dark');
      setOnboarded(Boolean(name) && accepted === '1');
    })();
  }, []);

  if (initialMode === null || onboarded === null) {
    return (
      <View style={{flex: 1, backgroundColor: darkColors.background, justifyContent: 'center'}}>
        <ActivityIndicator color={darkColors.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode={initialMode}>
        <Root onboarded={onboarded} onFinish={() => setOnboarded(true)} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}