import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';
import { API_URL, MAX_UPLOAD_BYTES, REQUEST_TIMEOUT_MS } from '../config';
import type { CompareReport, HealthInfo, PhotoReport } from '../types';
import { shrinkForUpload } from '../utils/shrinkPhoto';

/**
 * Every call the app makes to the server lives in this file.
 * Screens call these functions; they never use fetch() directly.
 */

/** GET /api/health: is the server running, and can it use the AI? */
export function getHealth(): Promise<HealthInfo> {
  return request<HealthInfo>('/api/health', { method: 'GET' }, 10_000);
}

/** POST /api/analyze: rate ONE photo. */
export async function analyzePhoto(photo: ImagePickerAsset): Promise<PhotoReport> {
  const form = new FormData();
  await addPhoto(form, 'photo', await shrinkForUpload(photo, MAX_UPLOAD_BYTES));
  const takenAt = dateTaken(photo);
  if (takenAt) form.append('takenAt', takenAt);
  return request<PhotoReport>('/api/analyze', { method: 'POST', body: form });
}

/** POST /api/compare (bonus): rate 2-3 photos and rank them. */
export async function comparePhotos(photos: ImagePickerAsset[]): Promise<CompareReport> {
  const form = new FormData();
  const maxBytesEach = MAX_UPLOAD_BYTES / photos.length; // all photos share one request
  for (const photo of photos) {
    await addPhoto(form, 'photos', await shrinkForUpload(photo, maxBytesEach));
    form.append('takenAt', dateTaken(photo) ?? ''); // one per photo, in the same order
  }
  return request<CompareReport>('/api/compare', { method: 'POST', body: form });
}

/**
 * Adds a photo file to the upload form.
 * - Web: the picker gives us a real File object.
 * - iPhone/Android: React Native uploads the file at `uri` when we pass { uri, name, type }.
 */
async function addPhoto(form: FormData, field: string, photo: ImagePickerAsset): Promise<void> {
  const name = photo.fileName ?? 'photo.jpg';
  if (Platform.OS === 'web') {
    const file = photo.file ?? (await (await fetch(photo.uri)).blob());
    form.append(field, file, name);
    return;
  }
  // React Native's FormData understands this object; the web-only TypeScript types don't, hence the cast.
  form.append(field, { uri: photo.uri, name, type: photo.mimeType ?? 'image/jpeg' } as unknown as Blob);
}

/**
 * When was the photo taken? Phones store this in the photo's EXIF data.
 * We send it separately because the picker may remove EXIF from the file it gives us.
 * (Android uses flat keys; iOS nests them under "{Exif}" and "{TIFF}".)
 */
function dateTaken(photo: ImagePickerAsset): string | undefined {
  const exif = photo.exif;
  if (!exif) return undefined;
  const value = exif.DateTimeOriginal ?? exif['{Exif}']?.DateTimeOriginal ?? exif.DateTime ?? exif['{TIFF}']?.DateTime;
  return typeof value === 'string' ? value : undefined;
}

/**
 * Sends a request and returns the JSON answer.
 * Every failure becomes an Error whose message can be shown on screen as it is.
 */
async function request<T>(path: string, init: RequestInit, timeoutMs = REQUEST_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
    const body = await response.json().catch(() => null); // null if the answer isn't JSON

    if (!response.ok) throw new Error(body?.error ?? `The server answered with an error (${response.status}).`);
    if (body === null) throw new Error('The server sent an answer the app could not read.');
    return body as T;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('This is taking too long. Please try again.');
    if (error instanceof TypeError) {
      // fetch() throws a TypeError when it can't connect at all.
      // A hosted server (https, e.g. on Vercel) gets a message for visitors; a local one gets a hint for you.
      throw new Error(
        API_URL.startsWith('https://')
          ? "Can't reach the server right now. Check your internet connection and try again in a moment."
          : `Can't reach the server at ${API_URL}. Is it running (npm run dev in the server folder)? ` +
              'On a phone, use the same Wi-Fi as your computer.',
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
