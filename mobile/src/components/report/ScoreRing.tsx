import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, fonts, motion, type } from '../../theme';

type Props = {
  rating: number; // 1-10
  color: string; // the verdict's colour
  size?: number; // width and height in pixels. The text inside scales with it.
  trackColor?: string; // the empty part of the ring
};

/**
 * The rating, as a ring that fills up to "rating out of 10" with the number in the middle.
 * When it first appears, the ring fills and the number counts up from 0.
 */
export function ScoreRing({ rating, color, size = 168, trackColor = colors.line }: Props) {
  const shown = useCountUp(rating); // goes 0 → rating
  const thickness = size * 0.09;
  const ringRadius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  const filled = circumference * (shown / 10); // length of the coloured part

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={`Rating ${rating} out of 10`}>
      {/* Rotated so the ring starts filling at the top (12 o'clock) instead of at 3 o'clock. */}
      <View style={styles.rotated}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={ringRadius} stroke={trackColor} strokeWidth={thickness} fill="none" />
          {filled > 1 ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={ringRadius}
              stroke={color}
              strokeWidth={thickness}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={[filled, circumference]}
            />
          ) : null}
        </Svg>
      </View>
      <View style={styles.center}>
        <Text style={[styles.number, { color, fontSize: size * 0.38, lineHeight: size * 0.42 }]}>
          {Math.round(shown)}
          <Text style={[styles.outOf, { fontSize: size * 0.13 }]}>/10</Text>
        </Text>
        {/* The caption only fits in a big ring. */}
        {size >= 140 ? <Text style={type.label}>Likeability</Text> : null}
      </View>
    </View>
  );
}

/** Counts from 0 up to `target` in a short moment, or jumps straight there if the user prefers reduced motion. */
function useCountUp(target: number): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled) return;
      if (reduceMotion) {
        setValue(target);
        return;
      }
      const start = Date.now();
      const step = () => {
        const progress = Math.min(1, (Date.now() - start) / motion.slow);
        setValue(target * (1 - (1 - progress) ** 3)); // "ease out": fast at first, then it settles
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [target]);

  return value;
}

const styles = StyleSheet.create({
  rotated: { transform: [{ rotate: '-90deg' }] },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  number: { fontFamily: fonts.extrabold, letterSpacing: -1.5 },
  outOf: { fontFamily: fonts.bold, letterSpacing: 0, color: colors.inkFaint },
});
