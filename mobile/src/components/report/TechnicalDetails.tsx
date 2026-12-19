import { StyleSheet, Text, View } from 'react-native';
import { colors, space, type } from '../../theme';
import type { PhotoMeasurements } from '../../types';
import { measurementRows } from '../../utils/measurementRows';

/** The raw numbers the server measured from the pixels (no AI involved). */
export function TechnicalDetails({ measurements }: { measurements: PhotoMeasurements }) {
  return (
    <View>
      {measurementRows(measurements).map(([label, value], index) => (
        <View key={label} style={[styles.row, index > 0 && styles.divided]}>
          <Text style={[type.label, styles.label]}>{label}</Text>
          <Text style={[type.small, styles.value]}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, paddingVertical: space.md },
  divided: { borderTopWidth: 1, borderTopColor: colors.line },
  label: { width: 88, paddingTop: 2 },
  value: { flex: 1, color: colors.ink },
});
