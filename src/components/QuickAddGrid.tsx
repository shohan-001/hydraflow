import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
            <Ionicons name="add" size={15} color={theme.oceanDeep} />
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
              styles.card,
              pressed && styles.cardPressed,
            ]}
          >
            <View style={styles.iconCircle}>
              <Ionicons
                name={preset.icon}
                size={22}
                color={theme.oceanDeep}
              />
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.amountText}>
                +{formatVolume(preset.amountMl, unit)}
              </Text>
              <Text style={styles.labelText} numberOfLines={1}>
                {preset.label}
              </Text>
            </View>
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
      fontSize: 16,
      fontWeight: '700',
      color: theme.textPrimary,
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
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
    },
    chipPrimary: {
      backgroundColor: theme.surfaceTint,
      borderColor: theme.iceMist,
    },
    chipButtonText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    chipPrimaryText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.oceanDeep,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    card: {
      width: '48.3%',
      flexGrow: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: theme.surface,
      borderRadius: RADII.lg,
      paddingVertical: 14,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: theme.oceanPrimary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: theme.isDark ? 0.14 : 0.06,
      shadowRadius: 10,
      elevation: 2,
    },
    cardPressed: {
      backgroundColor: theme.surfaceSoft,
      transform: [{ scale: 0.98 }],
    },
    pressed: {
      opacity: 0.75,
    },
    iconCircle: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: theme.surfaceTint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardBody: {
      flex: 1,
    },
    amountText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    labelText: {
      fontSize: 12,
      color: theme.textSecondary,
      marginTop: 2,
    },
  });
