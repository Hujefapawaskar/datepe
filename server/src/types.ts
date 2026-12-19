/**
 * THE API CONTRACT: the exact shape of the JSON the server sends to the app.
 *
 * A copy of this file lives in mobile/src/types.ts. If you change one, change both.
 * (In a bigger project this would be a shared package; a copy keeps this one simple.)
 */

/** The 7 things we score. Each one has a weight in scoring/scoringConfig.ts. */
export type FactorKey =
  | 'face'
  | 'expression'
  | 'lighting'
  | 'framing'
  | 'clarity'
  | 'background'
  | 'authenticity';

export type VerdictLevel = 'great' | 'good' | 'needs_work' | 'not_suitable';

export interface Verdict {
  level: VerdictLevel;
  title: string; // e.g. "Great profile photo"
  message: string; // one sentence telling the user what to do
}

export interface FactorResult {
  key: FactorKey;
  label: string; // e.g. "Face visibility"
  weight: number; // share of the overall rating in % (all weights add up to 100)
  score: number | null; // 0-10, or null when it could not be checked (AI off)
  status: 'strong' | 'okay' | 'weak' | 'not_checked';
  summary: string; // one short sentence about this factor
  details: string[]; // evidence: what the AI saw and what we measured
  pointsLost: number; // how many rating points this factor cost (0 = perfect)
}

/** A hard rule that limits the rating, e.g. "sunglasses: max 6/10". */
export interface ScoreCap {
  id: string;
  maxRating: number;
  reason: string;
  blocking: boolean; // true = the photo should not be used as a profile photo at all
}

export interface SafetyFlag {
  id: string;
  label: string;
  severity: 'block' | 'caution';
  advice: string;
}

export interface Improvement {
  id: string;
  factor: FactorKey | 'overall'; // 'overall' = the whole photo (e.g. "choose a different photo")
  title: string; // e.g. "Take off your sunglasses"
  action: string; // exactly what to do
  effort: 'quick_fix' | 'retake'; // quick_fix = edit/crop this photo, retake = take a new one
  estimatedGain: number; // rating points this fix adds (we re-run the scoring to get it)
}

/** One place where we double-checked the AI against our own measurements or rules. */
export interface AiCheck {
  topic: string;
  aiSaid: string;
  weFound: string;
  decision: string;
}

/** Objective numbers measured from the pixels (no AI involved). */
export interface PhotoMeasurements {
  width: number;
  height: number;
  aspectRatio: number; // width / height (0.8 = portrait 4:5)
  brightness: number; // average brightness 0-255
  darkPixelShare: number; // 0-1, share of almost-black pixels
  brightPixelShare: number; // 0-1, share of almost-white pixels
  shadowLevel: number; // 0-255, brightness of the darkest 5% of pixels
  highlightLevel: number; // 0-255, brightness of the brightest 5% of pixels
  contrast: number; // spread of brightness values
  sharpness: number; // edge strength of the sharpest area (higher = sharper)
  takenAt: string | null; // when the photo was taken (from EXIF), if known
}

export interface PhotoReport {
  verdict: Verdict;
  rating: number; // whole number 1-10, shown as "7/10"
  preciseScore: number; // one decimal (e.g. 7.3), used to rank photos
  summary: string; // "why this rating" in one paragraph
  strengths: string[];
  weaknesses: string[];
  factors: FactorResult[];
  caps: ScoreCap[];
  safetyFlags: SafetyFlag[];
  improvements: Improvement[]; // ordered: do the first one first
  potentialRating: number; // the rating after applying all the improvements
  checks: AiCheck[];
  measurements: PhotoMeasurements;
  analysisMode: 'ai_and_rules' | 'rules_only';
  notices: string[]; // e.g. "AI was unavailable, only technical checks ran"
  fairnessNote: string;
}

/** GET /api/health: is the server up, and can it use the AI? */
export interface HealthInfo {
  ok: boolean;
  ai: 'ready' | 'off' | 'unavailable';
  model: string;
  aiMessage: string; // e.g. "No AI credentials found..."
}

/** Bonus: one photo's place in the ranking. */
export interface RankedPhoto {
  rank: number; // 1 = most likeable
  photoIndex: number; // position in the upload: 0, 1 or 2
  report: PhotoReport;
  reason: string; // why it got this rank
}

export interface CompareReport {
  ranking: RankedPhoto[];
  summary: string;
  identityNote: string;
}
