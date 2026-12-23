import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/colors';
import { CupPreset, VolumeUnit } from '../types/hydration';
import { formatVolume } from '../utils/hydrationMath';

interface QuickAddGridProps {
  presets: CupPreset[];
  unit: VolumeUnit;
  canUndo: boolean;
  onAddPreset: (preset: CupPreset) => void;
  onOpenCustom: () => void;
  onUndo: () => void;
}

export const QuickAddGrid: React.FC<QuickAddGridProps> = ({
  presets,
  unit,
  canUndo,
  onAddPreset,
  onOpenCustom,
  onUndo,
}) => {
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
                color={COLORS.textSecondary}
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
            <Ionicons name="add" size={15} color={COLORS.oceanPrimary} />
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
                color={COLORS.oceanPrimary}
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

const styles = StyleSheet.create({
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
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipPrimary: {
    backgroundColor: COLORS.surfaceTint,
    borderColor: COLORS.iceMist,
  },
  chipButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.oceanDeep,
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
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.oceanPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cardPressed: {
    backgroundColor: COLORS.surfaceSoft,
    transform: [{ scale: 0.98 }],
  },
  pressed: {
    opacity: 0.75,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
  },
  amountText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  labelText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
