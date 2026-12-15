#!/usr/bin/env node
// pnpm content:fact-quote-check --table content/fact-tables/<subject>.json
//   [--only <row id>] [--write] [--refresh]
// Confirms every quote on every row of a fact table, word for word, in the cited source.
// --write records the result on each draft row checked. Sources are cached outside the
// repository, as for the item quote check. Costs nothing: no model is called.
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { saveJson } from './fact-rows-cli.mjs';
import {
  applyFactQuoteCheck,
  createFactSourceStore,
  quoteCheckFactTable,
} from './fact-quote-check.mjs';

export async function run(argv, deps = {}) {
  const { out = console.log, err = console.error, now } = deps;
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        table: { type: 'string' },
        only: { type: 'string' },
        write: { type: 'boolean' },
        refresh: { type: 'boolean' },
      },
    }));
  } catch (e) {
    err(e.message);
    return 2;
  }
  if (!values.table) {
    err('Give --table <file>, for example content/fact-tables/gcse-biology.json.');
    return 2;
  }
  const table = JSON.parse(await readFile(values.table, 'utf8'));
  const base = deps.store ?? createFactSourceStore();
  const store = values.refresh ? { get: (url) => base.get(url, { refresh: true }) } : base;
  const results = await quoteCheckFactTable(table, { store, now, only: values.only });
  if (results.length === 0) {
    err(`Nothing found for ${values.only}.`);
    return 1;
  }
  for (const r of results) {
    out(`${r.result === 'pass' ? 'pass' : 'FAIL'}  ${r.id}  ${r.check.notes}`);
  }
  const passed = results.filter((r) => r.result === 'pass').length;
  if (values.write) await saveJson(values.table, applyFactQuoteCheck(table, results));
  out(`Quote check: ${passed} of ${results.length} rows passed.`);
  return passed === results.length ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
