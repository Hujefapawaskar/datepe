import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, radius, space } from '../theme';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary'; // primary = filled ink, secondary = outlined
  disabled?: boolean;
  arrow?: boolean; // adds "→" after the title, for buttons that move you forward
};

/**
 * The one button style used across the app.
 * Every state is visible: hover (mouse), focus (keyboard), pressed, and disabled.
 */
export function Button({ title, onPress, variant = 'primary', disabled = false, arrow = false }: Props) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const primary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        hovered && !disabled && (primary ? styles.primaryHover : styles.secondaryHover),
        pressed && styles.pressed,
        focused && styles.focused,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.text, { color: primary ? colors.paperRaised : colors.ink }]}>
        {title}
        {arrow ? '  →' : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.round,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.ink },
  primaryHover: { backgroundColor: '#3A332D' },
  secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.ink },
  secondaryHover: { backgroundColor: colors.paperSunken },
  pressed: { transform: [{ scale: 0.98 }] },
  focused: { outlineColor: colors.accent, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 3 },
  disabled: { opacity: 0.4 },
  text: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 0.2 },
});
