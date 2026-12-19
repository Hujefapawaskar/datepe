import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, radius, space, tones, type Tone } from '../theme';
import { Icon, type IconName } from './Icon';

type Props = { text: string; tone: Tone; icon?: IconName; style?: StyleProp<ViewStyle> };

/** A small pill, e.g. "Quick fix" or "+0.8 points". The tone picks its colours (see theme.ts). */
export function Badge({ text, tone, icon, style }: Props) {
  const { main, soft } = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: soft }, style]}>
      {icon ? <Icon name={icon} size={14} color={main} /> : null}
      <Text style={[styles.text, { color: main }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // alignSelf keeps the badge as wide as its text.
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    borderRadius: radius.round,
    paddingHorizontal: space.md,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  text: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
});
