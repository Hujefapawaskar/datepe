import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, space, statusColor, type } from '../../theme';
import type { FactorResult } from '../../types';

/** The score breakdown: one bar per factor. Tap a factor to see the evidence behind it. */
export function FactorBars({ factors }: { factors: FactorResult[] }) {
  return (
    <View style={styles.list}>
      {factors.map((factor, index) => (
        <FactorRow key={factor.key} factor={factor} first={index === 0} />
      ))}
    </View>
  );
}

function FactorRow({ factor, first }: { factor: FactorResult; first: boolean }) {
  const [open, setOpen] = useState(false); // are the details showing?
  const color = statusColor(factor.status);
  const checked = factor.score !== null;
  const hasDetails = factor.details.length > 0;

  return (
    <Pressable
      onPress={() => setOpen(!open)}
      disabled={!hasDetails}
      style={[styles.row, !first && styles.divided]}
      accessibilityRole="button"
      accessibilityState={{ expanded: open, disabled: !hasDetails }}
    >
      {/* Name and weight on the left, the score always on the right, however long the name is. */}
      <View style={styles.header}>
        <View style={styles.name}>
          <Text style={type.bodyStrong}>{factor.label}</Text>
          <Text style={type.label}>{factor.weight}% of rating</Text>
        </View>
        <Text style={[styles.score, { color }]}>{checked ? factor.score?.toFixed(1) : 'n/a'}</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${checked ? (factor.score ?? 0) * 10 : 0}%`, backgroundColor: color }]} />
        {/* Four small gaps split the bar into five segments, like a light meter's scale. */}
        {[20, 40, 60, 80].map((at) => (
          <View key={at} style={[styles.gap, { left: `${at}%` }]} />
        ))}
      </View>

      <Text style={type.small}>{factor.summary}</Text>

      {open
        ? factor.details.map((detail) => (
            <Text key={detail} style={[type.small, styles.detail]}>
              — {detail}
            </Text>
          ))
        : null}
      {hasDetails ? <Text style={styles.toggle}>{open ? 'Hide details  −' : 'Show details  +'}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg },
  row: { gap: space.sm },
  divided: { borderTopWidth: 1, borderTopColor: colors.rule, paddingTop: space.lg },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  name: { flex: 1, gap: 2 },
  score: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, minWidth: 48, textAlign: 'right' },
  track: { height: 6, borderRadius: radius.round, backgroundColor: colors.paperSunken, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.round },
  gap: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: colors.paperRaised },
  detail: { color: colors.ink, paddingLeft: space.sm },
  toggle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.accent },
});
