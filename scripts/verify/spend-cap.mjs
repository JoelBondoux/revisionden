// The spending cap for model checks (lead ruling 2026-12-09, reusing #710's pieces for fact rows).
// Every call has an output limit. Before a call is sent its worst case is held back against the
// budget, and the call is refused if that would pass it, so the cap is a hard stop. The held
// charge is then settled at what the provider reported, or left "unresolved" (still counted at
// its worst case) when the call failed without usage figures. onCharge(charges, total) is
// awaited at each change, so money already spent is on record before anything else happens.
import { costOf } from './fact-rows.mjs';
import { stamp } from './record.mjs';

// Room for what a provider adds around our text (roles, the schema's own framing).
const INPUT_MARGIN = 1000;

const isLimit = (n) => Number.isInteger(n) && n >= 1;
const isMoney = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;

export const toolOf = (p) => `${p.provider}:${p.model}`;

/**
 * The most one call can cost in US dollars: the whole output limit, and one input token for
 * every byte sent (a token is never shorter than a byte) plus a margin.
 */
export function worstCaseRequestCost(request, tool, maxOutputTokens, prices) {
  if (!isLimit(maxOutputTokens)) throw new Error(`${tool} has no output limit`);
  const text =
    (request.system ?? '') + (request.prompt ?? '') + JSON.stringify(request.schema ?? {});
  const bytes = Buffer.byteLength(text, 'utf8');
  return costOf(tool, { inputTokens: bytes + INPUT_MARGIN, outputTokens: maxOutputTokens }, prices);
}

/**
 * A spend cap: { charges, total, spent, fits, unresolved, startItem, meter }. meter(provider)
 * returns the provider with every call held, settled and capped; startItem(id) labels the
 * charges that follow.
 */
export function createSpendCap({
  prices,
  budget,
  spentBefore = 0,
  now = () => new Date(),
  onCharge = async () => {},
}) {
  if (!isMoney(budget)) throw new Error('the budget must be a number of dollars, zero or more');
  if (!isMoney(spentBefore)) throw new Error('the amount already spent must be a number');
  const charges = [];
  let item = null;
  const total = () => spentBefore + charges.reduce((sum, c) => sum + c.usd, 0);
  const fits = (usd) => total() + usd <= budget;

  function meter(provider) {
    const tool = toolOf(provider);
    const limit = provider.maxOutputTokens;
    if (!isLimit(limit)) throw new Error(`${tool} has no output limit`);
    return {
      ...provider,
      async complete(request) {
        const worst = worstCaseRequestCost(request, tool, limit, prices);
        if (!fits(worst)) {
          const e = new Error(`${tool}: the next call would pass the budget, so it was not sent`);
          e.stop = true;
          throw e;
        }
        const charge = { item, tool, at: stamp(now()), state: 'held', usd: worst };
        charges.push(charge);
        await onCharge(charges, total());
        const settle = async (used) => {
          try {
            charge.usd = costOf(tool, used, prices);
            charge.state = 'settled';
          } catch (e) {
            charge.usd = worst;
            charge.state = 'unresolved';
            await onCharge(charges, total());
            e.stop = true;
            throw e;
          }
          await onCharge(charges, total());
        };
        let response;
        try {
          response = await provider.complete(request);
        } catch (e) {
          // A billed answer that failed validation reports its usage on the error.
          await settle(e.usage).catch(() => {});
          throw e;
        }
        await settle(response.usage);
        if (response.usage.outputTokens > limit) {
          const e = new Error(`${tool} used more than its limit of ${limit} tokens`);
          e.stop = true;
          throw e;
        }
        return response;
      },
    };
  }

  return {
    charges,
    total,
    spent: () => total() - spentBefore,
    fits,
    unresolved: () => charges.filter((c) => c.state === 'unresolved').length,
    startItem(id) {
      item = id;
    },
    meter,
  };
}
