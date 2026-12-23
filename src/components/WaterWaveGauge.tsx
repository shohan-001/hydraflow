import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { ThemeColors } from '../theme/colors';
import { VolumeUnit } from '../types/hydration';
import { formatVolume } from '../utils/hydrationMath';

interface WaterWaveGaugeProps {
  currentMl: number;
  goalMl: number;
  unit: VolumeUnit;
  theme: ThemeColors;
  size?: number;
}

/**
 * Generates a seamless 2-period sine wave path spanning `width = 2 * innerSize`
 * so translating horizontally from `0` to `-innerSize` loops seamlessly.
 */
function buildSeamlessWavePath(
  cycleWidth: number,
  totalHeight: number,
  amplitude: number,
  baseY: number,
  phaseOffset = 0
): string {
  const totalWidth = cycleWidth * 2;
  const steps = 48;
  const points: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * totalWidth;
    const angle = (x / cycleWidth) * Math.PI * 2 + phaseOffset;
    const y = baseY + Math.sin(angle) * amplitude;
    points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }

  points.push(`L ${totalWidth} ${totalHeight}`);
  points.push(`L 0 ${totalHeight}`);
  points.push('Z');
  return points.join(' ');
}

export const WaterWaveGauge: React.FC<WaterWaveGaugeProps> = ({
  currentMl,
  goalMl,
  unit,
  theme,
  size = 244,
}) => {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const safeGoal = Math.max(500, goalMl);
  const clampedRatio = Math.min(1, Math.max(0, currentMl / safeGoal));
  const percent = Math.round((currentMl / safeGoal) * 100);
  const remainingMl = Math.max(0, safeGoal - currentMl);

  const ringStroke = 8;
  const ringGap = 8;
  const innerSize = size - (ringStroke + ringGap) * 2;
  const radius = (size - ringStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clampedRatio);

  const waveShiftFront = useRef(new Animated.Value(0)).current;
  const waveShiftBack = useRef(new Animated.Value(0)).current;
  const levelAnim = useRef(new Animated.Value(clampedRatio)).current;

  useEffect(() => {
    const frontLoop = Animated.loop(
      Animated.timing(waveShiftFront, {
        toValue: 1,
        duration: 3400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const backLoop = Animated.loop(
      Animated.timing(waveShiftBack, {
        toValue: 1,
        duration: 5000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    frontLoop.start();
    backLoop.start();

    return () => {
      frontLoop.stop();
      backLoop.stop();
    };
  }, [waveShiftFront, waveShiftBack]);

  useEffect(() => {
    Animated.spring(levelAnim, {
      toValue: clampedRatio,
      damping: 18,
      stiffness: 90,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [clampedRatio, levelAnim]);

  const frontTranslateX = waveShiftFront.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -innerSize],
  });

  const backTranslateX = waveShiftBack.interpolate({
    inputRange: [0, 1],
    outputRange: [-innerSize, 0],
  });

  const waveHeight = innerSize + 44;
  const waveTranslateY = levelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [innerSize - 6, -18],
  });

  const frontPath = buildSeamlessWavePath(innerSize, waveHeight, 8, 16, 0);
  const backPath = buildSeamlessWavePath(
    innerSize,
    waveHeight,
    7,
    14,
    Math.PI * 0.75
  );

  const isWaveBehindCenter = clampedRatio >= 0.56;
  const useLightReadout = isWaveBehindCenter || theme.isDark;

  return (
    <View style={[styles.outerWrap, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={theme.aqua} />
            <Stop offset="100%" stopColor={theme.oceanPrimary} />
          </SvgLinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={theme.surfaceTint}
          strokeWidth={ringStroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ringGrad)"
          strokeWidth={ringStroke}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      <View
        style={[
          styles.vessel,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveLayer,
            {
              width: innerSize * 2,
              height: waveHeight,
              transform: [
                { translateX: backTranslateX },
                { translateY: waveTranslateY },
              ],
            },
          ]}
        >
          <Svg width={innerSize * 2} height={waveHeight}>
            <Path
              d={backPath}
              fill={theme.isDark ? '#38BDF8' : theme.seafoam}
              opacity={theme.isDark ? 0.35 : 0.55}
            />
          </Svg>
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveLayer,
            {
              width: innerSize * 2,
              height: waveHeight,
              transform: [
                { translateX: frontTranslateX },
                { translateY: waveTranslateY },
              ],
            },
          ]}
        >
          <Svg width={innerSize * 2} height={waveHeight}>
            <Defs>
              <SvgLinearGradient id="waterFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop
                  offset="0%"
                  stopColor={theme.isDark ? '#38BDF8' : theme.aqua}
                  stopOpacity="0.9"
                />
                <Stop
                  offset="55%"
                  stopColor={theme.isDark ? '#0284C7' : theme.cerulean}
                  stopOpacity="0.96"
                />
                <Stop
                  offset="100%"
                  stopColor={theme.isDark ? '#075985' : theme.oceanDeep}
                  stopOpacity="1"
                />
              </SvgLinearGradient>
            </Defs>
            <Path d={frontPath} fill="url(#waterFill)" />
          </Svg>
        </Animated.View>

        <View style={styles.centerContent}>
          <View
            style={[
              styles.readoutBackdrop,
              isWaveBehindCenter && styles.readoutBackdropOverWater,
            ]}
          >
            <Text
              style={[
                styles.percentText,
                useLightReadout && styles.textLight,
              ]}
            >
              {percent}%
            </Text>
            <Text
              style={[
                styles.volumePrimary,
                useLightReadout && styles.textLight,
              ]}
            >
              {formatVolume(currentMl, unit)}
            </Text>
            <Text
              style={[
                styles.volumeGoal,
                useLightReadout && styles.textLightSubtle,
              ]}
            >
              of {formatVolume(safeGoal, unit)}
            </Text>
            <View
              style={[
                styles.remainingPill,
                remainingMl === 0 && styles.goalDonePill,
              ]}
            >
              <Text
                style={[
                  styles.remainingText,
                  remainingMl === 0 && styles.goalDoneText,
                ]}
              >
                {remainingMl === 0
                  ? 'Goal reached'
                  : `${formatVolume(remainingMl, unit)} left`}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    outerWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
    },
    vessel: {
      backgroundColor: theme.vesselBg,
      overflow: 'hidden',
      borderWidth: 1.5,
      borderColor: theme.vesselBorder,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: theme.oceanPrimary,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: theme.isDark ? 0.25 : 0.12,
      shadowRadius: 20,
      elevation: 5,
    },
    waveLayer: {
      position: 'absolute',
      top: 0,
      left: 0,
    },
    centerContent: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 14,
    },
    readoutBackdrop: {
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 20,
      backgroundColor: theme.readoutBg,
    },
    readoutBackdropOverWater: {
      backgroundColor: theme.readoutOverWaterBg,
    },
    percentText: {
      fontSize: 40,
      fontWeight: '700',
      color: theme.textPrimary,
      letterSpacing: -1,
      fontVariant: ['tabular-nums'],
    },
    volumePrimary: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.oceanDeep,
      marginTop: 1,
      fontVariant: ['tabular-nums'],
    },
    volumeGoal: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.textSecondary,
      marginTop: 1,
      fontVariant: ['tabular-nums'],
    },
    textLight: {
      color: '#FFFFFF',
    },
    textLightSubtle: {
      color: 'rgba(240, 248, 255, 0.88)',
    },
    remainingPill: {
      marginTop: 8,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: theme.surfaceTint,
    },
    remainingText: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.oceanDeep,
      fontVariant: ['tabular-nums'],
    },
    goalDonePill: {
      backgroundColor: theme.successSoft,
    },
    goalDoneText: {
      color: theme.success,
    },
  });
