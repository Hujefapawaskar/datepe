import type { Observation } from '../ai/observationSchema.js';
import type { AiCheck, FactorKey, PhotoMeasurements } from '../types.js';
import { PHRASES } from './phrases.js';
import {
  ASPECT,
  BACKGROUND_POINTS,
  COMPOSITION_POINTS,
  EDITING_POINTS,
  EXPOSURE,
  EXPRESSION_POINTS,
  EXPRESSION_SHARE,
  EYE_CONTACT_POINTS,
  FACE_ANGLE_PENALTY,
  FACE_OBSTRUCTION_PENALTY,
  FACE_SIZE_POINTS,
  FOCUS_MAX_IF_SEVERE,
  FOCUS_POINTS,
  FRAMING_MIX,
  FRAMING_POINTS,
  LIGHTING_MAX_IF_SEVERE,
  LIGHTING_POINTS,
  OVERLAY_PENALTY,
  PHOTO_AGE,
  POSE_POINTS,
  RESOLUTION,
  SELFIE_PENALTY,
  SHARPNESS,
  SHARPNESS_SHARE,
} from './scoringConfig.js';

/** One factor's result, before it is turned into report text. */
export interface FactorScore {
  key: FactorKey;
  score: number | null; // 0-10, or null = could not be checked (AI off)
  positive: string; // the best thing about this factor
  negative: string | null; // the biggest problem, if it costs at least 1 point
  details: string[]; // supporting evidence
}

/** One piece of evidence inside a factor, and how many points (out of 10) it costs. */
interface Signal {
  text: string;
  loss: number;
}

// ───────────────────────── The 7 factors ─────────────────────────

/** Face visibility: start from the face size, subtract penalties for anything covering it. */
export function scoreFace(obs: Observation | null): FactorScore {
  if (!obs) return notChecked('face');
  if (!obs.faceVisible) {
    return explain('face', 0, [{ text: PHRASES.faceSize.none, loss: 10 }], aiNote(obs.notes.face));
  }
  const size = FACE_SIZE_POINTS[obs.faceSize];
  const obstruction = FACE_OBSTRUCTION_PENALTY[obs.faceObstruction];
  const angle = FACE_ANGLE_PENALTY[obs.faceAngle];

  return explain(
    'face',
    size - obstruction - angle,
    [
      { text: PHRASES.faceSize[obs.faceSize], loss: 10 - size },
      { text: PHRASES.faceObstruction[obs.faceObstruction], loss: obstruction },
      { text: PHRASES.faceAngle[obs.faceAngle], loss: angle },
    ],
    aiNote(obs.notes.face),
  );
}

/** Expression & eye contact: 60% expression, 40% eye contact. */
export function scoreExpression(obs: Observation | null): FactorScore {
  if (!obs) return notChecked('expression');
  const expression = EXPRESSION_POINTS[obs.expression];
  const eyes = EYE_CONTACT_POINTS[obs.eyeContact];
  const eyeShare = 1 - EXPRESSION_SHARE;

  return explain(
    'expression',
    EXPRESSION_SHARE * expression + eyeShare * eyes,
    [
      { text: PHRASES.expression[obs.expression], loss: EXPRESSION_SHARE * (10 - expression) },
      { text: PHRASES.eyeContact[obs.eyeContact], loss: eyeShare * (10 - eyes) },
    ],
    aiNote(obs.notes.expression),
  );
}

/**
 * Lighting: the AI's label, double-checked against the pixels.
 *   Rule A (veto): pixels show a SEVERE exposure problem -> cap lighting, whatever the AI said.
 *   Rule B (second opinion): AI says "too dark/too bright" but the pixels look healthy
 *          -> average both opinions (guards against mistaking dark skin or clothes for bad light).
 *   Rule C (default): use the AI label. It can see light direction, shadows and flash.
 */
export function scoreLighting(obs: Observation | null, m: PhotoMeasurements, checks: AiCheck[]): FactorScore {
  const exposure = judgeExposure(m);
  if (!obs) {
    return explain('lighting', exposure.points, [{ text: exposure.text, loss: 10 - exposure.points }]);
  }

  const aiPoints = LIGHTING_POINTS[obs.lighting];
  const aiLabel = PHRASES.lighting[obs.lighting];
  let score = aiPoints;
  let mainText = aiLabel;
  let decision = 'No conflict, so we used the AI label (it can see light direction, shadows and flash; pixel statistics cannot).';

  if (exposure.severe && aiPoints > LIGHTING_MAX_IF_SEVERE) {
    score = LIGHTING_MAX_IF_SEVERE;
    mainText = exposure.text;
    decision = `The pixels show a severe exposure problem, so lighting is capped at ${LIGHTING_MAX_IF_SEVERE}/10.`;
  } else if ((obs.lighting === 'too_dark' || obs.lighting === 'overexposed') && exposure.points === 10) {
    score = (aiPoints + exposure.points) / 2;
    decision =
      'The pixels look healthy, so we averaged both opinions instead of trusting the AI alone. ' +
      'This guards against mistaking a darker skin tone or dark clothes for bad lighting.';
  }
  checks.push({ topic: 'Lighting', aiSaid: aiLabel, weFound: exposure.text, decision });

  const details = [...aiNote(obs.notes.lighting), `Pixel check: ${exposure.text}`];
  return explain('lighting', score, [{ text: mainText, loss: 10 - score }], details);
}

/** Pose & framing: framing 40%, composition 20%, pose 20%, photo dimensions 20%, minus a selfie penalty. */
export function scoreFraming(obs: Observation | null, m: PhotoMeasurements): FactorScore {
  const dims = judgeDimensions(m);
  if (!obs) {
    return explain('framing', dims.points, [{ text: dims.text, loss: 10 - dims.points }]);
  }
  const framing = FRAMING_POINTS[obs.framing];
  const composition = COMPOSITION_POINTS[obs.composition];
  const pose = POSE_POINTS[obs.pose];
  const selfie = SELFIE_PENALTY[obs.selfieType];

  const score =
    FRAMING_MIX.framing * framing +
    FRAMING_MIX.composition * composition +
    FRAMING_MIX.pose * pose +
    FRAMING_MIX.dimensions * dims.points -
    selfie;

  return explain(
    'framing',
    score,
    [
      { text: PHRASES.framing[obs.framing], loss: FRAMING_MIX.framing * (10 - framing) },
      { text: PHRASES.composition[obs.composition], loss: FRAMING_MIX.composition * (10 - composition) },
      { text: PHRASES.pose[obs.pose], loss: FRAMING_MIX.pose * (10 - pose) },
      { text: dims.text, loss: FRAMING_MIX.dimensions * (10 - dims.points) },
      { text: PHRASES.selfieType[obs.selfieType], loss: selfie },
    ],
    aiNote(obs.notes.framing),
  );
}

/**
 * Sharpness & resolution: 70% sharpness, 30% resolution.
 * For sharpness the AI is trusted more, because it knows whether the FACE is sharp
 * (our measurement can be fooled by a sharp background). The measurement can only
 * veto: if almost nothing in the photo is sharp, sharpness is capped.
 */
export function scoreClarity(obs: Observation | null, m: PhotoMeasurements, checks: AiCheck[]): FactorScore {
  const measured = judgeSharpness(m);
  const resolution = judgeResolution(m);
  let focus = measured.points;
  let focusText = measured.text;

  if (obs) {
    const aiPoints = FOCUS_POINTS[obs.focus];
    const aiLabel = PHRASES.focus[obs.focus];
    if (measured.severe && aiPoints > FOCUS_MAX_IF_SEVERE) {
      focus = FOCUS_MAX_IF_SEVERE;
      checks.push({
        topic: 'Sharpness',
        aiSaid: aiLabel,
        weFound: measured.text,
        decision: `Almost nothing in the photo is sharp, so sharpness is capped at ${FOCUS_MAX_IF_SEVERE}/10.`,
      });
    } else {
      focus = aiPoints;
      focusText = aiLabel;
      checks.push({
        topic: 'Sharpness',
        aiSaid: aiLabel,
        weFound: measured.text,
        decision: 'We used the AI label: it can tell whether your FACE is sharp, while our measurement can be fooled by a sharp background.',
      });
    }
  }

  const details = focusText === measured.text ? [] : [`Pixel check: ${measured.text}`];
  return explain(
    'clarity',
    SHARPNESS_SHARE * focus + (1 - SHARPNESS_SHARE) * resolution.points,
    [
      { text: focusText, loss: SHARPNESS_SHARE * (10 - focus) },
      { text: resolution.text, loss: (1 - SHARPNESS_SHARE) * (10 - resolution.points) },
    ],
    details,
  );
}

/** Background: only clearly distracting or messy backgrounds lose points. */
export function scoreBackground(obs: Observation | null): FactorScore {
  if (!obs) return notChecked('background');
  const points = BACKGROUND_POINTS[obs.background];
  return explain('background', points, [{ text: PHRASES.background[obs.background], loss: 10 - points }], aiNote(obs.notes.background));
}

/** Authenticity: editing and filters, stickers or text, and how old the photo is (EXIF date). */
export function scoreAuthenticity(obs: Observation | null, m: PhotoMeasurements): FactorScore {
  const age = judgePhotoAge(m);
  if (!obs) {
    // Without the AI we can only check the date, and only if the photo has one.
    return m.takenAt ? explain('authenticity', 10 - age.penalty, [{ text: age.text, loss: age.penalty }]) : notChecked('authenticity');
  }
  const editing = EDITING_POINTS[obs.editing];
  const overlay = OVERLAY_PENALTY[obs.overlays];

  return explain(
    'authenticity',
    editing - overlay - age.penalty,
    [
      { text: PHRASES.editing[obs.editing], loss: 10 - editing },
      { text: PHRASES.overlays[obs.overlays], loss: overlay },
      { text: age.text, loss: age.penalty },
    ],
    aiNote(obs.notes.authenticity),
  );
}

// ───────────────────────── Judging the measurements ─────────────────────────

/**
 * Exposure from the pixels. "Severe" looks at the extremes, not the average:
 * a dark background, dark clothes or a darker skin tone never make the
 * brightest parts of a well-exposed photo dark.
 */
export function judgeExposure(m: PhotoMeasurements) {
  if (m.highlightLevel < EXPOSURE.severeDarkHighlight) {
    return { points: 2, severe: true, text: 'Very dark: even the brightest parts of the photo are dark' };
  }
  if (m.shadowLevel > EXPOSURE.severeBrightShadow) {
    return { points: 2, severe: true, text: 'Washed out: even the darkest parts of the photo are very bright' };
  }
  if (m.darkPixelShare > EXPOSURE.problemShare || m.brightPixelShare > EXPOSURE.problemShare) {
    return { points: 6, severe: false, text: `Large very dark or very bright areas (${percent(Math.max(m.darkPixelShare, m.brightPixelShare))} of the photo; may just be the background)` };
  }
  if (m.contrast < EXPOSURE.minContrast) {
    return { points: 7, severe: false, text: 'Low contrast: the photo looks a little flat' };
  }
  return { points: 10, severe: false, text: 'Healthy exposure, with no large black or white areas' };
}

/** Sharpness from the pixels (edge strength of the sharpest area). */
export function judgeSharpness(m: PhotoMeasurements) {
  if (m.sharpness < SHARPNESS.blurry) return { points: 2, severe: true, text: 'Very blurry: almost no sharp edges anywhere' };
  if (m.sharpness < SHARPNESS.soft) return { points: 5, severe: false, text: 'Soft edges: slightly blurry' };
  if (m.sharpness < SHARPNESS.good) return { points: 8, severe: false, text: 'Fairly sharp, but not crisp' };
  return { points: 10, severe: false, text: 'Crisp, sharp details' };
}

/** Resolution, judged by the short side of the photo. */
export function judgeResolution(m: PhotoMeasurements) {
  const shortSide = Math.min(m.width, m.height);
  if (shortSide >= RESOLUTION.great) return { points: 10, text: `High resolution (${shortSide} px on the short side)` };
  if (shortSide >= RESOLUTION.ok) return { points: 8, text: `Good resolution (${shortSide} px on the short side)` };
  if (shortSide >= RESOLUTION.low) return { points: 5, text: `Low resolution (${shortSide} px): may look pixelated` };
  if (shortSide >= RESOLUTION.tiny) return { points: 3, text: `Very low resolution (${shortSide} px)` };
  return { points: 1, text: `Tiny image (${shortSide} px): it will look pixelated` };
}

/** Dimensions: dating apps show tall cards, so portrait photos fit best. */
export function judgeDimensions(m: PhotoMeasurements) {
  const ratio = m.aspectRatio;
  const size = `${m.width}×${m.height} px`;
  if (ratio < ASPECT.tallest) return { points: 5, text: `Very tall and narrow (${size}), apps will crop it` };
  if (ratio <= ASPECT.portraitMax) return { points: 10, text: `Portrait shape (${size}) fits dating-app cards` };
  if (ratio <= ASPECT.squareMax) return { points: 9, text: `Square shape (${size}) fits well` };
  if (ratio <= ASPECT.landscapeMax) return { points: 7, text: `Landscape shape (${size}): apps crop the sides of wide photos` };
  return { points: 5, text: `Very wide (${size}): a lot gets cropped on a profile card` };
}

/** How old the photo is, from its EXIF date. Unknown dates cost nothing. */
export function judgePhotoAge(m: PhotoMeasurements) {
  if (!m.takenAt) return { penalty: 0, text: 'Photo date unknown (not counted against you)' };
  const taken = new Date(m.takenAt);
  const years = photoAgeInYears(m);
  if (years < PHOTO_AGE.fineYears) return { penalty: 0, text: `Recent photo (taken in ${taken.getFullYear()})` };
  if (years < PHOTO_AGE.oldYears) {
    return { penalty: PHOTO_AGE.oldPenalty, text: `Taken in ${taken.getFullYear()}, over ${PHOTO_AGE.fineYears} years ago` };
  }
  return { penalty: PHOTO_AGE.veryOldPenalty, text: `Taken in ${taken.getFullYear()}, over ${PHOTO_AGE.oldYears} years ago` };
}

export function photoAgeInYears(m: PhotoMeasurements): number {
  if (!m.takenAt) return 0;
  return (Date.now() - new Date(m.takenAt).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
}

// ───────────────────────── Small helpers ─────────────────────────

/**
 * Builds a factor result from its signals:
 * positive = the signal that costs the least, negative = the one that costs the most (if >= 1 point).
 */
function explain(key: FactorKey, score: number, signals: Signal[], extraDetails: string[] = []): FactorScore {
  const best = signals.reduce((a, b) => (b.loss < a.loss ? b : a));
  const worst = signals.reduce((a, b) => (b.loss > a.loss ? b : a));
  const negative = worst.loss >= 1 ? worst.text : null;
  const details = signals
    .map((signal) => signal.text)
    .filter((text) => text !== best.text && text !== negative)
    .concat(extraDetails);

  return { key, score: clamp(score), positive: best.text, negative, details };
}

function notChecked(key: FactorKey): FactorScore {
  return { key, score: null, positive: 'Not checked (needs the AI step)', negative: null, details: [] };
}

/** The AI's own note, already checked by the fairness filter (empty = removed). */
function aiNote(note: string): string[] {
  return note ? [`AI noticed: "${note}"`] : [];
}

function clamp(value: number): number {
  return Math.min(10, Math.max(0, value));
}

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
