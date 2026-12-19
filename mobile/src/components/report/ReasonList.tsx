import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, tones, type } from '../../theme';
import { Icon } from '../Icon';

type Props = { title: string; items: string[]; tone: 'good' | 'bad' };

/** A tinted panel with a list: strengths (green, ticks) or weaknesses (red, minus signs). */
export function ReasonList({ title, items, tone }: Props) {
  const { main, soft } = tones[tone];
  return (
    <View style={[styles.panel, { backgroundColor: soft }]}>
      <Text style={[type.bodyStrong, { color: main }]}>{title}</Text>
      {items.map((item) => (
        <View key={item} style={styles.row}>
          <View style={[styles.mark, { backgroundColor: main }]}>
            <Icon name={tone === 'good' ? 'check' : 'minus'} size={13} color={colors.onBrand} />
          </View>
          <Text style={[type.body, styles.text]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.md, padding: space.lg, gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  mark: { width: 20, height: 20, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  text: { flex: 1 },
});
