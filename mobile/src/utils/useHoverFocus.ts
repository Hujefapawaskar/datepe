import { useState } from 'react';
import { Platform } from 'react-native';

/**
 * Remembers two things about a control, so it can show them:
 * - hovered: the mouse is over it
 * - focused: the keyboard focus is on it (we draw a ring around it)
 *
 * Use it like this:
 *   const { hovered, focused, handlers } = useHoverFocus();
 *   <Pressable {...handlers} style={[hovered && styles.hover, focused && focusRing]} />
 */
export function useHoverFocus() {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const handlers = {
    onHoverIn: () => setHovered(true),
    onHoverOut: () => setHovered(false),
    onFocus: (event: { target: unknown }) => setFocused(cameFromKeyboard(event.target)),
    onBlur: () => setFocused(false),
  };

  return { hovered, focused, handlers };
}

/**
 * Browsers mark an element ":focus-visible" only when the focus came from the keyboard.
 * So pressing Tab shows the ring, and a mouse click does not leave one behind.
 */
function cameFromKeyboard(target: unknown): boolean {
  if (Platform.OS !== 'web') return true;
  return (target as HTMLElement).matches?.(':focus-visible') ?? true;
}
