import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HydrationProvider, useHydration } from './src/context/HydrationContext';
import { TodayScreen } from './src/screens/TodayScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ThemeColors } from './src/theme/colors';

type TabKey = 'today' | 'history' | 'settings';

const TABS: {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'today', label: 'Today', icon: 'water-outline', activeIcon: 'water' },
  {
    key: 'history',
    label: 'History',
    icon: 'bar-chart-outline',
    activeIcon: 'bar-chart',
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: 'options-outline',
    activeIcon: 'options',
  },
];

const AppShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const { isLoaded, isDark, theme } = useHydration();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (!isLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={theme.oceanPrimary} />
        <Text style={styles.loadingText}>Preparing HydraFlow…</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={styles.content}>
        {activeTab === 'today' && <TodayScreen />}
        {activeTab === 'history' && <HistoryScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </View>

      <View
        style={[
          styles.tabBar,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && { opacity: 0.7 },
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <View
                style={[
                  styles.tabIndicator,
                  isActive && styles.tabIndicatorActive,
                ]}
              />
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={22}
                color={isActive ? theme.oceanPrimary : theme.textMuted}
              />
              <Text
                style={[styles.tabLabel, isActive && styles.tabLabelActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <HydrationProvider>
        <AppShell />
      </HydrationProvider>
    </SafeAreaProvider>
  );
}

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flex: 1,
    },
    loadingContainer: {
      flex: 1,
      backgroundColor: theme.background,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
    },
    loadingText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textSecondary,
      letterSpacing: -0.1,
    },
    tabBar: {
      flexDirection: 'row',
      backgroundColor: theme.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
      paddingTop: 6,
      paddingHorizontal: 16,
    },
    tabItem: {
      flex: 1,
      alignItems: 'center',
      gap: 4,
      paddingTop: 2,
    },
    tabIndicator: {
      width: 22,
      height: 3,
      borderRadius: 999,
      backgroundColor: 'transparent',
      marginBottom: 4,
    },
    tabIndicatorActive: {
      backgroundColor: theme.oceanPrimary,
    },
    tabLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.textMuted,
      letterSpacing: 0.1,
    },
    tabLabelActive: {
      color: theme.textPrimary,
      fontWeight: '700',
    },
  });
