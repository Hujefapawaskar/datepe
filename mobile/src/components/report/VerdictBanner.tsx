import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space, type, verdictColor } from '../../theme';
import type { Verdict, VerdictLevel } from '../../types';

// A symbol as well as a colour, so the verdict is clear without seeing colour.
const SYMBOL: Record<VerdictLevel, string> = { great: '✓', good: '✓', needs_work: '!', not_suitable: '✕' };

/** Answers the first question: should I use this photo? */
export function VerdictBanner({ verdict }: { verdict: Verdict }) {
  const color = verdictColor(verdict.level);
  return (
    <View style={styles.block}>
      <View style={styles.row}>
        <View style={[styles.symbol, { backgroundColor: color }]}>
          <Text style={styles.symbolText}>{SYMBOL[verdict.level]}</Text>
        </View>
        <Text style={type.label}>Should you use it?</Text>
      </View>
      <Text style={[styles.title, { color }]} accessibilityRole="header">
        {verdict.title}
      </Text>
      <Text style={type.body}>{verdict.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  symbol: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  symbolText: { color: colors.paperRaised, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 16 },
  title: { fontFamily: fonts.display, fontSize: 36, lineHeight: 40 },
});
