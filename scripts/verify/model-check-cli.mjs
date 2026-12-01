#!/usr/bin/env node
// pnpm content:model-check --blind <provider> --review <provider> [--single-run] [--only <id>] [--write]
// pnpm content:model-check --result-review <provider> [--only <result id>] [--write]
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
// --result-review <provider> [--only <result id>] runs step 2 of quote-route verification for the
// shared standard results (content/standard-results/, lead ruling 2026-12-01): two runs ask "does
// the quoted text state this result, with nothing added?" and record a quote-review check. It
// runs on its own, never with the item checks, and never sets a result's status.
// This calls real models and costs money: it never runs in CI.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { loadContent } from '../content/validate.mjs';
import { runAdversarialReview, runReviewTwice } from './adversarial-review.mjs';
import { runBlindAnswer } from './blind-answer.mjs';
import { runBlindMarking } from './blind-marking.mjs';
import { runFactCheck } from './fact-check.mjs';
import { runResultQuoteReview } from './result-quote-review.mjs';
import { createPythonChecker } from '../content/maths-engine.mjs';
import { replaceInFile } from './content-files.mjs';
import { providerFromEnv } from './providers.mjs';
import { withCheck } from './record.mjs';
import { REPO_ROOT } from './sources.mjs';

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
        'fact-check': { type: 'string' },
        'fact-judge': { type: 'string' },
        'result-review': { type: 'string' },
      },
    }));
  } catch (e) {
    err(e.message);
    return 2;
  }
  if (values['result-review']) {
    if (values.blind || values.review || values['fact-check'] || values['single-run']) {
      err('--result-review runs on its own, without the item checks.');
      return 2;
    }
    return reviewResults(values, { out, providerFor, now });
  }
  if (!values.blind && !values.review && !values['fact-check']) {
    err(
      'Give --blind <provider>, --review <provider> and/or --fact-check <provider> (anthropic, openai or gemini).',
    );
    return 2;
  }
  const single = Boolean(values['single-run']);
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
            run: single ? runAdversarialReview : runReviewTwice,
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
        const r = await run(updated, step.provider, { now });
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
      } catch (e) {
        out(`ERROR ${data.id}  ${step.name}  ${e.message}`);
        ok = false;
      }
    }
    if (values.write && updated !== data) await replaceInFile(root, file, updated);
  }
  return ok ? 0 : 1;
}

/** Step 2 of quote-route verification for every draft quote-route standard result. */
async function reviewResults(values, { out, providerFor, now }) {
  const root = resolve(values.content ?? `${REPO_ROOT}/content`);
  const content = await loadContent(root);
  const provider = providerFor(values['result-review']);
  const entries = (content.standardResults ?? []).flatMap(({ file, data }) =>
    data.results
      .filter(
        (r) =>
          r.route === 'quote' &&
          r.verification.status === 'draft' &&
          (!values.only || r.id === values.only),
      )
      .map((r) => ({ file, data: r })),
  );
  if (entries.length === 0) {
    out('No draft quote-route results to check.');
    return 1;
  }
  let ok = true;
  for (const { file, data } of entries) {
    try {
      const r = await runResultQuoteReview(data, provider, { now });
      out(
        `${r.result === 'pass' ? 'pass' : 'FAIL'}  ${data.id}  ${r.check.name}  ${r.check.notes}`,
      );
      ok &&= r.result === 'pass';
      if (values.write) await replaceInFile(root, file, withCheck(data, r.check));
    } catch (e) {
      out(`ERROR ${data.id}  quote-review  ${e.message}`);
      ok = false;
    }
  }
  return ok ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
