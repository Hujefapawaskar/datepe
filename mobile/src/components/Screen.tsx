import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { layout, space } from '../theme';

/**
 * The page frame every screen uses. It scrolls, and on a wide screen (a computer)
 * it keeps the content in one centred column, so lines stay easy to read.
 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.column}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.section },
  column: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', gap: space.xl },
});
