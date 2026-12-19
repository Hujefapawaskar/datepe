import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet } from 'react-native';
import { colors, radius } from '../theme';
import type { PickedPhoto } from '../utils/pickPhoto';
import { Viewfinder } from './Viewfinder';

type Props = {
  photo: PickedPhoto;
  scanning?: boolean; // true while the server analyzes it
  size?: 'large' | 'small';
};

/**
 * Shows the whole chosen photo (nothing cropped) in a viewfinder frame, so you see exactly what gets rated.
 * While `scanning`, the photo dims and a line of light sweeps over it.
 */
export function PhotoPreview({ photo, scanning = false, size = 'large' }: Props) {
  return (
    <Viewfinder style={[styles.frame, size === 'large' ? styles.large : styles.small]} inset={12}>
      <Image
        source={{ uri: photo.uri }}
        style={[styles.image, scanning && styles.dimmed]}
        resizeMode="contain"
        accessibilityLabel="The photo you chose"
      />
      {scanning ? <ScanLine /> : null}
    </Viewfinder>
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

  const top = position.interpolate({ inputRange: [0, 1], outputRange: ['8%', '92%'] });
  return <Animated.View style={[styles.scanLine, { top }]} />;
}

const styles = StyleSheet.create({
  frame: { backgroundColor: colors.paperSunken, borderRadius: radius.lg, overflow: 'hidden' },
  large: { height: 380 },
  small: { height: 240 },
  image: { width: '100%', height: '100%' },
  dimmed: { opacity: 0.45 },
  scanLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 2,
    backgroundColor: colors.accent,
    boxShadow: '0px 0px 14px 3px rgba(163, 50, 75, 0.55)',
  },
});
