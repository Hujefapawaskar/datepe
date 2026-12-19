import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { useIsWide } from '../utils/useIsWide';

/** The buttons under a report: stacked on a phone, side by side and centred on a wide screen. */
export function ButtonRow({ children }: { children: ReactNode }) {
  const wide = useIsWide();
  return <View style={wide ? styles.row : styles.stack}>{children}</View>;
}

const styles = StyleSheet.create({
  stack: { gap: space.md },
  row: { flexDirection: 'row', justifyContent: 'center', gap: space.md },
});
