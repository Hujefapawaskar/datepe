import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '../theme';

type Props = {
  uri: string;
  label: string; // read out by screen readers, e.g. "Photo 1"
  style?: StyleProp<ViewStyle>; // gives the frame its size
};

/**
 * Shows the WHOLE photo inside a rounded frame, whatever its shape. Nothing is cropped.
 * The empty space around the photo is filled with a blurred, zoomed copy of the same photo.
 */
export function PhotoFrame({ uri, label, style }: Props) {
  return (
    <View style={[styles.frame, style]}>
      {/* The blurred copy is decoration, so screen readers skip it. */}
      <Image source={{ uri }} style={styles.backdrop} blurRadius={24} resizeMode="cover" aria-hidden />
      <Image source={{ uri }} style={styles.photo} resizeMode="contain" accessibilityLabel={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.tint },
  // Zoomed in a little, so the soft edges of the blur fall outside the frame.
  backdrop: { ...StyleSheet.absoluteFill, opacity: 0.55, transform: [{ scale: 1.25 }] },
  photo: { width: '100%', height: '100%' },
});
