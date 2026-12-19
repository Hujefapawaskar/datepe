import type { Observation } from '../ai/observationSchema.js';
import type { AiCheck, PhotoMeasurements, SafetyFlag, ScoreCap } from '../types.js';
import { cleanAiNote } from './fairness.js';
import { judgeExposure, judgeSharpness, type FactorScore } from './factors.js';
import { PHRASES } from './phrases.js';
import { CAPS, FACTOR_LABELS, RESOLUTION, STATUS_THRESHOLDS } from './scoringConfig.js';

/**
 * Step 1 of scoring: clean up the AI's answer before we use it.
 * - Removes AI notes that talk about the person instead of the photo (fairness).
 * - Fixes contradictions, e.g. "wearing sunglasses" + "making eye contact".
 * Every change is recorded in `checks` so the report can show it.
 */
export function reconcileObservation(original: Observation, checks: AiCheck[]): Observation {
  const obs = structuredClone(original); // work on a copy, never change the input

  // 1. Fairness filter on the AI's free-text notes.
  let removedNotes = 0;
  for (const key of Object.keys(obs.notes) as Array<keyof Observation['notes']>) {
    const cleaned = cleanAiNote(obs.notes[key]);
    if (cleaned === null && obs.notes[key].trim() !== '') removedNotes++;
    obs.notes[key] = cleaned ?? '';
  }
  if (removedNotes > 0) {
    checks.push({
      topic: 'Fairness filter',
      aiSaid: `${removedNotes} note(s) describing the person instead of the photo`,
      weFound: 'Reports must never comment on looks, age, gender or ethnicity',
      decision: 'Removed those notes and used our own wording instead.',
    });
  }

  // 2. A face of size "none" is not a visible face.
  if (obs.faceVisible && obs.faceSize === 'none') {
    obs.faceVisible = false;
    checks.push({
      topic: 'Face',
      aiSaid: 'A face is visible, but its size is "none"',
      weFound: 'The two answers contradict each other',
      decision: 'Treated the face as not visible.',
    });
  }

  // 3. If no face is visible, nothing about the face can be judged.
  if (!obs.faceVisible) {
    obs.faceSize = 'none';
    obs.faceAngle = 'not_visible';
    obs.expression = 'not_visible';
    obs.eyeContact = 'not_visible';
  }

  // 4. A visible face means at least one person is in the photo.
  if (obs.faceVisible && obs.peopleInPhoto === 'none') {
    obs.peopleInPhoto = 'one';
    checks.push({
      topic: 'People',
      aiSaid: 'No people, but a visible face',
      weFound: 'A visible face means at least one person',
      decision: 'Counted one person.',
    });
  }

  // 5. Eyes behind sunglasses can't make eye contact.
  if (obs.faceObstruction === 'sunglasses' && (obs.eyeContact === 'looking_at_camera' || obs.eyeContact === 'looking_away_naturally')) {
    checks.push({
      topic: 'Eye contact',
      aiSaid: `Sunglasses, but also "${PHRASES.eyeContact[obs.eyeContact]}"`,
      weFound: 'Eyes behind sunglasses cannot be seen',
      decision: 'Treated the eyes as hidden.',
    });
    obs.eyeContact = 'eyes_hidden';
  }

  return obs;
}

/** What to do for each safety field the AI can flag. "block" = never use this photo. */
const SAFETY_RULES: Array<{
  field: keyof Observation['safety'];
  label: string;
  severity: SafetyFlag['severity'];
  reason: string; // finishes the sentence "The rating can't go above X because ..."
  advice: string;
  cap?: number;
}> = [
  { field: 'nudityOrSexual', label: 'Nudity or sexual content', severity: 'block', reason: 'it contains nudity or sexual content', advice: 'DatePe does not allow nudity or sexual content in profile photos.' },
  { field: 'childPresent', label: 'A child is in the photo', severity: 'block', reason: 'a child appears in it', advice: "To protect children's privacy, don't use photos with kids as your profile photo." },
  { field: 'weapon', label: 'Weapon', severity: 'block', reason: 'it shows a weapon', advice: 'Photos showing weapons are not allowed.' },
  { field: 'drugs', label: 'Drugs', severity: 'block', reason: 'it shows drugs or drug use', advice: 'Photos showing drugs are not allowed.' },
  { field: 'violenceOrGore', label: 'Violence or injury', severity: 'block', reason: 'it shows violence or injury', advice: 'Photos showing violence or injury are not allowed.' },
  { field: 'hateSymbol', label: 'Hate symbol', severity: 'block', reason: 'it contains a hate symbol', advice: 'Hate symbols are never allowed on DatePe.' },
  { field: 'offensiveGesture', label: 'Rude gesture', severity: 'caution', reason: 'it shows a rude gesture', advice: 'A rude gesture can read as hostile to someone who does not know you yet.', cap: CAPS.offensiveGesture },
  { field: 'alcoholFocus', label: 'Drinking is the focus', severity: 'caution', reason: 'drinking is the focus', advice: 'Fine for a later photo, but your main photo works better without a drink as the focus.' },
  { field: 'personalInfoVisible', label: 'Personal info visible', severity: 'caution', reason: 'personal information is visible', advice: 'Crop or blur number plates, ID cards, addresses or phone numbers before uploading.' },
];

const NOT_A_PHOTO_REASON: Record<Exclude<Observation['photoType'], 'real_photo'>, string> = {
  screenshot: 'it is a screenshot, not the original photo',
  drawing_or_cartoon: 'it is a drawing or cartoon, not a photo of you',
  ai_generated_look: 'it looks AI-generated rather than a real photo',
  meme_or_text_image: 'it is a meme or text image, not a photo of you',
};

/**
 * Step 3 of scoring: hard rules. Each one CAPS the rating (it can't go higher),
 * and "blocking" ones mean the photo should not be used at all.
 */
export function findCapsAndFlags(
  obs: Observation | null,
  m: PhotoMeasurements,
  aiRefused: boolean,
): { caps: ScoreCap[]; safetyFlags: SafetyFlag[] } {
  const caps: ScoreCap[] = [];
  const safetyFlags: SafetyFlag[] = [];
  const addCap = (id: string, maxRating: number, reason: string, blocking = false) =>
    caps.push({ id, maxRating, reason, blocking });

  // Fail closed: a photo our safety review refused to look at is not approved.
  if (aiRefused) addCap('safety_review', CAPS.safetyBlock, 'our safety review could not approve this photo', true);

  // Rules based on measurements (these work even without the AI).
  if (Math.min(m.width, m.height) < RESOLUTION.tiny) addCap('tiny_resolution', CAPS.tinyResolution, 'the image is very small and will look pixelated');
  if (judgeExposure(m).severe) addCap('severe_exposure', CAPS.severeExposure, 'the photo is badly over- or under-exposed');
  if (judgeSharpness(m).severe || obs?.focus === 'blurry') addCap('very_blurry', CAPS.veryBlurry, 'the photo is blurry');

  if (!obs) return { caps, safetyFlags };

  // Rules based on the AI's observations.
  if (obs.photoType !== 'real_photo') addCap('not_a_photo', CAPS.notAPhoto, NOT_A_PHOTO_REASON[obs.photoType], true);
  if (!obs.faceVisible || obs.peopleInPhoto === 'none') addCap('no_face', CAPS.noFace, 'your face is not visible', true);
  if (obs.peopleInPhoto === 'two_or_more') {
    addCap('group_photo', CAPS.groupPhoto, "it is a group photo, so people can't tell which one is you", true);
  }
  if (obs.faceObstruction === 'mask' || obs.faceObstruction === 'hand_or_object') addCap('face_covered', CAPS.faceCovered, 'part of your face is covered');
  if (obs.faceVisible && obs.faceSize === 'too_small') {
    addCap('face_too_small', CAPS.faceTooSmall, 'your face is too small to make out on a phone screen');
  }
  if (obs.faceObstruction === 'sunglasses') addCap('sunglasses', CAPS.sunglasses, 'sunglasses hide your eyes');
  if (obs.editing === 'heavy_filter_or_retouch') addCap('heavy_filter', CAPS.heavyFilter, 'heavy filters hide what you really look like');

  for (const rule of SAFETY_RULES) {
    if (!obs.safety[rule.field]) continue;
    safetyFlags.push({ id: rule.field, label: rule.label, severity: rule.severity, advice: rule.advice });
    if (rule.severity === 'block') addCap(`safety_${rule.field}`, CAPS.safetyBlock, rule.reason, true);
    else if (rule.cap !== undefined) addCap(`safety_${rule.field}`, rule.cap, rule.reason);
  }

  return { caps, safetyFlags };
}

/**
 * The "weak spot" rule: if any factor is weak (a red bar in the app), the photo
 * can't be "great", whatever the average says. Returns null when nothing is weak.
 */
export function findWeakSpotCap(factors: FactorScore[]): ScoreCap | null {
  const weak = factors.filter((factor) => factor.score !== null && factor.score < STATUS_THRESHOLDS.okay);
  if (weak.length === 0) return null;

  const names = weak.map((factor) => `the ${FACTOR_LABELS[factor.key].toLowerCase()} (${Math.round((factor.score ?? 0) * 10) / 10}/10)`);
  return {
    id: 'weak_spot',
    maxRating: CAPS.weakSpot,
    reason: `${names.join(' and ')} ${weak.length > 1 ? 'are' : 'is'} weak`,
    blocking: false,
  };
}
