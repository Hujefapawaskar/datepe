import { HttpError } from '../httpError.js';
import { FACTOR_WEIGHTS } from '../scoring/scoringConfig.js';
import type { CompareReport, FactorKey, PhotoReport, RankedPhoto } from '../types.js';
import { analyzePhoto } from './analyzePhoto.js';

/** How each factor is named when we compare two photos ("better lighting"). */
const FACTOR_NAMES: Record<FactorKey, string> = {
  face: 'face visibility',
  expression: 'expression',
  lighting: 'lighting',
  framing: 'framing',
  clarity: 'sharpness',
  background: 'background',
  authenticity: 'authenticity',
};

/**
 * BONUS: rate 2-3 photos of the same person separately, then rank them.
 *
 * Each photo goes through exactly the same pipeline as a single photo.
 * We take the user's word that these are all photos of them:
 * no face matching, no identity checks.
 */
export async function comparePhotos(photos: Array<{ buffer: Buffer; takenAt?: string }>): Promise<CompareReport> {
  const reports = await Promise.all(
    photos.map((photo, i) =>
      analyzePhoto(photo.buffer, photo.takenAt).catch((error: unknown) => {
        // Say WHICH photo failed, e.g. "Photo 2: We couldn't read this image..."
        if (error instanceof HttpError) throw new HttpError(error.status, `Photo ${i + 1}: ${error.message}`);
        throw error;
      }),
    ),
  );
  return rankReports(reports);
}

/** Ranks reports that were already made (kept separate so it can be tested without photos). */
export function rankReports(reports: PhotoReport[]): CompareReport {
  const order = reports
    .map((report, photoIndex) => ({ report, photoIndex }))
    .sort((a, b) => compareForRanking(a.report, b.report));

  const ranking: RankedPhoto[] = order.map((entry, position) => ({
    rank: position + 1,
    photoIndex: entry.photoIndex,
    report: entry.report,
    reason: explainRank(entry, order[position - 1], order[position + 1]),
  }));

  return {
    ranking,
    summary: writeSummary(ranking),
    identityNote: 'We treat these as photos of the same person, as you told us. We do not compare faces or check identity.',
  };
}

/** Higher score first. Ties: the photo with the better uncapped score, then the clearer face. */
function compareForRanking(a: PhotoReport, b: PhotoReport): number {
  return b.preciseScore - a.preciseScore || uncappedScore(b) - uncappedScore(a) || factorScore(b, 'face') - factorScore(a, 'face');
}

/** One or two sentences: why this photo is where it is. */
function explainRank(
  entry: { report: PhotoReport; photoIndex: number },
  above?: { report: PhotoReport; photoIndex: number },
  below?: { report: PhotoReport; photoIndex: number },
): string {
  const { report } = entry;
  const sentences: string[] = [];

  if (!above) {
    const highlight = report.strengths[0] ? `${report.strengths[0]}.` : report.verdict.message;
    // Without the AI we only know the technical side, so we don't claim "likeable".
    const title = report.analysisMode === 'rules_only' ? 'Technically strongest' : 'Most likeable';
    sentences.push(`${title} (${report.rating}/10). ${highlight}`);
    if (below) {
      const wins = advantages(report, below.report);
      if (wins.length > 0) sentences.push(`It beats Photo ${below.photoIndex + 1} on ${wins.join(' and ')}.`);
    }
  } else {
    const losses = advantages(above.report, report);
    const reason = losses.length > 0 ? `mainly because Photo ${above.photoIndex + 1} has better ${losses.join(' and ')}` : 'by a small margin';
    sentences.push(`${report.rating}/10. Ranked below Photo ${above.photoIndex + 1} ${reason}.`);
    const blocker = report.caps.find((cap) => cap.blocking);
    if (blocker) sentences.push(`Not usable as a main photo: ${blocker.reason}.`);
  }
  return sentences.join(' ');
}

/** The (up to 2) factors where photo A beats photo B the most, weighted by importance. */
function advantages(a: PhotoReport, b: PhotoReport): string[] {
  return a.factors
    .map((factor) => {
      const other = b.factors.find((f) => f.key === factor.key);
      if (factor.score === null || other?.score == null) return null;
      return { key: factor.key, edge: (factor.weight / 100) * (factor.score - other.score) };
    })
    .filter((item): item is { key: FactorKey; edge: number } => item !== null && item.edge >= 0.1)
    .sort((x, y) => y.edge - x.edge)
    .slice(0, 2)
    .map((item) => FACTOR_NAMES[item.key]);
}

/** One paragraph for the top of the comparison screen. */
function writeSummary(ranking: RankedPhoto[]): string {
  const [best, ...rest] = ranking;
  const name = (photo: RankedPhoto) => `Photo ${photo.photoIndex + 1}`;
  const usable = (photo: RankedPhoto) => photo.report.verdict.level === 'great' || photo.report.verdict.level === 'good';

  // Without the AI we can't judge face, expression or safety, so we don't give a "use this one" verdict.
  const technicalOnly = ranking.filter((photo) => photo.report.analysisMode === 'rules_only').length;
  if (technicalOnly > 0) {
    const which = technicalOnly === ranking.length ? 'these photos' : 'some of these photos';
    return (
      `The AI check didn't run for ${which}, so this order is based on technical checks only ` +
      `(light, sharpness, size and shape). Treat it as a rough guide: ${name(best)} comes out on top (${best.report.rating}/10).`
    );
  }

  const firstTip = best.report.improvements[0];
  const sentences = [
    usable(best)
      ? `Use ${name(best)} as your main profile photo (${best.report.rating}/10).`
      : `None of these is ready to be your main photo yet. ${name(best)} comes closest (${best.report.rating}/10).` +
        (firstTip ? ` Start with its top tip: "${firstTip.title}".` : ''),
  ];
  for (const photo of rest) {
    if (usable(photo)) sentences.push(`${name(photo)} (${photo.report.rating}/10) also works as an extra photo.`);
    else if (photo.report.verdict.level === 'needs_work') sentences.push(`${name(photo)} (${photo.report.rating}/10) needs some work first.`);
    else sentences.push(`Don't use ${name(photo)} (${photo.report.rating}/10).`);
  }
  return sentences.join(' ');
}

function uncappedScore(report: PhotoReport): number {
  let total = 0;
  let weights = 0;
  for (const factor of report.factors) {
    if (factor.score === null) continue;
    total += FACTOR_WEIGHTS[factor.key] * factor.score;
    weights += FACTOR_WEIGHTS[factor.key];
  }
  return weights > 0 ? total / weights : 0;
}

function factorScore(report: PhotoReport, key: FactorKey): number {
  return report.factors.find((factor) => factor.key === key)?.score ?? 0;
}
