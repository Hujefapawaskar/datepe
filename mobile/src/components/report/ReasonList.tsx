import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space, type } from '../../theme';

type Props = { items: string[]; tone: 'good' | 'bad' };

/** A list of strengths (+, green) or weaknesses (−, red). */
export function ReasonList({ items, tone }: Props) {
  const color = tone === 'good' ? colors.good : colors.bad;
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View key={item} style={styles.row}>
          <Text style={[styles.mark, { color }]}>{tone === 'good' ? '+' : '−'}</Text>
          <Text style={[type.body, styles.text]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.md },
  mark: { fontFamily: fonts.mono, fontSize: 16, lineHeight: 24, width: 14 },
  text: { flex: 1 },
});
