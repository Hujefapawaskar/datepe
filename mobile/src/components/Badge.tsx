import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, radius, space, tint } from '../theme';

type Props = { text: string; color: string; style?: StyleProp<ViewStyle> };

/** A small label in capitals, e.g. "Quick fix" or "+0.8 points". */
export function Badge({ text, color, style }: Props) {
  return (
    <View style={[styles.badge, { backgroundColor: tint(color, '12'), borderColor: tint(color, '40') }, style]}>
      <Text style={[styles.text, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // alignSelf keeps the badge as wide as its text; pass style={{ alignSelf: 'center' }} to centre it.
  badge: {
    borderRadius: radius.round,
    borderWidth: 1,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase' },
});
