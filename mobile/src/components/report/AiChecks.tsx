import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../../theme';
import type { AiCheck } from '../../types';

/** "How we checked the AI": where the AI's description met our own measurements and rules. */
export function AiChecks({ checks }: { checks: AiCheck[] }) {
  return (
    <View style={styles.list}>
      {checks.map((check, index) => (
        <View key={`${check.topic}-${index}`} style={styles.item}>
          <Text style={type.bodyStrong}>{check.topic}</Text>
          <Line label="AI said" text={check.aiSaid} />
          <Line label="We found" text={check.weFound} />
          <Line label="Decision" text={check.decision} strong />
        </View>
      ))}
    </View>
  );
}

/** One row: a small label on the left, the text on the right. The decision is darker: it is what counted. */
function Line({ label, text, strong = false }: { label: string; text: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[type.label, styles.label]}>{label}</Text>
      <Text style={[type.small, styles.text, strong && styles.strong]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  item: { backgroundColor: colors.page, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  line: { flexDirection: 'row', gap: space.md },
  label: { width: 72, paddingTop: 2 },
  text: { flex: 1 },
  strong: { color: colors.ink },
});
