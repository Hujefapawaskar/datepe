import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { Font, StyleSheet } from '@react-pdf/renderer';
import { Asset } from 'expo-asset';
import { colors } from '../theme';

/**
 * THE LOOK OF THE PDF: its font, its page and the text styles every PDF file shares.
 *
 * - Colours come from ../theme.ts, so the PDF always matches the app.
 * - Sizes are in points (pt), the unit of paper: an A4 page is 595 × 842 pt.
 * - The page is white (it prints well); colour is used for the brand mark, the verdict and the scores.
 */

/** The font. Weights: 400 = regular, 700 = bold, 800 = extra bold (the same three the app uses). */
const FONT = 'Plus Jakarta Sans';

// The same font files the app loads. Asset.fromModule(...).uri is the web address of the file,
// and react-pdf downloads it from there the first time a PDF is made.
Font.register({
  family: FONT,
  fonts: [
    { src: Asset.fromModule(PlusJakartaSans_400Regular).uri, fontWeight: 400 },
    { src: Asset.fromModule(PlusJakartaSans_700Bold).uri, fontWeight: 700 },
    { src: Asset.fromModule(PlusJakartaSans_800ExtraBold).uri, fontWeight: 800 },
  ],
});

// Never split a word with a hyphen at the end of a line.
Font.registerHyphenationCallback((word) => [word]);

/** The white space around the page. The bottom one is bigger: the footer sits in it. */
export const margin = { side: 40, top: 26, bottom: 48 };

/** Where the footer link goes, and how it is written. */
export const APP_URL = 'https://datepe-khaki.vercel.app';
export const APP_URL_TEXT = 'datepe-khaki.vercel.app';

/** Page and text styles. Used as style={pdf.body}. */
export const pdf = StyleSheet.create({
  // Every page. Text inside it gets this font, size and colour unless a style says otherwise.
  // There is no lineHeight here on purpose: every text style below sets its own. react-pdf 4.9 applies an
  // inherited lineHeight twice to the "Page 1 of 2" text, which pushes the whole footer off the page.
  page: {
    fontFamily: FONT,
    fontSize: 9.5,
    color: colors.ink,
    // No "fi" / "fl" ligatures (two letters drawn as one shape). With them, text copied out of the PDF
    // loses those letters: "Profile" pastes as "Profle".
    fontFeatureSettings: { liga: false },
    backgroundColor: colors.card,
    paddingTop: margin.top,
    paddingBottom: margin.bottom,
    paddingHorizontal: margin.side,
  },

  // Headings
  headline: { fontSize: 22, fontWeight: 800, lineHeight: 1.2, letterSpacing: -0.5 },
  heading: { fontSize: 12.5, fontWeight: 800, lineHeight: 1.3, letterSpacing: -0.2 },

  // Running text
  lead: { fontSize: 10.5, lineHeight: 1.55, color: colors.inkSoft },
  body: { fontSize: 9.5, lineHeight: 1.45 },
  bodySoft: { fontSize: 9.5, lineHeight: 1.45, color: colors.inkSoft },
  strong: { fontSize: 9.5, fontWeight: 700, lineHeight: 1.4 },
  small: { fontSize: 8, lineHeight: 1.45, color: colors.inkSoft },
  smallInk: { fontSize: 8, lineHeight: 1.45 },
  label: { fontSize: 7.5, fontWeight: 700, lineHeight: 1.4, letterSpacing: 0.2, color: colors.inkFaint },
});
