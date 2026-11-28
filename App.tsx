import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StatusBar, View} from 'react-native';
import {DefaultTheme, NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {getSetting, initDb} from './src/db';
import HomeScreen from './src/screens/HomeScreen';
import AddExpenseScreen from './src/screens/AddExpenseScreen';
import {darkColors} from './src/theme';
import {Mode, ThemeProvider, useTheme} from './src/theme/ThemeContext';
import type {RootStackParamList} from './src/navigation';
import TabNavigator from './src/TabNavigator';
import KharchaDetailScreen from './src/screens/KharchaDetailScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function Root() {
  const {mode, colors} = useTheme();
  const navTheme = {
    ...DefaultTheme,
    colors: {...DefaultTheme.colors, background: colors.background},
  };

  return (
    <>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator
          screenOptions={{headerShown: false, contentStyle: {backgroundColor: colors.background}}}>
          <Stack.Screen name="Tabs" component={TabNavigator} />
          <Stack.Screen name="Add" component={AddExpenseScreen} options={{animation: 'slide_from_bottom'}} />
          <Stack.Screen name="Detail" component={KharchaDetailScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

export default function App() {
  const [initialMode, setInitialMode] = useState<Mode | null>(null);

  useEffect(() => {
    initDb()
      .then(() => getSetting('theme'))
      .then(saved => setInitialMode(saved === 'light' ? 'light' : 'dark'));
  }, []);

  if (!initialMode) {
    return (
      <View style={{flex: 1, backgroundColor: darkColors.background, justifyContent: 'center'}}>
        <ActivityIndicator color={darkColors.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode={initialMode}>
        <Root />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}