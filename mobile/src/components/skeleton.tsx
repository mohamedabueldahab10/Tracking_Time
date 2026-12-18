import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, space, useTheme } from '../theme/theme';

/** Placeholder cards while a list loads for the first time. */
export function SkeletonList({ count = 5, height = 92 }: { count?: number; height?: number }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    if (!reduceMotion) opacity.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true));
  }, [opacity, reduceMotion]);

  return (
    <View accessibilityLabel="Loading" style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <Animated.View
          key={index}
          style={[styles.item, { height, backgroundColor: colors.sunken }, pulse]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  item: { borderRadius: radius.lg },
});
