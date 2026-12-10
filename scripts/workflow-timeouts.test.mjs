import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// Every job gets a time limit (G19). Without one GitHub waits 6 hours, so a hung test run
// (as on #766, where `pnpm test:coverage` sat for an hour) blocks the merge queue.
const dir = new URL('../.github/workflows/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.yml'));

function jobsOf(text) {
  const body = text.slice(text.search(/^jobs:$/m));
  const starts = [...body.matchAll(/^ {2}([a-z0-9-]+):$/gm)];
  return starts.map((m, i) => ({
    id: m[1],
    block: body.slice(m.index, i + 1 < starts.length ? starts[i + 1].index : undefined),
  }));
}

function limit(block) {
  const m = block.match(/^ {4}timeout-minutes: (\d+)(?: +#.*)?$/m);
  return m ? Number(m[1]) : undefined;
}

test('every workflow job that runs steps has a time limit of at most an hour (G19)', () => {
  const missing = [];
  for (const file of files) {
    for (const { id, block } of jobsOf(readFileSync(new URL(file, dir), 'utf8'))) {
      // A job that calls a reusable workflow cannot set one; the called jobs carry their own.
      if (/^ {4}uses: /m.test(block)) continue;
      const minutes = limit(block);
      if (minutes === undefined || minutes < 1 || minutes > 60) missing.push(`${file}: ${id}`);
    }
  }
  assert.deepEqual(missing, [], 'jobs with no time limit (or one over 60 minutes)');
});

test('the TypeScript test job stops at about twice its usual 13-17 minutes (G19)', () => {
  const ci = jobsOf(readFileSync(new URL('ci.yml', dir), 'utf8'));
  const minutes = limit(ci.find((j) => j.id === 'typescript').block);
  assert.ok(minutes >= 25 && minutes <= 35, `typescript timeout-minutes is ${minutes}`);
});

test('a request to the deployed maths engine gets HTTP 504 after 30 seconds (G21)', () => {
  // uvicorn has no request time limit, so without this a runaway check keeps its caller waiting
  // until the platform default of 300 s (the check itself is not stopped). The heaviest working
  // check measured locally (50 lines) took under a second; content checks run the engine
  // locally, not through it.
  const maths = readFileSync(new URL('deploy-maths.yml', dir), 'utf8');
  const deploy = maths.slice(maths.indexOf('gcloud run deploy'));
  assert.match(deploy, /--timeout 30s\b/);
});
