import type { Observation } from '../ai/observationSchema.js';
import type { AiCheck, PhotoMeasurements, SafetyFlag, ScoreCap } from '../types.js';
import {
  scoreAuthenticity,
  scoreBackground,
  scoreClarity,
  scoreExpression,
  scoreFace,
  scoreFraming,
  scoreLighting,
  type FactorScore,
} from './factors.js';
import { findCapsAndFlags, findWeakSpotCap, reconcileObservation } from './rules.js';
import { FACTOR_WEIGHTS } from './scoringConfig.js';

/** Everything the scoring engine needs. */
export interface ScoringInput {
  observation: Observation | null; // what the AI saw (null = the AI step did not run)
  measurements: PhotoMeasurements; // what we measured from the pixels
  aiRefused?: boolean; // the AI safety review declined to look at the photo
}

export interface ScoreResult {
  factors: FactorScore[];
  caps: ScoreCap[];
  safetyFlags: SafetyFlag[];
  checks: AiCheck[];
  rawScore: number; // weighted average before caps (0-10)
  preciseScore: number; // after caps, one decimal
  rating: number; // whole number 1-10
}

/**
 * THE SCORING ENGINE.
 *
 * A pure function: same input, same output. No AI calls, no network.
 * That makes it easy to test, and lets improvements.ts re-run it to ask
 * "what would the score be if this one thing were fixed?"
 */
export function scorePhoto(input: ScoringInput): ScoreResult {
  const checks: AiCheck[] = [];
  const m = input.measurements;

  // 1. Clean up the AI's answer (fairness filter + fix contradictions).
  const obs = input.observation ? reconcileObservation(input.observation, checks) : null;

  // 2. Score the 7 factors (0-10 each).
  const factors = [
    scoreFace(obs),
    scoreExpression(obs),
    scoreLighting(obs, m, checks),
    scoreFraming(obs, m),
    scoreClarity(obs, m, checks),
    scoreBackground(obs),
    scoreAuthenticity(obs, m),
  ];

  // 3. Hard rules that cap the rating, plus the "weak spot" rule (any factor below 6 -> max 7).
  const { caps, safetyFlags } = findCapsAndFlags(obs, m, input.aiRefused ?? false);
  const weakSpot = findWeakSpotCap(factors);
  if (weakSpot) caps.push(weakSpot);

  // 4. Weighted average, limited by the lowest cap, then rounded.
  const rawScore = weightedAverage(factors);
  const lowestCap = Math.min(10, ...caps.map((cap) => cap.maxRating));
  const preciseScore = round1(Math.min(rawScore, lowestCap));
  const rating = Math.min(10, Math.max(1, Math.round(preciseScore)));

  return { factors, caps, safetyFlags, checks, rawScore: round1(rawScore), preciseScore, rating };
}

/** Weighted average of the factors that could be checked (unchecked ones are skipped). */
export function weightedAverage(factors: FactorScore[]): number {
  let total = 0;
  let totalWeight = 0;
  for (const factor of factors) {
    if (factor.score === null) continue;
    total += FACTOR_WEIGHTS[factor.key] * factor.score;
    totalWeight += FACTOR_WEIGHTS[factor.key];
  }
  return totalWeight > 0 ? total / totalWeight : 0;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
