import { describe, expect, it } from 'vitest';
import {
  createMathsEngineClient,
  MATHS_ENGINE_TIMEOUT_MS,
  MathsEngineError,
  MathsEngineTimeoutError,
  UnreadableLineError,
} from './maths-engine';

describe('maths engine client', () => {
  it('posts the lines and the expected answer, and reads the result', async () => {
    let sent: { url: string; body: unknown } | undefined;
    const engine = createMathsEngineClient('https://maths.example.com', async (url, init) => {
      sent = { url: String(url), body: JSON.parse(String(init?.body)) };
      return Response.json({ first_wrong_line: 1, final_answer_correct: false });
    });
    const result = await engine.checkWorking(['x + 1 = 3', 'x = 5'], { solutions: ['2'] });
    expect(sent).toEqual({
      url: 'https://maths.example.com/check-working',
      body: { lines: ['x + 1 = 3', 'x = 5'], expected: { solutions: ['2'] } },
    });
    expect(result).toEqual({ firstWrongLine: 1, finalAnswerCorrect: false });
  });

  it('treats an unknown final answer as not correct', async () => {
    const engine = createMathsEngineClient('https://maths.example.com/', async () =>
      Response.json({ first_wrong_line: null, final_answer_correct: null }),
    );
    expect(await engine.checkWorking(['x = 2'], { expression: 'x' })).toEqual({
      firstWrongLine: null,
      finalAnswerCorrect: false,
    });
  });

  it('fails clearly when the engine refuses the input or cannot be reached', async () => {
    const refused = createMathsEngineClient('https://maths.example.com', async () =>
      Response.json({ detail: 'bad' }, { status: 400 }),
    );
    await expect(refused.checkWorking(['?'], { expression: 'x' })).rejects.toThrow(
      MathsEngineError,
    );
    const down = createMathsEngineClient('https://maths.example.com', async () => {
      throw new TypeError('network');
    });
    await expect(down.checkWorking(['x'], { expression: 'x' })).rejects.toThrow(/reached/);
  });

  it('says which line it could not read, so the student can fix it (F27)', async () => {
    const engine = createMathsEngineClient('https://maths.example.com', async () =>
      Response.json({ detail: 'Line 2 could not be read', unreadable_line: 1 }, { status: 400 }),
    );
    const err = await engine.checkWorking(['x = 1', 'x @ 2'], { expression: 'x' }).catch((e) => e);
    expect(err).toBeInstanceOf(UnreadableLineError);
    expect(err).toMatchObject({ line: 1 });
  });
});

/** F43 (S6 via the lead): a call to the maths engine never waits longer than the time cap. */
describe('maths engine time cap', () => {
  /** A fetch that never answers until it is aborted, as a stuck engine would. */
  const stuck: typeof fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
    });

  it('gives up after the cap and says it took too long', async () => {
    const engine = createMathsEngineClient('https://maths.example.com', stuck, { timeoutMs: 20 });
    const started = Date.now();
    const err = await engine.checkWorking(['x = 2'], { expression: 'x' }).catch((e) => e);
    expect(err).toBeInstanceOf(MathsEngineTimeoutError);
    expect(err).toBeInstanceOf(MathsEngineError);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('sends an abort signal with every call', async () => {
    let signal: AbortSignal | null | undefined;
    const engine = createMathsEngineClient('https://maths.example.com', async (_url, init) => {
      signal = init?.signal;
      return Response.json({ first_wrong_line: null, final_answer_correct: true });
    });
    await engine.checkWorking(['x = 2'], { expression: 'x' });
    expect(signal).toBeInstanceOf(AbortSignal);
  });

  it('has a cap of a few seconds by default', () => {
    expect(MATHS_ENGINE_TIMEOUT_MS).toBeGreaterThanOrEqual(2000);
    expect(MATHS_ENGINE_TIMEOUT_MS).toBeLessThanOrEqual(10_000);
  });

  it('treats a reply it cannot read as an engine failure, never as a mark', async () => {
    const engine = createMathsEngineClient(
      'https://maths.example.com',
      async () => new Response('<html>busy</html>', { status: 200 }),
    );
    const err = await engine.checkWorking(['x = 2'], { expression: 'x' }).catch((e) => e);
    expect(err).toBeInstanceOf(MathsEngineError);
    expect(err).not.toBeInstanceOf(MathsEngineTimeoutError);
  });
});
