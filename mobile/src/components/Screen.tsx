import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, gradients, layout, space } from '../theme';
import { useIsWide } from '../utils/useIsWide';
import { TopBar } from './TopBar';

type Props = {
  title?: string; // shown in the top bar next to a back button. Leave it out on the home screen.
  children: ReactNode;
};

/**
 * The page frame every screen uses: a pink glow at the top, the top bar, then the content.
 * It scrolls, and keeps the content in one centred column: narrow on a phone, wider on a computer.
 */
export function Screen({ title, children }: Props) {
  const insets = useSafeAreaInsets(); // the space taken by the phone's notch and home bar
  const wide = useIsWide();

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[
        styles.scroll,
        wide && styles.scrollWide,
        { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.section },
      ]}
    >
      <LinearGradient colors={gradients.pageTop} style={styles.glow} />
      <View style={[styles.column, { maxWidth: wide ? layout.maxWidth : layout.readWidth }]}>
        <TopBar title={title} />
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.page },
  scroll: { flexGrow: 1, paddingHorizontal: space.lg },
  scrollWide: { paddingHorizontal: space.xxl },
  // pointerEvents: 'none' means the glow never catches taps meant for what's on top of it
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 420, pointerEvents: 'none' },
  column: { width: '100%', alignSelf: 'center', gap: space.xl },
});
