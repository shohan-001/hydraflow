import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurTargetView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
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
import {
  AmbientBackdrop,
  GlassBlurTargetContext,
  GlassSurface,
} from './src/components/GlassSurface';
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
  const blurTargetRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (!isLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <AmbientBackdrop theme={theme} />
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={theme.oceanPrimary} />
        <Text style={styles.loadingText}>Preparing HydraFlow…</Text>
      </View>
    );
  }

  return (
    <GlassBlurTargetContext.Provider value={blurTargetRef}>
      <View style={styles.root}>
        {Platform.OS === 'web' ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <AmbientBackdrop theme={theme} />
          </View>
        ) : (
          <BlurTargetView
            ref={blurTargetRef}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <AmbientBackdrop theme={theme} />
          </BlurTargetView>
        )}

        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <View style={styles.content}>
            {activeTab === 'today' && <TodayScreen />}
            {activeTab === 'history' && <HistoryScreen />}
            {activeTab === 'settings' && <SettingsScreen />}
          </View>
        </SafeAreaView>

        <LinearGradient
          pointerEvents="none"
          colors={[
            theme.isDark ? 'rgba(6, 17, 31, 0)' : 'rgba(224, 242, 247, 0)',
            theme.isDark ? 'rgba(6, 17, 31, 0.88)' : 'rgba(224, 242, 247, 0.92)',
            theme.backdropGradEnd,
          ]}
          locations={[0, 0.55, 1]}
          style={[
            styles.bottomScrim,
            { height: Math.max(insets.bottom, 12) + 92 },
          ]}
        />

        <View
          pointerEvents="box-none"
          style={[
            styles.floatingDockWrap,
            { bottom: Math.max(insets.bottom, 12) + 4 },
          ]}
        >
          <GlassSurface
            theme={theme}
            strong
            intensity={theme.isDark ? 48 : 56}
            borderRadius={28}
            style={styles.floatingDock}
            contentStyle={styles.tabBar}
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={({ pressed }) => [
                    styles.tabItem,
                    isActive && styles.tabItemActive,
                    pressed && { opacity: 0.72 },
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                >
                  <Ionicons
                    name={isActive ? tab.activeIcon : tab.icon}
                    size={21}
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
          </GlassSurface>
        </View>
      </View>
    </GlassBlurTargetContext.Provider>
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
    safeArea: {
      flex: 1,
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
    bottomScrim: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
    },
    floatingDockWrap: {
      position: 'absolute',
      left: 20,
      right: 20,
      alignItems: 'center',
    },
    floatingDock: {
      width: '100%',
      ...(Platform.OS === 'ios'
        ? {
            shadowOpacity: theme.isDark ? 0.45 : 0.14,
            shadowRadius: 24,
          }
        : { elevation: 0 }),
    },
    tabBar: {
      flexDirection: 'row',
      paddingVertical: 7,
      paddingHorizontal: 8,
      gap: 4,
    },
    tabItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 7,
      borderRadius: 22,
      gap: 3,
    },
    tabItemActive: {
      backgroundColor: theme.surfaceTint,
    },
    tabLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.textMuted,
      letterSpacing: 0.1,
    },
    tabLabelActive: {
      color: theme.oceanDeep,
      fontWeight: '700',
    },
  });
