#!/usr/bin/env node
// pnpm content:results --check <provider> | --engine  [--only <id>] [--write]  |  --list [--out <file>]
// Shared standard results (lead ruling 2026-12-01). --check runs the two-run model check that each
// draft quote-route result's DfE quote states it with nothing added (a different provider from the
// writer). --engine proves draft engine-route results with the maths engine. --list prints the one-page list the owner signs off as one batch.
// --check calls real models and costs money: it never runs in CI.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createPythonChecker } from '../content/maths-engine.mjs';
import { loadContent } from '../content/validate.mjs';
import { replaceInFile } from './content-files.mjs';
import { providerFromEnv } from './providers.mjs';
import { withCheck } from './record.mjs';
import { REPO_ROOT } from './sources.mjs';
import { runEngineProof, runQuoteStatesResult, signOffList } from './standard-results.mjs';

export async function run(argv, deps = {}) {
  const {
    out = console.log,
    err = console.error,
    now,
    providerFor = (n) => providerFromEnv(n),
    python = process.env.MATHS_PYTHON ?? 'python3',
    maths = createPythonChecker({ python }),
    engineVersion,
  } = deps;
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        content: { type: 'string' },
        only: { type: 'string' },
        check: { type: 'string' },
        write: { type: 'boolean' },
        list: { type: 'boolean' },
        engine: { type: 'boolean' },
        out: { type: 'string' },
      },
    }));
  } catch (e) {
    err(e.message);
    return 2;
  }
  if (!values.check && !values.list && !values.engine) {
    err('Give --check <provider>, --engine or --list.');
    return 2;
  }
  const root = resolve(values.content ?? `${REPO_ROOT}/content`);
  const content = await loadContent(root);
  if (values.list) {
    const md = signOffList(content);
    if (values.out) await writeFile(values.out, `${md}\n`);
    else out(md);
    return 0;
  }
  const route = values.engine ? 'engine' : 'quote';
  let step;
  if (values.engine) {
    const version = engineVersion ?? sympyVersion(python);
    step = (r) => runEngineProof(r, maths, { now, version });
  } else {
    const provider = providerFor(values.check);
    step = (r) => runQuoteStatesResult(r, provider, { now });
  }
  let ok = true;
  let any = false;
  for (const { file, data } of content.standardResults ?? []) {
    for (const r of data.results ?? []) {
      if (r.route !== route || r.verification.status !== 'draft') continue;
      if (values.only && r.id !== values.only) continue;
      any = true;
      try {
        const res = await step(r);
        out(
          `${res.result === 'pass' ? 'pass' : 'FAIL'}  ${r.id}  ${res.check.name}  ${res.check.notes}`,
        );
        ok &&= res.result === 'pass';
        if (values.write) await replaceInFile(root, file, withCheck(r, res.check));
      } catch (e) {
        out(`ERROR ${r.id}  ${e.message}`);
        ok = false;
      }
    }
  }
  if (!any) {
    err(`No draft ${route}-route results to check.`);
    return 1;
  }
  return ok ? 0 : 1;
}

function sympyVersion(python) {
  try {
    const v = execFileSync(python, ['-c', 'import sympy; print(sympy.__version__)'], {
      encoding: 'utf8',
    });
    return `sympy ${v.trim()}`;
  } catch {
    return 'unknown';
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
