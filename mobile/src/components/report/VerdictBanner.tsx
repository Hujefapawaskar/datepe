import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, space, tones, type, verdictTone } from '../../theme';
import type { Verdict, VerdictLevel } from '../../types';
import { Icon, type IconName } from '../Icon';

// An icon as well as a colour, so the verdict is clear without seeing colour.
const ICON: Record<VerdictLevel, IconName> = { great: 'check', good: 'check', needs_work: 'alert', not_suitable: 'close' };

/** Answers the first question: should I use this photo? */
export function VerdictBanner({ verdict }: { verdict: Verdict }) {
  const color = tones[verdictTone(verdict.level)].main;
  return (
    <View style={styles.block}>
      <Text style={type.label}>Should you use it?</Text>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: color }]}>
          <Icon name={ICON[verdict.level]} size={18} color={colors.onBrand} />
        </View>
        <Text style={[styles.title, { color }]} accessibilityRole="header">
          {verdict.title}
        </Text>
      </View>
      <Text style={type.body}>{verdict.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  icon: { width: 30, height: 30, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  title: { flex: 1, fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6 },
});
