import 'dotenv/config'; // loads server/.env into process.env
import { CLAUDE_DEFAULT_MODEL, COMPATIBLE_PROVIDERS, isUnknownProvider, pickProvider } from './ai/providers.js';

const aiProvider = pickProvider(process.env);
if (isUnknownProvider(process.env.AI_PROVIDER)) {
  console.warn(`[config] Unknown AI_PROVIDER "${process.env.AI_PROVIDER}" (use claude, gemini, groq or ollama). Using ${aiProvider}.`);
}

/**
 * All server settings in one place.
 * Anything here can be overridden in server/.env (see .env.example).
 */
export const config = {
  /** Port the API listens on. The mobile app expects 4000. */
  port: Number(process.env.PORT ?? 4000),

  /** Which AI describes the photo: claude, gemini, groq or ollama (see ai/providers.ts). */
  aiProvider,

  /** Vision model that DESCRIBES the photo. It never scores it: our rules do that. */
  aiModel:
    process.env.AI_MODEL?.trim() ||
    (aiProvider === 'claude' ? CLAUDE_DEFAULT_MODEL : COMPATIBLE_PROVIDERS[aiProvider].defaultModel),

  /** How much Claude "thinks". Describing a photo is simple, so "low" keeps it fast. */
  aiEffort: 'low' as const,

  /** AI_MODE=off in .env runs the analyzer without AI (technical checks only). */
  aiDisabled: process.env.AI_MODE === 'off',

  /** We send the AI a smaller copy of the photo (longest side in pixels): faster and cheaper. */
  aiImageMaxSide: 1568,

  /** Biggest upload we accept: 15 MB. */
  maxUploadBytes: 15 * 1024 * 1024,

  /** Bonus feature: how many photos can be compared at once. */
  maxComparePhotos: 3,
};
