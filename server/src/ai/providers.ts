/**
 * WHICH AI DESCRIBES THE PHOTO?
 *
 * The AI only fills in labels (see observationSchema.ts); our own rules do the scoring.
 * So any vision model that can answer in JSON can do this job. Four options:
 *
 *   claude  Claude, through the official Anthropic SDK (paid API credits). The default.
 *   gemini  Google Gemini, free tier (free key, no card).
 *   groq    Groq, free plan (free key, no card).
 *   ollama  A model running on your own computer (no key, fully private, needs a strong PC).
 *
 * gemini, groq and ollama all accept the same "chat completions" request format,
 * so one small client handles all three (openAiCompatibleClient.ts).
 */

export type AiProvider = 'claude' | 'gemini' | 'groq' | 'ollama';

/** Everything we need to know to talk to one chat-completions provider. */
export interface CompatibleProvider {
  name: string; // shown to the user, e.g. "Google Gemini (free tier)"
  baseUrl: string; // the provider's API address
  defaultModel: string; // used unless AI_MODEL is set in .env
  keyName: string | null; // the .env variable holding the key (null = no key needed)
  keyUrl: string; // where to get a free key (or the app)
  timeoutMs: number; // how long to wait for one photo
  reasoningEffort?: 'low' | 'medium' | 'high'; // how much the model "thinks" first (less = faster); sent only if set
}

export const COMPATIBLE_PROVIDERS: Record<Exclude<AiProvider, 'claude'>, CompatibleProvider> = {
  gemini: {
    name: 'Google Gemini (free tier)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    // Flash-Lite: answers in 2-3 s and has higher free limits than gemini-3.8-flash (40-85 s, often "busy").
    defaultModel: 'gemini-3.5-flash-lite',
    keyName: 'GEMINI_API_KEY',
    keyUrl: 'https://aistudio.google.com/apikey',
    timeoutMs: 90_000, // room for busy times (a bigger model in AI_MODEL can take over 60 s); the app gives up after 120 s
    // Describing a photo is simple, so Gemini can think less (its default is "medium").
    reasoningEffort: 'low',
  },
  groq: {
    name: 'Groq (free plan)',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'qwen/qwen3.8-27b',
    keyName: 'GROQ_API_KEY',
    keyUrl: 'https://console.groq.com/keys',
    timeoutMs: 60_000,
  },
  ollama: {
    name: 'Ollama (on this computer)',
    baseUrl: 'http://127.0.0.1:11434/v1', // Ollama's default address on this computer
    defaultModel: 'gemma3:4b',
    keyName: null,
    keyUrl: 'https://ollama.com/download',
    timeoutMs: 110_000, // local models are slow on a laptop; the app gives up after 120 s
  },
};

export const CLAUDE_DEFAULT_MODEL = 'claude-opus-5-5';

const PROVIDERS: AiProvider[] = ['claude', 'gemini', 'groq', 'ollama'];

/**
 * Picks the provider: AI_PROVIDER if it is set, otherwise from the keys in .env
 * (an Anthropic key first, then Gemini, then Groq). With no key at all it stays on
 * Claude, because Claude can also use an `ant auth login` sign-in, which is not in .env.
 */
export function pickProvider(env: Record<string, string | undefined>): AiProvider {
  const chosen = env.AI_PROVIDER?.trim().toLowerCase();
  if (chosen && PROVIDERS.includes(chosen as AiProvider)) return chosen as AiProvider;
  if (env.ANTHROPIC_API_KEY?.trim()) return 'claude';
  if (env.GEMINI_API_KEY?.trim()) return 'gemini';
  if (env.GROQ_API_KEY?.trim()) return 'groq';
  return 'claude';
}

/** True if AI_PROVIDER is set to something we don't know (the server warns about it). */
export function isUnknownProvider(value: string | undefined): boolean {
  return !!value?.trim() && !PROVIDERS.includes(value.trim().toLowerCase() as AiProvider);
}
