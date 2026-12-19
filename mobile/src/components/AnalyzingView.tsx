import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, space } from '../theme';
import { FadeIn } from './FadeIn';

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

/** Shown while the server analyzes: a dark panel with the time so far and a rotating fact. */
export function AnalyzingView({ title = 'Analyzing your photo…' }: { title?: string }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer); // stop the timer when this view goes away
  }, []);

  const fact = FACTS[Math.floor(seconds / 6) % FACTS.length]; // a new fact every 6 seconds

  return (
    <View style={styles.panel}>
      <View style={styles.topRow}>
        <ActivityIndicator size="small" color={colors.nightText} />
        <Text style={styles.label}>Working</Text>
        <Text style={[styles.label, styles.timer]}>{clock(seconds)}</Text>
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.hint}>The AI step can take up to a minute. It describes the photo; our rules decide the score.</Text>

      <View style={styles.divider} />

      <Text style={styles.label}>Did you know?</Text>
      {/* key={fact}: a new fact is a new element, so it fades in again */}
      <FadeIn key={fact}>
        <Text style={styles.fact}>{fact}</Text>
      </FadeIn>
    </View>
  );
}

/** 75 → "01:15" */
function clock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.night, borderRadius: radius.xl, padding: space.xl, gap: space.md },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.nightSoft,
  },
  timer: { marginLeft: 'auto', color: colors.nightText },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: colors.nightText },
  hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.nightSoft },
  divider: { height: 1, backgroundColor: 'rgba(243, 238, 229, 0.14)', marginVertical: space.sm },
  fact: { fontFamily: fonts.displayItalic, fontSize: 21, lineHeight: 29, color: colors.nightText },
});
