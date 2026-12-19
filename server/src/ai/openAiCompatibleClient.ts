import { z } from 'zod';
import { ObservationSchema } from './observationSchema.js';
import { SYSTEM_PROMPT, USER_INSTRUCTION } from './prompt.js';
import type { CompatibleProvider } from './providers.js';
import type { AiStatus, VisionResult } from './visionClient.js';

/**
 * The client for the FREE options: Google Gemini, Groq and Ollama.
 *
 * They all accept the same "chat completions" request (the format OpenAI made popular),
 * so this one file talks to all three with plain fetch(): no extra library needed.
 * Same rules as the Claude client: it asks for labels only, validates the answer
 * against our schema, and never throws (any problem becomes { ok: false }).
 */

/** What this client needs: which provider, which model, and the key (if one is needed). */
export interface CompatibleSettings {
  provider: CompatibleProvider;
  model: string;
  apiKey: string | undefined;
}

// The JSON Schema the model must follow, generated from our zod schema.
// ($schema is left out because some providers reject keywords they don't know.)
const { $schema: _ignored, ...OBSERVATION_JSON_SCHEMA } = z.toJSONSchema(ObservationSchema);

/** Asks the provider to DESCRIBE one photo (a small JPEG made by visionClient.ts). */
export async function describeWithCompatibleApi(jpeg: Buffer, settings: CompatibleSettings): Promise<VisionResult> {
  const { provider, model, apiKey } = settings;
  if (provider.keyName && !apiKey) {
    return { ok: false, reason: 'unavailable', message: missingKeyMessage(provider) };
  }

  const request = {
    model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: `${USER_INSTRUCTION} Reply with one JSON object only.` },
          { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${jpeg.toString('base64')}` } },
        ],
      },
    ],
    // Ask for JSON that matches our schema. Not every provider enforces it fully,
    // so the answer is still validated below before we use it.
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'photo_observation', strict: true, schema: OBSERVATION_JSON_SCHEMA },
    },
    // Less "thinking" before answering = a faster answer (only for providers that set it, see providers.ts).
    ...(provider.reasoningEffort ? { reasoning_effort: provider.reasoningEffort } : {}),
  };

  let response: Response;
  try {
    response = await postWithOneRetry(`${provider.baseUrl}/chat/completions`, request, apiKey, provider.timeoutMs);
  } catch (error) {
    return { ok: false, reason: 'unavailable', message: connectionMessage(provider, model, error) };
  }
  if (!response.ok) {
    return { ok: false, reason: 'unavailable', message: await httpErrorMessage(provider, model, response) };
  }

  const data = await response.json().catch(() => null);
  const choice = data?.choices?.[0];

  // A safety block: fail closed, exactly like a Claude refusal.
  if (choice?.finish_reason === 'content_filter' || choice?.message?.refusal) {
    return { ok: false, reason: 'refused', message: `${provider.name} declined to describe this photo for safety reasons.` };
  }

  // Never trust AI output blindly: validate it against our schema before using it.
  const checked = ObservationSchema.safeParse(parseJsonReply(messageText(choice?.message?.content)));
  if (!checked.success) {
    console.warn('[vision] AI answer failed validation:', checked.error.message);
    return { ok: false, reason: 'unavailable', message: `${provider.name} returned an incomplete answer.` };
  }
  return { ok: true, observation: checked.data };
}

/**
 * Checks the provider WITHOUT sending a photo: lists its models (free, no tokens used).
 * That proves the key works. For Ollama it also checks the model has been downloaded.
 */
export async function checkCompatibleStatus(settings: CompatibleSettings): Promise<AiStatus> {
  const { provider, model, apiKey } = settings;
  if (provider.keyName && !apiKey) return { state: 'unavailable', message: missingKeyMessage(provider) };

  try {
    const response = await fetch(`${provider.baseUrl}/models`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return { state: 'unavailable', message: await httpErrorMessage(provider, model, response) };

    if (!provider.keyName) {
      // A local model must be downloaded first ("ollama pull ...").
      const data = await response.json().catch(() => null);
      const ids: string[] = (data?.data ?? []).map((item: { id?: string }) => String(item.id ?? ''));
      const installed = ids.some((id) => id === model || id === `${model}:latest`);
      if (!installed) {
        return { state: 'unavailable', message: `The model "${model}" isn't downloaded yet. Run \`ollama pull ${model}\`.` };
      }
    }
    return { state: 'ready', message: `AI ready: ${provider.name}, model ${model}.` };
  } catch (error) {
    return { state: 'unavailable', message: connectionMessage(provider, model, error) };
  }
}

/**
 * Pulls the JSON object out of the model's reply. Usually the reply IS the JSON,
 * but some models wrap it in a ```json code block or add a sentence around it.
 * Returns null if there is no valid JSON.
 */
export function parseJsonReply(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

// ───────────────────────── Helpers ─────────────────────────

/** The reply text. Usually a string; some providers send a list of text parts. */
function messageText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part?.text === 'string' ? part.text : '')).join('');
  return '';
}

/**
 * Sends the request, and tries once more if the provider is only busy for a moment:
 * - "too many requests" (429) or "busy" (503) that asks us to wait 20 s or less (Retry-After header);
 * - "busy" (503) with no wait time: we wait 2 s.
 * Free plans have low per-minute limits, and Compare sends up to 3 photos at once.
 */
async function postWithOneRetry(url: string, body: unknown, apiKey: string | undefined, timeoutMs: number): Promise<Response> {
  const deadline = Date.now() + timeoutMs; // both tries together must finish in time
  const send = () =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(Math.max(deadline - Date.now(), 1)),
    });

  const first = await send();
  const waitMs = retryWaitMs(first);
  // Only try again if there is still enough time left for a real answer.
  if (waitMs === null || Date.now() + waitMs + MIN_TIME_FOR_RETRY_MS > deadline) return first;

  await first.body?.cancel(); // we won't read the error, so free the connection
  await new Promise((resolve) => setTimeout(resolve, waitMs));
  return send();
}

/** Only try again if at least this much time is left (a busy model can take this long to answer). */
const MIN_TIME_FOR_RETRY_MS = 20_000;

/** How long to wait before trying again, or null if trying again won't help. */
function retryWaitMs(response: Response): number | null {
  const askedSeconds = Number(response.headers.get('retry-after')); // some providers say how long to wait
  if ((response.status === 429 || response.status === 503) && askedSeconds > 0 && askedSeconds <= 20) {
    return askedSeconds * 1000;
  }
  // 503 = "busy right now". Gemini's free tier sends it at busy times, often for only a moment.
  if (response.status === 503) return 2_000;
  return null; // e.g. 429 with no wait time: the free-plan limit, which won't clear in seconds
}

function missingKeyMessage(provider: CompatibleProvider): string {
  return `No ${provider.name} key found. Get a free key at ${provider.keyUrl} and paste it after ${provider.keyName}= in server/.env.`;
}

/** Turns an HTTP error from the provider into a short message we can show. */
async function httpErrorMessage(provider: CompatibleProvider, model: string, response: Response): Promise<string> {
  const text = await response.text().catch(() => '');
  const detail = providerErrorText(text);
  const status = response.status;

  if (status === 401 || status === 403 || /api[ _-]?key/i.test(detail)) {
    return `The ${provider.name} key was rejected. Check ${provider.keyName ?? 'the key'} in server/.env.`;
  }
  if (status === 404) {
    return provider.keyName
      ? `The model "${model}" isn't available on ${provider.name}. Set AI_MODEL in server/.env to one of its vision models.`
      : `The model "${model}" isn't downloaded yet. Run \`ollama pull ${model}\`.`;
  }
  if (status === 429) {
    return `${provider.name} says too many requests (free-plan limit). Wait a minute and try again.`;
  }
  if (status === 503) {
    return `${provider.name} is busy right now (too many people using it). Try again in a minute.`;
  }
  return `${provider.name} returned an error (${status})${detail ? `: ${detail.replace(/[.\s]+$/, '')}` : ''}.`;
}

/** The provider's own error message, if its answer has one (shortened). */
function providerErrorText(text: string): string {
  try {
    const data = JSON.parse(text);
    const message = (Array.isArray(data) ? data[0] : data)?.error?.message;
    return typeof message === 'string' ? message.slice(0, 160) : '';
  } catch {
    return '';
  }
}

/** For network problems: no internet, Ollama not running, or too slow. */
function connectionMessage(provider: CompatibleProvider, model: string, error: unknown): string {
  if (error instanceof Error && error.name === 'TimeoutError') {
    return `${provider.name} took too long to answer.`;
  }
  return provider.keyName
    ? `The server could not reach ${provider.name} (network problem).`
    : `Ollama isn't running on this computer. Install it from ${provider.keyUrl}, start it, then run \`ollama pull ${model}\`.`;
}
