import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// Every job gets a time limit (G19). Without one GitHub waits 6 hours, so a hung test run
// (as on #766, where `pnpm test:coverage` sat for an hour) blocks the merge queue.
const dir = new URL('../.github/workflows/', import.meta.url);
// Both spellings count (G22): a `.yaml` workflow skipped here would pass with no limit.
const isWorkflow = (name) => /\.ya?ml$/.test(name);
const files = readdirSync(dir).filter(isWorkflow);

// Job ids may hold capitals and underscores, and either line may end in a comment (G22).
function jobsOf(text) {
  const at = text.search(/^jobs:[ \t]*(#.*)?$/m);
  const body = at === -1 ? '' : text.slice(at);
  const starts = [...body.matchAll(/^ {2}([A-Za-z_][A-Za-z0-9_-]*):[ \t]*(#.*)?$/gm)];
  // Fail loudly: a file we cannot read would otherwise count as "no jobs, nothing missing".
  if (starts.length === 0) throw new Error('no jobs block found');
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
    let jobs;
    try {
      jobs = jobsOf(readFileSync(new URL(file, dir), 'utf8'));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
    for (const { id, block } of jobs) {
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

test('the maths engine test job stops at about twice its usual 12-15 minutes (G23)', () => {
  // #859 was cancelled at the old 20-minute limit once the suite passed 8,000 tests.
  const ci = jobsOf(readFileSync(new URL('ci.yml', dir), 'utf8'));
  const minutes = limit(ci.find((j) => j.id === 'python').block);
  assert.ok(minutes >= 25 && minutes <= 35, `python timeout-minutes is ${minutes}`);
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

test('the job reader sees any valid job id, with or without a trailing comment (G22)', () => {
  const text = [
    'on: push',
    'jobs: # all jobs',
    '  run_Tests: # underscore and capital',
    '    runs-on: ubuntu-latest',
    '    timeout-minutes: 5',
    '  _build-2:',
    '    runs-on: ubuntu-latest',
    '',
  ].join('\n');
  const jobs = jobsOf(text);
  assert.deepEqual(
    jobs.map((j) => j.id),
    ['run_Tests', '_build-2'],
  );
  assert.equal(limit(jobs[0].block), 5);
  assert.equal(limit(jobs[1].block), undefined);
});

test('the job reader fails loudly when a workflow has no jobs block (G22)', () => {
  assert.throws(() => jobsOf('on: push\nsteps:\n  - run: true\n'), /no jobs block/);
  assert.throws(() => jobsOf('on: push\njobs:\n'), /no jobs block/);
});

test('workflow files ending .yaml are checked as well as .yml (G22)', () => {
  assert.ok(isWorkflow('ci.yml'));
  assert.ok(isWorkflow('ci.yaml'));
  assert.ok(!isWorkflow('README.md'));
});
