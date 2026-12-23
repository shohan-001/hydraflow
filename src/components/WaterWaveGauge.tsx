import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { useGlassBlurTarget } from './GlassSurface';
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
  const blurTarget = useGlassBlurTarget();
  const safeGoal = Math.max(500, goalMl);
  const clampedRatio = Math.min(1, Math.max(0, currentMl / safeGoal));
  const percent = Math.round((currentMl / safeGoal) * 100);
  const remainingMl = Math.max(0, safeGoal - currentMl);

  const ringStroke = 6;
  const ringGap = 10;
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
        duration: 3600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const backLoop = Animated.loop(
      Animated.timing(waveShiftBack, {
        toValue: 1,
        duration: 5400,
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

  const frontPath = buildSeamlessWavePath(innerSize, waveHeight, 7, 16, 0);
  const backPath = buildSeamlessWavePath(
    innerSize,
    waveHeight,
    6,
    14,
    Math.PI * 0.75
  );

  const isWaveBehindCenter = clampedRatio >= 0.52;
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
          stroke={theme.glassBorder}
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
        {Platform.OS !== 'web' && (
          <BlurView
            blurTarget={blurTarget ?? undefined}
            blurMethod="dimezisBlurView"
            intensity={theme.isDark ? 34 : 40}
            tint={theme.isDark ? 'dark' : 'light'}
            style={[StyleSheet.absoluteFill, { borderRadius: innerSize / 2 }]}
          />
        )}
        <LinearGradient
          pointerEvents="none"
          colors={[theme.glassSheenStart, theme.glassSheenEnd]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: innerSize / 2 }]}
        />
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
              opacity={theme.isDark ? 0.3 : 0.45}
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
                  stopColor={theme.isDark ? '#38A8FF' : theme.aqua}
                  stopOpacity="0.92"
                />
                <Stop
                  offset="55%"
                  stopColor={theme.isDark ? '#0B7FE0' : theme.oceanPrimary}
                  stopOpacity="0.97"
                />
                <Stop
                  offset="100%"
                  stopColor={theme.isDark ? '#064E8A' : theme.oceanDeep}
                  stopOpacity="1"
                />
              </SvgLinearGradient>
            </Defs>
            <Path d={frontPath} fill="url(#waterFill)" />
          </Svg>
        </Animated.View>

        <View style={styles.centerContent}>
          <Text
            style={[
              styles.percentText,
              useLightReadout && styles.textLight,
              isWaveBehindCenter && styles.textOverWaterShadow,
            ]}
          >
            {percent}%
          </Text>
          <Text
            style={[
              styles.volumePrimary,
              useLightReadout && styles.textLight,
              isWaveBehindCenter && styles.textOverWaterShadow,
            ]}
          >
            {formatVolume(currentMl, unit)}
            <Text
              style={[
                styles.volumeGoalInline,
                useLightReadout && styles.textLightSubtle,
              ]}
            >
              {' '}
              / {formatVolume(safeGoal, unit)}
            </Text>
          </Text>
          <Text
            style={[
              styles.remainingCaption,
              remainingMl === 0 && !isWaveBehindCenter && styles.goalDoneCaption,
              useLightReadout && styles.textLightSubtle,
              isWaveBehindCenter && styles.textOverWaterShadow,
            ]}
          >
            {remainingMl === 0
              ? 'Daily goal reached'
              : `${formatVolume(remainingMl, unit)} remaining`}
          </Text>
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
      borderWidth: 1.25,
      borderColor: theme.vesselBorder,
      alignItems: 'center',
      justifyContent: 'center',
      ...(Platform.OS === 'ios'
        ? {
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: theme.isDark ? 0.35 : 0.06,
            shadowRadius: 24,
          }
        : { elevation: 0 }),
    },
    waveLayer: {
      position: 'absolute',
      top: 0,
      left: 0,
    },
    centerContent: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    percentText: {
      fontSize: 48,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -2,
      lineHeight: 52,
      fontVariant: ['tabular-nums'],
    },
    volumePrimary: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.textPrimary,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    volumeGoalInline: {
      fontSize: 13,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    remainingCaption: {
      marginTop: 8,
      fontSize: 12,
      fontWeight: '600',
      color: theme.textMuted,
      fontVariant: ['tabular-nums'],
    },
    goalDoneCaption: {
      color: theme.success,
    },
    textLight: {
      color: '#FFFFFF',
    },
    textLightSubtle: {
      color: 'rgba(240, 248, 255, 0.86)',
    },
    textOverWaterShadow: {
      textShadowColor: 'rgba(0, 38, 77, 0.32)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 6,
    },
  });
