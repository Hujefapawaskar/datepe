/**
 * ⭐ THE SCORING RULEBOOK ⭐
 *
 * Every number that decides a rating lives in this file, so tuning the
 * analyzer means editing ONE place.
 *
 * How a rating is made:
 *   1. Each of the 7 factors gets a score from 0 to 10 (see factors.ts).
 *   2. Overall score = weighted average of the factor scores, using FACTOR_WEIGHTS.
 *   3. Hard rules (CAPS) can limit the score, e.g. sunglasses -> at most 6/10,
 *      and the "weak spot" rule: any factor below 6/10 -> at most 7/10.
 *   4. Rating = overall score rounded to a whole number (1-10).
 *
 * TypeScript checks that every AI label has points: add a label to the
 * schema (ai/observationSchema.ts) and this file won't compile until you
 * give it points here.
 */
import type { Observation } from '../ai/observationSchema.js';
import type { FactorKey } from '../types.js';

// ───────────────────────────────────────────────────────────────
// 1. FACTOR WEIGHTS: how much each factor counts (they add up to 100)
// ───────────────────────────────────────────────────────────────
export const FACTOR_WEIGHTS: Record<FactorKey, number> = {
  face: 25, // can people clearly see who you are? The main job of a profile photo.
  expression: 15, // warmth and eye contact: the biggest likability effect in the research
  lighting: 15, // the biggest technical driver of photo quality
  framing: 15, // pose, composition, framing and photo dimensions
  clarity: 10, // sharpness and resolution (most phones are fine, so lower weight)
  background: 10, // only clearly distracting backgrounds hurt
  authenticity: 10, // real, unfiltered and recent
};

export const FACTOR_LABELS: Record<FactorKey, string> = {
  face: 'Face visibility',
  expression: 'Expression & eye contact',
  lighting: 'Lighting',
  framing: 'Pose & framing',
  clarity: 'Sharpness & resolution',
  background: 'Background',
  authenticity: 'Authenticity',
};

// ───────────────────────────────────────────────────────────────
// 2. POINTS TABLES: what each AI label is worth (out of 10)
// ───────────────────────────────────────────────────────────────

// Face visibility: start from the face size, then subtract penalties.
// On a phone-sized profile card the face must be easy to see, so a small face is "weak".
export const FACE_SIZE_POINTS: Record<Observation['faceSize'], number> = {
  good: 10,
  too_close: 7,
  small: 5,
  too_small: 3,
  none: 0,
};
export const FACE_OBSTRUCTION_PENALTY: Record<Observation['faceObstruction'], number> = {
  none: 0,
  hair: 2,
  heavy_shadow: 3,
  sunglasses: 4,
  hand_or_object: 5,
  mask: 6,
};
export const FACE_ANGLE_PENALTY: Record<Observation['faceAngle'], number> = {
  facing_camera: 0,
  slight_angle: 0, // a three-quarter view is natural, not a problem
  side_profile: 3,
  not_visible: 10,
};

// Expression & eye contact. A big smile beats a soft smile by only 1 point:
// research disagrees about teeth by gender, and we never use gender.
export const EXPRESSION_POINTS: Record<Observation['expression'], number> = {
  big_smile_or_laugh: 10,
  soft_smile: 9,
  neutral_relaxed: 7, // a calm face is still fine, so it is not punished hard
  serious_or_tense: 3, // frowning, stern or uncomfortable: weak, so the photo can't be "great"
  not_visible: 2,
};
export const EYE_CONTACT_POINTS: Record<Observation['eyeContact'], number> = {
  looking_at_camera: 10,
  looking_away_naturally: 7,
  eyes_closed: 3,
  eyes_hidden: 3,
  not_visible: 2,
};
/** Inside this factor: expression counts 60%, eye contact 40%. */
export const EXPRESSION_SHARE = 0.6;

// Lighting
export const LIGHTING_POINTS: Record<Observation['lighting'], number> = {
  soft_natural: 10,
  even_indoor: 8,
  harsh_shadows: 5,
  flash_glare: 5,
  backlit: 4,
  overexposed: 3,
  too_dark: 3,
};
/** If the pixels show a severe exposure problem, lighting can't score above this. */
export const LIGHTING_MAX_IF_SEVERE = 4;

// Pose & framing (also includes the photo's dimensions)
export const FRAMING_POINTS: Record<Observation['framing'], number> = {
  head_and_shoulders: 10,
  waist_up: 10,
  full_body: 7, // great as a 2nd photo, but the face is small on a main photo
  face_only_closeup: 7,
  too_far: 3,
};
export const COMPOSITION_POINTS: Record<Observation['composition'], number> = {
  well_placed: 10,
  slightly_off: 7,
  awkward_or_cut_off: 3,
};
export const POSE_POINTS: Record<Observation['pose'], number> = {
  natural_relaxed: 10,
  stiff: 7,
  awkward: 4,
};
// In Hinge's data, selfies were much less likely to get a like, so a selfie costs real points.
// A mirror selfie makes framing "weak" on its own, so it can't be rated "great".
export const SELFIE_PENALTY: Record<Observation['selfieType'], number> = {
  not_selfie: 0,
  arm_length_selfie: 4,
  mirror_selfie: 5,
};
/** How the framing factor is mixed from its parts (adds up to 1). */
export const FRAMING_MIX = { framing: 0.4, composition: 0.2, pose: 0.2, dimensions: 0.2 };

// Sharpness & resolution
export const FOCUS_POINTS: Record<Observation['focus'], number> = {
  sharp: 10,
  slightly_soft: 6,
  blurry: 2,
};
/** If the pixels show the whole photo is very blurry, focus can't score above this. */
export const FOCUS_MAX_IF_SEVERE = 4;
/** Inside this factor: sharpness counts 70%, resolution 30%. */
export const SHARPNESS_SHARE = 0.7;

// Background: research found the setting itself barely matters,
// so only clearly distracting or messy backgrounds lose points.
export const BACKGROUND_POINTS: Record<Observation['background'], number> = {
  clean_simple: 10,
  pleasant_context: 10,
  busy_distracting: 5,
  messy_or_unflattering: 3,
};

// Authenticity: real, unfiltered and recent
export const EDITING_POINTS: Record<Observation['editing'], number> = {
  natural: 10,
  light_edit: 9,
  noticeable_filter: 6,
  heavy_filter_or_retouch: 3,
};
export const OVERLAY_PENALTY: Record<Observation['overlays'], number> = {
  none: 0,
  text_or_stickers: 3,
  watermark_or_logo: 2,
};
/**
 * Photo age from the EXIF date. An unknown date is never punished.
 * Over 4 years old makes authenticity "weak": matches should recognise you when you meet.
 */
export const PHOTO_AGE = { fineYears: 2, oldYears: 4, oldPenalty: 2, veryOldPenalty: 5 };

// ───────────────────────────────────────────────────────────────
// 3. MEASUREMENT THRESHOLDS (numbers measured from the pixels)
// ───────────────────────────────────────────────────────────────

/**
 * Exposure, from image/measureImage.ts (brightness values are 0-255).
 * Calibrated by darkening/brightening test photos: in normal photos the brightest 5%
 * of pixels sit at 140-250, a real night scene at ~90, a badly underexposed one below 40.
 */
export const EXPOSURE = {
  severeDarkHighlight: 60, // even the brightest 5% of pixels are darker than this -> underexposed
  severeBrightShadow: 190, // even the darkest 5% of pixels are brighter than this -> washed out
  problemShare: 0.25, // >25% almost-black or almost-white pixels: maybe a problem (could be the background)
  minContrast: 20, // below this the photo looks flat or hazy
};

/**
 * Sharpness = edge strength of the sharpest area (see measureImage.ts).
 * Calibrated by blurring test photos: sharp ~170-900, light blur ~70-400, heavy blur below 25.
 */
export const SHARPNESS = { blurry: 25, soft: 100, good: 250 };

/** Resolution, by the short side of the photo in pixels. */
export const RESOLUTION = { tiny: 320, low: 480, ok: 720, great: 1080 };

/** Dimensions: width / height. Dating apps show tall cards, so portrait photos fit best. */
export const ASPECT = { tallest: 0.5, portraitMax: 0.9, squareMax: 1.1, landscapeMax: 1.5 };

// ───────────────────────────────────────────────────────────────
// 4. HARD RULES (CAPS): the highest rating a photo can get when...
// ───────────────────────────────────────────────────────────────
export const CAPS = {
  safetyBlock: 1, // nudity, a child, weapons, drugs, violence, hate symbols
  notAPhoto: 2, // screenshot, cartoon, AI-generated look, meme
  noFace: 2,
  groupPhoto: 4,
  faceCovered: 4, // mask, hand or object over the face
  veryBlurry: 4,
  tinyResolution: 4,
  offensiveGesture: 5,
  severeExposure: 5,
  faceTooSmall: 6, // the face is too small to make out on a phone screen
  sunglasses: 6,
  heavyFilter: 6,
  // The "weak spot" rule: a weighted average can hide one bad problem behind six good
  // factors (a messy bathroom background alone only costs 0.7 points). So if ANY factor
  // is weak (below STATUS_THRESHOLDS.okay), the photo can't be "great": at most 7/10.
  weakSpot: 7,
};

// ───────────────────────────────────────────────────────────────
// 5. VERDICT AND DISPLAY
// ───────────────────────────────────────────────────────────────

/** Rating needed for each verdict. Below needsWork = "Don't use this photo". */
export const VERDICT_THRESHOLDS = { great: 8, good: 7, needsWork: 5 };

/** A factor is "strong" at 8+, "okay" at 6+, otherwise "weak". */
export const STATUS_THRESHOLDS = { strong: 8, okay: 6 };

/** Improvement plan: at most this many tips, each worth at least minGain rating points. */
export const PLAN = { maxTips: 5, minGain: 0.1 };
