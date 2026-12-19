import { describe, expect, it } from 'vitest';
import type { Observation } from '../src/ai/observationSchema';
import { buildReport } from '../src/scoring/buildReport';
import { FACTOR_WEIGHTS } from '../src/scoring/scoringConfig';
import { rankReports } from '../src/services/comparePhotos';
import type { PhotoMeasurements } from '../src/types';
import { goodMeasurements, goodObservation } from './testData';

/** Runs the full scoring + report step (no AI call: we pass the observation in directly). */
function analyze(observation: Observation | null, measurements: PhotoMeasurements = goodMeasurements()) {
  return buildReport({ observation, measurements });
}

const factor = (report: ReturnType<typeof analyze>, key: string) => report.factors.find((f) => f.key === key)!;

describe('scoring rules', () => {
  it('factor weights add up to 100', () => {
    const total = Object.values(FACTOR_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });

  it('a photo that is strong on every factor gets 10/10 and "great"', () => {
    const report = analyze(goodObservation());
    expect(report.rating).toBe(10);
    expect(report.verdict.level).toBe('great');
    expect(report.weaknesses).toEqual([]);
    expect(report.summary).toContain('every factor we check is strong');
  });

  it('a point is never listed as both a strength and a weakness', () => {
    // Even indoor light scores 8/10 ("strong") but still costs points.
    const report = analyze(goodObservation({ lighting: 'even_indoor' }));
    expect(report.strengths).toContain('Even indoor light, but flatter than daylight');
    expect(report.weaknesses.filter((problem) => report.strengths.includes(problem))).toEqual([]);
  });

  it('sunglasses cap the rating at 6, and removing them is the top tip', () => {
    const report = analyze(goodObservation({ faceObstruction: 'sunglasses' }));
    expect(report.rating).toBe(6);
    expect(report.caps.map((c) => c.id)).toContain('sunglasses');
    expect(report.improvements[0].id).toBe('remove_sunglasses');
    expect(report.potentialRating).toBe(10);
  });

  it('a group photo is not suitable as a main photo, and the fix is a solo photo', () => {
    const report = analyze(goodObservation({ peopleInPhoto: 'two_or_more' }));
    expect(report.verdict.level).toBe('not_suitable');
    expect(report.verdict.message).toContain('group photo');
    expect(report.rating).toBeLessThanOrEqual(4);
    expect(report.improvements[0].id).toBe('solo_photo');
  });

  it('a safety problem (weapon) blocks the photo completely', () => {
    const obs = goodObservation();
    obs.safety.weapon = true;
    const report = analyze(obs);
    expect(report.rating).toBe(1);
    expect(report.verdict.level).toBe('not_suitable');
    expect(report.safetyFlags[0]).toMatchObject({ id: 'weapon', severity: 'block' });
    expect(report.improvements.map((tip) => tip.id)).toEqual(['choose_another']);
  });

  it('turns a mediocre photo into a plan that reaches 8/10 or more', () => {
    const report = analyze(
      goodObservation({
        faceSize: 'small',
        expression: 'serious_or_tense',
        eyeContact: 'looking_away_naturally',
        lighting: 'backlit',
        framing: 'too_far',
        selfieType: 'arm_length_selfie',
        background: 'busy_distracting',
      }),
    );
    expect(report.rating).toBeLessThanOrEqual(6);
    expect(report.potentialRating).toBeGreaterThanOrEqual(8);
    // Tips are sorted: biggest gain first.
    const gains = report.improvements.map((tip) => tip.estimatedGain);
    expect(gains).toEqual([...gains].sort((a, b) => b - a));
  });

  it('two equal caps (group photo + mask) still produce a useful plan', () => {
    const report = analyze(goodObservation({ peopleInPhoto: 'two_or_more', faceObstruction: 'mask' }));
    const ids = report.improvements.map((tip) => tip.id);
    expect(ids).toContain('solo_photo');
    expect(ids).toContain('uncover_face');
  });
});

describe('the weak-spot rule', () => {
  it('one weak factor stops a photo from being "great" (mirror selfie in a messy room)', () => {
    const report = analyze(goodObservation({ selfieType: 'mirror_selfie', background: 'messy_or_unflattering' }));
    // The weighted average alone would be 8.6 ("great"); the weak spot caps it at 7.
    expect(report.rating).toBe(7);
    expect(report.verdict.level).toBe('good');
    expect(report.caps.map((cap) => cap.id)).toContain('weak_spot');
    expect(report.improvements.map((tip) => tip.id)).toEqual(expect.arrayContaining(['clean_background', 'skip_selfie']));
  });

  it('a face too small to make out caps the rating at 6, and the fix is to get closer', () => {
    const report = analyze(goodObservation({ framing: 'too_far', faceSize: 'too_small' }));
    expect(report.rating).toBe(6);
    expect(report.caps.map((cap) => cap.id)).toContain('face_too_small');
    expect(report.improvements[0].id).toBe('get_closer');
  });

  it('a photo more than 4 years old cannot be "great"', () => {
    const report = analyze(goodObservation(), goodMeasurements({ takenAt: '2020-01-15T12:00:00.000Z' }));
    expect(report.rating).toBe(7);
    expect(report.improvements[0].id).toBe('recent_photo');
  });

  it('a good selfie can still be great, but not perfect', () => {
    const report = analyze(goodObservation({ selfieType: 'arm_length_selfie' }));
    expect(report.rating).toBe(9);
    expect(report.verdict.level).toBe('great');
    expect(report.caps).toEqual([]);
  });
});

describe('checking the AI against measurements', () => {
  it('the pixels can veto the AI: a severely dark photo cannot score well on lighting', () => {
    const report = analyze(goodObservation({ lighting: 'soft_natural' }), goodMeasurements({ highlightLevel: 30, brightness: 15 }));
    expect(factor(report, 'lighting').score).toBe(4);
    expect(report.checks.find((c) => c.topic === 'Lighting')?.decision).toContain('capped');
    expect(report.rating).toBeLessThanOrEqual(5);
  });

  it('fairness: an AI "too dark" label is averaged with healthy pixels instead of trusted alone', () => {
    const report = analyze(goodObservation({ lighting: 'too_dark' }));
    expect(factor(report, 'lighting').score).toBe(6.5); // (3 from the AI + 10 from the pixels) / 2
    expect(report.checks.find((c) => c.topic === 'Lighting')?.decision).toContain('averaged');
  });

  it('a contradiction (sunglasses + eye contact) is fixed and recorded', () => {
    const report = analyze(goodObservation({ faceObstruction: 'sunglasses', eyeContact: 'looking_at_camera' }));
    expect(report.checks.some((c) => c.topic === 'Eye contact')).toBe(true);
  });

  it('a blurry measurement caps sharpness even if the AI says "sharp"', () => {
    const report = analyze(goodObservation({ focus: 'sharp' }), goodMeasurements({ sharpness: 10 }));
    expect(report.caps.map((c) => c.id)).toContain('very_blurry');
    expect(report.rating).toBeLessThanOrEqual(4);
  });
});

describe('fairness guardrails', () => {
  it('AI notes that comment on looks are removed from the report', () => {
    const obs = goodObservation();
    obs.notes.face = 'Handsome man with a strong jawline';
    const report = analyze(obs);
    const allText = JSON.stringify(report);
    expect(allText).not.toContain('Handsome');
    expect(report.checks.some((c) => c.topic === 'Fairness filter')).toBe(true);
  });

  it('a neutral expression is not punished hard (only ~0.3 points)', () => {
    const smiling = analyze(goodObservation());
    const neutral = analyze(goodObservation({ expression: 'neutral_relaxed' }));
    expect(smiling.preciseScore - neutral.preciseScore).toBeLessThanOrEqual(0.5);
  });

  it('an unknown photo date is never counted against you', () => {
    const report = analyze(goodObservation(), goodMeasurements({ takenAt: null }));
    expect(factor(report, 'authenticity').score).toBe(10);
  });
});

describe('without the AI (rules only)', () => {
  it('only technical checks run, and the verdict is never "great"', () => {
    const report = analyze(null);
    expect(report.analysisMode).toBe('rules_only');
    expect(report.verdict.level).toBe('needs_work');
    expect(factor(report, 'face').status).toBe('not_checked');
    expect(factor(report, 'lighting').status).toBe('strong');
  });
});

describe('bonus: ranking several photos', () => {
  it('orders photos best first and explains why', () => {
    const great = analyze(goodObservation());
    const darkSelfie = analyze(goodObservation({ lighting: 'too_dark', selfieType: 'mirror_selfie' }), goodMeasurements({ highlightLevel: 40 }));
    const group = analyze(goodObservation({ peopleInPhoto: 'two_or_more' }));

    const result = rankReports([darkSelfie, group, great]);
    // great (index 2, 10/10) > dark selfie (index 0, capped at 5) > group photo (index 1, capped at 4)
    expect(result.ranking.map((r) => r.photoIndex)).toEqual([2, 0, 1]);
    expect(result.ranking[0].reason).toContain('Most likeable');
    expect(result.summary).toContain('Use Photo 3 as your main profile photo');
  });

  it('without the AI, ranks on technical checks and does not claim "likeable"', () => {
    const sharp = analyze(null);
    const blurry = analyze(null, goodMeasurements({ sharpness: 10 }));
    const result = rankReports([blurry, sharp]);
    expect(result.ranking.map((r) => r.photoIndex)).toEqual([1, 0]);
    expect(result.ranking[0].reason).toContain('Technically strongest');
    expect(result.summary).toContain('rough guide');
    expect(result.summary).not.toContain('Use Photo');
  });
});
