import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { describeWithCompatibleApi, parseJsonReply, type CompatibleSettings } from '../src/ai/openAiCompatibleClient';
import { COMPATIBLE_PROVIDERS, pickProvider } from '../src/ai/providers';
import { goodObservation } from './testData';

/**
 * Tests for the FREE options (Gemini, Groq, Ollama), without the internet:
 * a tiny fake "chat completions" server on this computer answers instead.
 * Each test sets what the fake server replies, then checks what our client did.
 */
type Reply = { status: number; body: unknown };
let reply: Reply = { status: 200, body: {} };
let firstReplies: Reply[] = []; // used one by one before `reply`, to test a retry
let requestCount = 0;
let received: { headers: IncomingHttpHeaders; body: any } | null = null;
let server: Server;
let baseUrl = '';

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      received = { headers: req.headers, body: raw ? JSON.parse(raw) : null };
      requestCount += 1;
      const { status, body } = firstReplies.shift() ?? reply;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

/** Gemini's settings, but pointed at the fake server. */
function settings(timeoutMs = 5_000): CompatibleSettings {
  return { provider: { ...COMPATIBLE_PROVIDERS.gemini, baseUrl, timeoutMs }, model: 'test-model', apiKey: 'test-key' };
}

/** A chat-completions answer whose text is `content`. */
const answer = (content: string, finishReason = 'stop') => ({
  choices: [{ message: { role: 'assistant', content }, finish_reason: finishReason }],
});

const photo = Buffer.from('a small jpeg');

describe('free AI providers (chat-completions format)', () => {
  it('sends the photo and our schema with the key, and accepts a valid answer', async () => {
    reply = { status: 200, body: answer(JSON.stringify(goodObservation())) };
    const result = await describeWithCompatibleApi(photo, settings());

    expect(result.ok).toBe(true);
    expect(received?.headers.authorization).toBe('Bearer test-key');
    expect(received?.body.model).toBe('test-model');
    expect(received?.body.response_format.type).toBe('json_schema');
    const parts = received?.body.messages[1].content;
    expect(parts.some((part: any) => part.image_url?.url.startsWith('data:image/jpeg;base64,'))).toBe(true);
    expect(received?.body.reasoning_effort).toBe('low'); // Gemini thinks less, so it answers about twice as fast
  });

  it('finds the JSON even when the model wraps it in a code block', async () => {
    reply = { status: 200, body: answer('```json\n' + JSON.stringify(goodObservation()) + '\n```') };
    expect((await describeWithCompatibleApi(photo, settings())).ok).toBe(true);
    expect(parseJsonReply('no json here')).toBeNull();
  });

  it('rejects an answer that does not match our schema (never trusted blindly)', async () => {
    reply = { status: 200, body: answer(JSON.stringify({ ...goodObservation(), lighting: 'gorgeous' })) };
    const result = await describeWithCompatibleApi(photo, settings());
    expect(result).toMatchObject({ ok: false, reason: 'unavailable' });
  });

  it('treats a safety block as a refusal, so the photo fails closed', async () => {
    reply = { status: 200, body: answer('', 'content_filter') };
    expect(await describeWithCompatibleApi(photo, settings())).toMatchObject({ ok: false, reason: 'refused' });
  });

  it('explains a rejected key and a rate limit in plain words', async () => {
    reply = { status: 401, body: { error: { message: 'invalid api key' } } };
    const rejected = await describeWithCompatibleApi(photo, settings());
    expect(rejected.ok === false && rejected.message).toContain('key was rejected');

    reply = { status: 429, body: { error: { message: 'rate limit' } } };
    const limited = await describeWithCompatibleApi(photo, settings());
    expect(limited.ok === false && limited.message).toContain('too many requests');
  });

  it('tries once more when the provider is only busy (503), and says so plainly if it stays busy', async () => {
    const busy = { status: 503, body: { error: { message: 'The model is overloaded. Please try again later.' } } };

    firstReplies = [busy];
    reply = { status: 200, body: answer(JSON.stringify(goodObservation())) };
    requestCount = 0;
    expect((await describeWithCompatibleApi(photo, settings(30_000))).ok).toBe(true);
    expect(requestCount).toBe(2); // busy, then a good answer after a short wait

    reply = busy;
    requestCount = 0;
    const stillBusy = await describeWithCompatibleApi(photo, settings(30_000));
    expect(stillBusy.ok === false && stillBusy.message).toContain('busy right now');
    expect(requestCount).toBe(2); // only one retry

    requestCount = 0;
    await describeWithCompatibleApi(photo, settings(5_000));
    expect(requestCount).toBe(1); // not enough time left for a second try
  });

  it('asks for a free key when none is set, without calling the provider', async () => {
    received = null;
    const result = await describeWithCompatibleApi(photo, { ...settings(), apiKey: undefined });
    expect(result.ok === false && result.message).toContain('GEMINI_API_KEY');
    expect(received).toBeNull();
  });

  it('picks the provider from AI_PROVIDER, or else from the keys in .env', () => {
    expect(pickProvider({})).toBe('claude');
    expect(pickProvider({ GEMINI_API_KEY: 'x' })).toBe('gemini');
    expect(pickProvider({ GROQ_API_KEY: 'x' })).toBe('groq');
    expect(pickProvider({ ANTHROPIC_API_KEY: 'x', GEMINI_API_KEY: 'y' })).toBe('claude');
    expect(pickProvider({ AI_PROVIDER: 'Ollama', GEMINI_API_KEY: 'x' })).toBe('ollama');
    expect(pickProvider({ AI_PROVIDER: 'nope', GROQ_API_KEY: 'x' })).toBe('groq');
  });
});
