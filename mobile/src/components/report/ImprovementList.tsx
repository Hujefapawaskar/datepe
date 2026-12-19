import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, gradients, radius, space, type } from '../../theme';
import type { Improvement } from '../../types';
import { Badge } from '../Badge';
import { Icon } from '../Icon';

type Props = { improvements: Improvement[]; rating: number; potentialRating: number };

/** "How do I get from 5/10 to 8/10?": the goal, then the fixes, biggest gain first. */
export function ImprovementList({ improvements, rating, potentialRating }: Props) {
  if (improvements.length === 0) {
    return <Text style={type.body}>Nothing important to fix. This photo is doing its job.</Text>;
  }

  return (
    <View style={styles.list}>
      {potentialRating > rating ? <Goal from={rating} to={potentialRating} /> : null}

      {improvements.map((tip, index) => (
        <View key={tip.id} style={[styles.item, index > 0 && styles.divided]}>
          <View style={styles.number}>
            <Text style={styles.numberText}>{index + 1}</Text>
          </View>
          <View style={styles.body}>
            <Text style={type.bodyStrong}>{tip.title}</Text>
            <Text style={[type.body, styles.action]}>{tip.action}</Text>
            <View style={styles.badges}>
              {tip.estimatedGain > 0 ? (
                <Badge text={`+${tip.estimatedGain.toFixed(1)} points`} tone="good" icon="trendUp" />
              ) : null}
              {tip.effort === 'quick_fix' ? (
                <Badge text="Quick fix" tone="brand" icon="sparkle" />
              ) : (
                <Badge text="Retake" tone="neutral" icon="camera" />
              )}
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/** The goal: today's rating, an arrow in the brand gradient, and the rating the fixes can reach. */
function Goal({ from, to }: { from: number; to: number }) {
  return (
    <LinearGradient
      colors={gradients.blush}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.goal}
      accessible
      accessibilityLabel={`Follow these to go from ${from} out of 10 to about ${to} out of 10.`}
    >
      <Text style={type.label}>Follow these to go from</Text>
      <View style={styles.goalRow}>
        <Score value={from} color={colors.ink} />
        <View style={styles.goalArrow}>
          <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goalLine} />
          <Icon name="arrowRight" size={22} color={colors.brandDeep} />
        </View>
        <Text style={type.label}>about</Text>
        <Score value={to} color={colors.good} />
      </View>
    </LinearGradient>
  );
}

/** A big number with a small "/10". */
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
  goal: { borderRadius: radius.md, padding: space.lg, gap: space.xs },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  goalArrow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  goalLine: { flex: 1, height: 4, borderRadius: radius.round, marginRight: -8 },
  score: { fontFamily: fonts.extrabold, fontSize: 40, lineHeight: 46, letterSpacing: -1.2 },
  outOf: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0, color: colors.inkFaint },
  item: { flexDirection: 'row', gap: space.md },
  divided: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.lg },
  number: {
    width: 30,
    height: 30,
    borderRadius: radius.round,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.extrabold, fontSize: 14, lineHeight: 18, color: colors.brandDeep },
  body: { flex: 1, gap: space.xs },
  action: { color: colors.inkSoft },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
});
