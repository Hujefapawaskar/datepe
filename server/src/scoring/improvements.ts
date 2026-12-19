import type { Observation } from '../ai/observationSchema.js';
import type { FactorKey, Improvement, PhotoMeasurements } from '../types.js';
import { judgeExposure, judgeSharpness, photoAgeInYears } from './factors.js';
import { round1, scorePhoto, type ScoreResult, type ScoringInput } from './scorePhoto.js';
import { ASPECT, LIGHTING_POINTS, PHOTO_AGE, PLAN, RESOLUTION, SHARPNESS } from './scoringConfig.js';

/**
 * HOW WE ESTIMATE WHAT EACH TIP IS WORTH
 *
 * Every tip knows how to "fix" the photo in the scoring input (for example
 * sunglasses -> none). Because scorePhoto() is a pure function, we can simply
 * re-run it on the fixed input:
 *
 *   1. Apply ALL applicable tips          -> the best score this photo could reach.
 *   2. For each tip, apply all the OTHERS -> the score if you skipped that one tip.
 *   3. Gain of a tip = (1) - (2): the points you would miss by skipping it.
 *
 * Doing it this way (not tip by tip) handles caps correctly: a group photo with a
 * mask is capped at 4 by BOTH problems, so fixing just one alone looks useless,
 * but skipping either one costs you a lot.
 */

interface Tip {
  id: string;
  factor: FactorKey;
  title: string;
  /** quick_fix = crop or edit this photo; retake = take a new one. */
  effort: Improvement['effort'] | ((input: ScoringInput) => Improvement['effort']);
  /** Does this tip apply to this photo? */
  applies: (input: ScoringInput) => boolean;
  /** Exactly what to do. */
  action: (input: ScoringInput) => string;
  /** The same photo with this problem fixed (used to estimate the gain). */
  fix: (input: ScoringInput) => ScoringInput;
}

const LIGHTING_ADVICE: Record<Observation['lighting'] | 'unknown', string> = {
  soft_natural: 'Keep using soft daylight.',
  even_indoor: 'Daylight from a window would make it even better.',
  harsh_shadows: 'Avoid midday sun. Stand in open shade, or shoot in the hour before sunset for soft, even light.',
  backlit: 'Turn around so the light (a window or the sun) is in front of you, not behind you.',
  flash_glare: 'Turn the flash off and face a window during the day instead.',
  too_dark: 'Take it in daylight: face a window, or stand outside in open shade.',
  overexposed: 'Move out of direct bright sun into open shade, and tap your face on the screen to set the exposure.',
  unknown: 'Use soft daylight: face a window or stand outside in open shade.',
};

/** What the measurements of a well-lit photo look like (used to simulate "better light"). */
const HEALTHY_EXPOSURE: Partial<PhotoMeasurements> = {
  brightness: 120,
  contrast: 55,
  darkPixelShare: 0.02,
  brightPixelShare: 0.02,
  shadowLevel: 30,
  highlightLevel: 220,
};

/** The tip catalog. Add a new tip here and it is automatically scored and ranked. */
const TIPS: Tip[] = [
  {
    id: 'solo_photo',
    factor: 'face',
    title: 'Use a photo of just you',
    effort: 'quick_fix',
    applies: (i) => i.observation?.peopleInPhoto === 'two_or_more',
    action: () => "Crop the others out, or pick a solo photo. In a group shot, people can't tell which one is you.",
    fix: (i) => withObservation(i, { peopleInPhoto: 'one' }),
  },
  {
    id: 'remove_sunglasses',
    factor: 'face',
    title: 'Take off your sunglasses',
    effort: 'retake',
    applies: (i) => i.observation?.faceObstruction === 'sunglasses',
    action: () => 'Let people see your eyes. In a study of 60,000+ photo ratings, sunglasses lowered likability.',
    fix: (i) => withObservation(i, { faceObstruction: 'none', eyeContact: 'looking_at_camera' }),
  },
  {
    id: 'uncover_face',
    factor: 'face',
    title: 'Show your whole face',
    effort: 'retake',
    applies: (i) => i.observation?.faceObstruction === 'mask' || i.observation?.faceObstruction === 'hand_or_object',
    action: () => 'Retake it without a mask, hand, phone or cup in front of your face.',
    fix: (i) => withObservation(i, { faceObstruction: 'none' }),
  },
  {
    id: 'clear_eyes',
    factor: 'face',
    title: 'Keep your eyes visible',
    effort: 'retake',
    applies: (i) => i.observation?.faceObstruction === 'hair' || i.observation?.faceObstruction === 'heavy_shadow',
    action: (i) =>
      i.observation?.faceObstruction === 'hair'
        ? 'Move your hair away from your eyes and face.'
        : 'Tilt your cap up or face the light so no shadow falls over your eyes.',
    fix: (i) => {
      const eyesWereHidden = i.observation?.eyeContact === 'eyes_hidden';
      return withObservation(i, eyesWereHidden ? { faceObstruction: 'none', eyeContact: 'looking_at_camera' } : { faceObstruction: 'none' });
    },
  },
  {
    id: 'face_camera',
    factor: 'face',
    title: 'Turn towards the camera',
    effort: 'retake',
    applies: (i) => i.observation?.faceAngle === 'side_profile',
    action: () => 'Turn your face to the camera. A slight angle (about 30°) still looks natural and shows your whole face.',
    fix: (i) => withObservation(i, { faceAngle: 'slight_angle' }),
  },
  {
    id: 'get_closer',
    factor: 'framing',
    title: 'Get closer',
    effort: (i) => (canCropCloser(i) ? 'quick_fix' : 'retake'),
    applies: (i) => {
      const o = i.observation;
      return !!o && o.faceVisible && (o.framing === 'too_far' || o.faceSize === 'small' || o.faceSize === 'too_small');
    },
    action: (i) =>
      'Frame yourself from the head to the waist so your face fills about a third of the photo.' +
      (canCropCloser(i) ? ' Your photo has enough pixels to simply crop in.' : ''),
    fix: (i) => withObservation(i, { framing: 'waist_up', faceSize: 'good' }),
  },
  {
    id: 'step_back',
    factor: 'framing',
    title: 'Step back a little',
    effort: 'retake',
    applies: (i) => i.observation?.framing === 'face_only_closeup' || i.observation?.faceSize === 'too_close',
    action: () => 'Show your head and shoulders, not only your face. Hold the camera further away, or ask a friend.',
    fix: (i) => withObservation(i, { framing: 'head_and_shoulders', faceSize: 'good' }),
  },
  {
    id: 'fix_crop',
    factor: 'framing',
    title: 'Fix the framing',
    effort: (i) => (i.observation?.composition === 'slightly_off' ? 'quick_fix' : 'retake'),
    applies: (i) => i.observation?.composition === 'slightly_off' || i.observation?.composition === 'awkward_or_cut_off',
    action: (i) =>
      i.observation?.composition === 'slightly_off'
        ? 'Crop so your eyes sit about one third from the top and you are near the centre.'
        : 'Retake it with your whole head inside the frame and a little space above it.',
    fix: (i) => withObservation(i, { composition: 'well_placed' }),
  },
  {
    id: 'relax_pose',
    factor: 'framing',
    title: 'Relax your pose',
    effort: 'retake',
    applies: (i) => i.observation?.pose === 'stiff' || i.observation?.pose === 'awkward',
    action: () => 'Drop your shoulders, turn your body slightly and let your arms hang naturally. Chatting with the person taking the photo helps.',
    fix: (i) => withObservation(i, { pose: 'natural_relaxed' }),
  },
  {
    id: 'skip_selfie',
    factor: 'framing',
    title: 'Ask a friend to take it',
    effort: 'retake',
    applies: (i) => i.observation?.selfieType === 'arm_length_selfie' || i.observation?.selfieType === 'mirror_selfie',
    action: (i) =>
      (i.observation?.selfieType === 'mirror_selfie' ? 'Skip the mirror selfie. ' : '') +
      "Ask a friend, or prop your phone up and use a self-timer from about 1.5-2 m away. In Hinge's data, selfies were less likely to get a like.",
    fix: (i) => withObservation(i, { selfieType: 'not_selfie' }),
  },
  {
    id: 'better_light',
    factor: 'lighting',
    title: 'Use better light',
    effort: 'retake',
    applies: (i) => (i.observation ? LIGHTING_POINTS[i.observation.lighting] < 8 : judgeExposure(i.measurements).points < 8),
    action: (i) => LIGHTING_ADVICE[i.observation?.lighting ?? 'unknown'],
    fix: (i) => withMeasurements(withObservation(i, { lighting: 'soft_natural' }), HEALTHY_EXPOSURE),
  },
  {
    id: 'sharper',
    factor: 'clarity',
    title: 'Make it sharp',
    effort: 'retake',
    applies: (i) => (i.observation !== null && i.observation.focus !== 'sharp') || judgeSharpness(i.measurements).points < 8,
    action: () => 'Wipe the lens, hold the phone steady (or use a timer) and tap your face on the screen to focus.',
    fix: (i) => withMeasurements(withObservation(i, { focus: 'sharp' }), { sharpness: SHARPNESS.good + 100 }),
  },
  {
    id: 'original_file',
    factor: 'clarity',
    title: 'Upload the original file',
    effort: 'quick_fix',
    applies: (i) => Math.min(i.measurements.width, i.measurements.height) < RESOLUTION.ok,
    action: () =>
      `Use the original photo from your camera roll, not a screenshot or a copy from a chat app (at least ${RESOLUTION.great} px on the short side).`,
    fix: (i) => withMeasurements(i, scaleToShortSide(i.measurements, RESOLUTION.great)),
  },
  {
    id: 'portrait_crop',
    factor: 'framing',
    title: 'Crop to portrait (4:5)',
    effort: 'quick_fix',
    applies: (i) => i.measurements.aspectRatio > ASPECT.squareMax || i.measurements.aspectRatio < ASPECT.tallest,
    action: () => 'Dating apps show photos as tall cards. Crop to 4:5 with your face in the upper third so nothing important gets cut off.',
    fix: (i) => withMeasurements(i, { aspectRatio: 0.8 }),
  },
  {
    id: 'smile',
    factor: 'expression',
    title: 'Try a relaxed smile',
    effort: 'retake',
    applies: (i) => i.observation?.expression === 'serious_or_tense' || i.observation?.expression === 'neutral_relaxed',
    action: () => "Think of something funny just before the shot. In Photofeeler's research, a genuine smile was the biggest single boost to likability.",
    fix: (i) => withObservation(i, { expression: 'soft_smile' }),
  },
  {
    id: 'eye_contact',
    factor: 'expression',
    title: 'Look into the lens',
    effort: 'retake',
    applies: (i) => i.observation?.eyeContact === 'eyes_closed' || i.observation?.eyeContact === 'looking_away_naturally',
    action: (i) =>
      i.observation?.eyeContact === 'eyes_closed'
        ? 'Your eyes are closed. Take a few shots in a row and pick one with your eyes open, looking at the lens.'
        : 'Look into the camera lens (not at the screen) for a direct, friendly connection.',
    fix: (i) => withObservation(i, { eyeContact: 'looking_at_camera' }),
  },
  {
    id: 'clean_background',
    factor: 'background',
    title: 'Choose a cleaner background',
    effort: 'retake',
    applies: (i) => i.observation?.background === 'busy_distracting' || i.observation?.background === 'messy_or_unflattering',
    action: (i) =>
      i.observation?.background === 'messy_or_unflattering'
        ? 'Tidy up or step outside. Avoid bathrooms, unmade beds and cluttered rooms.'
        : 'Stand in front of a simple wall, greenery or open sky so nothing competes with you.',
    fix: (i) => withObservation(i, { background: 'clean_simple' }),
  },
  {
    id: 'no_filter',
    factor: 'authenticity',
    title: 'Use the unfiltered version',
    effort: 'quick_fix',
    applies: (i) => i.observation?.editing === 'noticeable_filter' || i.observation?.editing === 'heavy_filter_or_retouch',
    action: () => 'Upload the original without beauty filters or face effects. Matches expect you to look like your photos.',
    fix: (i) => withObservation(i, { editing: 'natural' }),
  },
  {
    id: 'no_overlays',
    factor: 'authenticity',
    title: 'Remove stickers and text',
    effort: 'quick_fix',
    applies: (i) => !!i.observation && i.observation.overlays !== 'none',
    action: () => 'Upload the clean original, without text, emojis, stickers or watermarks.',
    fix: (i) => withObservation(i, { overlays: 'none' }),
  },
  {
    id: 'recent_photo',
    factor: 'authenticity',
    title: 'Use a recent photo',
    effort: 'retake',
    applies: (i) => photoAgeInYears(i.measurements) >= PHOTO_AGE.fineYears,
    action: (i) =>
      `This photo is from ${new Date(i.measurements.takenAt ?? Date.now()).getFullYear()}. ` +
      'Use one from the last year or two so you look like your photos when you meet.',
    fix: (i) => withMeasurements(i, { takenAt: new Date().toISOString() }),
  },
  {
    id: 'no_rude_gesture',
    factor: 'expression',
    title: 'Skip the rude gesture',
    effort: 'retake',
    applies: (i) => i.observation?.safety.offensiveGesture === true,
    action: () => 'A rude gesture can read as hostile to someone who does not know you yet. Pick a photo without it.',
    fix: (i) => (i.observation ? withObservation(i, { safety: { ...i.observation.safety, offensiveGesture: false } }) : i),
  },
];

/**
 * Builds the improvement plan: the tips that matter most for this photo,
 * best first, and the rating the photo could reach with all of them.
 */
export function planImprovements(
  input: ScoringInput,
  current: ScoreResult,
): { improvements: Improvement[]; potentialRating: number } {
  // Some problems can't be fixed by tweaking this photo (safety, not a photo, no face).
  const unfixable = current.caps.find((cap) => cap.blocking && cap.id !== 'group_photo');
  if (unfixable) {
    return {
      improvements: [
        {
          id: 'choose_another',
          factor: 'overall',
          title: 'Choose a different photo',
          action: `Small changes won't fix this one, because ${unfixable.reason}. Pick a clear, recent photo of just you.`,
          effort: 'retake',
          estimatedGain: 0,
        },
      ],
      potentialRating: current.rating,
    };
  }

  const tips = TIPS.filter((tip) => tip.applies(input));
  const applyAll = (list: Tip[]) => list.reduce((state, tip) => tip.fix(state), input);
  const bestPossible = scorePhoto(applyAll(tips)).preciseScore;

  const ranked = tips
    .map((tip) => {
      const withoutThisTip = scorePhoto(applyAll(tips.filter((other) => other !== tip))).preciseScore;
      return { tip, gain: bestPossible - withoutThisTip };
    })
    .filter((entry) => entry.gain >= PLAN.minGain)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, PLAN.maxTips);

  const potentialScore = scorePhoto(applyAll(ranked.map((entry) => entry.tip))).preciseScore;

  return {
    improvements: ranked.map(({ tip, gain }) => ({
      id: tip.id,
      factor: tip.factor,
      title: tip.title,
      action: tip.action(input),
      effort: typeof tip.effort === 'function' ? tip.effort(input) : tip.effort,
      estimatedGain: round1(gain),
    })),
    potentialRating: Math.max(current.rating, Math.min(10, Math.round(potentialScore))),
  };
}

// ───────────────────────── Helpers ─────────────────────────

/** A copy of the input with some AI observations changed. */
function withObservation(input: ScoringInput, changes: Partial<Observation>): ScoringInput {
  if (!input.observation) return input;
  return { ...input, observation: { ...input.observation, ...changes } };
}

/** A copy of the input with some measurements changed. */
function withMeasurements(input: ScoringInput, changes: Partial<PhotoMeasurements>): ScoringInput {
  return { ...input, measurements: { ...input.measurements, ...changes } };
}

/** If the photo has plenty of pixels, the user can crop in instead of retaking it. */
function canCropCloser(input: ScoringInput): boolean {
  return Math.min(input.measurements.width, input.measurements.height) >= 2 * RESOLUTION.great;
}

function scaleToShortSide(m: PhotoMeasurements, target: number): Partial<PhotoMeasurements> {
  const factor = target / Math.max(1, Math.min(m.width, m.height));
  return { width: Math.round(m.width * factor), height: Math.round(m.height * factor) };
}
