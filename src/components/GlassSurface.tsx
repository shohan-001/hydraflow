import React, { createContext, useContext } from 'react';
import {
  Platform,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { RADII, ThemeColors } from '../theme/colors';

export type BlurTargetRef = React.RefObject<
  React.ComponentRef<typeof View> | null
>;

export const GlassBlurTargetContext = createContext<BlurTargetRef | null>(null);

export function useGlassBlurTarget(): BlurTargetRef | null {
  return useContext(GlassBlurTargetContext);
}

interface AmbientBackdropProps {
  theme: ThemeColors;
}

/**
 * Full-screen atmospheric water-light mesh placed behind frosted glass cards
 * inside a BlurTargetView so real refraction and blur shine through.
 */
export const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({ theme }) => {
  const orbOpacityPrimary = theme.isDark ? 0.3 : 0.42;
  const orbOpacitySecondary = theme.isDark ? 0.24 : 0.34;
  const orbOpacityTertiary = theme.isDark ? 0.2 : 0.26;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[
          theme.backdropGradStart,
          theme.backdropGradMid,
          theme.backdropGradEnd,
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 900"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="orb1" cx="15%" cy="12%" rx="55%" ry="38%">
            <Stop
              offset="0%"
              stopColor={theme.orbPrimary}
              stopOpacity={orbOpacityPrimary}
            />
            <Stop offset="100%" stopColor={theme.orbPrimary} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="orb2" cx="88%" cy="32%" rx="52%" ry="34%">
            <Stop
              offset="0%"
              stopColor={theme.orbSecondary}
              stopOpacity={orbOpacitySecondary}
            />
            <Stop
              offset="100%"
              stopColor={theme.orbSecondary}
              stopOpacity="0"
            />
          </RadialGradient>
          <RadialGradient id="orb3" cx="24%" cy="78%" rx="58%" ry="36%">
            <Stop
              offset="0%"
              stopColor={theme.orbTertiary}
              stopOpacity={orbOpacityTertiary}
            />
            <Stop
              offset="100%"
              stopColor={theme.orbTertiary}
              stopOpacity="0"
            />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="900" fill="url(#orb1)" />
        <Rect x="0" y="0" width="400" height="900" fill="url(#orb2)" />
        <Rect x="0" y="0" width="400" height="900" fill="url(#orb3)" />
      </Svg>
    </View>
  );
};

interface GlassSurfaceProps {
  theme: ThemeColors;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  strong?: boolean;
  borderRadius?: number;
}

/**
 * Hardware-accelerated frosted glass container with specular top-edge sheen
 * and crisp luminous border, supporting native Android (dimezisBlurView) & iOS.
 */
export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  theme,
  children,
  style,
  contentStyle,
  intensity,
  strong = false,
  borderRadius = RADII.lg,
}) => {
  const blurTarget = useGlassBlurTarget();
  const resolvedIntensity = intensity ?? (theme.isDark ? 36 : 42);
  const fill = strong ? theme.glassFillStrong : theme.glassFill;

  return (
    <View
      style={[
        styles.outer,
        {
          borderRadius,
          borderColor: theme.glassBorder,
          backgroundColor: fill,
          ...(Platform.OS === 'ios'
            ? {
                shadowColor: theme.isDark ? '#000000' : '#0B3560',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: theme.isDark ? 0.32 : 0.08,
                shadowRadius: 20,
              }
            : {}),
        },
        style,
      ]}
    >
      {Platform.OS !== 'web' && (
        <BlurView
          blurTarget={blurTarget ?? undefined}
          blurMethod="dimezisBlurView"
          intensity={resolvedIntensity}
          tint={theme.isDark ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, { borderRadius }]}
        />
      )}
      <LinearGradient
        pointerEvents="none"
        colors={[theme.glassSheenStart, theme.glassSheenEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />
      <View style={contentStyle}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
    borderWidth: 1,
    elevation: 0,
  },
});
