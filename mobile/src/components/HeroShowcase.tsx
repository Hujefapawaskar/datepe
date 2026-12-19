import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, fonts, gradients, radius, shadow, space, tones, type, type Tone } from '../theme';
import { Icon } from './Icon';

/**
 * The picture on the home screen: three example photos, each with a rating, the best one in front.
 * It shows what the app does at a glance. Only an illustration: no real people, no real results.
 */
export function HeroShowcase({ big }: { big: boolean }) {
  return (
    <LinearGradient
      colors={gradients.brand}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.stage, big && styles.stageBig]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Example: three photos rated 5, 9 and 7 out of 10. The 9 is marked as the best pick. Tip: take off sunglasses for 2 more points."
    >
      {/* Two soft circles of light. Only decoration. */}
      <View style={[styles.glow, styles.glowTop]} />
      <View style={[styles.glow, styles.glowBottom]} />

      {/* The three photos, fanned out like cards. On a wide screen the whole fan is drawn bigger. */}
      <View style={[styles.fan, big && styles.fanBig]}>
        <ExamplePhoto fill={gradients.sampleSky} rating={5} tone="okay" style={styles.photoLeft} />
        <ExamplePhoto fill={gradients.sampleSun} rating={7} tone="good" style={styles.photoRight} />
        <ExamplePhoto fill={gradients.sampleMint} rating={9} tone="good" best style={styles.photoFront} />
      </View>

      <View style={[styles.chip, styles.chipTop]}>
        <Icon name="check" size={16} color={colors.good} />
        <Text style={type.smallStrong}>Great light</Text>
      </View>
      <View style={[styles.chip, styles.chipBottom]}>
        <Text style={[type.smallStrong, { color: colors.good }]}>+2.0</Text>
        <Text style={type.smallStrong}>Take off sunglasses</Text>
      </View>
    </LinearGradient>
  );
}

type ExamplePhotoProps = {
  fill: readonly [string, string]; // the two colours of the pretend photo
  rating: number;
  tone: Tone; // colour of the rating
  best?: boolean; // adds the "Best pick" ribbon
  style: StyleProp<ViewStyle>; // where it sits in the fan
};

/** One pretend photo: a white print with a faceless head-and-shoulders shape and its rating. */
function ExamplePhoto({ fill, rating, tone, best = false, style }: ExamplePhotoProps) {
  return (
    <View style={[styles.print, style]}>
      <LinearGradient colors={fill} style={styles.picture}>
        {/* Faceless on purpose: we rate photos, not people. */}
        <Svg width="100%" height="100%" viewBox="0 0 100 125">
          <Circle cx={50} cy={52} r={19} fill={colors.silhouette} />
          <Path d="M12 125c0-23 17-37 38-37s38 14 38 37z" fill={colors.silhouette} />
        </Svg>
      </LinearGradient>

      {best ? (
        <View style={styles.ribbon}>
          <Icon name="heart" size={12} color={colors.onBrand} filled />
          <Text style={styles.ribbonText}>Best pick</Text>
        </View>
      ) : null}

      <View style={styles.rating}>
        <Text style={[styles.ratingNumber, { color: tones[tone].main }]}>{rating}</Text>
        <Text style={styles.ratingOutOf}>/10</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: 360, borderRadius: radius.xl, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  stageBig: { height: 560 },
  glow: { position: 'absolute', borderRadius: radius.round, backgroundColor: colors.glow },
  glowTop: { width: 300, height: 300, top: -110, right: -90 },
  glowBottom: { width: 220, height: 220, bottom: -90, left: -60 },

  // The fan is a fixed-size box; the three photos are placed inside it.
  fan: { width: 316, height: 200, marginBottom: space.md },
  fanBig: { transform: [{ scale: 1.5 }] },
  print: {
    position: 'absolute',
    width: 124,
    height: 156,
    padding: 5,
    backgroundColor: colors.card,
    borderRadius: radius.md + 2,
    ...shadow.lifted,
  },
  photoLeft: { left: 0, top: 26, transform: [{ rotate: '-8deg' }] },
  photoRight: { right: 0, top: 26, transform: [{ rotate: '8deg' }] },
  photoFront: { left: 92, top: 4, width: 132, height: 166 },
  picture: { flex: 1, borderRadius: radius.md - 2, overflow: 'hidden' },

  ribbon: {
    position: 'absolute',
    top: -11,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.brandDeep,
    borderRadius: radius.round,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
  },
  ribbonText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: colors.onBrand },
  rating: {
    position: 'absolute',
    bottom: -13,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: colors.card,
    borderRadius: radius.round,
    paddingHorizontal: space.md,
    paddingVertical: 2,
    ...shadow.card,
  },
  ratingNumber: { fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 26 },
  ratingOutOf: { fontFamily: fonts.bold, fontSize: 12, color: colors.inkFaint },

  // Floating notes
  chip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: colors.card,
    borderRadius: radius.round,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    ...shadow.lifted,
  },
  chipTop: { top: space.lg, left: space.lg },
  chipBottom: { bottom: space.lg, right: space.lg },
});
