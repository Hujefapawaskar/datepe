import { useWindowDimensions } from 'react-native';
import { layout } from '../theme';

/**
 * Is the window wide enough for two columns (a computer), or not (a phone or small tablet)?
 * useWindowDimensions() redraws the screen when the window is resized or the phone is rotated.
 */
export function useIsWide(): boolean {
  const { width } = useWindowDimensions();
  return width >= layout.wideFrom;
}
