import { StyleSheet, Text, View } from 'react-native';
import { colors, space, type } from '../../theme';
import type { PhotoMeasurements } from '../../types';

/** The raw numbers the server measured from the pixels (no AI involved), shown like a camera's spec sheet. */
export function TechnicalDetails({ measurements: m }: { measurements: PhotoMeasurements }) {
  const rows: [string, string][] = [
    ['Size', `${m.width} × ${m.height} px`],
    ['Shape', `${describeShape(m.aspectRatio)} (width ÷ height = ${m.aspectRatio.toFixed(2)})`],
    ['Brightness', `${Math.round(m.brightness)} of 255 (darkest 5%: ${m.shadowLevel}, brightest 5%: ${m.highlightLevel})`],
    ['Contrast', `${Math.round(m.contrast)}`],
    ['Sharpness', `${Math.round(m.sharpness)} (higher is sharper)`],
    ['Taken', m.takenAt ? new Date(m.takenAt).toLocaleDateString() : 'Unknown (no date saved in the photo)'],
  ];

  return (
    <View>
      {rows.map(([label, value], index) => (
        <View key={label} style={[styles.row, index > 0 && styles.divided]}>
          <Text style={[type.label, styles.label]}>{label}</Text>
          <Text style={[type.small, styles.value]}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

function describeShape(aspectRatio: number): string {
  if (aspectRatio < 0.9) return 'Portrait';
  if (aspectRatio <= 1.1) return 'Square';
  return 'Landscape';
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, paddingVertical: space.sm },
  divided: { borderTopWidth: 1, borderTopColor: colors.rule },
  label: { width: 96, paddingTop: 3 },
  value: { flex: 1, color: colors.ink },
});
