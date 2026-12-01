import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from './model-check-cli.mjs';
import { draftItem } from './test-content.mjs';

const fake = (provider, output) => ({
  provider,
  model: `${provider}-fixture-model`,
  calls: 0,
  async complete() {
    this.calls += 1;
    return { output, modelVersion: `${provider}-fixture-model-001` };
  },
});

async function contentDir(items) {
  const root = await mkdtemp(join(tmpdir(), 'rd-mc-'));
  await mkdir(join(root, 'items'), { recursive: true });
  await writeFile(join(root, 'items/f.json'), JSON.stringify(items));
  return root;
}
const io = () => {
  const lines = [];
  return { lines, out: (s) => lines.push(s), err: (s) => lines.push(s) };
};
const item = draftItem('fixture-a');

test('runs the blind answer and the adversarial review for every draft item', async () => {
  const root = await contentDir([item]);
  const providers = {
    openai: fake('openai', { answer: 'fixture answer', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { problems: [], confidence: 'high' }),
  };
  const out = io();
  const code = await run(['--content', root, '--blind', 'openai', '--review', 'gemini'], {
    ...out,
    providerFor: (name) => providers[name],
  });
  assert.equal(code, 0);
  assert.match(out.lines.join('\n'), /pass {2}fixture-a {2}blind-answer/);
  assert.match(out.lines.join('\n'), /pass {2}fixture-a {2}adversarial-review/);
});

test('exits 1 when any check fails, and --write records both checks', async () => {
  const root = await contentDir([item]);
  const providers = {
    openai: fake('openai', { answer: 'something else', confidence: 'high', reasoning: '' }),
    anthropic: fake('anthropic', { problems: [], confidence: 'high' }),
  };
  const code = await run(
    ['--content', root, '--blind', 'openai', '--review', 'anthropic', '--write'],
    { ...io(), providerFor: (name) => providers[name] },
  );
  assert.equal(code, 1);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(
    saved.verification.checks.map((c) => [c.name, c.result]),
    [
      ['blind-answer', 'fail'],
      ['adversarial-review', 'pass'],
    ],
  );
});

test('skips verified items, which are immutable', async () => {
  const verified = { ...item, verification: { ...item.verification, status: 'verified' } };
  const root = await contentDir([verified]);
  const openai = fake('openai', { answer: 'x', confidence: 'high', reasoning: '' });
  const out = io();
  const code = await run(['--content', root, '--blind', 'openai'], {
    ...out,
    providerFor: () => openai,
  });
  assert.equal(code, 1);
  assert.equal(openai.calls, 0);
  assert.match(out.lines.join('\n'), /No draft items to check/);
});

test('needs at least one of --blind, --review or --fact-check', async () => {
  const out = io();
  assert.equal(await run([], { ...out, providerFor: () => null }), 2);
  assert.match(
    out.lines.join('\n'),
    /--blind <provider>, --review <provider> and\/or --fact-check <provider>/,
  );
});

test('reports a provider error for an item and carries on', async () => {
  const root = await contentDir([item, draftItem('fixture-b')]);
  let n = 0;
  const flaky = {
    provider: 'openai',
    model: 'm',
    async complete() {
      n += 1;
      if (n === 1) throw new Error('openai returned HTTP 500');
      return {
        output: { answer: 'fixture answer', confidence: 'high', reasoning: '' },
        modelVersion: 'v',
      };
    },
  };
  const out = io();
  const code = await run(['--content', root, '--blind', 'openai'], {
    ...out,
    providerFor: () => flaky,
  });
  assert.equal(code, 1);
  assert.match(out.lines.join('\n'), /ERROR fixture-a {2}blind-answer {2}openai returned HTTP 500/);
  assert.match(out.lines.join('\n'), /pass {2}fixture-b {2}blind-answer/);
});

test('extended answers get blind marking of their exemplars instead of a blind answer', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rd-mc-essay-'));
  await mkdir(join(root, 'items'), { recursive: true });
  await mkdir(join(root, 'mark-schemes'), { recursive: true });
  const scheme = {
    id: 'fixture-ms-levels',
    type: 'levels',
    levels: [
      { level: 1, marks: [1, 2], descriptor: 'Fixture low' },
      { level: 2, marks: [3, 4], descriptor: 'Fixture middle' },
      { level: 3, marks: [5, 6], descriptor: 'Fixture top' },
    ],
  };
  const exemplars = [
    { band: 'top', level: 3, answer: 'Fixture top answer.' },
    { band: 'middle', level: 2, answer: 'Fixture middle answer.' },
    { band: 'low', level: 1, answer: 'Fixture low answer.' },
  ];
  const essay = draftItem('fixture-essay', undefined, {
    type: 'extended_answer',
    prompt: 'Fixture essay?',
    marks: 6,
    mark_scheme_ref: 'fixture-ms-levels',
    exemplars,
    answer: undefined,
  });
  await writeFile(join(root, 'items/f.json'), JSON.stringify([essay]));
  await writeFile(join(root, 'mark-schemes/ms.json'), JSON.stringify(scheme));
  const marks = { 1: 2, 2: 3, 3: 6 };
  const openai = {
    provider: 'openai',
    model: 'fixture-model',
    async complete({ prompt }) {
      const level = exemplars.find((e) => prompt.includes(e.answer)).level;
      return {
        output: {
          marks: marks[level],
          level,
          confidence: 'high',
          awards: [{ criterion: `L${level}`, marks: marks[level], evidence: 'Fixture.' }],
          feedback: '',
        },
        modelVersion: 'fixture-001',
      };
    },
  };
  const out = io();
  const code = await run(['--content', root, '--blind', 'openai', '--write'], {
    ...out,
    providerFor: () => openai,
  });
  assert.equal(code, 0, out.lines.join('\n'));
  assert.match(out.lines.join('\n'), /pass {2}fixture-essay {2}blind-marking/);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(
    saved.verification.checks.map((c) => c.name),
    ['blind-marking'],
  );
});

test('--fact-check runs the fact-check stage only for items that list facts, and records it', async () => {
  const withFact = draftItem('fixture-fact', undefined, {
    facts: [
      {
        statement: 'Fixture fact.',
        ask: 'Fixture question?',
        engine: { kind: 'identity', equation: 'a + b = b + a' },
      },
    ],
  });
  const root = await contentDir([item, withFact]);
  const providers = {
    openai: fake('openai', { statement: 'Fixture fact.', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { same: true, confidence: 'high', reason: '' }),
  };
  const out = io();
  const code = await run(['--content', root, '--fact-check', 'openai', '--write'], {
    ...out,
    providerFor: (name) => providers[name],
    maths: async (checks) => checks.map((c) => ({ id: c.id, ok: true })),
  });
  assert.equal(code, 0);
  assert.match(out.lines.join('\n'), /pass {2}fixture-fact {2}fact-check/);
  assert.doesNotMatch(out.lines.join('\n'), /fixture-a {2}fact-check/);
  const saved = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(saved[0].verification.checks, []);
  assert.deepEqual(
    saved[1].verification.checks.map((c) => [c.name, c.result]),
    [['fact-check', 'pass']],
  );
  assert.equal(providers.openai.calls, 1);
});

test('the fact-check sees the blind answer recorded earlier in the same run', async () => {
  const withFact = draftItem('fixture-fact', undefined, {
    answer: { accepted: ['fixture answer'] },
    facts: [{ statement: 'Fixture fact.', ask: 'Fixture question?' }],
  });
  const root = await contentDir([withFact]);
  const providers = {
    openai: fake('openai', { answer: 'fixture answer', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { same: true, confidence: 'high', reason: '' }),
  };
  const out = io();
  await run(['--content', root, '--blind', 'openai', '--fact-check', 'openai'], {
    ...out,
    providerFor: (name) => providers[name],
    maths: async (checks) => checks.map((c) => ({ id: c.id, ok: true })),
  });
  assert.match(
    out.lines.join('\n'),
    /ERROR fixture-fact {2}fact-check {2}.*different provider from the blind answer/,
  );
});

// Lead ruling 2026-12-01 (variance study): --review runs the review twice and records it only as
// a two-run result. --single-run is for cheap exploration: it prints one run and never records it,
// so it can never mark an item as passed review.
test('--review runs the review twice for each item and records the two-run result', async () => {
  const root = await contentDir([item]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', '--write'], {
    ...out,
    providerFor: () => reviewer,
  });
  assert.equal(code, 0);
  assert.equal(reviewer.calls, 2);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  const review = saved.verification.checks.find((c) => c.name === 'adversarial-review');
  assert.equal(review.result, 'pass');
  assert.match(review.notes, /^2 of 2 runs passed\./);
});

test('--single-run runs the review once, prints it as exploratory and never records it', async () => {
  const root = await contentDir([item]);
  const before = await readFile(join(root, 'items/f.json'), 'utf8');
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', '--single-run', '--write'], {
    ...out,
    providerFor: () => reviewer,
  });
  assert.equal(reviewer.calls, 1);
  assert.equal(await readFile(join(root, 'items/f.json'), 'utf8'), before);
  assert.match(out.lines.join('\n'), /single run, not recorded/);
  assert.doesNotMatch(out.lines.join('\n'), /^pass {2}fixture-a {2}adversarial-review/m);
  assert.equal(code, 1, 'a single run is never a pass');
});

test('--single-run still records the blind answer it was asked for', async () => {
  const root = await contentDir([item]);
  const providers = {
    openai: fake('openai', { answer: 'fixture answer', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { problems: [], confidence: 'high' }),
  };
  await run(
    ['--content', root, '--blind', 'openai', '--review', 'gemini', '--single-run', '--write'],
    { ...io(), providerFor: (name) => providers[name] },
  );
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(
    saved.verification.checks.map((c) => c.name),
    ['blind-answer'],
  );
});

test('--single-run needs --review', async () => {
  const out = io();
  const code = await run(['--blind', 'openai', '--single-run'], {
    ...out,
    providerFor: () => null,
  });
  assert.equal(code, 2);
  assert.match(out.lines.join('\n'), /--single-run/);
});

// Step 2 of quote-route verification for shared standard results (lead ruling 2026-12-01).
const quoteResult = (id, over = {}) => ({
  id,
  statement: 'Fixture rule.',
  ask: 'What is the fixture rule?',
  route: 'quote',
  citations: [
    {
      source_type: 'dfe_subject_content',
      publisher: 'Department for Education',
      title: 'Fixture subject content',
      document_ref: 'DFE-FIXTURE',
      url: 'https://www.gov.uk/government/publications/fixture',
      location: 'page 7',
      quote: 'fixture rule',
      supports: ['statement'],
    },
  ],
  verification: {
    status: 'draft',
    version: 1,
    checks: [
      {
        name: 'quote-check',
        result: 'pass',
        tool: 'qc',
        tool_version: '1',
        at: '2026-12-01T11:00:00Z',
      },
    ],
  },
  ...over,
});
async function resultsDir(results) {
  const root = await contentDir([]);
  await mkdir(join(root, 'standard-results'), { recursive: true });
  await writeFile(
    join(root, 'standard-results/gcse-maths.json'),
    JSON.stringify({ subject: 'gcse-maths', results }),
  );
  return root;
}
const states = {
  states_all: true,
  adds_nothing: true,
  confidence: 'high',
  reason: 'It states it.',
};

test('--result-review runs the two-run quote review on draft quote-route results and --write records it', async () => {
  const root = await resultsDir([
    quoteResult('gcse-maths-result-a'),
    quoteResult('gcse-maths-result-b', { route: 'engine' }),
  ]);
  const openai = fake('openai', states);
  const out = io();
  const code = await run(['--content', root, '--result-review', 'openai', '--write'], {
    ...out,
    providerFor: () => openai,
  });
  assert.equal(code, 0);
  assert.equal(openai.calls, 2);
  assert.match(
    out.lines.join('\n'),
    /pass {2}gcse-maths-result-a {2}quote-review {2}2 of 2 runs passed\./,
  );
  assert.doesNotMatch(out.lines.join('\n'), /result-b/);
  const saved = JSON.parse(await readFile(join(root, 'standard-results/gcse-maths.json'), 'utf8'));
  assert.equal(saved.subject, 'gcse-maths');
  const [a, b] = saved.results;
  assert.deepEqual(
    a.verification.checks.map((c) => [c.name, c.result]),
    [
      ['quote-check', 'pass'],
      ['quote-review', 'pass'],
    ],
  );
  assert.equal(a.verification.status, 'draft');
  assert.equal(a.subject, undefined);
  assert.equal(b.verification.checks.length, 1);
});

test('--result-review with --only checks one result, and skips verified results', async () => {
  const root = await resultsDir([
    quoteResult('gcse-maths-result-a'),
    quoteResult('gcse-maths-result-b'),
    quoteResult('gcse-maths-result-c', {
      verification: { status: 'verified', version: 1, checks: [] },
    }),
  ]);
  const openai = fake('openai', states);
  const out = io();
  await run(['--content', root, '--result-review', 'openai', '--only', 'gcse-maths-result-b'], {
    ...out,
    providerFor: () => openai,
  });
  assert.equal(openai.calls, 2);
  assert.match(out.lines.join('\n'), /gcse-maths-result-b/);
  const none = io();
  const code = await run(
    ['--content', root, '--result-review', 'openai', '--only', 'gcse-maths-result-c'],
    { ...none, providerFor: () => openai },
  );
  assert.equal(code, 1);
  assert.match(none.lines.join('\n'), /No draft quote-route results to check\./);
});

test('--result-review reports a result that cannot be reviewed yet and exits 1', async () => {
  const root = await resultsDir([
    quoteResult('gcse-maths-result-a', {
      verification: { status: 'draft', version: 1, checks: [] },
    }),
  ]);
  const out = io();
  const code = await run(['--content', root, '--result-review', 'openai'], {
    ...out,
    providerFor: () => fake('openai', states),
  });
  assert.equal(code, 1);
  assert.match(
    out.lines.join('\n'),
    /ERROR gcse-maths-result-a {2}quote-review .*passing quote-check first/,
  );
});

test('--result-review cannot be combined with item checks', async () => {
  const out = io();
  const code = await run(['--result-review', 'openai', '--review', 'gemini'], out);
  assert.equal(code, 2);
  assert.match(out.lines.join('\n'), /--result-review runs on its own/);
});
