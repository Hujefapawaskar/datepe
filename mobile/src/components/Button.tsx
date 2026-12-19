import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colors, focusRing, fonts, glide, radius, shadow, space } from '../theme';
import { useHoverFocus } from '../utils/useHoverFocus';
import { Icon, type IconName } from './Icon';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary'; // primary = filled magenta, secondary = white with a border
  disabled?: boolean;
  arrow?: boolean; // adds an arrow after the title, for buttons that move you forward
  icon?: IconName; // a small icon before the title, e.g. the download arrow
  accessibilityLabel?: string; // what screen readers say, when it should differ from the title
  style?: StyleProp<ViewStyle>;
};

/**
 * The one button used across the app.
 * Every state is visible: hover (mouse), focus (keyboard), pressed, and disabled.
 */
export function Button({ title, onPress, variant = 'primary', disabled = false, arrow = false, icon, accessibilityLabel, style }: Props) {
  const { hovered, focused, handlers } = useHoverFocus();
  const primary = variant === 'primary';
  const textColor = disabled ? colors.inkSoft : primary ? colors.onBrand : colors.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      {...handlers}
      style={({ pressed }) => [
        styles.button,
        glide,
        primary ? styles.primary : styles.secondary,
        primary && !disabled && shadow.brand, // a magenta glow under the main button
        hovered && !disabled && (primary ? styles.primaryHover : styles.secondaryHover),
        pressed && styles.pressed,
        disabled && styles.disabled,
        focused && focusRing,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={textColor} /> : null}
      <Text style={[styles.text, { color: textColor }]}>{title}</Text>
      {arrow ? <Icon name="arrowRight" size={20} color={textColor} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: radius.round,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  primary: { backgroundColor: colors.brand },
  primaryHover: { backgroundColor: colors.brandDeep, transform: [{ translateY: -1 }] },
  secondary: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.lineStrong },
  secondaryHover: { backgroundColor: colors.tint, borderColor: colors.brand },
  pressed: { transform: [{ scale: 0.98 }] },
  // A disabled button turns grey, so it clearly can't be pressed.
  disabled: { backgroundColor: colors.line, borderColor: colors.line },
  text: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, textAlign: 'center' },
});
