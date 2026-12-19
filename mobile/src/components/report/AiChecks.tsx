import { StyleSheet, Text, View } from 'react-native';
import { colors, space, type } from '../../theme';
import type { AiCheck } from '../../types';

/** "How we checked the AI": where the AI's description met our own measurements and rules. */
export function AiChecks({ checks }: { checks: AiCheck[] }) {
  return (
    <View style={styles.list}>
      {checks.map((check, index) => (
        <View key={`${check.topic}-${index}`} style={[styles.item, index > 0 && styles.divided]}>
          <Text style={type.bodyStrong}>{check.topic}</Text>
          <Line label="AI said" text={check.aiSaid} />
          <Line label="We found" text={check.weFound} />
          <Line label="Decision" text={check.decision} />
        </View>
      ))}
    </View>
  );
}

/** One row of the ledger: a small label on the left, the text on the right. */
function Line({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.line}>
      <Text style={[type.label, styles.label]}>{label}</Text>
      <Text style={[type.small, styles.text]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg },
  item: { gap: space.sm },
  divided: { borderTopWidth: 1, borderTopColor: colors.rule, paddingTop: space.lg },
  line: { flexDirection: 'row', gap: space.md },
  label: { width: 84, paddingTop: 3 },
  text: { flex: 1, color: colors.ink },
});
