import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { useIsWide } from '../utils/useIsWide';

type Props = {
  left: ReactNode;
  right: ReactNode;
  leftShare?: number; // how much of the width each column gets: 1 and 1 = half each
  rightShare?: number;
  center?: boolean; // line the two columns up by their middles instead of their tops
};

/**
 * Two columns side by side on a wide screen (a computer).
 * On a phone they stack: everything in `left` first, then everything in `right`.
 */
export function Columns({ left, right, leftShare = 1, rightShare = 1, center = false }: Props) {
  const wide = useIsWide();
  return (
    <View style={[wide ? styles.row : styles.stack, wide && center && styles.center]}>
      <View style={[styles.stack, wide && { flex: leftShare }]}>{left}</View>
      <View style={[styles.stack, wide && { flex: rightShare }]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.xxl }, // columns in a row are equally tall (the default)
  center: { alignItems: 'center' },
  stack: { gap: space.xl },
});
