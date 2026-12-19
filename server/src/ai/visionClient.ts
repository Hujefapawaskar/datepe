import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import sharp from 'sharp';
import { config } from '../config.js';
import { checkCompatibleStatus, describeWithCompatibleApi, type CompatibleSettings } from './openAiCompatibleClient.js';
import { ObservationSchema, type Observation } from './observationSchema.js';
import { SYSTEM_PROMPT, USER_INSTRUCTION } from './prompt.js';
import { COMPATIBLE_PROVIDERS } from './providers.js';

/** Either the AI's observations, or the reason we couldn't get them. */
export type VisionResult =
  | { ok: true; observation: Observation }
  | { ok: false; reason: 'disabled' | 'refused' | 'unavailable'; message: string };

let client: Anthropic | null = null;

/**
 * Creates the Anthropic client once and reuses it.
 * With no arguments it reads ANTHROPIC_API_KEY (from .env) or an `ant auth login` profile.
 */
function getClient(): Anthropic {
  if (!client) client = new Anthropic({ timeout: 60_000, maxRetries: 1 });
  return client;
}

/**
 * Asks the vision model to DESCRIBE one photo.
 *
 * It never throws: if anything goes wrong it returns { ok: false }, and the analyzer
 * falls back to the technical checks it can do without AI.
 */
export async function describePhoto(photo: Buffer): Promise<VisionResult> {
  if (config.aiDisabled) {
    return { ok: false, reason: 'disabled', message: 'AI is turned off (AI_MODE=off).' };
  }

  try {
    // Send a smaller, upright JPEG copy: faster and cheaper, and plenty of detail.
    const jpeg = await sharp(photo)
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize(config.aiImageMaxSide, config.aiImageMaxSide, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();

    // The free options (Gemini, Groq, Ollama) share one client: see openAiCompatibleClient.ts.
    const free = freeProviderSettings();
    if (free) return await describeWithCompatibleApi(jpeg, free);

    // Claude, through the official Anthropic SDK.
    const response = await getClient().beta.messages.parse({
      model: config.aiModel,
      max_tokens: 16000,
      // If the model declines for a safety reason, the API retries on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: config.aiEffort,
        format: betaZodOutputFormat(ObservationSchema), // forces JSON matching our schema
      },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg.toString('base64') } },
            { type: 'text', text: USER_INSTRUCTION },
          ],
        },
      ],
    });

    if (response.stop_reason === 'refusal') {
      return { ok: false, reason: 'refused', message: 'The AI safety review declined to describe this photo.' };
    }

    // Never trust AI output blindly: validate it against our schema before using it.
    const checked = ObservationSchema.safeParse(response.parsed_output);
    if (!checked.success) {
      console.warn('[vision] AI answer failed validation:', checked.error.message);
      return { ok: false, reason: 'unavailable', message: 'The AI returned an incomplete answer.' };
    }
    return { ok: true, observation: checked.data };
  } catch (error) {
    console.error('[vision] AI call failed:', error instanceof Error ? error.message : error);
    return { ok: false, reason: 'unavailable', message: explainError(error) };
  }
}

/** What GET /api/health reports about the AI step. */
export interface AiStatus {
  state: 'ready' | 'off' | 'unavailable';
  message: string;
}

let aiConfirmed: AiStatus | null = null; // remembered after the first successful check

/**
 * Checks that the server can use the AI model, WITHOUT sending a photo:
 * it asks the provider's models list about the model (free, no tokens used).
 * The app's home screen shows the result, so you know before uploading.
 */
export async function checkAiStatus(): Promise<AiStatus> {
  if (config.aiDisabled) {
    return { state: 'off', message: 'AI is turned off (AI_MODE=off). Only the technical checks run.' };
  }
  if (aiConfirmed) return aiConfirmed;

  const free = freeProviderSettings();
  const status = free ? await checkCompatibleStatus(free) : await checkClaudeStatus();
  if (status.state === 'ready') aiConfirmed = status;
  return status;
}

async function checkClaudeStatus(): Promise<AiStatus> {
  try {
    await getClient().models.retrieve(config.aiModel, {}, { timeout: 8_000, maxRetries: 0 });
    return { state: 'ready', message: `AI ready: Claude, model ${config.aiModel}.` };
  } catch (error) {
    return { state: 'unavailable', message: explainError(error) };
  }
}

/** Settings for a free provider (Gemini, Groq, Ollama), or null when Claude is used. */
function freeProviderSettings(): CompatibleSettings | null {
  const name = config.aiProvider;
  if (name === 'claude') return null;
  const provider = COMPATIBLE_PROVIDERS[name];
  const apiKey = provider.keyName ? process.env[provider.keyName]?.trim() || undefined : undefined;
  return { provider, model: config.aiModel, apiKey };
}

/** Turns an SDK error into a short message we can show in the report. Most specific first. */
function explainError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) {
    return 'The AI credentials were rejected. Run `ant auth login` again, or check ANTHROPIC_API_KEY in server/.env.';
  }
  if (error instanceof Anthropic.BadRequestError && /credit balance/i.test(error.message)) {
    return 'The Claude account has no API credits. Add credits in the Claude Console (Billing), then try again.';
  }
  if (error instanceof Anthropic.NotFoundError || error instanceof Anthropic.PermissionDeniedError) {
    return `This account can't use the model "${config.aiModel}". Check AI_MODEL in server/.env.`;
  }
  if (error instanceof Anthropic.RateLimitError) {
    return 'The AI service is busy right now (rate limit). Try again in a minute.';
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return 'The server could not reach the AI service (network problem).';
  }
  if (error instanceof Anthropic.APIError) {
    return `The AI service returned an error (${error.status ?? 'unknown'}).`;
  }
  if (error instanceof Anthropic.AnthropicError) {
    return (
      'No AI credentials found. Free option: paste a free GEMINI_API_KEY or GROQ_API_KEY into server/.env ' +
      '(see .env.example). For Claude: run `ant auth login`, or add ANTHROPIC_API_KEY.'
    );
  }
  return 'The AI step failed unexpectedly.';
}
