import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { colors, gradients, radius, shadow, space, type } from '../theme';
import type { PickedPhoto } from '../utils/pickPhoto';
import { useIsWide } from '../utils/useIsWide';
import { PhotoFrame } from './PhotoFrame';

type Props = {
  photo: PickedPhoto;
  scanning?: boolean; // true while the server analyzes it
};

/**
 * The big preview of the chosen photo, so you see exactly what gets rated.
 * While `scanning`, the photo dims, a line of light sweeps over it, and a small pill says "Analyzing…".
 */
export function PhotoPreview({ photo, scanning = false }: Props) {
  const wide = useIsWide();
  return (
    <View style={[styles.card, wide ? styles.tall : styles.short]}>
      <PhotoFrame uri={photo.uri} label="The photo you chose" style={styles.frame} />
      {scanning ? (
        <View style={styles.overlay}>
          <ScanLine />
          <View style={styles.pill}>
            <ActivityIndicator size="small" color={colors.brand} />
            <Text style={type.smallStrong}>Analyzing…</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** The moving line. It goes down and back up until the analysis ends. */
function ScanLine() {
  const [position] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (cancelled || reduceMotion) return; // with reduced motion, the line stays still
      const move = (toValue: number) =>
        // useNativeDriver: false, because we animate `top`, which the native driver can't move.
        Animated.timing(position, { toValue, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: false });
      loop = Animated.loop(Animated.sequence([move(1), move(0)]));
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [position]);

  const top = position.interpolate({ inputRange: [0, 1], outputRange: ['6%', '94%'] });
  return (
    <Animated.View style={[styles.scanLine, { top }]}>
      <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.scanFill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The white edge and shadow make the preview look like a printed photo lying on the page.
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: space.sm, ...shadow.card },
  short: { height: 400 },
  tall: { height: 540 },
  frame: { flex: 1 },
  overlay: {
    position: 'absolute',
    top: space.sm,
    left: space.sm,
    right: space.sm,
    bottom: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  scanLine: { position: 'absolute', left: 0, right: 0, height: 3 },
  scanFill: { flex: 1, ...shadow.scan },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.card,
    borderRadius: radius.round,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    ...shadow.lifted,
  },
});
