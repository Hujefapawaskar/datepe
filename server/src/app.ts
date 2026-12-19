import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import multer from 'multer';
import { checkAiStatus } from './ai/visionClient.js';
import { config } from './config.js';
import { HttpError } from './httpError.js';
import type { HealthInfo } from './types.js';
import { analyzePhoto } from './services/analyzePhoto.js';
import { comparePhotos } from './services/comparePhotos.js';

/**
 * Creates the Express app with all routes.
 * (Kept separate from index.ts so tests could start it without opening a port.)
 */
export function createApp() {
  const app = express();
  app.use(cors()); // allow the Expo web app (another port) to call this API

  // Uploads stay in memory (never written to disk) and are size-limited.
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.maxUploadBytes, files: config.maxComparePhotos },
  });

  /** Is the server up, and can it use the AI? The app's home screen calls this. */
  app.get('/api/health', async (_req, res) => {
    const ai = await checkAiStatus();
    const health: HealthInfo = { ok: true, ai: ai.state, model: config.aiModel, aiMessage: ai.message };
    res.json(health);
  });

  /** Analyze ONE photo. Form field "photo" (+ optional "takenAt"). */
  app.post('/api/analyze', upload.single('photo'), async (req, res) => {
    if (!req.file) throw new HttpError(400, 'No photo received. Send it in a form field called "photo".');
    const report = await analyzePhoto(req.file.buffer, req.body?.takenAt);
    res.json(report);
  });

  /** BONUS: compare 2-3 photos. Form field "photos" (+ one "takenAt" per photo, in the same order). */
  app.post('/api/compare', upload.array('photos', config.maxComparePhotos), async (req, res) => {
    const files = (req.files ?? []) as Express.Multer.File[];
    if (files.length < 2) throw new HttpError(400, 'Send 2 or 3 photos (form field "photos") to compare.');

    const takenAt = toList(req.body?.takenAt);
    const report = await comparePhotos(files.map((file, i) => ({ buffer: file.buffer, takenAt: takenAt[i] || undefined })));
    res.json(report);
  });

  // Any other URL: answer in JSON too, so the app never has to parse an HTML page.
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  app.use(errorHandler);
  return app;
}

/**
 * Turns any error into a JSON response the app can show: { "error": "..." }.
 * Express 5 sends errors from async routes here automatically.
 */
const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: `That photo is too large (max ${config.maxUploadBytes / 1024 / 1024} MB).` });
      return;
    }
    const message =
      error.code === 'LIMIT_FILE_COUNT'
        ? `Too many photos: send at most ${config.maxComparePhotos}.`
        : error.code === 'LIMIT_UNEXPECTED_FILE'
          ? `Unexpected file in field "${error.field ?? ''}". /api/analyze takes one file in "photo"; /api/compare takes 2-3 files in "photos".`
          : `Upload problem (${error.code}). Please try again.`;
    res.status(400).json({ error: message });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  console.error('[server] Unexpected error:', error);
  res.status(500).json({ error: 'Something went wrong while analysing the photo. Please try again.' });
};

/** A form field sent once arrives as a string, sent several times as an array. */
function toList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return typeof value === 'string' ? [value] : [];
}

/**
 * Vercel (hosting) looks for a file that imports express and runs its default export.
 * Locally, `npm run dev` starts the server through src/index.ts instead.
 */
export default createApp();
