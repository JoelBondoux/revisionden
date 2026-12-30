/**
 * Client for the maths engine (services/maths, `POST /check-working`). No AI: SymPy checks
 * each line of working follows from the one before and whether the final answer is right.
 */
export interface WorkingCheck {
  /** 0-based index of the first line that does not follow from the previous one, or null. */
  firstWrongLine: number | null;
  finalAnswerCorrect: boolean;
}

export interface ExpectedAnswer {
  solutions?: string[];
  expression?: string;
  /** An answer that is itself an equation (a line, a circle), right in any form. */
  equation?: string;
  form?: string;
  /** The final line may read "<subject> = answer", for example "t = ..." or "f^-1(x) = ...". */
  subject?: string;
  /** F48: with form partial_fractions, the fraction's letter when it is not x. */
  variable?: string;
  /** F47: the engine mode the item opts into (S7): complex, matrix or roots. */
  mode?: string;
  /** F47: A-Level reading: e is Euler's number, letters are real. */
  euler?: true;
  real?: true;
  /** The two arbitrary constants of a general solution, which a learner may swap. */
  constants?: string[];
}

export interface MathsEngine {
  checkWorking(lines: string[], expected: ExpectedAnswer): Promise<WorkingCheck>;
}

/** The engine could not be reached or refused the input. */
export class MathsEngineError extends Error {}

/**
 * F43: the longest the API waits for the engine, reply included. A pathological typed answer
 * must not hold a marking request open; past this the answer is left unmarked (as with no
 * engine, F12), never marked wrong. Long enough for a normal check and a warm Cloud Run start.
 */
export const MATHS_ENGINE_TIMEOUT_MS = 8000;

/** F43: the engine did not answer within the time cap. */
export class MathsEngineTimeoutError extends MathsEngineError {
  constructor() {
    super('The maths engine took too long');
  }
}

/**
 * A line of working the engine could not read (F27), for example a stray symbol. It is not a
 * wrong answer: the student is asked to retype that line. `line` is 0-based.
 */
export class UnreadableLineError extends MathsEngineError {
  constructor(readonly line: number) {
    super(`The maths engine could not read line ${line + 1}`);
  }
}

export function createMathsEngineClient(
  baseUrl: string,
  fetchFn: typeof fetch = (...args) => fetch(...args),
  { timeoutMs = MATHS_ENGINE_TIMEOUT_MS }: { timeoutMs?: number } = {},
): MathsEngine {
  const url = new URL('check-working', baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  return {
    async checkWorking(lines, expected) {
      // One signal for the whole call, so a reply that stalls half way is cut off too.
      const signal = AbortSignal.timeout(timeoutMs);
      try {
        return await check(signal);
      } catch (err) {
        if (signal.aborted && !(err instanceof UnreadableLineError)) {
          throw new MathsEngineTimeoutError();
        }
        throw err;
      }

      async function check(signal: AbortSignal): Promise<WorkingCheck> {
        let res: Response;
        try {
          res = await fetchFn(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ lines, expected }),
            signal,
          });
        } catch {
          throw new MathsEngineError('The maths engine could not be reached');
        }
        if (res.status === 400) {
          const refusal = (await res.json().catch(() => ({}))) as { unreadable_line?: unknown };
          if (typeof refusal.unreadable_line === 'number') {
            throw new UnreadableLineError(refusal.unreadable_line);
          }
        }
        if (!res.ok) throw new MathsEngineError(`The maths engine replied with ${res.status}`);
        const body = (await res.json().catch(() => {
          throw new MathsEngineError('The maths engine sent a reply that could not be read');
        })) as {
          first_wrong_line: number | null;
          final_answer_correct: boolean | null;
        };
        return {
          firstWrongLine: body.first_wrong_line,
          finalAnswerCorrect: body.final_answer_correct === true,
        };
      }
    },
  };
}
