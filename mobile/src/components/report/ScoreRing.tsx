import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { colors, fonts, motion, type } from '../../theme';

type Props = { rating: number; color: string; size?: number };

/**
 * The score dial: ten tick marks like a light meter's scale, and an arc that fills up to the rating.
 * When it first appears, the number counts up from 0.
 */
export function ScoreRing({ rating, color, size = 176 }: Props) {
  const shown = useCountUp(rating); // goes 0 → rating
  const center = size / 2;
  const ringRadius = center - 22; // the arc sits inside the tick marks
  const circumference = 2 * Math.PI * ringRadius;
  const filled = circumference * (shown / 10); // length of the coloured part

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={`Rating ${rating} out of 10`}>
      {/* Rotated so everything starts at the top (12 o'clock) instead of 3 o'clock. */}
      <View style={styles.rotated}>
        <Svg width={size} height={size}>
          {Array.from({ length: 10 }, (_, i) => {
            const angle = (i / 10) * 2 * Math.PI;
            const inner = center - 13;
            const outer = center - 4;
            return (
              <Line
                key={i}
                x1={center + Math.cos(angle) * inner}
                y1={center + Math.sin(angle) * inner}
                x2={center + Math.cos(angle) * outer}
                y2={center + Math.sin(angle) * outer}
                stroke={i < Math.round(shown) ? color : colors.rule} // ticks up to the rating are coloured
                strokeWidth={2}
                strokeLinecap="round"
              />
            );
          })}
          <Circle cx={center} cy={center} r={ringRadius} stroke={colors.paperSunken} strokeWidth={6} fill="none" />
          {filled > 1 ? (
            <Circle
              cx={center}
              cy={center}
              r={ringRadius}
              stroke={color}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={[filled, circumference]}
            />
          ) : null}
        </Svg>
      </View>
      <View style={styles.center}>
        <Text style={[styles.number, { color }]}>{Math.round(shown)}</Text>
        <Text style={type.label}>out of 10</Text>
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
  number: { fontFamily: fonts.display, fontSize: 76, lineHeight: 80, marginBottom: -6 },
});
