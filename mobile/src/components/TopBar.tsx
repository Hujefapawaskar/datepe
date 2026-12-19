import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, focusRing, fonts, glide, gradients, radius, shadow, space, type } from '../theme';
import { useHoverFocus } from '../utils/useHoverFocus';
import { Icon } from './Icon';

/**
 * The bar at the top of every screen.
 * - Home (no title): the DatePe logo.
 * - Other screens: a back button, the screen's name, and the small logo.
 */
export function TopBar({ title }: { title?: string }) {
  const router = useRouter();
  const { hovered, focused, handlers } = useHoverFocus();

  function goBack() {
    // If the screen was opened directly by its link, there is nothing to go back to: go home instead.
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  if (!title) {
    return (
      <View style={styles.bar}>
        <LogoMark size={38} />
        <Text style={styles.wordmark}>DatePe</Text>
        <View style={styles.divider} />
        <Text style={type.label}>Profile Photo Analyzer</Text>
      </View>
    );
  }

  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={goBack}
        {...handlers}
        style={[styles.back, glide, hovered && styles.backHover, focused && focusRing]}
      >
        <Icon name="arrowLeft" />
      </Pressable>
      <Text style={[type.title, styles.title]} numberOfLines={1}>
        {title}
      </Text>
      <LogoMark size={34} />
    </View>
  );
}

/** The DatePe mark: a white heart on the brand gradient. */
function LogoMark({ size }: { size: number }) {
  return (
    <LinearGradient
      colors={gradients.brand}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.mark, { width: size, height: size }]}
    >
      <Icon name="heart" size={size * 0.55} color={colors.onBrand} filled />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  mark: { borderRadius: radius.sm + 2, alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: -0.6, color: colors.ink },
  divider: { width: 1, height: 18, backgroundColor: colors.lineStrong },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  backHover: { backgroundColor: colors.tint, borderColor: colors.lineStrong },
  title: { flex: 1 },
});
