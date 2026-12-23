import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GlassSurface } from './GlassSurface';
import { RADII, ThemeColors } from '../theme/colors';
import { CupPreset, VolumeUnit } from '../types/hydration';
import { formatVolume } from '../utils/hydrationMath';

interface QuickAddGridProps {
  presets: CupPreset[];
  unit: VolumeUnit;
  theme: ThemeColors;
  canUndo: boolean;
  onAddPreset: (preset: CupPreset) => void;
  onOpenCustom: () => void;
  onUndo: () => void;
}

export const QuickAddGrid: React.FC<QuickAddGridProps> = ({
  presets,
  unit,
  theme,
  canUndo,
  onAddPreset,
  onOpenCustom,
  onUndo,
}) => {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Quick Add</Text>
        <View style={styles.headerActions}>
          {canUndo && (
            <Pressable
              onPress={onUndo}
              style={({ pressed }) => [
                styles.chipButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="arrow-undo-outline"
                size={14}
                color={theme.textSecondary}
              />
              <Text style={styles.chipButtonText}>Undo</Text>
            </Pressable>
          )}
          <Pressable
            onPress={onOpenCustom}
            style={({ pressed }) => [
              styles.chipButton,
              styles.chipPrimary,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="add"
              size={15}
              color={theme.isDark ? '#060D17' : '#FFFFFF'}
            />
            <Text style={styles.chipPrimaryText}>Custom</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.grid}>
        {presets.map((preset) => (
          <Pressable
            key={preset.id}
            onPress={() => onAddPreset(preset)}
            style={({ pressed }) => [
              styles.cardWrap,
              pressed && styles.cardPressed,
            ]}
          >
            <GlassSurface
              theme={theme}
              borderRadius={RADII.lg}
              contentStyle={styles.cardContent}
            >
              <View style={styles.cardTop}>
                <Ionicons
                  name={preset.icon}
                  size={20}
                  color={theme.oceanPrimary}
                />
                <Ionicons name="add" size={16} color={theme.textMuted} />
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.amountText}>
                  +{formatVolume(preset.amountMl, unit)}
                </Text>
                <Text style={styles.labelText} numberOfLines={1}>
                  {preset.label}
                </Text>
              </View>
            </GlassSurface>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    container: {
      gap: 12,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: theme.textMuted,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    chipButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: RADII.pill,
      backgroundColor: theme.glassFill,
      borderWidth: 1,
      borderColor: theme.glassBorder,
    },
    chipPrimary: {
      backgroundColor: theme.textPrimary,
      borderColor: theme.textPrimary,
    },
    chipButtonText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    chipPrimaryText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.isDark ? '#060D17' : '#FFFFFF',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    cardWrap: {
      width: '48.2%',
      flexGrow: 1,
    },
    cardContent: {
      paddingVertical: 15,
      paddingHorizontal: 15,
      gap: 12,
    },
    cardPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.97 }],
    },
    pressed: {
      opacity: 0.72,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cardBody: {
      gap: 2,
    },
    amountText: {
      fontSize: 18,
      fontWeight: '800',
      letterSpacing: -0.4,
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    labelText: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.textSecondary,
    },
  });
