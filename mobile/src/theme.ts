import { StyleSheet } from 'react-native';
import type { FactorResult, VerdictLevel } from './types';

/**
 * THE DESIGN SYSTEM: every colour, size and font in one place.
 * Change a value here and every screen updates.
 *
 * The look: ink on warm paper, like a printed photo magazine.
 * Colour is only used where it MEANS something (the verdict and the scores).
 * Everything else is ink, paper and one accent colour.
 */
export const colors = {
  // Surfaces
  paper: '#F3EEE5', // the page: warm ivory, never pure white
  paperRaised: '#FBF8F3', // cards
  paperSunken: '#E9E2D6', // wells: empty photo slots, bar tracks
  night: '#15120F', // dark panels: the home banner and the waiting screen
  nightRaised: '#221E1A',

  // Text
  ink: '#171411', // main text and the main buttons
  inkSoft: '#57504A', // secondary text
  inkFaint: '#6B635A', // captions and small labels
  nightText: '#F3EEE5', // text on dark panels
  nightSoft: '#B3A898', // secondary text on dark panels

  // Lines
  rule: '#DCD3C4', // thin borders
  ruleStrong: '#BDB1A0', // dashed borders of empty photo slots

  // The one accent colour: emphasis, links, step numbers, keyboard focus
  accent: '#A3324B',
  accentOnNight: '#E58A9C', // the same accent, lighter, for dark panels (the dark one is unreadable there)

  // Colours with a meaning
  good: '#2D6A4F', // green: use it
  okay: '#8A500C', // ochre: improve it first
  bad: '#9C2D20', // brick red: don't use it
};

/** Spacing scale (from the design skills): 4 / 8 / 12 / 16 / 24 / 32, plus 48 between big sections. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 };

/** Corner radius: small for chips and thumbnails, large for cards and panels. */
export const radius = { sm: 6, md: 12, lg: 20, xl: 28, round: 999 };

/**
 * Font families, loaded in app/_layout.tsx.
 * With custom fonts, each weight is its own family, so we pick a family instead of a fontWeight.
 */
export const fonts = {
  display: 'InstrumentSerif_400Regular', // headlines and big numbers
  displayItalic: 'InstrumentSerif_400Regular_Italic', // the emphasised words in a headline
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_500Medium', // small labels and data, like a camera's read-out
};

/** Text styles, used as style={type.body}. Sizes follow the scale 12 / 14 / 16 / 18 / 24 / 32 / 44. */
export const type = StyleSheet.create({
  display: { fontFamily: fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -0.5, color: colors.ink },
  headline: { fontFamily: fonts.display, fontSize: 32, lineHeight: 36, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.ink },
  lead: { fontFamily: fonts.body, fontSize: 18, lineHeight: 27, color: colors.inkSoft },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.inkSoft },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: colors.ink },
  label: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
});

/** The widest the content gets, so lines stay readable on a computer screen. */
export const layout = { maxWidth: 680 };

/** Animation lengths in milliseconds. */
export const motion = { fast: 160, normal: 360, slow: 800 };

/** A soft shadow for things that sit "on top" of the page, like a printed photo. */
export const shadow = { boxShadow: '0px 18px 40px -18px rgba(23, 20, 17, 0.35)' };

/** A see-through version of a colour, for soft backgrounds ('1A' = 10% opacity). */
export function tint(hexColor: string, opacity = '1A'): string {
  return hexColor + opacity;
}

/** Green for a usable photo, ochre for "improve it first", red for "don't use". */
export function verdictColor(level: VerdictLevel): string {
  if (level === 'great' || level === 'good') return colors.good;
  if (level === 'needs_work') return colors.okay;
  return colors.bad;
}

/** Colour of one factor's bar in the score breakdown. */
export function statusColor(status: FactorResult['status']): string {
  if (status === 'strong') return colors.good;
  if (status === 'okay') return colors.okay;
  if (status === 'weak') return colors.bad;
  return colors.inkFaint; // not_checked
}
