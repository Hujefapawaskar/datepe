import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, focusRing, fonts, radius, space, statusTone, tones, type } from '../../theme';
import type { FactorResult } from '../../types';
import { useHoverFocus } from '../../utils/useHoverFocus';
import { useIsWide } from '../../utils/useIsWide';
import { Badge } from '../Badge';
import { Icon } from '../Icon';

// The status in words, so it is clear without seeing colour.
const STATUS_WORD: Record<FactorResult['status'], string> = {
  strong: 'Strong',
  okay: 'Okay',
  weak: 'Weak',
  not_checked: 'Not checked',
};

/** The score breakdown: one tile per factor, in two columns on a wide screen. */
export function FactorBars({ factors }: { factors: FactorResult[] }) {
  const wide = useIsWide();
  return (
    <View style={styles.grid}>
      {factors.map((factor) => (
        <View key={factor.key} style={wide ? styles.half : styles.full}>
          <FactorTile factor={factor} />
        </View>
      ))}
    </View>
  );
}

/** One factor: its name, weight, score out of 10 as a bar, and the evidence behind it ("Show details"). */
function FactorTile({ factor }: { factor: FactorResult }) {
  const [open, setOpen] = useState(false); // are the details showing?
  const { hovered, focused, handlers } = useHoverFocus();
  const tone = statusTone(factor.status);
  const color = tones[tone].main;
  const checked = factor.score !== null;

  return (
    <View style={styles.tile}>
      {/* Name and weight on the left, the score always on the right, however long the name is. */}
      <View style={styles.header}>
        <View style={styles.name}>
          <Text style={type.bodyStrong}>{factor.label}</Text>
          <View style={styles.meta}>
            <Badge text={STATUS_WORD[factor.status]} tone={tone} />
            <Text style={type.label}>{factor.weight}% of rating</Text>
          </View>
        </View>
        <Text style={[styles.score, { color }]}>{checked ? factor.score?.toFixed(1) : 'n/a'}</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${checked ? (factor.score ?? 0) * 10 : 0}%`, backgroundColor: color }]} />
      </View>

      <Text style={type.small}>{factor.summary}</Text>

      {open
        ? factor.details.map((detail) => (
            <View key={detail} style={styles.detail}>
              <View style={styles.dot} />
              <Text style={[type.small, styles.detailText]}>{detail}</Text>
            </View>
          ))
        : null}

      {factor.details.length > 0 ? (
        <Pressable
          onPress={() => setOpen(!open)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          {...handlers}
          style={[styles.toggle, focused && focusRing]}
        >
          <Text style={[styles.toggleText, hovered && styles.toggleHover]}>{open ? 'Hide details' : 'Show details'}</Text>
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={colors.brandDeep} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md },
  full: { width: '100%' },
  half: { width: '49.2%' },
  tile: { flex: 1, backgroundColor: colors.page, borderRadius: radius.md, padding: space.lg, paddingBottom: space.sm, gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  name: { flex: 1, gap: space.xs + 2 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  score: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, minWidth: 52, textAlign: 'right' },
  track: { height: 8, borderRadius: radius.round, backgroundColor: colors.line, overflow: 'hidden', marginVertical: space.xs },
  fill: { height: '100%', borderRadius: radius.round },
  detail: { flexDirection: 'row', gap: space.sm, paddingLeft: space.xs },
  dot: { width: 5, height: 5, borderRadius: radius.round, backgroundColor: colors.inkFaint, marginTop: 8 },
  detailText: { flex: 1, color: colors.ink },
  // 44 px tall, so it is easy to tap
  toggle: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.xs, minHeight: 44, borderRadius: radius.sm },
  toggleText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: colors.brandDeep },
  toggleHover: { textDecorationLine: 'underline' },
});
