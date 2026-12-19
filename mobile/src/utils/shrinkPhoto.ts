import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { PickedPhoto } from './pickPhoto';

/**
 * Two tries at making a photo smaller. The short side stays at 1080 px or more,
 * so our rules still count it as "high resolution" (server/src/scoring/scoringConfig.ts, RESOLUTION).
 */
const ATTEMPTS = [
  { shortSide: 1440, compress: 0.85 },
  { shortSide: 1080, compress: 0.75 },
];

/**
 * Makes a photo small enough to upload.
 *
 * Why: the hosting service (Vercel) accepts at most 4.5 MB per request, and phone photos are often bigger.
 * - A photo already under `maxBytes` is sent untouched, so nothing is lost.
 * - A bigger one is resized and saved as a JPEG. If it is still too big, we try once more, smaller.
 * The date the photo was taken is kept: the app sends it separately (see photoApi.ts).
 */
export async function shrinkForUpload(photo: PickedPhoto, maxBytes: number): Promise<PickedPhoto> {
  const size = await fileSize(photo);
  if (size !== null && size <= maxBytes) return photo;

  let smaller = photo;
  for (const { shortSide, compress } of ATTEMPTS) {
    smaller = await resize(photo, shortSide, compress);
    const newSize = await fileSize(smaller);
    if (newSize !== null && newSize <= maxBytes) break;
  }
  return smaller;
}

/** Resizes the photo so its short side is `shortSide` (never bigger than it was), and saves it as a JPEG. */
async function resize(photo: PickedPhoto, shortSide: number, compress: number): Promise<PickedPhoto> {
  const context = ImageManipulator.manipulate(photo.uri);
  if (Math.min(photo.width, photo.height) > shortSide) {
    // Give only one side: the other follows, so the photo keeps its shape.
    context.resize(photo.width < photo.height ? { width: shortSide } : { height: shortSide });
  }
  const image = await context.renderAsync();
  try {
    const result = await image.saveAsync({ compress, format: SaveFormat.JPEG });
    return {
      ...photo, // keeps the EXIF data, so the date taken is still sent
      uri: result.uri,
      width: result.width,
      height: result.height,
      file: undefined, // web: photoApi.ts reads the new file from `uri`
      fileSize: undefined,
      fileName: 'photo.jpg',
      mimeType: 'image/jpeg',
    };
  } finally {
    image.release(); // free the memory the image used
    context.release();
  }
}

/** The photo's size in bytes, or null if we can't tell. */
async function fileSize(photo: PickedPhoto): Promise<number | null> {
  if (photo.file) return photo.file.size; // web
  if (photo.fileSize) return photo.fileSize; // phone
  try {
    return (await (await fetch(photo.uri)).blob()).size;
  } catch {
    return null;
  }
}
