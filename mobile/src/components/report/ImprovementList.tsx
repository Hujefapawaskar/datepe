import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space, type } from '../../theme';
import type { Improvement } from '../../types';
import { Badge } from '../Badge';

type Props = { improvements: Improvement[]; rating: number; potentialRating: number };

/** "How do I get from 5/10 to 8/10?": the fixes, biggest gain first. */
export function ImprovementList({ improvements, rating, potentialRating }: Props) {
  if (improvements.length === 0) {
    return <Text style={type.body}>Nothing important to fix. This photo is doing its job.</Text>;
  }

  return (
    <View style={styles.list}>
      {potentialRating > rating ? (
        <View
          style={styles.goal}
          accessible
          accessibilityLabel={`Follow these to go from ${rating} out of 10 to about ${potentialRating} out of 10.`}
        >
          <Text style={type.label}>Follow these to go from</Text>
          <View style={styles.goalRow}>
            <Score value={rating} color={colors.ink} />
            <Text style={styles.arrow}>→</Text>
            <Text style={type.small}>about</Text>
            <Score value={potentialRating} color={colors.good} />
          </View>
        </View>
      ) : null}

      {improvements.map((tip, index) => (
        <View key={tip.id} style={[styles.item, index > 0 && styles.divided]}>
          <Text style={styles.number}>{String(index + 1).padStart(2, '0')}</Text>
          <View style={styles.body}>
            <Text style={type.bodyStrong}>{tip.title}</Text>
            <Text style={type.small}>{tip.action}</Text>
            <View style={styles.badges}>
              {tip.effort === 'quick_fix' ? (
                <Badge text="Quick fix" color={colors.good} />
              ) : (
                <Badge text="Retake" color={colors.inkSoft} />
              )}
              {tip.estimatedGain > 0 ? <Badge text={`+${tip.estimatedGain.toFixed(1)} points`} color={colors.accent} /> : null}
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/** A big serif number with a small "/10". */
function Score({ value, color }: { value: number; color: string }) {
  return (
    <Text style={[styles.score, { color }]}>
      {value}
      <Text style={styles.outOf}>/10</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg },
  goal: { gap: space.xs, paddingBottom: space.lg, borderBottomWidth: 1, borderBottomColor: colors.rule },
  goalRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.md },
  score: { fontFamily: fonts.display, fontSize: 44, lineHeight: 48 },
  outOf: { fontFamily: fonts.mono, fontSize: 14, color: colors.inkFaint },
  arrow: { fontFamily: fonts.body, fontSize: 24, color: colors.inkFaint },
  item: { flexDirection: 'row', gap: space.lg },
  divided: { borderTopWidth: 1, borderTopColor: colors.rule, paddingTop: space.lg },
  number: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 24, color: colors.accent, width: 22 },
  body: { flex: 1, gap: space.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
});
