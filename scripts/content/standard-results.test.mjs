// Shared standard results (S4, declaration pass, lead ruling 2026-12-01): a rule declared once in
// content/standard-results/<subject>.json and referenced by id from the items that rely on it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  immutabilityErrors,
  loadContent,
  loadStandardResults,
  statementHash,
  validateContent,
} from './validate.mjs';
import { citation, draft, quotedCitation, verified } from './test-helpers.mjs';

const subject = {
  id: 'gcse-maths',
  name: 'Maths',
  level: 'GCSE',
  boards: [{ board: 'edexcel', spec_code: '1MA1', tiers: ['higher'] }],
};

const tree = {
  id: 'gcse-maths-edexcel-higher',
  subject: 'gcse-maths',
  board: 'edexcel',
  tier: 'higher',
  specification: { code: '1MA1', title: 'GCSE Mathematics', url: 'https://example.org/spec' },
  verification: draft(),
  topics: [
    {
      id: 'gcse-maths-h-algebra',
      title: 'Algebra',
      children: [
        {
          id: 'gcse-maths-h-a17',
          title: 'Linear equations',
          spec_ref: ['A17'],
          citations: [citation({ supports: ['topic'] })],
        },
      ],
    },
  ],
};

const GRADIENT = 'The gradient of the line through (x1, y1) and (x2, y2) is (y2 - y1)/(x2 - x1).';

const result = (overrides = {}) => ({
  id: 'gcse-maths-result-gradient',
  statement: GRADIENT,
  ask: 'How do you work out the gradient of the line through two points?',
  route: 'engine',
  engine: { kind: 'identity', equation: 'a + b = b + a' },
  verification: draft(),
  ...overrides,
});

const results = (list) => ({ subject: 'gcse-maths', results: list });

const item = (overrides = {}) => ({
  id: 'gcse-maths-h-a17-0001',
  topic: 'gcse-maths-h-a17',
  type: 'short_answer',
  difficulty: 2,
  prompt: 'Find the gradient of the line through (1, 2) and (3, 8).',
  answer: { accepted: ['3'] },
  marks: 1,
  explanation: 'Gradient = (8 - 2)/(3 - 1) = 3.',
  source_ref: 'Pearson Edexcel 1MA1 A9',
  checked_by: ['author'],
  citations: [citation()],
  verification: draft(),
  ...overrides,
});

const at = (file, data) => ({ file, data });

function content({
  items = [item()],
  standardResults = [at('standard-results/gcse-maths.json', results([result()]))],
} = {}) {
  return {
    subjects: [at('subjects/gcse-maths.json', subject)],
    topicTrees: [at('topic-trees/t.json', tree)],
    items: items.map((d) => at('items/a.json', d)),
    markSchemes: [],
    diagrams: [],
    learnLinks: [],
    standardResults,
    loadErrors: [],
  };
}

const messages = async (c) => (await validateContent(c, {})).map((e) => e.message);

test('the hash of a result is the SHA-256 of its statement, in hex', () => {
  const want = createHash('sha256').update(GRADIENT, 'utf8').digest('hex');
  assert.equal(statementHash(result()), want);
});

test('a well-formed standard results file is valid', async () => {
  assert.deepEqual(await messages(content()), []);
});

test('loadContent and loadStandardResults read content/standard-results', async () => {
  const root = mkdtempSync(join(tmpdir(), 'sr-'));
  mkdirSync(join(root, 'standard-results'));
  writeFileSync(
    join(root, 'standard-results', 'gcse-maths.json'),
    JSON.stringify(results([result()])),
  );
  const loaded = await loadContent(root);
  assert.equal(loaded.standardResults.length, 1);
  const map = await loadStandardResults(root);
  assert.ok(map instanceof Map);
  assert.equal(map.get('gcse-maths-result-gradient').statement, GRADIENT);
  assert.equal(map.get('gcse-maths-result-gradient').route, 'engine');
});

test('a result route must be one of quote, engine, fact-check or definition', async () => {
  const bad = content({
    standardResults: [
      at('standard-results/gcse-maths.json', results([result({ route: 'vibes' })])),
    ],
  });
  assert.ok((await messages(bad)).some((m) => /route/.test(m) || /allowed values/.test(m)));
});

test('a result id must start with its subject and -result-', async () => {
  const bad = content({
    standardResults: [
      at(
        'standard-results/gcse-maths.json',
        results([result({ id: 'alevel-maths-result-gradient' })]),
      ),
    ],
  });
  assert.ok((await messages(bad)).some((m) => /must start with gcse-maths-result-/.test(m)));
});

test('a results file must name a subject that exists', async () => {
  const bad = content({
    standardResults: [
      at('standard-results/x.json', {
        subject: 'gcse-latin',
        results: [result({ id: 'gcse-latin-result-x' })],
      }),
    ],
  });
  assert.ok((await messages(bad)).some((m) => /unknown subject gcse-latin/.test(m)));
});

test('a result id may only be declared once', async () => {
  const bad = content({
    standardResults: [at('standard-results/gcse-maths.json', results([result(), result()]))],
  });
  assert.ok((await messages(bad)).some((m) => /declared more than once/.test(m)));
});

test('a definition needs individual approval (needs_human_approval)', async () => {
  const bad = content({
    standardResults: [
      at('standard-results/gcse-maths.json', results([result({ route: 'definition' })])),
    ],
  });
  assert.ok((await messages(bad)).some((m) => /definition needs needs_human_approval/.test(m)));
  const ok = content({
    standardResults: [
      at(
        'standard-results/gcse-maths.json',
        results([result({ route: 'definition', needs_human_approval: true })]),
      ),
    ],
  });
  assert.deepEqual(await messages(ok), []);
});

test('a quoted result needs a DfE or gov.uk quote, never a board formula sheet', async () => {
  const none = content({
    standardResults: [
      at('standard-results/gcse-maths.json', results([result({ route: 'quote' })])),
    ],
  });
  assert.ok(
    (await messages(none)).some((m) => /quote route needs a quoted DfE or gov.uk citation/.test(m)),
  );
  const board = content({
    standardResults: [
      at(
        'standard-results/gcse-maths.json',
        results([
          result({
            route: 'quote',
            citations: [
              quotedCitation({
                source_type: 'specification',
                publisher: 'Pearson Edexcel',
                quote: 'gradient',
              }),
            ],
          }),
        ]),
      ),
    ],
  });
  assert.ok(
    (await messages(board)).some((m) =>
      /quote route needs a quoted DfE or gov.uk citation/.test(m),
    ),
  );
  const ok = content({
    standardResults: [
      at(
        'standard-results/gcse-maths.json',
        results([
          result({ route: 'quote', citations: [quotedCitation({ quote: 'find the gradient' })] }),
        ]),
      ),
    ],
  });
  assert.deepEqual(await messages(ok), []);
});

test('an item may only rely on results that exist', async () => {
  const bad = content({ items: [item({ relies_on: ['gcse-maths-result-missing'] })] });
  assert.ok(
    (await messages(bad)).some((m) =>
      /relies on unknown standard result gcse-maths-result-missing/.test(m),
    ),
  );
});

test('an item cannot store a hash for a result it does not rely on', async () => {
  const v = {
    ...draft(),
    relies_on_hashes: { 'gcse-maths-result-gradient': statementHash(result()) },
  };
  const bad = content({ items: [item({ verification: v })] });
  assert.ok(
    (await messages(bad)).some((m) =>
      /hash for gcse-maths-result-gradient, which it does not rely on/.test(m),
    ),
  );
});

const verifiedItem = (hashes) =>
  item({
    relies_on: ['gcse-maths-result-gradient'],
    citations: [quotedCitation({ supports: ['question', 'answer'] })],
    verification: { ...verified(), ...(hashes ? { relies_on_hashes: hashes } : {}) },
  });

const withResult = (r, items) =>
  content({ items, standardResults: [at('standard-results/gcse-maths.json', results([r]))] });

test('a verified item cannot rely on a result that is not verified', async () => {
  const bad = withResult(result(), [
    verifiedItem({ 'gcse-maths-result-gradient': statementHash(result()) }),
  ]);
  assert.ok(
    (await messages(bad)).some((m) =>
      /relies on gcse-maths-result-gradient, which is not verified/.test(m),
    ),
  );
});

test('a verified item needs the hash of each result it relies on, and a changed statement makes it stale', async () => {
  const good = result({ verification: verifiedWith('maths-engine', 'human-approval') });
  assert.deepEqual(
    await messages(
      withResult(good, [verifiedItem({ 'gcse-maths-result-gradient': statementHash(good) })]),
    ),
    [],
  );
  const missing = await messages(withResult(good, [verifiedItem()]));
  assert.ok(missing.some((m) => /no stored hash for gcse-maths-result-gradient/.test(m)));
  const stale = await messages(
    withResult(good, [verifiedItem({ 'gcse-maths-result-gradient': '0'.repeat(64) })]),
  );
  assert.ok(
    stale.some((m) => /gcse-maths-result-gradient has changed since it was checked/.test(m)),
  );
});

test('a draft item may rely on a draft result without hashes', async () => {
  assert.deepEqual(
    await messages(content({ items: [item({ relies_on: ['gcse-maths-result-gradient'] })] })),
    [],
  );
});

const passed = (name) => ({
  name,
  result: 'pass',
  tool: 'tool',
  tool_version: '1',
  at: '2026-12-01T12:00:00Z',
});
const verifiedWith = (...names) => ({
  status: 'verified',
  version: 1,
  checks: names.map(passed),
});

const twoRun = () => ({
  ...passed('quote-states-result'),
  notes: '2 of 2 runs passed. | run 1 | run 2',
});

test('a verified result needs the passing checks for its route and the owner sign-off', async () => {
  const quoted = { citations: [quotedCitation({ quote: 'find the gradient' })] };
  const cases = [
    ['engine', ['maths-engine'], {}],
    ['fact-check', ['fact-check'], {}],
    ['definition', [], { needs_human_approval: true }],
    ['quote', ['quote-check', 'quote-states-result'], quoted],
  ];
  for (const [route, checks, extra] of cases) {
    const need = [...checks, 'human-approval'];
    for (const missing of need) {
      const v = verifiedWith(...need.filter((n) => n !== missing && n !== 'quote-states-result'));
      if (need.includes('quote-states-result') && missing !== 'quote-states-result') {
        v.checks.push(twoRun());
      }
      const bad = withResult(result({ route, ...extra, verification: v }), []);
      assert.ok(
        (await messages(bad)).some((m) =>
          m.includes(`a verified ${route} result needs a passing ${missing} check`),
        ),
        `${route} without ${missing}`,
      );
    }
    const v = verifiedWith(...need.filter((n) => n !== 'quote-states-result'));
    if (need.includes('quote-states-result')) v.checks.push(twoRun());
    assert.deepEqual(
      await messages(withResult(result({ route, ...extra, verification: v }), [])),
      [],
      route,
    );
  }
});

test('a single-run quote-states-result pass does not verify a quoted result', async () => {
  const v = verifiedWith('quote-check', 'human-approval');
  v.checks.push({ ...passed('quote-states-result'), notes: 'one run' });
  const bad = withResult(
    result({
      route: 'quote',
      citations: [quotedCitation({ quote: 'find the gradient' })],
      verification: v,
    }),
    [],
  );
  assert.ok(
    (await messages(bad)).some((m) =>
      m.includes('a verified quote result needs a passing quote-states-result check'),
    ),
  );
});

test('every standard result citation follows the citation rules, whatever its route (decision 0013)', async () => {
  const pearson = quotedCitation({
    source_type: 'specification',
    publisher: 'Pearson Edexcel',
    quote: 'gradient',
  });
  for (const route of ['engine', 'fact-check', 'quote']) {
    const extra = route === 'quote' ? [quotedCitation({ quote: 'find the gradient' })] : [];
    const bad = withResult(result({ route, citations: [...extra, pearson] }), []);
    assert.ok(
      (await messages(bad)).some((m) =>
        /Pearson and OCR sources are cited by location only/.test(m),
      ),
      route,
    );
  }
});

test('a verified result cannot keep a failed check', async () => {
  const v = verifiedWith('maths-engine', 'human-approval');
  v.checks.push({ ...v.checks[0], name: 'quote-check', result: 'fail' });
  const bad = withResult(result({ verification: v }), []);
  assert.ok(
    (await messages(bad)).some((m) =>
      /verified standard result has a failed quote-check check/.test(m),
    ),
  );
});

test('an edit to a verified standard result needs a higher version', () => {
  const old = result({ verification: verifiedWith('maths-engine', 'human-approval') });
  const before = withResult(old, []);
  const edited = { ...old, statement: 'The gradient is rise over run.' };
  const same = immutabilityErrors(before, withResult(edited, [])).map((e) => e.message);
  assert.ok(same.some((m) => /verified version 1 was changed; edits need version 2/.test(m)));
  const bumped = {
    ...edited,
    verification: { ...edited.verification, status: 'draft', version: 2 },
  };
  assert.deepEqual(immutabilityErrors(before, withResult(bumped, [])), []);
});

test('an engine result needs an engine proof to run', async () => {
  const none = withResult(result({ route: 'engine', engine: undefined }), []);
  assert.ok((await messages(none)).some((m) => /an engine result needs an engine proof/.test(m)));
  const ok = withResult(
    result({ route: 'engine', engine: { kind: 'identity', equation: 'a + b = b + a' } }),
    [],
  );
  assert.deepEqual(await messages(ok), []);
});
