#!/usr/bin/env node
// pnpm content:model-check --blind <provider> --review <provider> [--single-run] [--only <id>] [--write]
// Pipeline steps 3 and 4: blind answer by a second provider, then adversarial review.
// Providers: anthropic, openai, gemini. Keys and model ids come from the environment
// (ANTHROPIC_API_KEY + VERIFY_ANTHROPIC_MODEL, OPENAI_API_KEY + VERIFY_OPENAI_MODEL,
// GEMINI_API_KEY + VERIFY_GEMINI_MODEL); keep them in .dev.vars, never in git. To go through
// the AI Gateway, set <PROVIDER>_BASE_URL to the gateway URL and AI_GATEWAY_TOKEN.
// --fact-check <provider> [--fact-judge <provider>] runs step 4b (decision 0009) for items that list
// `facts`: a third provider states each fact blind and the judge (default gemini) compares it.
// The review runs twice and passes only if both runs pass (lead ruling 2026-12-01, see
// docs/VERIFICATION.md). --single-run runs it once for cheap exploration: that run is printed,
// never recorded, so it can never mark an item as passed review.
// --claim-scope answer-path (owner approved 2026-12-08; default strict) asks for
// a quote only on the answer path: facts in the hint and explanation are checked for truth, unquoted.
// A run with --review is capped (lead ruling 2026-12-09, as #710 did for fact rows): it needs
// --budget <usd>, --max-output-tokens <n>, --prices <file> and --ledger <file>. Every call in the
// run carries the output limit and is held at its worst case before it is sent; an item starts
// only if the worst case of all its review calls fits in what is left of the budget, counting what
// the ledger already records; every charge is written to the ledger as it happens.
// This calls real models and costs money: it never runs in CI.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { loadContent, loadStandardResults, statementHash } from '../content/validate.mjs';
import prettier from 'prettier';
import {
  CLAIM_SCOPES,
  REVIEW_SCHEMA,
  reviewPrompt,
  runAdversarialReview,
  runReviewTwice,
} from './adversarial-review.mjs';
import { runBlindAnswer } from './blind-answer.mjs';
import { runBlindMarking } from './blind-marking.mjs';
import { runFactCheck } from './fact-check.mjs';
import { createPythonChecker } from '../content/maths-engine.mjs';
import { replaceInFile } from './content-files.mjs';
import { factHash, meteredProviderFromEnv } from './fact-rows.mjs';
import { providerFromEnv } from './providers.mjs';
import { stamp, withCheck } from './record.mjs';
import { createSpendCap, toolOf, worstCaseRequestCost } from './spend-cap.mjs';
import { REPO_ROOT } from './sources.mjs';

/**
 * The item with verification.relies_on_hashes set for every relied-on result the reviewer saw
 * (one that exists and is verified, agreed with S4), and verification.relies_on_fact_hashes for
 * every relied-on fact row the reviewer saw (one that exists, is verified and is not held, lead
 * 2026-12-11). Hashing an unseen result or row would pin a review that never judged it.
 */
function withReliesOnHashes(item, standardResults, factRows = new Map()) {
  const ids = Array.isArray(item.relies_on) ? item.relies_on : [];
  const seen = (id) => standardResults.get(id)?.verification?.status === 'verified';
  const hashes = Object.fromEntries(
    ids.filter(seen).map((id) => [id, statementHash(standardResults.get(id))]),
  );
  // A fresh pass replaces any stored hashes outright: one for a result the item no longer relies
  // on, or that is no longer verified, must not linger (train #594 review).
  const rowIds = Array.isArray(item.relies_on_facts) ? item.relies_on_facts : [];
  const shownRow = (id) => {
    const row = factRows.get(id);
    return row?.verification?.status === 'verified' && row.held !== true;
  };
  const rowHashes = Object.fromEntries(
    rowIds.filter(shownRow).map((id) => [id, factHash(factRows.get(id).statement)]),
  );
  const verification = { ...item.verification };
  delete verification.relies_on_hashes;
  delete verification.relies_on_fact_hashes;
  if (Object.keys(hashes).length) verification.relies_on_hashes = hashes;
  if (Object.keys(rowHashes).length) verification.relies_on_fact_hashes = rowHashes;
  return { ...item, verification };
}

const CAP_FLAGS = ['budget', 'max-output-tokens', 'prices', 'ledger'];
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

// The ledger is written whole: to a temporary file beside it, then renamed over it, so a crash
// mid-write never leaves a half-written record (lead review of #731).
async function saveJsonAtomic(path, data) {
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, await prettier.format(JSON.stringify(data), { parser: 'json' }));
  await rename(temp, path);
}

/** The cap for a run with --review, read from its arguments: { budget, limit, prices, ledger }. */
async function capSettings(values, err) {
  const missing = CAP_FLAGS.filter((f) => values[f] === undefined);
  if (missing.length) {
    err(`A run with --review is capped: give ${missing.map((f) => `--${f}`).join(', ')}.`);
    return null;
  }
  const budget = Number(values.budget);
  if (!isMoney(budget)) {
    err('--budget must be a number of US dollars, zero or more.');
    return null;
  }
  const limit = Number(values['max-output-tokens']);
  if (!Number.isInteger(limit) || limit < 1) {
    err('--max-output-tokens must be a whole number, 1 or more.');
    return null;
  }
  let prices;
  let ledger;
  try {
    prices = await readJson(values.prices);
    ledger = await readJson(values.ledger, { spent_usd: 0, runs: [], charges: [] });
  } catch (e) {
    err(e.message);
    return null;
  }
  ledger.charges ??= [];
  if (!isMoney(ledger.spent_usd) || !Array.isArray(ledger.runs) || !Array.isArray(ledger.charges)) {
    err(`${values.ledger} does not hold a usable spend record; fix it before spending more.`);
    return null;
  }
  return { budget, limit, prices, ledger, ledgerPath: values.ledger };
}

export async function run(argv, deps = {}) {
  const {
    out = console.log,
    err = console.error,
    now,
    providerFor = (n, opts) =>
      opts ? meteredProviderFromEnv(n, process.env, globalThis.fetch, opts) : providerFromEnv(n),
    maths = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' }),
    saveLedgerFile = saveJsonAtomic,
  } = deps;
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        content: { type: 'string' },
        only: { type: 'string' },
        blind: { type: 'string' },
        review: { type: 'string' },
        write: { type: 'boolean' },
        'single-run': { type: 'boolean' },
        'claim-scope': { type: 'string' },
        'fact-check': { type: 'string' },
        'fact-judge': { type: 'string' },
        budget: { type: 'string' },
        'max-output-tokens': { type: 'string' },
        prices: { type: 'string' },
        ledger: { type: 'string' },
      },
    }));
  } catch (e) {
    err(e.message);
    return 2;
  }
  if (!values.blind && !values.review && !values['fact-check']) {
    err(
      'Give --blind <provider>, --review <provider> and/or --fact-check <provider> (anthropic, openai or gemini).',
    );
    return 2;
  }
  const single = Boolean(values['single-run']);
  // Lead, 2026-12-08 (owner approved 2026-12-08): which parts need a quote. Default strict.
  const claimScope = values['claim-scope'] ?? 'strict';
  if (!CLAIM_SCOPES.includes(claimScope) || (values['claim-scope'] && !values.review)) {
    err(`--claim-scope takes ${CLAIM_SCOPES.join(' or ')} and needs --review <provider>.`);
    return 2;
  }
  if (single && !values.review) {
    err('--single-run needs --review <provider>.');
    return 2;
  }
  const settings = values.review ? await capSettings(values, err) : null;
  if (values.review && !settings) return 2;
  const cap =
    settings &&
    createSpendCap({
      prices: settings.prices,
      budget: settings.budget,
      spentBefore: settings.ledger.spent_usd,
      now: now ?? (() => new Date()),
      onCharge: async () => saveLedger(),
    });
  // In a capped run every provider carries the output limit and every call goes through the cap.
  const made = new Map();
  const providerOf = (name) => {
    if (!cap) return providerFor(name);
    if (!made.has(name)) {
      const p = providerFor(name, { maxOutputTokens: settings.limit });
      if (p?.maxOutputTokens !== settings.limit) {
        throw new Error(`${name} does not carry the output limit of ${settings.limit} tokens`);
      }
      made.set(name, cap.meter(p));
    }
    return made.get(name);
  };
  let reviewer = null;
  try {
    if (values.review) reviewer = providerOf(values.review);
    if (cap) {
      if (values.blind) providerOf(values.blind);
      if (values['fact-check']) {
        providerOf(values['fact-check']);
        providerOf(values['fact-judge'] ?? 'gemini');
      }
    }
  } catch (e) {
    err(e.message);
    return 2;
  }
  const entry = settings && {
    at: stamp((now ?? (() => new Date()))()),
    tool: toolOf(reviewer),
    claim_scope: claimScope,
    budget_usd: settings.budget,
    max_output_tokens: settings.limit,
    items: 0,
    cost_usd: 0,
  };
  // Every write is awaited before anything else happens, and the review's calls run one after
  // another, so writes never overlap. The budget check reads the charges in memory, never the
  // file, so a failed or late write cannot lower the spend it counts; a failed write stops the run.
  async function saveLedger() {
    if (!settings) return;
    entry.cost_usd = cap.spent();
    try {
      await saveLedgerFile(settings.ledgerPath, {
        ...settings.ledger,
        spent_usd: cap.total(),
        runs: [...settings.ledger.runs, entry],
        charges: [...settings.ledger.charges, ...cap.charges],
      });
    } catch (e) {
      const failed = new Error(`the ledger could not be written (${e.message})`);
      failed.stop = true;
      throw failed;
    }
  }
  const steps = [
    ...(values.blind
      ? [{ name: 'blind-answer', run: runBlindAnswer, provider: providerOf(values.blind) }]
      : []),
    ...(values.review
      ? [
          {
            name: 'adversarial-review',
            run: (item, provider, opts) =>
              (single ? runAdversarialReview : runReviewTwice)(item, provider, {
                ...opts,
                claimScope,
              }),
            explore: single,
            provider: reviewer,
          },
        ]
      : []),
    ...(values['fact-check']
      ? [
          {
            name: 'fact-check',
            onlyFacts: true,
            run: (item, stater, opts) =>
              runFactCheck(item, {
                stater,
                judge: providerOf(values['fact-judge'] ?? 'gemini'),
                maths,
                ...opts,
              }),
            provider: providerOf(values['fact-check']),
          },
        ]
      : []),
  ];
  const root = resolve(values.content ?? `${REPO_ROOT}/content`);
  const content = await loadContent(root);
  // Shared standard results (S4, #570): the reviewer sees the verified ones an item relies on.
  const standardResults = await loadStandardResults(root);
  // Fact rows (lead 2026-12-11): the reviewer sees the verified, unheld rows an item relies on.
  const factRows = new Map(
    (content.factTables ?? []).flatMap(({ data }) => (data?.rows ?? []).map((r) => [r.id, r])),
  );
  const schemes = new Map(content.markSchemes.map(({ data }) => [data.id, data]));
  // Extended answers have no single answer: they get blind marking of their exemplars instead.
  const blindMarking = (item, provider, opts) => {
    const scheme = schemes.get(item.mark_scheme_ref);
    if (!scheme) throw new Error(`mark scheme ${item.mark_scheme_ref} does not exist`);
    return runBlindMarking(item, scheme, provider, opts);
  };
  const entries = content.items.filter(
    ({ data }) => data.verification.status === 'draft' && (!values.only || data.id === values.only),
  );
  if (entries.length === 0) {
    err('No draft items to check.');
    return 1;
  }

  // The most one item's review calls can cost: each call's whole output limit and its input.
  const worstItem = (data) =>
    (single ? 1 : 2) *
    worstCaseRequestCost(
      { ...reviewPrompt(data, { standardResults, factRows, claimScope }), schema: REVIEW_SCHEMA },
      toolOf(reviewer),
      settings.limit,
      settings.prices,
    );

  let ok = true;
  let stopped = null;
  for (const [index, { file, data }] of entries.entries()) {
    if (cap) {
      if (!cap.fits(worstItem(data))) {
        const left = entries.slice(index).map((e) => e.data.id);
        stopped = `Stopped: the budget would be passed by the next item. Not started: ${left.join(', ')}.`;
        break;
      }
      cap.startItem(data.id);
    }
    let updated = data;
    for (const step of steps) {
      if (step.onlyFacts && !data.facts?.length) continue;
      try {
        const essay = step.name === 'blind-answer' && data.type === 'extended_answer';
        const run = essay ? blindMarking : step.run;
        // Each stage sees the checks recorded earlier in this run (the fact-check must know which
        // provider gave the blind answer just saved).
        const r = await run(updated, step.provider, { now, standardResults, factRows });
        if (step.explore) {
          // One run is never a review pass: print it for exploration and record nothing.
          out(
            `single run, not recorded (${r.result})  ${data.id}  ${r.check.name}  ${r.check.notes}`,
          );
          ok = false;
          continue;
        }
        out(
          `${r.result === 'pass' ? 'pass' : 'FAIL'}  ${data.id}  ${r.check.name}  ${r.check.notes}`,
        );
        ok &&= r.result === 'pass';
        updated = withCheck(updated, r.check);
        // A two-run review pass pins each standard result the item relies on by the hash of its
        // statement, so the item must be reviewed again if a result's wording changes.
        if (step.name === 'adversarial-review' && r.result === 'pass') {
          updated = withReliesOnHashes(updated, standardResults, factRows);
        }
      } catch (e) {
        out(`ERROR ${data.id}  ${step.name}  ${e.message}`);
        ok = false;
        // Money that cannot be counted, or a call the cap refused, ends the run.
        if (cap && (e.stop || cap.unresolved() > 0)) {
          stopped = `Stopped on an error: ${e.message}`;
          break;
        }
      }
    }
    if (values.write && updated !== data) await replaceInFile(root, file, updated);
    if (stopped) break;
    if (entry) {
      entry.items += 1;
      try {
        await saveLedger();
      } catch (e) {
        stopped = `Stopped on an error: ${e.message}`;
        ok = false;
        break;
      }
    }
  }
  if (cap) {
    out(
      `Spent this run: ${usd(cap.spent(), 4)}. Spent in total: ${usd(cap.total(), 4)} of ${usd(settings.budget)}.`,
    );
    const open = cap.unresolved();
    if (open) {
      out(
        `${open} charge${open === 1 ? ' is' : 's are'} unresolved and counted at the most it could have cost. Check the provider's own usage page before running again.`,
      );
    }
    if (stopped) out(stopped);
  }
  return ok && !stopped ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
