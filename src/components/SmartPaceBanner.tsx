import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/colors';
import { HydrationPaceEvaluation, VolumeUnit } from '../types/hydration';
import { formatVolume } from '../utils/hydrationMath';

interface SmartPaceBannerProps {
  pace: HydrationPaceEvaluation;
  unit: VolumeUnit;
  onQuickCatchUp?: (amountMl: number) => void;
}

const STATUS_STYLE = {
  goal_reached: {
    bg: COLORS.successSoft,
    border: '#A7F3D0',
    accent: COLORS.success,
    icon: 'checkmark-circle' as const,
  },
  ahead: {
    bg: COLORS.tealSoft,
    border: '#99F6E4',
    accent: COLORS.teal,
    icon: 'sparkles' as const,
  },
  on_track: {
    bg: COLORS.surfaceTint,
    border: '#BAE6FD',
    accent: COLORS.oceanPrimary,
    icon: 'water' as const,
  },
  behind: {
    bg: COLORS.amberSoft,
    border: '#FDE68A',
    accent: COLORS.amber,
    icon: 'notifications-outline' as const,
  },
  quiet_hours: {
    bg: '#EEF4FA',
    border: '#D5E4F0',
    accent: COLORS.textSecondary,
    icon: 'moon-outline' as const,
  },
};

export const SmartPaceBanner: React.FC<SmartPaceBannerProps> = ({
  pace,
  unit,
  onQuickCatchUp,
}) => {
  const palette = STATUS_STYLE[pace.status];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: '#FFFFFF' }]}>
          <Ionicons name={palette.icon} size={20} color={palette.accent} />
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.headline, { color: palette.accent }]}>
            {pace.headline}
          </Text>
          <Text style={styles.message}>{pace.message}</Text>
        </View>
      </View>

      {pace.status === 'behind' && pace.suggestedSipMl > 0 && onQuickCatchUp && (
        <Pressable
          onPress={() => onQuickCatchUp(pace.suggestedSipMl)}
          style={({ pressed }) => [
            styles.catchUpBtn,
            pressed && styles.catchUpBtnPressed,
          ]}
        >
          <Ionicons name="add-circle" size={16} color="#FFFFFF" />
          <Text style={styles.catchUpText}>
            Log {formatVolume(pace.suggestedSipMl, unit)} now
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  textWrap: {
    flex: 1,
  },
  headline: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textPrimary,
  },
  catchUpBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.amber,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  catchUpBtnPressed: {
    opacity: 0.85,
  },
  catchUpText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
