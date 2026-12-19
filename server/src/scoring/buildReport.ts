import type { FactorResult, PhotoReport, Verdict } from '../types.js';
import type { FactorScore } from './factors.js';
import { FAIRNESS_NOTE } from './fairness.js';
import { planImprovements } from './improvements.js';
import { round1, scorePhoto, type ScoreResult, type ScoringInput } from './scorePhoto.js';
import { FACTOR_LABELS, FACTOR_WEIGHTS, STATUS_THRESHOLDS, VERDICT_THRESHOLDS } from './scoringConfig.js';

/**
 * Turns the numbers from scorePhoto() into the report the app shows:
 * verdict, rating, "why this rating", strengths, weaknesses and the improvement plan.
 */
export function buildReport(input: ScoringInput, notices: string[] = []): PhotoReport {
  const result = scorePhoto(input);
  const aiUsed = input.observation !== null;
  const strengths = findStrengths(result);
  const weaknesses = findWeaknesses(result);
  const { improvements, potentialRating } = planImprovements(input, result);

  return {
    verdict: decideVerdict(result, aiUsed),
    rating: result.rating,
    preciseScore: result.preciseScore,
    summary: (aiUsed ? '' : 'Technical score only (light, sharpness, size and shape). ') + writeSummary(result, strengths, weaknesses),
    strengths,
    weaknesses,
    factors: toFactorResults(result.factors),
    caps: result.caps,
    safetyFlags: result.safetyFlags,
    improvements,
    potentialRating,
    checks: result.checks,
    measurements: input.measurements,
    analysisMode: aiUsed ? 'ai_and_rules' : 'rules_only',
    notices,
    fairnessNote: FAIRNESS_NOTE,
  };
}

/** Suitability: blocking rules first, then the rating thresholds from scoringConfig.ts. */
function decideVerdict(result: ScoreResult, aiUsed: boolean): Verdict {
  const blocker = result.caps.find((cap) => cap.blocking);
  if (blocker) {
    return { level: 'not_suitable', title: "Don't use this photo", message: `${capitalize(blocker.reason)}.` };
  }

  const { rating } = result;
  if (!aiUsed) {
    // Without the AI we never say "great": face, expression and safety were not checked.
    return rating >= VERDICT_THRESHOLDS.needsWork
      ? {
          level: 'needs_work',
          title: 'Technical check only',
          message: "The AI step didn't run, so only light, sharpness and size were checked. Face, expression and safety still need checking.",
        }
      : { level: 'not_suitable', title: "Don't use this photo", message: 'Even the technical basics (light, sharpness and size) need work.' };
  }

  if (rating >= VERDICT_THRESHOLDS.great) {
    return { level: 'great', title: 'Great profile photo', message: 'Use it as your main photo. It shows you clearly and feels inviting.' };
  }
  if (rating >= VERDICT_THRESHOLDS.good) {
    return { level: 'good', title: 'Good to use', message: 'This works as your profile photo. A small fix or two could make it even stronger.' };
  }
  if (rating >= VERDICT_THRESHOLDS.needsWork) {
    return { level: 'needs_work', title: 'Usable, but improve it first', message: 'People can see you, but a few issues will cost you likes. Try the tips below.' };
  }
  return {
    level: 'not_suitable',
    title: "Don't use this photo",
    message: 'It has too many problems to make a good first impression. Use the tips below or choose another photo.',
  };
}

/** Strong factors (8+), most important first. */
function findStrengths(result: ScoreResult): string[] {
  return result.factors
    .filter((factor) => factor.score !== null && factor.score >= STATUS_THRESHOLDS.strong)
    .sort((a, b) => FACTOR_WEIGHTS[b.key] - FACTOR_WEIGHTS[a.key])
    .map((factor) => factor.positive);
}

/** Blocking or limiting rules first, then the problems that cost the most points. */
function findWeaknesses(result: ScoreResult): string[] {
  const total = totalWeight(result.factors);
  const capReasons = result.caps
    // (the weak-spot rule is left out here: the weak factor's own problem is listed below)
    .filter((cap) => cap.id !== 'weak_spot' && (cap.blocking || cap.maxRating < result.rawScore))
    .sort((a, b) => a.maxRating - b.maxRating)
    .map((cap) => capitalize(cap.reason));
  const factorProblems = result.factors
    .filter((factor) => factor.negative !== null && pointsLost(factor, total) >= 0.2)
    .sort((a, b) => pointsLost(b, total) - pointsLost(a, total))
    .map((factor) => factor.negative as string);

  // A sentence already listed under "What works" is not listed again here. (Example: even indoor light
  // scores 8/10, a strength, but still costs 0.3 points, so it would otherwise show up in both lists.)
  const strengths = new Set(findStrengths(result));
  return [...new Set([...capReasons, ...factorProblems])] // a Set removes duplicates
    .filter((problem) => !strengths.has(problem));
}

/** "Why this rating": what works, what holds it back, and any rule that limits it. */
function writeSummary(result: ScoreResult, strengths: string[], weaknesses: string[]): string {
  const highlights = strengths.length > 0 ? ` Highlights: ${joinList(strengths.slice(0, 3))}.` : '';
  if (weaknesses.length === 0) {
    const why = result.rating >= 10 ? 'every factor we check is strong' : 'there are no real problems, only small details (see the breakdown)';
    return `It earns ${result.rating}/10 because ${why}.${highlights}`;
  }

  const sentences: string[] = [];
  if (strengths.length > 0) sentences.push(`What works: ${joinList(strengths.slice(0, 2))}.`);
  sentences.push(`What holds it back: ${joinList(weaknesses.slice(0, 2))}.`);

  const limitingCap = result.caps
    .filter((cap) => cap.maxRating < result.rawScore)
    .sort((a, b) => a.maxRating - b.maxRating)[0];
  if (limitingCap) sentences.push(`The rating can't go above ${limitingCap.maxRating}/10 while ${limitingCap.reason}.`);

  return sentences.join(' ');
}

/** Converts internal factor scores into the shape the app displays. */
function toFactorResults(factors: FactorScore[]): FactorResult[] {
  const total = totalWeight(factors);
  return factors.map((factor): FactorResult => {
    const base = { key: factor.key, label: FACTOR_LABELS[factor.key], weight: FACTOR_WEIGHTS[factor.key] };
    if (factor.score === null) {
      return { ...base, score: null, status: 'not_checked', summary: factor.positive, details: [], pointsLost: 0 };
    }

    const score = round1(factor.score);
    const status = score >= STATUS_THRESHOLDS.strong ? 'strong' : score >= STATUS_THRESHOLDS.okay ? 'okay' : 'weak';
    // Strong factors lead with the good news; the others lead with their biggest problem.
    const summary = status === 'strong' ? factor.positive : (factor.negative ?? factor.positive);
    const details = [factor.positive, factor.negative, ...factor.details].filter(
      (text): text is string => text !== null && text !== summary,
    );
    return { ...base, score, status, summary, details: [...new Set(details)], pointsLost: round1(pointsLost(factor, total)) };
  });
}

// ───────────────────────── Helpers ─────────────────────────

/** Sum of the weights of the factors that were checked (100 when the AI ran). */
function totalWeight(factors: FactorScore[]): number {
  return factors.reduce((sum, factor) => sum + (factor.score === null ? 0 : FACTOR_WEIGHTS[factor.key]), 0);
}

/** How many rating points (out of 10) this factor cost. */
function pointsLost(factor: FactorScore, total: number): number {
  if (factor.score === null || total === 0) return 0;
  return (FACTOR_WEIGHTS[factor.key] / total) * (10 - factor.score);
}

function joinList(items: string[]): string {
  return items.map((item) => item.charAt(0).toLowerCase() + item.slice(1)).join('; ');
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
