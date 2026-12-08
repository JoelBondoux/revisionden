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
// --claim-scope answer-path (a proposal to the owner, not yet approved; default strict) asks for
// a quote only on the answer path: facts in the hint and explanation are checked for truth, unquoted.
// This calls real models and costs money: it never runs in CI.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { loadContent, loadStandardResults, statementHash } from '../content/validate.mjs';
import { CLAIM_SCOPES, runAdversarialReview, runReviewTwice } from './adversarial-review.mjs';
import { runBlindAnswer } from './blind-answer.mjs';
import { runBlindMarking } from './blind-marking.mjs';
import { runFactCheck } from './fact-check.mjs';
import { createPythonChecker } from '../content/maths-engine.mjs';
import { replaceInFile } from './content-files.mjs';
import { providerFromEnv } from './providers.mjs';
import { withCheck } from './record.mjs';
import { REPO_ROOT } from './sources.mjs';

/**
 * The item with verification.relies_on_hashes set for every relied-on result the reviewer saw:
 * one that exists and is verified (agreed with S4). Hashing an unseen result would pin a review
 * that never judged it.
 */
function withReliesOnHashes(item, standardResults) {
  const ids = Array.isArray(item.relies_on) ? item.relies_on : [];
  const seen = (id) => standardResults.get(id)?.verification?.status === 'verified';
  const hashes = Object.fromEntries(
    ids.filter(seen).map((id) => [id, statementHash(standardResults.get(id))]),
  );
  // A fresh pass replaces any stored hashes outright: one for a result the item no longer relies
  // on, or that is no longer verified, must not linger (train #594 review).
  const verification = { ...item.verification };
  delete verification.relies_on_hashes;
  if (Object.keys(hashes).length === 0) return { ...item, verification };
  return { ...item, verification: { ...verification, relies_on_hashes: hashes } };
}

export async function run(argv, deps = {}) {
  const {
    out = console.log,
    err = console.error,
    now,
    providerFor = (n) => providerFromEnv(n),
    maths = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' }),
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
  // Lead, 2026-12-08 (a proposal, not yet approved): which parts need a quote. Default strict.
  const claimScope = values['claim-scope'] ?? 'strict';
  if (!CLAIM_SCOPES.includes(claimScope) || (values['claim-scope'] && !values.review)) {
    err(`--claim-scope takes ${CLAIM_SCOPES.join(' or ')} and needs --review <provider>.`);
    return 2;
  }
  if (single && !values.review) {
    err('--single-run needs --review <provider>.');
    return 2;
  }
  const steps = [
    ...(values.blind
      ? [{ name: 'blind-answer', run: runBlindAnswer, provider: providerFor(values.blind) }]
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
            provider: providerFor(values.review),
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
                judge: providerFor(values['fact-judge'] ?? 'gemini'),
                maths,
                ...opts,
              }),
            provider: providerFor(values['fact-check']),
          },
        ]
      : []),
  ];
  const root = resolve(values.content ?? `${REPO_ROOT}/content`);
  const content = await loadContent(root);
  // Shared standard results (S4, #570): the reviewer sees the verified ones an item relies on.
  const standardResults = await loadStandardResults(root);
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

  let ok = true;
  for (const { file, data } of entries) {
    let updated = data;
    for (const step of steps) {
      if (step.onlyFacts && !data.facts?.length) continue;
      try {
        const essay = step.name === 'blind-answer' && data.type === 'extended_answer';
        const run = essay ? blindMarking : step.run;
        // Each stage sees the checks recorded earlier in this run (the fact-check must know which
        // provider gave the blind answer just saved).
        const r = await run(updated, step.provider, { now, standardResults });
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
          updated = withReliesOnHashes(updated, standardResults);
        }
      } catch (e) {
        out(`ERROR ${data.id}  ${step.name}  ${e.message}`);
        ok = false;
      }
    }
    if (values.write && updated !== data) await replaceInFile(root, file, updated);
  }
  return ok ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
