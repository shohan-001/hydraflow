import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/colors';
import { formatTime24To12 } from '../utils/hydrationMath';

interface TimeStepperProps {
  label: string;
  hour: number;
  minute: number;
  stepMinutes?: number;
  onChange: (hour: number, minute: number) => void;
}

export const TimeStepper: React.FC<TimeStepperProps> = ({
  label,
  hour,
  minute,
  stepMinutes = 30,
  onChange,
}) => {
  const adjust = (delta: number) => {
    const total = (hour * 60 + minute + delta + 1440) % 1440;
    onChange(Math.floor(total / 60), total % 60);
  };

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.controls}>
        <Pressable
          onPress={() => adjust(-stepMinutes)}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
          accessibilityLabel={`Decrease ${label}`}
        >
          <Ionicons name="remove" size={16} color={COLORS.oceanDeep} />
        </Pressable>
        <Text style={styles.timeText}>{formatTime24To12(hour, minute)}</Text>
        <Pressable
          onPress={() => adjust(stepMinutes)}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
          accessibilityLabel={`Increase ${label}`}
        >
          <Ionicons name="add" size={16} color={COLORS.oceanDeep} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPressed: {
    opacity: 0.7,
  },
  timeText: {
    minWidth: 78,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.oceanDeep,
    fontVariant: ['tabular-nums'],
  },
});
