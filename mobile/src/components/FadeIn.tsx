import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { motion } from '../theme';

type Props = {
  children: ReactNode;
  delay?: number; // wait this many milliseconds first, so a list can appear one item after another
  style?: StyleProp<ViewStyle>;
};

// The "native driver" runs animations on the phone's UI thread. The web version doesn't have one.
const useNativeDriver = Platform.OS !== 'web';

/**
 * Fades its content in and slides it up a little when it first appears.
 * If the phone or browser asks for reduced motion, it just shows the content.
 */
export function FadeIn({ children, delay = 0, style }: Props) {
  // useState(() => ...) creates the animated value once, and keeps it between redraws.
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled) return;
      if (reduceMotion) {
        progress.setValue(1);
        return;
      }
      Animated.timing(progress, {
        toValue: 1,
        duration: motion.normal,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }).start();
    });
    return () => {
      cancelled = true; // the view went away before the check finished
    };
  }, [delay, progress]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
}
