#!/usr/bin/env node
// pnpm content:fact-rows --rows <fact table file, e.g. content/fact-tables/gcse-biology.json>
//   options: --rows <file> [--prices <file>] [--ledger <file>] [--limit <n>] [--only <id>]
//   [--provider openai|gemini] [--paid]
// The two-model check for curriculum-cited fact rows (docs/design/biology-curriculum-cited-rows.md).
// Without --paid it is a dry run: it counts the rows, estimates the cost and calls no model.
// With --paid it calls OpenAI and Google and writes both checks onto each row. Every call has an
// output limit; its worst-case cost is written to the ledger before it is sent and replaced by
// the real cost when the answer arrives, so a failed run never loses a charge. A row is started
// only if the worst case of both its calls fits in what is left of the budget (US$5, the owner's
// cap for biology; --budget can only lower it), so the cap is a hard stop.
// --provider runs one of the two checks, for when the other provider is unavailable. The row
// stays draft: it still needs both checks before it can be verified.
// It calls real models and costs money: it never runs in CI.
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import prettier from 'prettier';
import {
  budgetedRun,
  CHECK_PREFIX,
  estimateRowCost,
  MAX_OUTPUT_TOKENS,
  meteredProviderFromEnv,
  rowsToCheck,
  worstCaseCallCost,
} from './fact-rows.mjs';
import { stamp } from './record.mjs';

export const APPROVED_CAP_USD = 5;
const CHECKERS = ['openai', 'gemini'];

const isMoney = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const usd = (n, places = 2) => `$${n.toFixed(places)}`;

async function readJson(path, fallback) {
  let text;
  try {
    text = await readFile(path, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT' && fallback !== undefined) return fallback;
    throw e;
  }
  return JSON.parse(text);
}

// Write to a temporary file beside the target, then rename it into place. A crash part-way
// through leaves the old file whole, never a half-written ledger.
export async function saveJson(path, data, fs = {}) {
  const write = fs.writeFile ?? writeFile;
  const text = await prettier.format(JSON.stringify(data), { parser: 'json' });
  const temp = `${path}.${process.pid}.tmp`;
  try {
    await write(temp, text);
    await rename(temp, path);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

// New checks replace earlier ones of the same name (kept elsewhere, under "superseded", by hand).
const withChecks = (row, checks) => ({
  ...row,
  verification: {
    ...row.verification,
    checks: [
      ...(row.verification.checks ?? []).filter((c) => !checks.some((n) => n.name === c.name)),
      ...checks,
    ],
  },
});

export async function run(argv, deps = {}) {
  const {
    out = console.log,
    err = console.error,
    now = () => new Date(),
    providerFor = (n) => meteredProviderFromEnv(n),
  } = deps;
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        rows: { type: 'string' },
        prices: { type: 'string' },
        ledger: { type: 'string' },
        budget: { type: 'string' },
        limit: { type: 'string' },
        only: { type: 'string' },
        provider: { type: 'string' },
        paid: { type: 'boolean' },
      },
    }));
  } catch (e) {
    err(e.message);
    return 2;
  }
  if (!values.rows) {
    err('Give --rows <file> (a JSON file with a "rows" list).');
    return 2;
  }
  const onlyOne = values.provider !== undefined;
  if (onlyOne && !CHECKERS.includes(values.provider)) {
    err(`--provider must be ${CHECKERS.join(' or ')}.`);
    return 2;
  }
  const checkers = onlyOne ? [values.provider] : CHECKERS;
  const budget = values.budget === undefined ? APPROVED_CAP_USD : Number(values.budget);
  if (!isMoney(budget) || budget > APPROVED_CAP_USD) {
    err(`--budget must be a number from 0 to ${APPROVED_CAP_USD} (the cap the owner approved).`);
    return 2;
  }
  const limit = values.limit === undefined ? Infinity : Number(values.limit);
  if (!(Number.isInteger(limit) || limit === Infinity) || limit < 1) {
    err('--limit must be a whole number, 1 or more.');
    return 2;
  }
  // The ledger is never guessed from the rows file: a fresh, empty one would hide what has
  // already been spent, and a JSON file left next to a fact table would be read as one.
  const ledgerPath = values.ledger;
  if (values.paid && !ledgerPath) {
    err('A paid run needs --ledger <file>: the spend record that counts towards the budget.');
    return 2;
  }
  let file;
  let prices;
  let ledger;
  try {
    file = await readJson(values.rows);
    prices = values.prices ? await readJson(values.prices, null) : null;
    ledger = ledgerPath
      ? await readJson(ledgerPath, { spent_usd: 0, runs: [] })
      : { spent_usd: 0, runs: [] };
  } catch (e) {
    err(e.message);
    return 2;
  }
  if (!Array.isArray(file.rows)) {
    err(`${values.rows} has no "rows" list.`);
    return 2;
  }
  ledger.charges ??= [];
  if (!isMoney(ledger.spent_usd) || !Array.isArray(ledger.runs) || !Array.isArray(ledger.charges)) {
    err(`${ledgerPath} does not hold a usable spend record; fix it before spending more.`);
    return 2;
  }
  const todo = rowsToCheck(file.rows, checkers)
    .filter((r) => !values.only || r.id === values.only)
    .slice(0, limit);

  if (!values.paid) {
    out('Dry run: no model is called and nothing is written.');
    out(`${todo.length} rows to check (of ${file.rows.length} in the file).`);
    out(
      ledgerPath
        ? `Spent so far: ${usd(ledger.spent_usd)} of ${usd(budget)}.`
        : 'Spent so far: not known (give --ledger <file>).',
    );
    if (!prices) {
      out("Estimated cost: not known (give --prices <file> with each model's price).");
      return 0;
    }
    try {
      const tools = Object.keys(prices).filter(
        (t) => !onlyOne || t.startsWith(`${values.provider}:`),
      );
      const estimate = todo.reduce((sum, r) => sum + estimateRowCost(r, tools, prices), 0);
      out(`Estimated cost: ${usd(estimate, 4)} for ${tools.join(' and ')} (a guess).`);
      const most = Math.max(
        0,
        ...todo.map((r) =>
          tools.reduce((sum, t) => sum + worstCaseCallCost(r, t, MAX_OUTPUT_TOKENS, prices), 0),
        ),
      );
      out(
        `Most one row can cost: ${usd(most, 4)} (held back before each row; answers are limited to ${MAX_OUTPUT_TOKENS} tokens).`,
      );
    } catch (e) {
      err(e.message);
      return 2;
    }
    return 0;
  }

  if (!prices) {
    err('A paid run needs --prices <file>, so the spend can be counted against the budget.');
    return 2;
  }
  let providers;
  try {
    providers = checkers.map((n) => providerFor(n));
  } catch (e) {
    err(e.message);
    return 2;
  }
  const entry = {
    at: stamp(now()),
    tools: providers.map((p) => `${p.provider}:${p.model}`),
    rows: 0,
    cost_usd: 0,
  };
  const before = ledger.spent_usd;
  let rows = file.rows;
  let charges = [];
  let total = before;
  const saveLedger = () =>
    saveJson(ledgerPath, {
      ...ledger,
      spent_usd: total,
      runs: [...ledger.runs, { ...entry, cost_usd: total - before }],
      charges: [...ledger.charges, ...charges],
    });
  let run;
  try {
    run = await budgetedRun(todo, providers, {
      now,
      prices,
      budget,
      spentBefore: before,
      onlyOne,
      onCharge: async (all, spentTotal) => {
        charges = all;
        total = spentTotal;
        await saveLedger();
      },
      onRow: async (result) => {
        rows = rows.map((r) => (r.id === result.id ? withChecks(r, result.checks) : r));
        entry.rows += 1;
        await saveJson(values.rows, { ...file, rows });
        await saveLedger();
        const notes = result.checks.map((c) => `${c.name.slice(CHECK_PREFIX.length)}: ${c.notes}`);
        out(
          `${result.result === 'pass' ? 'pass' : 'BACK TO OWNER'}  ${result.id}  ${notes.join(' | ')}`,
        );
      },
    });
  } catch (e) {
    err(`Stopped on an error: ${e.message}`);
    const open = charges.filter((c) => c.state !== 'settled').length;
    err(
      `Recorded spend so far: ${usd(total, 4)}.` +
        (open
          ? ` ${open} charge${open === 1 ? ' is' : 's are'} unresolved and counted at the most it could have cost.`
          : '') +
        " Check the providers' own usage pages before running again.",
    );
    return 1;
  }
  out(`Rows checked: ${run.results.length} of ${todo.length}.`);
  out(
    `Spent this run: ${usd(run.spent, 4)}. Spent in total: ${usd(run.spentTotal, 4)} of ${usd(budget)}.`,
  );
  if (onlyOne) out('This run did 1 of the 2 checks each row needs, so every row stays draft.');
  if (run.stopped === 'budget') {
    out('Stopped: the budget would be passed by another row.');
    return 1;
  }
  return run.results.every((r) => r.result === 'pass') ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
