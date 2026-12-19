import { describePhoto } from '../ai/visionClient.js';
import { HttpError } from '../httpError.js';
import { measureImage } from '../image/measureImage.js';
import { buildReport } from '../scoring/buildReport.js';
import type { PhotoMeasurements, PhotoReport } from '../types.js';

/**
 * THE PIPELINE for one photo:
 *
 *   1. MEASURE  - objective numbers from the pixels (size, exposure, sharpness, date)
 *   2. OBSERVE  - the vision model DESCRIBES the photo with fixed labels (no scores)
 *   3. SCORE    - our own rules turn labels + measurements into a rating
 *   4. EXPLAIN  - verdict, reasons and an improvement plan
 *
 * The photo is only kept in memory. It is never saved to disk or a database.
 */
export async function analyzePhoto(photo: Buffer, takenAtHint?: string): Promise<PhotoReport> {
  const startedAt = Date.now();

  // 1. Measure (also proves the file is a readable image)
  let measurements: PhotoMeasurements;
  try {
    measurements = await measureImage(photo, takenAtHint);
  } catch {
    throw new HttpError(415, "We couldn't read this image. Please upload a JPG, PNG or WEBP photo.");
  }

  // 2. Observe
  const vision = await describePhoto(photo);
  const notices: string[] = [];
  if (!vision.ok) {
    notices.push(
      vision.reason === 'refused'
        ? vision.message
        : `${vision.message} Only the technical checks ran (light, sharpness, size and shape).`,
    );
  }

  // 3 + 4. Score and explain
  const report = buildReport(
    {
      observation: vision.ok ? vision.observation : null,
      measurements,
      aiRefused: !vision.ok && vision.reason === 'refused',
    },
    notices,
  );

  console.log(
    `[analyze] ${report.rating}/10 (${report.verdict.level}) | ${report.analysisMode} | ${Date.now() - startedAt} ms`,
  );
  return report;
}
