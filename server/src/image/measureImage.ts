import sharp from 'sharp';
import exifReader from 'exif-reader';
import type { PhotoMeasurements } from '../types.js';

/** We measure a smaller copy (longest side 1024 px): big enough to see blur, fast to process. */
const MEASURE_SIZE = 1024;

/**
 * Measures objective facts from the pixels. No AI here, just math.
 * These numbers are used to double-check what the AI says (see scoring/factors.ts).
 *
 * Throws if the file is not an image sharp can read.
 */
export async function measureImage(photo: Buffer, takenAtHint?: string): Promise<PhotoMeasurements> {
  const metadata = await sharp(photo).metadata();

  // Phones save photos sideways and store "rotate me" in EXIF.
  // Orientation 5-8 means width and height are swapped.
  const isSideways = (metadata.orientation ?? 1) >= 5;
  const width = (isSideways ? metadata.height : metadata.width) ?? 0;
  const height = (isSideways ? metadata.width : metadata.height) ?? 0;

  // Get grayscale pixels (0 = black, 255 = white) of an upright, smaller copy.
  const { data, info } = await sharp(photo)
    .rotate() // apply the EXIF rotation
    .flatten({ background: '#ffffff' }) // transparent PNG areas become white
    .resize(MEASURE_SIZE, MEASURE_SIZE, { fit: 'inside', withoutEnlargement: true })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    width,
    height,
    aspectRatio: height > 0 ? round(width / height, 2) : 1,
    ...measureExposure(data),
    sharpness: Math.round(measureSharpness(data, info.width, info.height)),
    takenAt: readExifDate(metadata.exif) ?? parseDateText(takenAtHint),
  };
}

/**
 * Exposure: how bright the photo is, how much of it is "crushed" to pure black
 * or "blown out" to pure white, and how bright its brightest / darkest parts are.
 *
 * Fairness: we do NOT judge lighting from the average brightness alone,
 * because skin tone, clothes and background all change the average.
 * Instead we look at the extremes: in a well-exposed photo of ANYONE, the
 * brightest 5% of pixels are still fairly bright (highlightLevel).
 */
function measureExposure(pixels: Uint8Array) {
  const histogram = new Array<number>(256).fill(0); // how many pixels have each brightness 0-255
  let sum = 0;
  let sumOfSquares = 0;
  for (const value of pixels) {
    histogram[value]++;
    sum += value;
    sumOfSquares += value * value;
  }

  const count = Math.max(pixels.length, 1);
  const mean = sum / count;
  const variance = Math.max(sumOfSquares / count - mean * mean, 0);
  const darkCount = histogram.slice(0, 16).reduce((a, b) => a + b, 0); // almost black
  const brightCount = histogram.slice(241).reduce((a, b) => a + b, 0); // almost white

  return {
    brightness: Math.round(mean),
    contrast: Math.round(Math.sqrt(variance)),
    darkPixelShare: round(darkCount / count, 3),
    brightPixelShare: round(brightCount / count, 3),
    shadowLevel: percentile(histogram, count, 0.05), // brightness of the darkest 5%
    highlightLevel: percentile(histogram, count, 0.95), // brightness of the brightest 5%
  };
}

/** The brightness value below which `share` of all pixels fall (e.g. 0.95 -> 95th percentile). */
function percentile(histogram: number[], count: number, share: number): number {
  let seen = 0;
  for (let value = 0; value < histogram.length; value++) {
    seen += histogram[value];
    if (seen >= count * share) return value;
  }
  return 255;
}

/**
 * Sharpness: how strong the edges are.
 *
 * For every pixel we compare it with its 4 neighbours (a "Laplacian" filter).
 * Sharp photos have crisp edges, so these differences vary a lot (high variance).
 * Blurry photos have soft edges, so the variance is low.
 *
 * We split the photo into a 3x3 grid and keep the SHARPEST tile, so a nicely
 * blurred background (portrait mode / bokeh) is not counted against you.
 */
function measureSharpness(gray: Uint8Array, width: number, height: number): number {
  const GRID = 3;
  let sharpest = 0;

  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      // Tile edges (skip the outer 1px border, which has no neighbours)
      const x0 = Math.max(1, Math.floor((col * width) / GRID));
      const x1 = Math.min(width - 1, Math.floor(((col + 1) * width) / GRID));
      const y0 = Math.max(1, Math.floor((row * height) / GRID));
      const y1 = Math.min(height - 1, Math.floor(((row + 1) * height) / GRID));

      let sum = 0;
      let sumOfSquares = 0;
      let count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * width + x;
          const edge = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width];
          sum += edge;
          sumOfSquares += edge * edge;
          count++;
        }
      }

      if (count > 0) {
        const mean = sum / count;
        sharpest = Math.max(sharpest, sumOfSquares / count - mean * mean);
      }
    }
  }
  return sharpest;
}

/** Reads "date taken" from the photo's EXIF data, if the file still has it. */
function readExifDate(exif: Buffer | undefined): string | null {
  if (!exif) return null;
  try {
    const tags = exifReader(exif);
    const date = tags.Photo?.DateTimeOriginal ?? tags.Image?.DateTime;
    return date instanceof Date ? validDate(date) : null;
  } catch {
    return null; // broken EXIF is common, just ignore it
  }
}

/**
 * Parses a date sent by the app. Phones give EXIF dates as "2023:05:14 18:22:10",
 * so we turn the first two ":" into "-" to make it a normal date.
 */
function parseDateText(text?: string): string | null {
  if (!text) return null;
  const isoLike = text.trim().replace(/^(\d{4}):(\d{2}):(\d{2})[ T]/, '$1-$2-$3T');
  return validDate(new Date(isoLike));
}

/** Rejects impossible dates (invalid, before 1990, or in the future). */
function validDate(date: Date): string | null {
  const time = date.getTime();
  if (Number.isNaN(time) || date.getFullYear() < 1990 || time > Date.now() + 86_400_000) return null;
  return date.toISOString();
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
