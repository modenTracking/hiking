import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";
import { colors } from "@/theme/tokens";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const D =
  "M40 200 C 110 160, 150 110, 210 120 C 280 132, 310 80, 370 90 C 440 102, 480 150, 560 130";

export function HeroPath() {
  const progress = useSharedValue(0);
  const bob = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      180,
      withTiming(1, { duration: 2000, easing: Easing.out(Easing.cubic) }),
    );
    bob.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [bob, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: 720 * (1 - progress.value),
  }));

  const sunProps = useAnimatedProps(() => ({
    cy: 72 - bob.value * 8,
  }));

  return (
    <View style={styles.wrap} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice">
        <Ellipse cx="120" cy="230" rx="90" ry="28" fill="rgba(0,112,74,0.14)" />
        <Ellipse cx="340" cy="245" rx="140" ry="34" fill="rgba(232,192,122,0.35)" />
        <Ellipse cx="540" cy="235" rx="100" ry="30" fill="rgba(240,213,196,0.55)" />
        <AnimatedCircle
          cx="520"
          cy={72}
          r="42"
          fill={colors.sun}
          animatedProps={sunProps}
        />
        <Circle cx="505" cy="60" r="10" fill="rgba(255,255,255,0.55)" />
        <Path
          d={D}
          stroke="rgba(0,112,74,0.18)"
          strokeWidth={14}
          fill="none"
          strokeLinecap="round"
        />
        <AnimatedPath
          d={D}
          stroke={colors.brand}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray="720"
          animatedProps={animatedProps}
        />
        <Circle cx="210" cy="120" r="10" fill={colors.moss} />
        <Circle cx="370" cy="90" r="8" fill={colors.sun} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    opacity: 1,
  },
});
