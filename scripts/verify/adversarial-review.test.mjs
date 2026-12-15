import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  backing,
  reviewPrompt,
  runAdversarialReview,
  runReviewTwice,
  PROBLEM_KINDS,
  REVIEW_SCHEMA,
  CLAIM_SCOPES,
  MIN_BACKING_WORDS,
} from './adversarial-review.mjs';
import { draftItem, quoted } from './test-content.mjs';
import { isTwoRunReviewPass } from './record.mjs';

const AT = () => new Date('2026-11-24T12:00:00Z');
const fake = (output) => ({
  provider: 'gemini',
  model: 'gemini-fixture-model',
  async complete() {
    return { output, modelVersion: 'gemini-fixture-model-001' };
  },
});

const item = draftItem(
  'fixture-mc',
  [quoted({ quote: 'fixture quoted words', location: 'page 2', supports: ['answer'] })],
  {
    type: 'multiple_choice',
    prompt: 'Fixture question?',
    options: ['first', 'second'],
    answer: { option: 0 },
    explanation: 'Fixture explanation.',
  },
);

test('the reviewer sees the full item, the answer and the quoted sources', () => {
  const { prompt } = reviewPrompt(item);
  assert.match(prompt, /Fixture question\?/);
  assert.match(prompt, /"option": 0/);
  assert.match(prompt, /Fixture explanation\./);
  assert.match(prompt, /fixture quoted words/);
  assert.match(prompt, /page 2/);
});

test('for multiple choice the reviewer is told options count from 0 and sees the correct option text', () => {
  const { prompt } = reviewPrompt(item);
  assert.match(prompt, /"correct_option_text": "first"/);
  assert.match(prompt, /numbered from 0/);
  assert.match(prompt, /distractor:N/);
});

test('items without options get no option-numbering note', () => {
  const card = { ...item, type: 'flashcard', options: undefined, answer: undefined };
  const { prompt } = reviewPrompt(card);
  assert.doesNotMatch(prompt, /numbered from 0|correct_option_text/);
});

test('the reviewer is asked about every kind of problem the protocol names', () => {
  assert.deepEqual(PROBLEM_KINDS, [
    'factual_error',
    'wrong_answer',
    'ambiguity',
    'second_correct_option',
    'outside_specification',
    'unsupported_claim',
    'wording',
    'computation',
  ]);
  const { system } = reviewPrompt(item);
  for (const kind of PROBLEM_KINDS) assert.match(system, new RegExp(kind));
});

test('passes when the reviewer finds no problems and is confident', async () => {
  const r = await runAdversarialReview(item, fake({ problems: [], confidence: 'high' }), {
    now: AT,
  });
  assert.equal(r.result, 'pass');
  assert.deepEqual(r.check, {
    name: 'adversarial-review',
    result: 'pass',
    tool: 'gemini:gemini-fixture-model',
    tool_version: 'gemini-fixture-model-001',
    at: '2026-11-24T12:00:00Z',
    notes: 'no problems found',
  });
});

test('fails and lists every problem the reviewer finds', async () => {
  const problems = [
    { kind: 'second_correct_option', part: 'option 1', description: 'Option 1 is also right.' },
    { kind: 'ambiguity', part: 'question', description: 'Unclear wording.' },
  ];
  const r = await runAdversarialReview(item, fake({ problems, confidence: 'high' }), { now: AT });
  assert.equal(r.result, 'fail');
  assert.equal(
    r.check.notes,
    'second_correct_option (option 1): Option 1 is also right.; ambiguity (question): Unclear wording.',
  );
  assert.deepEqual(r.problems, problems);
});

// Lead ruling 2026-12-01 (S4's GCSE re-run): the verdict comes from structured fields, never the
// reviewer's free text. A review that lists no problems passes whatever confidence it states; the
// confidence is recorded so a person can see it.
test('a review with no problems passes at any stated confidence, and records the confidence', async () => {
  for (const confidence of ['medium', 'low']) {
    const r = await runAdversarialReview(item, fake({ problems: [], confidence }), { now: AT });
    assert.equal(r.result, 'pass', confidence);
    assert.equal(r.check.notes, `no problems found; confidence ${confidence}`);
  }
});

test('the review schema makes every problem say what backs the claim, or that nothing does', () => {
  const problem = REVIEW_SCHEMA.properties.problems.items;
  assert.ok(problem.required.includes('backed_by'));
  assert.ok(problem.required.includes('backed_ref'));
  assert.ok(problem.required.includes('rule'));
  assert.equal(problem.properties.rule.type, 'string');
  assert.equal(problem.properties.backed_ref.type, 'integer');
  assert.deepEqual(problem.properties.backed_by.enum, [
    'nothing',
    'declared_fact',
    'definition',
    'engine_record',
    'quoted_source',
  ]);
});

test('the reviewer is told an unsupported claim is one that nothing in the item backs', () => {
  const { system } = reviewPrompt(item);
  assert.match(system, /backed_by/);
  // The reviewer lists every claim no quoted text states, with its backing, and the code decides:
  // a reviewer that silently drops a claim it thinks is backed bypasses the pointer check (#532).
  assert.match(system, /Report every claim that no quoted source states as unsupported_claim/);
  assert.match(system, /the pipeline checks the backing/);
  assert.doesNotMatch(system, /only when backed_by is "nothing"/);
});

test('the reviewer is told when order does not matter, and what that covers', () => {
  const short = {
    ...item,
    type: 'short_answer',
    options: undefined,
    answer: { accepted: ['x^2 + y^2 = 36'], any_order: true },
  };
  const { prompt } = reviewPrompt(short);
  assert.match(prompt, /any_order/);
  assert.match(prompt, /in any order/);
  assert.match(prompt, /do not report missing reordered/i);
  assert.match(prompt, /coordinates and inequalities are never reordered/i);
  const ordered = { ...short, answer: { accepted: ['x^2 + y^2 = 36'] } };
  assert.doesNotMatch(reviewPrompt(ordered).prompt, /any_order/);
});

test('the reviewer is told how typed answers are normalised, so it does not ask for those forms', () => {
  const short = {
    ...item,
    type: 'short_answer',
    options: undefined,
    answer: { accepted: ['p^3q'], any_order: true },
  };
  const { prompt } = reviewPrompt(short);
  assert.match(prompt, /spaces and case are ignored/i);
  assert.match(prompt, /×, ·, \* .* multiply/);
  assert.match(prompt, /do not report missing versions that differ only/i);
  // Multiple choice has no typed answer, so no note.
  assert.doesNotMatch(reviewPrompt(item).prompt, /spaces and case are ignored/i);
});

test('the reviewer judges a hint as a method nudge backed by the steps, and still wants a source for a new fact', () => {
  const hinted = {
    ...item,
    type: 'worked_maths',
    options: undefined,
    hint: 'Collect the x terms on one side first.',
    steps: ['5x - 2x = 7 + 2', '3x = 9', 'x = 3'],
  };
  const { prompt } = reviewPrompt(hinted);
  assert.match(prompt, /hint is a method nudge/i);
  assert.match(prompt, /reveals? the answer/i);
  assert.match(prompt, /consistent with the answer and the model solution steps/i);
  assert.match(prompt, /mathematically correct and suitable for the age group/i);
  assert.match(prompt, /new factual claim .* needs a quoted source/i);
  assert.match(
    prompt,
    /do not report .* method .* not (?:described|named) in the (?:quoted )?sources/i,
  );
  assert.doesNotMatch(
    reviewPrompt({ ...hinted, hint: undefined }).prompt,
    /hint is a method nudge/i,
  );
});

test("the reviewer is told to carry out every step literally on the question's numbers", () => {
  const { system } = reviewPrompt(item);
  assert.match(
    system,
    /Carry out each step it gives literally on this question's numbers\. If doing exactly what it says gives a wrong value or does not lead to the marked answer, report factual_error\./,
  );
  assert.match(system, /hint, explanation and model solution steps/i);
});

// n10-0003's old hint, "Write 2.45 over 100", gives 0.0245, not 245/100: both providers passed it.
const oldHint = draftItem(
  'gcse-maths-h-n10-0003',
  [quoted({ quote: 'fixture quoted words', location: 'page 2', supports: ['answer'] })],
  {
    type: 'numeric',
    options: undefined,
    prompt: 'Write 2.45 as an improper fraction in its simplest form.',
    answer: { value: '49/20', form: 'improper_fraction' },
    verify: { expression: '245/100' },
    hint: 'Write 2.45 over 100.',
    explanation: '2.45 = 245/100. Divide top and bottom by 5: 49/20.',
  },
);

test('a hint that gives a wrong value when followed literally fails the review', async () => {
  let asked;
  const reviewer = {
    provider: 'openai',
    model: 'openai-fixture-model',
    async complete(request) {
      asked = request;
      return {
        output: {
          problems: [
            {
              kind: 'factual_error',
              part: 'hint',
              description: 'Writing 2.45 over 100 gives 2.45/100 = 0.0245, not 245/100.',
            },
          ],
          confidence: 'high',
        },
        modelVersion: 'openai-fixture-model-001',
      };
    },
  };
  const r = await runAdversarialReview(oldHint, reviewer, { now: AT });
  assert.match(asked.system, /Carry out each step it gives literally/);
  assert.match(asked.prompt, /Write 2\.45 over 100\./);
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /^factual_error \(hint\): Writing 2\.45 over 100 gives/);
});

test('the reviewer is told only what the maths engine really checked, never the explanation', () => {
  // A claim that the explanation WAS checked: the engine names what it checked, never this.
  const calledChecked =
    /has checked[^.]*explanation|explanation[^.]*(?:engine-checked|which the maths engine has checked)/i;
  const worked = {
    ...item,
    type: 'worked_maths',
    options: undefined,
    hint: 'Collect the x terms on one side first.',
    steps: ['5x - 2x = 7 + 2', '3x = 9', 'x = 3'],
    explanation: 'Subtract 2x from both sides, then divide by 3.',
  };
  const w = reviewPrompt(worked).prompt;
  assert.doesNotMatch(w, calledChecked);
  assert.match(w, /The maths engine has checked the answer and the model solution steps/);
  assert.match(w, /The explanation has not been checked by the maths engine/);
  assert.match(w, /factual claim in it .* quoted source/i);

  const numeric = { ...worked, type: 'numeric', steps: undefined, answer: { value: '3' } };
  const n = reviewPrompt(numeric).prompt;
  assert.doesNotMatch(n, calledChecked);
  assert.match(n, /The maths engine has checked the answer/);
  assert.doesNotMatch(n, /model solution steps/);

  const choice = { ...item, hint: 'Think about which option is a prime.' };
  const c = reviewPrompt(choice).prompt;
  assert.doesNotMatch(c, /The maths engine has checked/);
  assert.match(c, /hint is a method nudge/i);
});

const withFacts = {
  ...item,
  facts: [
    {
      statement: 'Angles on a straight line add up to 180°.',
      ask: 'What do angles on a line add up to?',
    },
    {
      statement: 'Vertically opposite angles are equal.',
      ask: 'How are vertically opposite angles related?',
    },
  ],
};

test('the reviewer sees declared facts and is told they are checked at step 4b (S4)', () => {
  const { prompt } = reviewPrompt(withFacts);
  assert.match(prompt, /Declared standard facts/);
  assert.match(prompt, /1\. Angles on a straight line add up to 180°\./);
  assert.match(prompt, /2\. Vertically opposite angles are equal\./);
  assert.match(
    prompt,
    /is backed: if you list it, give that backing in backed_by and backed_ref, and it does not count against the item/,
  );
  assert.match(prompt, /false or misapplied/);
  assert.match(prompt, /neither cited nor declared/);
  assert.match(prompt, /facts_relied_on/);
});

test('an item without facts or definitions gets no declared-facts section', () => {
  assert.doesNotMatch(reviewPrompt(item).prompt, /Declared standard (facts|definitions)/);
});

test('a decision-0008 definition from the writing note is shown as declared (S4)', () => {
  const defined = {
    ...item,
    needs_human_approval: true,
    verification: {
      ...item.verification,
      checks: [
        {
          name: 'grounded-writing',
          result: 'pass',
          notes:
            'Written from the spec. Decision 0008: the item rests on a standard definition (a bearing is measured clockwise from north) that the cited specification point names but does not define, so needs_human_approval is set.',
        },
      ],
    },
  };
  const { prompt } = reviewPrompt(defined);
  assert.match(prompt, /Declared standard definitions/);
  assert.match(prompt, /a bearing is measured clockwise from north/);
  assert.match(prompt, /approved individually by a person/);
});

test('the review schema asks which declared facts were relied on', () => {
  assert.ok(REVIEW_SCHEMA.required.includes('facts_relied_on'));
  assert.equal(REVIEW_SCHEMA.properties.facts_relied_on.type, 'array');
});

test('the facts relied on are recorded in the check notes for audit (S4)', async () => {
  const r = await runAdversarialReview(
    withFacts,
    fake({ problems: [], confidence: 'high', facts_relied_on: [1] }),
    { now: AT },
  );
  assert.equal(r.result, 'pass');
  assert.match(
    r.check.notes,
    /no problems found; relied on declared fact 1 \(Angles on a straight line add up to 180°\.\)/,
  );
});

test('a reviewer that relies on no declared fact records nothing extra', async () => {
  const r = await runAdversarialReview(item, fake({ problems: [], confidence: 'high' }), {
    now: AT,
  });
  assert.equal(r.check.notes, 'no problems found');
});

const noted = (notes) => ({
  ...item,
  needs_human_approval: true,
  verification: {
    ...item.verification,
    checks: [{ name: 'grounded-writing', result: 'pass', notes }],
  },
});

test('every 0008 note format in the bank is shown to the reviewer (Codex on #433)', () => {
  // Formats copied from real items: n15-0004 ("), which ...") and a3-0101 ("(decision 0008)").
  const n15 = noted(
    'Written from the spec. Decision 0008: the answer rests on the standard definition of an error interval (rounding: lower bound ≤ x < upper bound; truncation: stated value ≤ x < next value), which the 1MA1 spec names (N15) but does not define, so needs_human_approval is set. Hint added.',
  );
  assert.match(
    reviewPrompt(n15).prompt,
    /standard definition of an error interval \(rounding: lower bound/,
  );
  assert.doesNotMatch(reviewPrompt(n15).prompt, /Hint added/);
  const a3 = noted(
    'Question scope cited (spec A3). The answer rests on the specification point naming the term plus a standard definition (decision 0008): needs individual human approval.',
  );
  assert.match(
    reviewPrompt(a3).prompt,
    /Declared standard definitions[\s\S]*plus a standard definition \(decision 0008\)/,
  );
});

// Decision 0013 and the lead's OCR ruling (2026-12-01), shape agreed with S4: a board document
// cited by location only has no quoted text by policy. That is no reason to fail an item, but a
// location never backs a factual claim: only quoted sources, declared facts and engine checks do.
const located = {
  source_type: 'location',
  publisher: 'Fixture board',
  title: 'Fixture specification',
  document_ref: 'FIXTURE-2',
  url: 'https://example.org/fixture-spec.pdf',
  location: 'FIXTURE 1.2(a) (page 3; PDF page 9)',
  supports: ['question'],
};

test('a location-only citation is shown as cited by location by policy, not as a missing quote', () => {
  const both = draftItem('fixture-loc', [located, quoted({ quote: 'fixture quoted words' })]);
  const { prompt } = reviewPrompt(both);
  assert.match(prompt, /cited by location only, by policy; no quoted text/);
  assert.doesNotMatch(prompt, /no quote yet/);
  assert.match(prompt, /FIXTURE 1\.2\(a\)/);
  assert.match(prompt, /not grounds for outside_specification or unsupported_claim/);
  assert.match(prompt, /never supports a factual claim/);
  assert.match(
    prompt,
    /only quoted sources, declared facts and definitions, and what the engine checked/,
  );
});

test('an item with only quoted sources gets no location note, and a missing quote is still missing', () => {
  assert.doesNotMatch(reviewPrompt(item).prompt, /cited by location only/);
  const unquoted = draftItem('fixture-unquoted', [quoted({ quote: undefined })]);
  assert.match(reviewPrompt(unquoted).prompt, /no quote yet/);
});

const csChecked = (result) =>
  draftItem('fixture-cs', [located, quoted()], {
    type: 'short_answer',
    answer: { accepted: ['00101100'] },
    verification: {
      status: 'draft',
      version: 1,
      checks: [
        {
          name: 'maths-engine',
          result,
          tool: 'revisionden-cs-engine',
          tool_version: 'fixture v1',
          at: '2026-12-01T00:00:00Z',
          notes: 'The CS engine wrote the answer and a second method agreed.',
        },
      ],
    },
  });

// Lead ruling 2026-12-01: tell the reviewer exactly what the recheck established for this item,
// nothing more: the CS engine check's own record (written per template, tied to its check by
// services/maths tests), shown word for word.
test('the reviewer sees what the CS engine established, word for word, only when its recheck passed', () => {
  const passed = reviewPrompt(csChecked('pass')).prompt;
  assert.match(
    passed,
    /The CS engine checked this item\. Its record of what its recheck established: "The CS engine wrote the answer and a second method agreed\." It checked nothing else\./,
  );
  const failed = reviewPrompt(csChecked('fail')).prompt;
  assert.doesNotMatch(failed, /CS engine checked this item/);
  const otherTool = csChecked('pass');
  otherTool.verification.checks[0].tool = 'revisionden-maths-templates';
  assert.doesNotMatch(reviewPrompt(otherTool).prompt, /CS engine checked this item/);
});

test('a CS item with no declared facts still sees what the engine established (S4)', () => {
  const plain = csChecked('pass');
  assert.equal(plain.facts, undefined);
  const { prompt } = reviewPrompt(plain);
  assert.match(prompt, /Its record of what its recheck established/);
  assert.doesNotMatch(prompt, /Declared standard facts/);
});

test('a claim the engine checked is not unsupported, alongside declared facts', () => {
  const withBoth = { ...csChecked('pass'), facts: withFacts.facts };
  const { prompt } = reviewPrompt(withBoth);
  assert.match(
    prompt,
    /matches a declared fact or definition, or is what the engine established, is backed: if you list it, give that backing in backed_by and backed_ref/,
  );
  assert.match(prompt, /neither cited nor declared/);
  assert.match(prompt, /A citation by location only does not count as citing a claim\./);
  const factsOnly = reviewPrompt(withFacts).prompt;
  assert.doesNotMatch(factsOnly, /or is what the engine established/);
});

// Lead ruling 2026-12-01 (#532): backed_by is the model's claim, so it must point at something the
// code can check on the item. If the pointer is missing or does not resolve, the claim is unbacked.
const claim = (backed_by, backed_ref, kind = 'unsupported_claim', backing_quote) => ({
  kind,
  part: 'explanation',
  description: 'Fixture claim.',
  backed_by,
  backed_ref,
  ...(backing_quote === undefined ? {} : { backing_quote }),
});
const verdict = async (target, problem) =>
  runAdversarialReview(target, fake({ problems: [problem], confidence: 'high' }), { now: AT });
const definitionItem = noted(
  'Question scope cited (spec A3). The answer rests on the specification point naming the term plus a standard definition (decision 0008): needs individual human approval.',
);

test('the reviewer is told to point at the declared fact or quoted source by its number', () => {
  const { system } = reviewPrompt(item);
  assert.match(system, /backed_ref/);
  assert.match(system, /never a source cited by location only/);
});

test('a claim backed by something the item really has is not counted', async () => {
  const cases = [
    [
      withFacts,
      claim('declared_fact', 2, undefined, 'Vertically opposite angles are equal'),
      'declared_fact 2',
    ],
    [
      definitionItem,
      claim('definition', 0, undefined, 'naming the term plus a standard definition'),
      'definition',
    ],
    [
      csChecked('pass'),
      claim('engine_record', 0, undefined, 'a second method agreed'),
      'engine_record',
    ],
    [item, claim('quoted_source', 1, undefined, 'fixture quoted words'), 'quoted_source 1'],
  ];
  for (const [target, problem, label] of cases) {
    const r = await verdict(target, problem);
    assert.equal(r.result, 'pass', label);
    assert.match(
      r.check.notes,
      new RegExp(
        `not counted: unsupported_claim \\(explanation\\) backed by ${label} \\("[^"]+"\\): Fixture claim\\.`,
      ),
    );
  }
});

test('a pointer that does not resolve leaves the claim unbacked, so it fails', async () => {
  const withoutQuote = draftItem('fixture-no-quote', [quoted(), quoted({ quote: undefined })]);
  const cases = [
    [withFacts, claim('declared_fact', 3), 'no declared fact 3'],
    [withFacts, claim('declared_fact', 0), 'no fact number'],
    [item, claim('declared_fact', 1), 'no declared facts at all'],
    [item, claim('definition', 0), 'no declared definition'],
    [csChecked('fail'), claim('engine_record', 0), 'engine record failed'],
    [item, claim('engine_record', 0), 'no engine record'],
    [csChecked('pass'), claim('quoted_source', 1), 'citation 1 is location only'],
    [item, claim('quoted_source', 5), 'no citation 5'],
    [withoutQuote, claim('quoted_source', 2), 'citation 2 has no quote'],
    [
      item,
      { kind: 'unsupported_claim', part: 'explanation', description: 'Old output.' },
      'no backed_by',
    ],
  ];
  for (const [target, problem, label] of cases) {
    const r = await verdict(target, problem);
    assert.equal(r.result, 'fail', label);
    assert.doesNotMatch(r.check.notes, /not counted/, label);
  }
});

test('a claim the reviewer says nothing backs fails', async () => {
  const r = await verdict(withFacts, claim('nothing', 0));
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /^unsupported_claim \(explanation\): Fixture claim\./);
});

test('any other problem fails even when it points at a real backing', async () => {
  // A declared fact that is false or misapplied is a factual_error, not a reason to pass.
  const r = await verdict(withFacts, claim('declared_fact', 1, 'factual_error'));
  assert.equal(r.result, 'fail');
});

test('a claimed backing that does not resolve is recorded with the failing claim, for audit', async () => {
  const r = await verdict(withFacts, claim('declared_fact', 3));
  assert.equal(r.result, 'fail');
  assert.match(
    r.check.notes,
    /^unsupported_claim \(explanation\): Fixture claim\. \(claimed backing declared_fact 3 does not resolve\)/,
  );
});

// Lead ruling 2026-12-01 (#532): a step that only computes with the item's own numbers or
// expressions is not a sourced fact. The reviewer tags it "computation" and names any rule it uses;
// the code, not the model, exempts it, and only when it names no rule, definition or convention.
const computation = (rule, extra = {}) => ({
  kind: 'computation',
  part: 'explanation',
  description: 'Fixture step.',
  backed_by: 'nothing',
  backed_ref: 0,
  rule,
  fact: '',
  ...extra,
});

test('the reviewer is told to tag a step that only computes as computation and name any rule it uses', () => {
  const { system } = reviewPrompt(item);
  assert.match(system, /computation: a step that only computes with this item's own numbers/);
  assert.match(system, /name in rule the rule, definition or convention it uses/);
});

test("a step that only computes with the item's numbers is not counted", async () => {
  const r = await verdict(item, computation(''));
  assert.equal(r.result, 'pass');
  assert.equal(
    r.check.notes,
    'no problems found; not counted: computation (explanation): Fixture step.',
  );
});

test('a computation step that names a rule, definition or convention still needs a backing', async () => {
  for (const rule of [
    'gradient = change in y ÷ change in x',
    'sin = opposite ÷ hypotenuse',
    'fg(x) means f(g(x))',
    'East is 090°',
  ]) {
    const r = await verdict(item, computation(rule));
    assert.equal(r.result, 'fail', rule);
    assert.match(
      r.check.notes,
      new RegExp(
        `^computation \\(explanation\\): Fixture step\\. \\(uses ${rule.replace(/[()]/g, '\\$&')}\\)`,
      ),
      rule,
    );
  }
});

test('a computation step whose rule resolves to a declared fact is not counted', async () => {
  const r = await verdict(
    withFacts,
    computation('angles on a line', {
      backed_by: 'declared_fact',
      backed_ref: 1,
      backing_quote: 'Angles on a straight line add up to 180°',
    }),
  );
  assert.equal(r.result, 'pass');
  assert.match(r.check.notes, /not counted: computation \(explanation\) backed by declared_fact 1/);
});

test('a computation step with no rule field counts, so the model cannot skip naming its rule', async () => {
  const noRule = computation('');
  delete noRule.rule;
  const r = await verdict(item, noRule);
  assert.equal(r.result, 'fail');
});

test('the reviewer sees a program shown in code, with its language (S5 strand 4)', () => {
  const withCode = {
    ...item,
    type: 'short_answer',
    options: undefined,
    answer: { accepted: ['6'] },
    code: 'total = 0\nfor i = 1 to 3\n    total = total + i\nnext i\nprint(total)',
    code_language: 'pseudocode',
  };
  const { prompt } = reviewPrompt(withCode);
  assert.match(prompt, /"code": "total = 0\\nfor i = 1 to 3/);
  assert.match(prompt, /"code_language": "pseudocode"/);
});

// Lead ruling 2026-12-01 (variance study: the same code flipped 10 of 40 verdicts between two
// runs): a review passes only if two separate runs both pass; if they disagree it fails as
// "reviewer unstable — individual review", and both runs' notes and response ids are kept.
const draws = (...outputs) => ({
  provider: 'openai',
  model: 'openai-fixture-model',
  calls: 0,
  async complete() {
    const output = outputs[this.calls];
    this.calls += 1;
    return { output, modelVersion: 'openai-fixture-model-001', responseId: `resp-${this.calls}` };
  },
});
const clean = { problems: [], confidence: 'high' };
const flagged = { problems: [claim('nothing', 0)], confidence: 'high' };

test('the review runs twice, as two separate calls, and passes only when both runs pass', async () => {
  const provider = draws(clean, clean);
  const r = await runReviewTwice(item, provider, { now: AT });
  assert.equal(provider.calls, 2);
  assert.equal(r.result, 'pass');
  assert.equal(r.check.result, 'pass');
  assert.equal(r.check.name, 'adversarial-review');
  assert.match(r.check.notes, /^2 of 2 runs passed\./);
  assert.match(r.check.notes, /run 1 \(resp-1\): no problems found/);
  assert.match(r.check.notes, /run 2 \(resp-2\): no problems found/);
});

test('two failing runs fail, keeping both runs notes', async () => {
  const r = await runReviewTwice(item, draws(flagged, flagged), { now: AT });
  assert.equal(r.check.result, 'fail');
  assert.match(r.check.notes, /^2 of 2 runs failed\./);
  assert.match(
    r.check.notes,
    /run 1 \(resp-1\): unsupported_claim \(explanation\): Fixture claim\./,
  );
  assert.match(
    r.check.notes,
    /run 2 \(resp-2\): unsupported_claim \(explanation\): Fixture claim\./,
  );
});

test('runs that disagree fail as reviewer unstable, whichever run passed', async () => {
  for (const [first, second] of [
    [clean, flagged],
    [flagged, clean],
  ]) {
    const r = await runReviewTwice(item, draws(first, second), { now: AT });
    assert.equal(r.result, 'fail');
    assert.equal(r.check.result, 'fail');
    assert.match(r.check.notes, /^reviewer unstable — individual review: 1 of 2 runs passed\./);
    assert.match(r.check.notes, /run 1 \(resp-1\): /);
    assert.match(r.check.notes, /run 2 \(resp-2\): /);
    assert.match(r.check.notes, /unsupported_claim \(explanation\): Fixture claim\./);
    assert.match(r.check.notes, /no problems found/);
  }
});

test('a run without a response id is still told apart by its number', async () => {
  const provider = {
    provider: 'openai',
    model: 'm',
    async complete() {
      return { output: clean, modelVersion: 'm-1' };
    },
  };
  const r = await runReviewTwice(item, provider, { now: AT });
  assert.match(r.check.notes, /run 1 \(no response id\): .*run 2 \(no response id\): /);
});

test('one run reports its response id', async () => {
  const r = await runAdversarialReview(item, draws(clean), { now: AT });
  assert.equal(r.responseId, 'resp-1');
});

test('only the two-run review records a pass that code reads as a two-run pass', async () => {
  assert.equal(
    isTwoRunReviewPass((await runReviewTwice(item, draws(clean, clean), { now: AT })).check),
    true,
  );
  assert.equal(
    isTwoRunReviewPass((await runReviewTwice(item, draws(clean, flagged), { now: AT })).check),
    false,
  );
  assert.equal(
    isTwoRunReviewPass((await runAdversarialReview(item, draws(clean), { now: AT })).check),
    false,
  );
});

// Lead ruling 2026-12-01, format agreed with S4 (#570): each verified standard result an item
// relies on is folded into the numbered declared facts after the item's own facts, so a claim it
// states resolves through the same declared_fact pointer check. Unverified, missing or unlisted
// results are never shown, so a claim leaning on them stays unbacked.
const RESULT_TEXT = 'Fixture rule: the fixture quantity is twice the fixture input.';
const RESULT_WORDS = 'the fixture quantity is twice the fixture input';
const stdResult = (id, status = 'verified', route = 'engine') => ({
  id,
  statement: `${RESULT_TEXT} (${id})`,
  ask: 'Fixture ask?',
  route,
  subject: 'fixture-subject',
  verification: { status, version: 1, checks: [] },
});
const standardResults = new Map(
  [
    stdResult('fixture-result-a'),
    stdResult('fixture-result-b', 'draft'),
    stdResult('fixture-result-c', 'verified', 'quote'),
  ].map((r) => [r.id, r]),
);
const relying = {
  ...item,
  facts: [{ statement: 'Fixture own fact.', ask: 'Fixture?' }],
  relies_on: ['fixture-result-a', 'fixture-result-b', 'fixture-result-missing', 'fixture-result-c'],
};

test('verified relied-on standard results are numbered after the item own facts', () => {
  const { prompt } = reviewPrompt(relying, { standardResults });
  assert.match(prompt, /1\. Fixture own fact\./);
  assert.match(
    prompt,
    /2\. Fixture rule: .*\(fixture-result-a\) \(standard result fixture-result-a; route: engine\)/,
  );
  assert.match(
    prompt,
    /3\. Fixture rule: .*\(fixture-result-c\) \(standard result fixture-result-c; route: quote\)/,
  );
  assert.doesNotMatch(prompt, /fixture-result-b|fixture-result-missing/);
});

test('a standard result the item does not rely on is never shown', () => {
  const { prompt } = reviewPrompt({ ...item, relies_on: [] }, { standardResults });
  assert.doesNotMatch(prompt, /standard result/);
});

test('standard results are shown even when the item declares no facts of its own', () => {
  const { prompt } = reviewPrompt(
    { ...item, relies_on: ['fixture-result-a'] },
    { standardResults },
  );
  assert.match(prompt, /1\. Fixture rule: .*\(standard result fixture-result-a; route: engine\)/);
});

test('a pointer at a verified relied-on result resolves; one past the shown list does not', () => {
  const q = 'the fixture quantity is twice the fixture input';
  const at = (ref, quote = q) =>
    backing(relying, claim('declared_fact', ref, undefined, quote), { standardResults });
  assert.equal(at(1, 'Fixture own fact'), 'declared_fact 1');
  assert.equal(at(2), 'declared_fact 2 (standard result fixture-result-a)');
  assert.equal(at(3), 'declared_fact 3 (standard result fixture-result-c)');
  assert.equal(at(4), null);
  assert.equal(
    backing(relying, claim('declared_fact', 2, undefined, q)),
    null,
    'no results loaded',
  );
});

test('a claim backed by a verified standard result is not counted; the notes name the result', async () => {
  const r = await runAdversarialReview(
    relying,
    fake({
      problems: [claim('declared_fact', 2, undefined, RESULT_WORDS)],
      confidence: 'high',
      facts_relied_on: [2],
    }),
    { now: AT, standardResults },
  );
  assert.equal(r.result, 'pass');
  assert.match(r.check.notes, /backed by declared_fact 2 \(standard result fixture-result-a\)/);
  assert.match(r.check.notes, /relied on standard result fixture-result-a \(declared fact 2\)/);
});

test('a claim pointing at an unverified result fails', async () => {
  const draftOnly = { ...item, relies_on: ['fixture-result-b'] };
  const r = await runAdversarialReview(
    draftOnly,
    fake({ problems: [claim('declared_fact', 1)], confidence: 'high', facts_relied_on: [] }),
    { now: AT, standardResults },
  );
  assert.equal(r.result, 'fail');
});

test('the two-run review passes the standard results to both runs', async () => {
  const r = await runReviewTwice(
    relying,
    draws(
      {
        problems: [claim('declared_fact', 2, undefined, RESULT_WORDS)],
        confidence: 'high',
        facts_relied_on: [],
      },
      {
        problems: [claim('declared_fact', 3, undefined, RESULT_WORDS)],
        confidence: 'high',
        facts_relied_on: [],
      },
    ),
    { now: AT, standardResults },
  );
  assert.equal(r.result, 'pass');
});

test('the prompt says a fact or result backs only the claim it states, and substitution is not a rule', () => {
  const { system, prompt } = reviewPrompt(relying, { standardResults });
  assert.match(prompt, /backs only the claim it states/);
  assert.match(
    system,
    /Substituting this item's own numbers into its own expression is computation with an empty rule, not a rule\./,
  );
});

// Lead ruling 2026-12-08 (S4 pilot #625): a bare computation is never counted, however the model
// labels it, and a strategy or mnemonic in a hint or explanation is not itself a claim. Any fact a
// strategy encodes still needs a backing, normally a relied-on standard result.
const said = (content, extra = {}) => ({
  kind: 'unsupported_claim',
  part: 'hint',
  description: 'Fixture wording.',
  backed_by: 'nothing',
  backed_ref: 0,
  rule: '',
  content,
  fact: '',
  ...extra,
});

test('the reviewer is told to separate a strategy or mnemonic from a fact it states', () => {
  const { system } = reviewPrompt(item);
  assert.match(system, /content to "strategy"/);
  assert.match(system, /A method, picture or mnemonic/);
  assert.match(system, /put that fact in fact/);
  assert.match(system, /standard result/);
  assert.match(
    reviewPrompt({ ...item, hint: 'Look at the first number.' }).prompt,
    /A method, picture or mnemonic in it is a strategy, not a claim/,
  );
  const problem = REVIEW_SCHEMA.properties.problems.items;
  assert.deepEqual(problem.properties.content.enum, ['fact', 'computation', 'strategy']);
  assert.equal(problem.properties.fact.type, 'string');
  assert.ok(problem.required.includes('content'));
  assert.ok(problem.required.includes('fact'));
});

test('a bare computation filed as an unsupported claim is not counted (r2-0110)', async () => {
  const r = await verdict(
    item,
    said('computation', {
      part: 'explanation',
      description: '3 × 50 = 150 is just a computation.',
    }),
  );
  assert.equal(r.result, 'pass');
  assert.match(
    r.check.notes,
    /not counted: unsupported_claim \(explanation\) computation: 3 × 50 = 150 is just a computation\./,
  );
});

test('a computation filed as an unsupported claim that names a rule still needs a backing', async () => {
  const r = await verdict(
    item,
    said('computation', { part: 'explanation', rule: 'sin = opposite ÷ hypotenuse' }),
  );
  assert.equal(r.result, 'fail');
});

test('a strategy that encodes no fact is not counted (g24-0110 hint)', async () => {
  const r = await verdict(item, said('strategy', { description: 'Look at the first number.' }));
  assert.equal(r.result, 'pass');
  assert.match(r.check.notes, /not counted: strategy \(hint\): Look at the first number\./);
});

test('a fact stated next to a strategy still fails without a backing (g24-0110 explanation)', async () => {
  const r = await runAdversarialReview(
    item,
    fake({
      problems: [
        said('strategy', { description: 'Look at the first number.' }),
        said('fact', { part: 'explanation', description: 'The x part moves it right.' }),
      ],
      confidence: 'high',
    }),
    { now: AT },
  );
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /^unsupported_claim \(explanation\): The x part moves it right\./);
});

// Lead, 2026-12-08 (limit 4): a strategy's fact must be a verified standard result the item
// relies on; the item's own declared fact is not enough (g3-0112 needs relies_on).
test('a strategy whose fact only an item declared fact backs counts (g3-0112)', async () => {
  const r = await verdict(
    withFacts,
    said('strategy', {
      description: 'Walk round the shape.',
      fact: 'Angles on a straight line add up to 180°.',
      backed_by: 'declared_fact',
      backed_ref: 1,
      backing_quote: 'Angles on a straight line add up to 180°',
    }),
  );
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /encodes "Angles on a straight line add up to 180°\."/);
});

test('a strategy whose fact resolves to a relied-on standard result is not counted (g3-0105)', async () => {
  const problem = said('strategy', {
    description: 'C shape.',
    fact: 'Co-interior angles add up to 180°.',
    backed_by: 'declared_fact',
    backed_ref: 2,
    backing_quote: RESULT_WORDS,
  });
  const r = await runAdversarialReview(relying, fake({ problems: [problem], confidence: 'high' }), {
    now: AT,
    standardResults,
  });
  assert.equal(r.result, 'pass', r.check.notes);
  assert.match(r.check.notes, /backed by declared_fact 2 \(standard result fixture-result-a\)/);
});

test('a strategy whose fact has no backing counts, with the fact recorded', async () => {
  for (const backed of [{}, { backed_by: 'declared_fact', backed_ref: 9 }]) {
    const r = await verdict(
      item,
      said('strategy', {
        description: 'C shape.',
        fact: 'Co-interior angles add up to 180°.',
        ...backed,
      }),
    );
    assert.equal(r.result, 'fail');
    assert.match(
      r.check.notes,
      /^unsupported_claim \(hint\): C shape\. \(encodes "Co-interior angles add up to 180°\."\)/,
    );
  }
});

test('a claim with no or an unknown content counts as a fact, so the model cannot skip it', async () => {
  const missing = said('strategy');
  delete missing.content;
  const missingFact = said('strategy');
  delete missingFact.fact;
  for (const problem of [missing, said('mnemonic'), said(undefined), missingFact]) {
    const r = await verdict(item, problem);
    assert.equal(r.result, 'fail', JSON.stringify(problem));
  }
});

test('a strategy that is wrong is still a factual error', async () => {
  const r = await verdict(item, { ...said('strategy'), kind: 'factual_error' });
  assert.equal(r.result, 'fail');
});

// Lead review of #629, 2026-12-08: two fail-open gaps (a strategy naming a rule, a computation
// naming a fact) and the strategy route limited to the hint and the explanation.
test('a strategy that names a rule is not a bare strategy, so it needs a backing', async () => {
  const r = await verdict(item, said('strategy', { rule: 'co-interior angles sum to 180' }));
  assert.equal(r.result, 'fail');
  assert.doesNotMatch(r.check.notes, /not counted/);
});

test('a computation that names a fact is not a bare computation, so it needs a backing', async () => {
  for (const kind of ['unsupported_claim', 'computation']) {
    const r = await verdict(item, {
      ...said('computation', { part: 'explanation' }),
      kind,
      fact: 'angles in a triangle sum to 180',
    });
    assert.equal(r.result, 'fail', kind);
  }
});

test('a computation with a blank, missing or null rule or fact field is handled strictly', async () => {
  const exempt = await verdict(item, said('computation', { rule: '   ', fact: ' ' }));
  assert.equal(exempt.result, 'pass', 'whitespace only is blank');
  for (const change of [
    (p) => delete p.rule,
    (p) => (p.rule = null),
    (p) => delete p.fact,
    (p) => (p.fact = null),
    (p) => (p.fact = ['x']),
  ]) {
    for (const kind of ['unsupported_claim', 'computation']) {
      const p = { ...said('computation'), kind };
      change(p);
      const r = await verdict(item, p);
      assert.equal(r.result, 'fail', `${kind} ${change}`);
    }
  }
});

test('a strategy fact that is not a string counts', async () => {
  for (const fact of [null, 7, ['x'], { a: 1 }]) {
    const r = await verdict(item, said('strategy', { fact }));
    assert.equal(r.result, 'fail', JSON.stringify(fact));
  }
});

test('content in odd casing or not a string counts as a fact', async () => {
  for (const content of ['Strategy', 'STRATEGY', ' strategy', ['strategy'], 'Computation']) {
    const r = await verdict(item, said(content));
    assert.equal(r.result, 'fail', JSON.stringify(content));
  }
});

test('the strategy route is only for the hint and the explanation', async () => {
  for (const part of ['hint', 'explanation', 'Hint', 'explanation, step 2']) {
    const r = await verdict(item, said('strategy', { part }));
    assert.equal(r.result, 'pass', part);
  }
  for (const part of ['question', 'answer', 'option 2', 'mark_scheme', '', undefined]) {
    const r = await verdict(item, said('strategy', { part }));
    assert.equal(r.result, 'fail', String(part));
  }
});

test('a strategy in one run and a counted fact in the other is unstable, so it fails', async () => {
  const strategy = { problems: [said('strategy')], confidence: 'high' };
  const fact = { problems: [said('fact')], confidence: 'high' };
  for (const [first, second] of [
    [strategy, fact],
    [fact, strategy],
  ]) {
    const r = await runReviewTwice(item, draws(first, second), { now: AT });
    assert.equal(r.result, 'fail');
    assert.match(r.check.notes, /1 of 2 runs passed/);
  }
});

test('the reviewer is told most strategies carry a fact and to put it in fact', () => {
  const { system } = reviewPrompt(item);
  assert.match(system, /Most strategies rely on a fact/);
  assert.match(system, /Leave fact empty only if/);
  assert.doesNotMatch(system, /"look at the first number", "a C shape"\) is not itself a claim/);
  const { prompt } = reviewPrompt({ ...item, hint: 'Look at the first number.' });
  assert.match(prompt, /most rely on a fact/);
});

// Lead, 2026-12-08 (owner approved 2026-12-08; S4 pilot 2, #648): an explicit mode
// that scopes unsupported_claim to the answer path. In the hint and the explanation a fact is
// checked for truth by both runs but needs no quote. Default stays today's strict behaviour.
const inHint = (part, kind = 'unsupported_claim', extra = {}) => ({
  ...said('fact', { part, description: `Fixture ${kind} in ${part}.` }),
  kind,
  ...extra,
});
const scoped = async (problems, mode, target = item) =>
  runAdversarialReview(target, fake({ problems, confidence: 'high' }), {
    now: AT,
    claimScope: mode,
  });

test('the claim scope is strict unless the answer-path mode is asked for', async () => {
  assert.deepEqual(CLAIM_SCOPES, ['strict', 'answer-path']);
  for (const mode of [undefined, 'strict']) {
    const r = await scoped([inHint('explanation')], mode);
    assert.equal(r.result, 'fail', String(mode));
  }
  await assert.rejects(() => scoped([], 'loose'), /claim scope/);
});

test('in answer-path mode an unquoted fact in the hint or explanation is accepted and recorded', async () => {
  for (const part of ['hint', 'explanation', 'Explanation, step 2']) {
    const r = await scoped([inHint(part)], 'answer-path');
    assert.equal(r.result, 'pass', part);
    assert.match(
      r.check.notes,
      new RegExp(`accepted without a quote \\(${part.replace(/[(),]/g, '.')}\\): Fixture`),
    );
  }
});

test('in answer-path mode the answer path still needs a quote', async () => {
  for (const part of [
    'question',
    'prompt',
    'answer',
    'mark_scheme',
    'steps',
    'option 0', // the correct option is part of the answer path; a wrong one is not (below)
    '',
    undefined,
  ]) {
    const r = await scoped([inHint(part)], 'answer-path');
    assert.equal(r.result, 'fail', String(part));
  }
});

// Lead, 2026-12-09 (S4 pilot 3b, #745): a wrong option is not a claim the item makes, so under
// answer-path a "no source states it" flag on one is not counted. A wrong option that is in fact
// right, or a false statement about one, still counts.
const fourOptions = draftItem(
  'fixture-mc-four',
  [quoted({ quote: 'fixture quoted words', location: 'page 2', supports: ['question'] })],
  {
    type: 'multiple_choice',
    prompt: 'Fixture question with four options?',
    options: ['wrong a', 'wrong b', 'wrong c', 'right d'],
    answer: { option: 3 },
    explanation: 'Fixture explanation.',
  },
);

test('in answer-path mode an unsupported_claim on a wrong option is not counted', async () => {
  for (const part of ['option 0', 'Option 1', 'options[2]', 'distractor:1', 'distractor 2']) {
    const r = await scoped([inHint(part)], 'answer-path', fourOptions);
    assert.equal(r.result, 'pass', part);
    assert.match(r.check.notes, /not counted: unsupported_claim on a wrong option/, part);
  }
});

test('in answer-path mode the correct option, or an option with no number, still needs a quote', async () => {
  for (const part of ['option 3', 'options', 'option']) {
    const r = await scoped([inHint(part)], 'answer-path', fourOptions);
    assert.equal(r.result, 'fail', part);
  }
});

test('in answer-path mode a wrong option that is right or false still counts', async () => {
  for (const kind of ['second_correct_option', 'factual_error', 'ambiguity', 'wording']) {
    const r = await scoped([inHint('option 1', kind)], 'answer-path', fourOptions);
    assert.equal(r.result, 'fail', kind);
  }
});

test('in strict mode an unsupported_claim on a wrong option still counts', async () => {
  assert.equal((await scoped([inHint('option 1')], 'strict', fourOptions)).result, 'fail');
});

test('the pilot 3b response on three wrong options passes under answer-path (#745, recorded shape)', async () => {
  // Modelled on run 2 of gcse-maths-h-p5-0103: three unsupported_claim flags, one per wrong
  // option, each saying no quoted source states it, backed by nothing.
  const recorded = [0, 1, 2].map((n) =>
    inHint(`option ${n}`, 'unsupported_claim', {
      description: `The statement in option ${n} is not stated by any quoted source.`,
      backed_by: 'nothing',
      backed_ref: 0,
    }),
  );
  const r = await scoped(recorded, 'answer-path', fourOptions);
  assert.equal(r.result, 'pass');
  assert.equal(r.problems.length, 0);
});

test('in answer-path mode the prompt says a wrong option is not a claim the item makes', () => {
  const answerPath = reviewPrompt(fourOptions, { claimScope: 'answer-path' }).system;
  assert.match(answerPath, /A wrong option is not a claim the item makes/);
  assert.match(answerPath, /second_correct_option/);
  assert.doesNotMatch(reviewPrompt(fourOptions).system, /A wrong option is not a claim/);
});

test('in answer-path mode a false, doubtful or wrong hint is still a fail', async () => {
  for (const kind of ['factual_error', 'wrong_answer', 'wording', 'ambiguity']) {
    const r = await scoped([inHint('hint', kind)], 'answer-path');
    assert.equal(r.result, 'fail', kind);
  }
});

test('in answer-path mode a named-rule computation in the explanation is accepted, in the steps it is not', async () => {
  const step = (part) => ({ ...computation('sin = opposite ÷ hypotenuse'), part });
  assert.equal((await scoped([step('explanation')], 'answer-path')).result, 'pass');
  assert.equal((await scoped([step('steps')], 'answer-path')).result, 'fail');
});

test('in answer-path mode either run reporting a false hint fails the two-run review', async () => {
  const bad = { problems: [inHint('hint', 'factual_error')], confidence: 'high' };
  const accepted = { problems: [inHint('explanation')], confidence: 'high' };
  const r = await runReviewTwice(item, draws(accepted, bad), {
    now: AT,
    claimScope: 'answer-path',
  });
  assert.equal(r.result, 'fail');
  const both = await runReviewTwice(item, draws(accepted, accepted), {
    now: AT,
    claimScope: 'answer-path',
  });
  assert.equal(both.result, 'pass');
  assert.match(both.check.notes, /^2 of 2 runs passed\./);
  assert.match(both.check.notes, /claim scope answer-path/);
});

// Lead, 2026-12-08 (stand-in review of #649): in answer-path mode the hint text must not also
// say a new fact needs a quote (unsupported_claim), or a false hint could be reported as
// unsupported and then let through. A false statement is a factual_error in every scope.
test('in answer-path mode the hint prompt never asks for a quote, and a false statement is always factual_error', () => {
  const withHint = { ...item, hint: 'Fixture hint.' };
  const strict = reviewPrompt(withHint);
  const scopedPrompt = reviewPrompt(withHint, { claimScope: 'answer-path' });
  const hintText = (p) => p.prompt.split('\n').find((line) => line.startsWith('The hint is'));
  assert.match(hintText(strict), /needs a quoted source like any other \(unsupported_claim\)/);
  assert.doesNotMatch(hintText(scopedPrompt), /needs a quoted source/);
  assert.doesNotMatch(hintText(scopedPrompt), /unsupported_claim/);
  assert.match(
    hintText(scopedPrompt),
    /needs no quoted source, but check every fact in it for truth/,
  );
  for (const { system } of [strict, scopedPrompt]) {
    assert.match(
      system,
      /A statement you believe false is always a factual_error, never an unsupported_claim, whatever the claim scope and whether or not it has a source\./,
    );
  }
});

test('in answer-path mode the prompt asks for every hint and explanation fact to be checked for truth', () => {
  const withHint = { ...item, hint: 'Fixture hint.' };
  const strict = reviewPrompt(withHint);
  const scopedPrompt = reviewPrompt(withHint, { claimScope: 'answer-path' });
  assert.match(
    strict.system,
    /Report every claim that no quoted source states as unsupported_claim/,
  );
  assert.doesNotMatch(scopedPrompt.system, /Report every claim that no quoted source states/);
  assert.match(
    scopedPrompt.system,
    /only for the question, the answer, the mark scheme and the worked steps/,
  );
  assert.match(scopedPrompt.system, /check every fact in the hint and the explanation for truth/);
  assert.match(scopedPrompt.system, /false or doubtful.*factual_error/);
  assert.match(scopedPrompt.prompt, /check every fact in it for truth/);
});

// Lead, 2026-12-08 (limit 4): a backing resolves only when the words the reviewer copies from it
// (backing_quote) are really there, so a pointer at an unrelated fact no longer counts as backed.
const quoting = (backed_by, backed_ref, backing_quote, extra = {}) => ({
  ...claim(backed_by, backed_ref),
  backing_quote,
  ...extra,
});

test('the review schema asks for the exact words of the backing', () => {
  const problem = REVIEW_SCHEMA.properties.problems.items;
  assert.ok(problem.required.includes('backing_quote'));
  assert.equal(problem.properties.backing_quote.type, 'string');
  const { system } = reviewPrompt(item);
  assert.match(system, /backing_quote/);
  assert.match(system, /copy, word for word/);
});

test('a pointer at a fact that does not state the claim leaves it unbacked', async () => {
  const r = await verdict(
    withFacts,
    quoting('declared_fact', 1, 'Vertically opposite angles are equal'),
  );
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /claimed backing declared_fact 1 does not resolve/);
});

test('a missing, empty, short or non-string backing quote leaves the claim unbacked', async () => {
  for (const q of [undefined, '', '   ', 'angles', 'opposite angles', null, 7, ['x']]) {
    const p = quoting('declared_fact', 2, q);
    if (q === undefined) delete p.backing_quote;
    const r = await verdict(withFacts, p);
    assert.equal(r.result, 'fail', JSON.stringify(q));
  }
});

// Lead, 2026-12-08: one normaliser, the quote checker's (normaliseText): spacing, curly quotes,
// dashes, a minus sign, non-breaking spaces and ligatures are evened out; case and words are exact.
test('the backing quote is compared with the quote checker normaliser', async () => {
  const pass = async (target, ref, q) =>
    (await verdict(target, quoting('declared_fact', ref, q))).result;
  assert.equal(await pass(withFacts, 2, '  Vertically opposite\n angles   are equal. '), 'pass');
  assert.equal(await pass(withFacts, 1, 'add\u00a0up to 180°'), 'pass', 'non-breaking space');
  assert.equal(await pass(withFacts, 2, 'VERTICALLY opposite angles are equal'), 'fail', 'case');
  const signed = {
    ...item,
    facts: [{ statement: 'The gradient is "rise" ÷ run, and -3 means downhill.', ask: 'Fixture?' }],
  };
  assert.equal(await pass(signed, 1, 'gradient is \u201crise\u201d ÷ run'), 'pass', 'curly quotes');
  assert.equal(await pass(signed, 1, 'and \u22123 means downhill'), 'pass', 'minus sign');
  assert.equal(await pass(signed, 1, 'and 3 means downhill'), 'fail', 'a dropped sign is a change');
});

// Lead, 2026-12-08 (stand-in review of #645): words must be whole, so a quote that starts or
// ends part-way through a word, or part-way through a number, does not resolve.
test('a backing quote must start and end on whole words and whole numbers', async () => {
  const target = (statement) => ({ ...item, facts: [{ statement, ask: 'Fixture?' }] });
  const pass = async (statement, q) =>
    (await verdict(target(statement), quoting('declared_fact', 1, q))).result;
  assert.equal(await pass('The triangle is isosceles.', 'angle is isosceles'), 'fail', 'start');
  assert.equal(await pass('Each side is shorter.', 'Each side is short'), 'fail', 'end');
  assert.equal(await pass('The triangle is isosceles.', 'triangle is isosceles'), 'pass');
  assert.equal(await pass('The triangle is isosceles.', 'The triangle is'), 'pass');
  assert.equal(await pass('The gradient -3 means downhill.', '3 means downhill'), 'fail', 'sign');
  assert.equal(await pass('Each side is 1.5 cm long.', '5 cm long'), 'fail', 'decimal start');
  assert.equal(await pass('It holds 1,500 people.', '500 people'), 'fail', 'thousands start');
  assert.equal(await pass('The total is 1.5 cm.', 'The total is 1'), 'fail', 'decimal end');
  assert.equal(await pass('The total is 15 cm.', 'The total is 1'), 'fail', 'digit end');
  assert.equal(await pass('The total is 15. Then stop.', 'The total is 15'), 'pass', 'full stop');
  assert.equal(await pass('Angle (x) is 30°, so y is 60°.', 'is 30°, so'), 'pass', 'symbols');
  // A later whole-word copy still counts when an earlier one is part of a longer word.
  assert.equal(
    await pass('A triangle is isosceles; an angle is isosceles too.', 'angle is isosceles'),
    'pass',
  );
});

test('a backing quote shorter than the minimum never resolves', async () => {
  const statement = withFacts.facts[1].statement;
  const words = statement.replace(/\.$/, '').split(' ');
  for (let n = 1; n <= words.length; n += 1) {
    const r = await verdict(withFacts, quoting('declared_fact', 2, words.slice(0, n).join(' ')));
    assert.equal(r.result, n >= MIN_BACKING_WORDS ? 'pass' : 'fail', `${n} words`);
  }
});

test('engine record, definition and quoted source backings need their own words too', async () => {
  const cases = [
    [csChecked('pass'), quoting('engine_record', 0, 'the CS engine checked the explanation')],
    [definitionItem, quoting('definition', 0, 'the standard definition of a prime')],
    [item, quoting('quoted_source', 1, 'words that are not quoted')],
  ];
  for (const [target, problem] of cases) {
    const r = await verdict(target, problem);
    assert.equal(r.result, 'fail', problem.backed_by);
  }
});

test('a strategy fact backed by anything but a relied-on standard result counts', async () => {
  const strategy = (backed_by, backed_ref, backing_quote) =>
    said('strategy', { fact: 'A fixture fact.', backed_by, backed_ref, backing_quote });
  const cases = [
    [withFacts, strategy('declared_fact', 2, 'Vertically opposite angles are equal')],
    [csChecked('pass'), strategy('engine_record', 0, 'a second method agreed')],
    [definitionItem, strategy('definition', 0, 'naming the term plus a standard definition')],
    [item, strategy('quoted_source', 1, 'fixture quoted words')],
  ];
  for (const [target, problem] of cases) {
    const r = await verdict(target, problem);
    assert.equal(r.result, 'fail', problem.backed_by);
  }
  const own = await runAdversarialReview(
    relying,
    fake({ problems: [strategy('declared_fact', 1, 'Fixture own fact')], confidence: 'high' }),
    { now: AT, standardResults },
  );
  assert.equal(own.result, 'fail', 'the item own fact, even with relies_on present');
});

test('the notes record the backing quote, so a person can audit the match', async () => {
  const r = await verdict(
    withFacts,
    quoting('declared_fact', 2, 'Vertically opposite angles are equal'),
  );
  assert.match(
    r.check.notes,
    /backed by declared_fact 2 \("Vertically opposite angles are equal"\): Fixture claim\./,
  );
});

// Fact rows (lead 2026-12-11, after #823): the reviewer sees each fact row in the item's
// relies_on_facts that exists, is verified (owner-approved) and is not held, numbered as declared
// facts after the standard results. A held, draft or missing row is never shown, so a claim
// leaning on it stays unbacked.
const ROW_TEXT = 'Fixture fact row: the fixture compound has formula FX2.';
const ROW_WORDS = 'the fixture compound has formula FX2';
const factRow = (id, status = 'verified', held) => ({
  id,
  statement: `${ROW_TEXT} (${id})`,
  ...(held === undefined ? {} : { held }),
  verification: { status, version: 1, checks: [] },
});
const factRows = new Map(
  [
    factRow('fixture-fact-ok'),
    factRow('fixture-fact-draft', 'draft'),
    factRow('fixture-fact-held', 'draft', true),
  ].map((r) => [r.id, r]),
);
const usingRows = {
  ...relying,
  relies_on_facts: [
    'fixture-fact-draft',
    'fixture-fact-ok',
    'fixture-fact-held',
    'fixture-fact-missing',
  ],
};

test('verified, unheld fact rows are numbered after the standard results', () => {
  const { prompt } = reviewPrompt(usingRows, { standardResults, factRows });
  assert.match(prompt, /3\. Fixture rule: .*\(standard result fixture-result-c; route: quote\)/);
  assert.match(
    prompt,
    /4\. Fixture fact row: .*\(fixture-fact-ok\) \(fact row fixture-fact-ok; approved by the owner\)/,
  );
  assert.doesNotMatch(prompt, /fixture-fact-draft|fixture-fact-held|fixture-fact-missing/);
});

test('fact rows are shown even with no own facts or standard results', () => {
  const { prompt } = reviewPrompt({ ...item, relies_on_facts: ['fixture-fact-ok'] }, { factRows });
  assert.match(
    prompt,
    /1\. Fixture fact row: .*\(fact row fixture-fact-ok; approved by the owner\)/,
  );
});

test('a fact row the item does not rely on is never shown', () => {
  const { prompt } = reviewPrompt(item, { factRows });
  assert.doesNotMatch(prompt, /fact row/);
});

test('a pointer at a shown fact row resolves and names the row', () => {
  const at = (ref) =>
    backing(usingRows, claim('declared_fact', ref, undefined, ROW_WORDS), {
      standardResults,
      factRows,
    });
  assert.equal(at(4), 'declared_fact 4 (fact row fixture-fact-ok)');
  assert.equal(at(5), null);
});

test('a claim backed by a fact row is not counted; the notes name the row', async () => {
  const r = await runAdversarialReview(
    usingRows,
    fake({
      problems: [claim('declared_fact', 4, undefined, ROW_WORDS)],
      confidence: 'high',
      facts_relied_on: [4],
    }),
    { now: AT, standardResults, factRows },
  );
  assert.equal(r.result, 'pass');
  assert.match(r.check.notes, /backed by declared_fact 4 \(fact row fixture-fact-ok\)/);
  assert.match(r.check.notes, /relied on fact row fixture-fact-ok \(declared fact 4\)/);
});

test('the two-run review passes the fact rows to both runs', async () => {
  const backed = {
    problems: [claim('declared_fact', 4, undefined, ROW_WORDS)],
    confidence: 'high',
    facts_relied_on: [],
  };
  const r = await runReviewTwice(usingRows, draws(backed, backed), {
    now: AT,
    standardResults,
    factRows,
  });
  assert.equal(r.result, 'pass');
});
