import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BarChart3, Home, Receipt, SlidersHorizontal } from 'lucide-react-native';
import HomeScreen from './screens/HomeScreen';
import ComingSoonScreen from './screens/ComingSoonScreen';
import InsightsScreen from './screens/InsightsScreen';
import { type } from './theme';
import { useTheme } from './theme/ThemeContext';
import type { TabParamList } from './navigation';
import KharchaScreen from './screens/KharchaScreen';
import SettingsScreen from './screens/SettingsScreen';

const Tab = createBottomTabNavigator<TabParamList>();

const ICONS = {
    Home,
    Kharcha: Receipt,
    Insights: BarChart3,
    Settings: SlidersHorizontal,
};

export default function TabNavigator() {
    const { colors } = useTheme();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => {
                const Icon = ICONS[route.name];
                return {
                    headerShown: false,
                    sceneStyle: { backgroundColor: colors.background },
                    tabBarHideOnKeyboard: true,
                    tabBarActiveTintColor: colors.accent,
                    tabBarInactiveTintColor: colors.textMuted,
                    tabBarLabelStyle: { ...type.bodySm, fontWeight: '500' },
                    tabBarStyle: {
                        backgroundColor: colors.card,
                        borderTopColor: colors.border,
                        borderTopWidth: 1,
                        height: 80,
                        paddingBottom: 10,
                        paddingTop: 10,
                    },
                    tabBarIcon: ({ color }) => <Icon size={22} color={color} strokeWidth={1.5} />,
                };
            }}>
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen name="Kharcha" component={KharchaScreen} />
            <Tab.Screen name="Insights" component={InsightsScreen} />
            <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
    );
}