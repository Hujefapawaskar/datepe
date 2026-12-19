import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, gradients, radius, space, type } from '../theme';
import { Card } from './Card';
import { FadeIn } from './FadeIn';
import { Icon } from './Icon';

/**
 * Research facts to read while waiting. They are NOT progress steps:
 * the server does not report progress, so we don't pretend it does.
 */
const FACTS = [
  'In a Photofeeler study (60,000+ ratings), a smile showing teeth raised likability about twice as much as a closed-mouth smile.',
  'In the same study, sunglasses lowered how likeable people seemed, because they hide the eyes.',
  'Head-and-shoulders or waist-up framing tends to beat a face-only close-up.',
  'People often pick less flattering photos of themselves than strangers would pick for them (White et al., 2017).',
  'The same person can make very different first impressions in different photos (Todorov & Porter, 2014).',
];

/** Shown while the server analyzes: the time so far, a moving bar, and a rotating fact to read. */
export function AnalyzingView({ title = 'Analyzing your photo…' }: { title?: string }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer); // stop the timer when this view goes away
  }, []);

  const fact = FACTS[Math.floor(seconds / 6) % FACTS.length]; // a new fact every 6 seconds

  return (
    <Card>
      <View style={styles.topRow}>
        <Text style={[type.heading, styles.title]} accessibilityRole="header">
          {title}
        </Text>
        <View style={styles.timer} accessible accessibilityLabel={`${seconds} seconds so far`}>
          <Icon name="clock" size={16} color={colors.inkSoft} />
          <Text style={styles.timerText}>{clock(seconds)}</Text>
        </View>
      </View>

      <BusyBar />

      <Text style={type.small}>The AI step can take up to a minute. It describes the photo; our rules decide the score.</Text>

      <LinearGradient colors={gradients.blush} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.factBox}>
        <View style={styles.factLabel}>
          <Icon name="bulb" size={18} color={colors.brandDeep} />
          <Text style={[type.label, { color: colors.brandDeep }]}>Did you know?</Text>
        </View>
        {/* key={fact}: a new fact is a new element, so it fades in again */}
        <FadeIn key={fact}>
          <Text style={type.body}>{fact}</Text>
        </FadeIn>
      </LinearGradient>
    </Card>
  );
}

/**
 * A bar that slides from left to right, again and again. It says "working", not "how far":
 * we don't know how far the server is, so we don't show a percentage.
 */
function BusyBar() {
  const [position] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return; // with reduced motion, the bar stays still
      // useNativeDriver: false, because we animate `left`, which the native driver can't move.
      loop = Animated.loop(
        Animated.timing(position, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [position]);

  const left = position.interpolate({ inputRange: [0, 1], outputRange: ['-40%', '100%'] });
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.runner, { left }]}>
        <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.runnerFill} />
      </Animated.View>
    </View>
  );
}

/** 75 → "01:15" */
function clock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: { flex: 1 },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: colors.line,
    borderRadius: radius.round,
    paddingHorizontal: space.md,
    paddingVertical: 5,
  },
  // tabular-nums gives every digit the same width, so the clock doesn't wobble as it counts.
  timerText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: colors.inkSoft, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: radius.round, backgroundColor: colors.line, overflow: 'hidden' },
  runner: { position: 'absolute', top: 0, bottom: 0, width: '40%' },
  runnerFill: { flex: 1, borderRadius: radius.round },
  factBox: { borderRadius: radius.md, padding: space.lg, gap: space.sm },
  factLabel: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
