import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../theme';

const STEPS = ['Choose', 'Check', 'Report'];

/** The progress line on the "Rate one photo" screen: Choose → Check → Report. `current` is 1, 2 or 3. */
export function Steps({ current }: { current: number }) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`Step ${current} of ${STEPS.length}: ${STEPS[current - 1]}`}
    >
      {STEPS.map((name, index) => {
        const reached = index + 1 <= current;
        return (
          <View key={name} style={styles.step}>
            <View style={[styles.bar, reached && styles.barReached]} />
            <Text style={[type.label, index + 1 === current && styles.currentLabel]}>
              {index + 1}. {name}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  step: { flex: 1, gap: space.sm },
  bar: { height: 5, borderRadius: radius.round, backgroundColor: colors.line },
  barReached: { backgroundColor: colors.brand },
  currentLabel: { color: colors.ink },
});
