import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import type { FactorResult, VerdictLevel } from './types';

/**
 * THE DESIGN SYSTEM: every colour, size and font in one place.
 * Change a value here and every screen updates.
 *
 * The look: DatePe's magenta-to-coral, on a warm white page with dark ink text.
 * - Magenta marks what you can press (buttons, links, the keyboard focus ring).
 * - The magenta-to-coral gradient is decoration (logo, home picture, icon tiles, progress). No text sits on it.
 * - Green / amber / red always MEAN something: the verdict and the scores.
 */
export const colors = {
  // Brand
  brand: '#E0245E', // DatePe magenta: main buttons, the focus ring, the big headline words
  brandDeep: '#B8124A', // darker magenta: small text and links, and a button under the mouse
  coral: '#FF6B4A', // the warm end of the brand gradient

  // Surfaces
  page: '#FFF7F5', // the page: a warm blush white
  card: '#FFFFFF', // cards sit on the page
  tint: '#FFEDF0', // soft pink: chips, icon tiles, the upload area
  line: '#F0E2E4', // thin borders, empty bar tracks, a disabled button
  lineStrong: '#E5C3CC', // borders that must be seen: outlined buttons, dashed photo slots

  // Text
  ink: '#1F1419', // main text
  inkSoft: '#54464D', // secondary text
  inkFaint: '#75666D', // small labels and captions
  onBrand: '#FFFFFF', // text and icons on magenta

  // Colours with a meaning. Each has a soft version for backgrounds.
  good: '#0E7A56', // green: use it / strong
  goodSoft: '#E6F6EF',
  okay: '#A85507', // amber: improve it first / okay
  okaySoft: '#FFF2DE',
  bad: '#C42126', // red: don't use it / weak
  badSoft: '#FDECEC',

  // See-through layers
  glow: 'rgba(255, 255, 255, 0.16)', // circles of light on the home picture
  silhouette: 'rgba(255, 255, 255, 0.82)', // the faceless figure in the example photos
  scrim: 'rgba(31, 20, 25, 0.45)', // dims a photo while it is analyzed
};

/** Colour lists for <LinearGradient colors={...}>. */
export const gradients = {
  brand: [colors.brand, colors.coral], // magenta → coral: DatePe's signature
  blush: ['#FFE4EB', '#FFEEE2'], // the same idea, very pale: calm panels with dark text on them
  pageTop: ['#FFE9EE', colors.page], // a pink glow at the top of every page
  // The three example photos on the home screen
  sampleSky: ['#CFE6FF', '#8DBBF5'],
  sampleMint: ['#C8F3E0', '#6FCDA4'],
  sampleSun: ['#FFE7B0', '#FFB95E'],
} as const;

/**
 * A "tone" is a pair of colours: a strong one for text and icons, a soft one for the background behind them.
 * Badges, notices and the verdict all pick a tone.
 */
export type Tone = 'good' | 'okay' | 'bad' | 'brand' | 'neutral';

export const tones: Record<Tone, { main: string; soft: string }> = {
  good: { main: colors.good, soft: colors.goodSoft },
  okay: { main: colors.okay, soft: colors.okaySoft },
  bad: { main: colors.bad, soft: colors.badSoft },
  brand: { main: colors.brandDeep, soft: colors.tint },
  neutral: { main: colors.inkSoft, soft: colors.line },
};

/** Green for a usable photo, amber for "improve it first", red for "don't use". */
export function verdictTone(level: VerdictLevel): Tone {
  if (level === 'great' || level === 'good') return 'good';
  if (level === 'needs_work') return 'okay';
  return 'bad';
}

/** The tone of one factor in the score breakdown. */
export function statusTone(status: FactorResult['status']): Tone {
  if (status === 'strong') return 'good';
  if (status === 'okay') return 'okay';
  if (status === 'weak') return 'bad';
  return 'neutral'; // not_checked
}

/** Spacing scale: 4 / 8 / 12 / 16 / 24 / 32, plus 56 between the big sections of a page. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 56 };

/** Corner radius: small for chips and bars, large for cards and photos. Everything is rounded: it is a friendly app. */
export const radius = { sm: 10, md: 16, lg: 24, xl: 32, round: 999 };

/**
 * Font families, loaded in app/_layout.tsx. One family (Plus Jakarta Sans) in three weights.
 * With custom fonts, each weight is its own family, so we pick a family instead of a fontWeight.
 */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  bold: 'PlusJakartaSans_700Bold', // buttons, labels, strong text
  extrabold: 'PlusJakartaSans_800ExtraBold', // headlines and big numbers
};

/** Text styles, used as style={type.body}. */
export const type = StyleSheet.create({
  // Headings
  hero: { fontFamily: fonts.extrabold, fontSize: 40, lineHeight: 44, letterSpacing: -0.8, color: colors.ink },
  heroWide: { fontFamily: fonts.extrabold, fontSize: 68, lineHeight: 70, letterSpacing: -1.6, color: colors.ink },
  headline: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: colors.ink },
  headlineWide: { fontFamily: fonts.extrabold, fontSize: 40, lineHeight: 46, letterSpacing: -0.8, color: colors.ink },
  heading: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3, color: colors.ink },
  title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.1, color: colors.ink },

  // Running text
  lead: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 26, color: colors.inkSoft },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.ink },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.ink },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.inkSoft },
  smallStrong: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 21, color: colors.ink },
  label: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, letterSpacing: 0.2, color: colors.inkFaint },
});

/** How wide things get. */
export const layout = {
  readWidth: 640, // one column: phones and tablets
  maxWidth: 1120, // two columns: computers
  wideFrom: 960, // from this window width, screens switch to two columns (see utils/useIsWide.ts)
};

/** Animation lengths in milliseconds. */
export const motion = { fast: 160, normal: 360, slow: 900 };

/** Shadows. Cards float a little; things you can press float more when the mouse is over them. */
export const shadow = {
  card: { boxShadow: '0px 1px 2px rgba(31, 20, 25, 0.04), 0px 12px 28px -16px rgba(31, 20, 25, 0.18)' },
  lifted: { boxShadow: '0px 2px 4px rgba(31, 20, 25, 0.05), 0px 24px 40px -18px rgba(31, 20, 25, 0.30)' },
  brand: { boxShadow: '0px 12px 22px -12px rgba(224, 36, 94, 0.70)' }, // a magenta glow under the main button
  scan: { boxShadow: '0px 0px 18px 4px rgba(255, 107, 74, 0.75)' }, // the light around the scan line
};

/** The ring drawn around a control that has the keyboard focus (press Tab on a computer to see it). */
export const focusRing: ViewStyle = {
  outlineColor: colors.brand,
  outlineStyle: 'solid',
  outlineWidth: 2,
  outlineOffset: 3,
};

/** Style rules only web browsers understand. Phones get an empty style. */
function webOnly(rules: object): ViewStyle {
  return Platform.OS === 'web' ? (rules as ViewStyle) : {};
}

/** Web: hover changes (lift, shadow, colour) glide for a moment instead of jumping. */
export const glide = webOnly({
  transitionProperty: 'transform, box-shadow, background-color, border-color',
  transitionDuration: `${motion.fast}ms`,
});
