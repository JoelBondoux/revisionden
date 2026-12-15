// Pipeline step 4 (docs/VERIFICATION.md): a reviewer model is told to find errors, ambiguity, a
// second correct option, content outside the specification or claims the sources do not support.
// Any problem it counts fails the step; the verdict comes from structured fields (lead ruling 2026-12-01).
import { normaliseText } from './normalise.mjs';
import { combineRuns, stamp } from './record.mjs';

export const PROBLEM_KINDS = [
  'factual_error',
  'wrong_answer',
  'ambiguity',
  'second_correct_option',
  'outside_specification',
  'unsupported_claim',
  'wording',
  'computation',
];

// Lead ruling 2026-12-01 (S4's GCSE re-run): the verdict comes from these structured fields, not
// the reviewer's free text. A claim is backed only if its pointer resolves on the item.
export const BACKING = ['nothing', 'declared_fact', 'definition', 'engine_record', 'quoted_source'];

/** What an unsupported_claim is about (lead ruling 2026-12-08): a fact, a bare computation, or a strategy. */
export const CONTENT = ['fact', 'computation', 'strategy'];

/**
 * Which parts a claim needs a quote in (lead, 2026-12-08: a proposal to the owner, not yet
 * approved; S4 pilot 2, #648). "strict" (the default) asks for a quote for every claim.
 * "answer-path" asks for one only in the question, the answer, the mark scheme and the worked
 * steps; in the hint and the explanation a fact needs no quote but both runs check it for truth,
 * and a false or doubtful one is a factual_error.
 */
export const CLAIM_SCOPES = ['strict', 'answer-path'];
function claimScopeOf(claimScope = 'strict') {
  if (!CLAIM_SCOPES.includes(claimScope)) {
    throw new Error(`unknown claim scope ${claimScope} (use ${CLAIM_SCOPES.join(' or ')})`);
  }
  return claimScope;
}
const STRICT_CLAIMS =
  'Report every claim that no quoted source states as unsupported_claim, even one you think something else in the item backs: say what backs it in backed_by and the pipeline checks the backing.';
const ANSWER_PATH_CLAIMS =
  'Report unsupported_claim only for the question, the answer, the mark scheme and the worked steps: there, report every claim that no quoted source states, even one you think something else in the item backs, and say what backs it in backed_by. A fact in the hint or the explanation needs no quoted source, but check every fact in the hint and the explanation for truth: report any you believe false or doubtful as factual_error, and say why. A wrong option is not a claim the item makes: do not report unsupported_claim for a wrong option, but report it as second_correct_option if it is also correct.';

export const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    problems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: PROBLEM_KINDS },
          part: {
            type: 'string',
            description: 'question, answer, option N, explanation, hint ...',
          },
          description: { type: 'string' },
          backed_by: {
            type: 'string',
            enum: BACKING,
            description:
              'What in this item backs the claim the problem is about: a declared fact, a declared definition, the engine record, a quoted source, or nothing.',
          },
          rule: {
            type: 'string',
            description:
              'For computation, or a claim whose content is computation: the rule, definition or convention the step uses (a formula, what a notation means); empty if it only computes with the numbers. Empty otherwise.',
          },
          content: {
            type: 'string',
            enum: CONTENT,
            description:
              'What the reported text is: "fact" (it states a mathematical fact, rule or definition), "computation" (it only computes with this item\'s own numbers), or "strategy" (a method, picture or mnemonic that states no fact by itself). "fact" for any kind other than unsupported_claim.',
          },
          fact: {
            type: 'string',
            description:
              'For a strategy: the mathematical fact it relies on, in words; empty if it relies on none. Empty otherwise.',
          },
          backing_quote: {
            type: 'string',
            description:
              'The words of the backing (the declared fact, definition, engine record or quoted source) that state the claim, copied word for word; empty when backed_by is nothing.',
          },
          backed_ref: {
            type: 'integer',
            description:
              'For declared_fact, the number of the declared fact; for quoted_source, the number of the official source. 0 otherwise.',
          },
        },
        required: [
          'kind',
          'part',
          'description',
          'backed_by',
          'backed_ref',
          'backing_quote',
          'rule',
          'content',
          'fact',
        ],
        additionalProperties: false,
      },
    },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    facts_relied_on: {
      type: 'array',
      items: { type: 'integer' },
      description: 'Numbers of the declared standard facts the review relied on (empty if none).',
    },
  },
  required: ['problems', 'confidence', 'facts_relied_on'],
  additionalProperties: false,
};

const SYSTEM_LINES = [
  'You are an exacting examiner reviewing a GCSE or A-Level revision item before students see it.',
  'Your job is to find problems, not to approve. Check every part against the quoted official sources.',
  'Report each problem with one of these kinds:',
  '- factual_error: a statement that is wrong;',
  '- wrong_answer: the marked answer is not correct;',
  '- ambiguity: a student could reasonably read the question another way;',
  '- second_correct_option: another option or answer is also correct;',
  '- outside_specification: the content goes beyond the cited specification;',
  '- unsupported_claim: a claim that the quoted sources do not back up;',
  '- wording: unclear, misleading or unsuitable wording for the age group;',
  "- computation: a step that only computes with this item's own numbers or expressions (arithmetic, substitution, rearranging). It is checked for correctness (a wrong value is a factual_error), not for a source. For a computation, name in rule the rule, definition or convention it uses (a formula, what a notation means, a convention such as how bearings are written), or leave rule empty if it uses none; the pipeline decides whether it needs a source. Substituting this item's own numbers into its own expression is computation with an empty rule, not a rule. Leave rule empty for every other kind.",
  'A statement you believe false is always a factual_error, never an unsupported_claim, whatever the claim scope and whether or not it has a source.',
  "For the hint, explanation and model solution steps: Carry out each step it gives literally on this question's numbers. If doing exactly what it says gives a wrong value or does not lead to the marked answer, report factual_error.",
  'For every problem, set backed_by to what in this item backs the claim it is about: "declared_fact", "definition", "engine_record" (what the engine established), "quoted_source", or "nothing". Report every claim that no quoted source states as unsupported_claim, even one you think something else in the item backs: say what backs it in backed_by and the pipeline checks the backing. A backed claim that is false or misapplied is a factual_error. Set backed_ref to the number of the declared fact or official source you mean (0 otherwise); a quoted source must have quoted text, never a source cited by location only. When a declared fact is a standard result the item relies on, point at that standard result\'s number. In backing_quote, copy, word for word, the words of that backing that state the claim (at least three words); the pipeline checks they are really there, and a backing that does not state the claim does not count. A strategy\'s fact counts as backed only by a standard result the item relies on.',
  'For every unsupported_claim, set content to what the text is. A step that only computes with this item\'s own numbers (such as 3 × 50 = 150) is "computation", never a fact: name any rule it uses in rule. A method, picture or mnemonic in the hint or the explanation is not itself a claim: set content to "strategy". Most strategies rely on a fact (a "C shape" relies on co-interior angles adding up to 180°; "look at the first number" relies on what the top number of a column vector means): put that fact in fact and give its backing in backed_by and backed_ref (normally the declared standard result). Leave fact empty only if the strategy relies on no mathematical fact at all. Leave rule empty for a strategy. Anything that states a fact, rule or definition, and anything in the question or answer, is "fact".',
  'Return an empty list only if you find nothing. Say "low" or "medium" confidence if unsure; your confidence is recorded for a person to see.',
];
const SYSTEM = SYSTEM_LINES.join('\n');
const systemFor = (claimScope) =>
  claimScope === 'answer-path' ? SYSTEM.replace(STRICT_CLAIMS, ANSWER_PATH_CLAIMS) : SYSTEM;

const PARTS = [
  'type',
  'prompt',
  'code',
  'code_language',
  'front',
  'back',
  'options',
  'answer',
  'marks',
  'mark_scheme',
  'hint',
  'explanation',
  'steps',
];

/** The sentences of a decision-0008 item's grounded-writing note that name its definition, or null. */
function definitionOf(item) {
  const notes = item.verification?.checks?.find((c) => c.name === 'grounded-writing')?.notes ?? '';
  // Note formats vary ("Decision 0008: … (definition), which …", "… (decision 0008): …"), so
  // pass every sentence that names the decision (Codex on #433).
  const sentences = notes.split(/(?<=[.!?])\s+(?=[A-Z])/).filter((t) => /\b0008\b/.test(t));
  return sentences.length ? sentences.join(' ') : null;
}

/** The prompt for the reviewer: the whole item including its answer, plus the cited quotes. */
/**
 * The facts an item may rely on, numbered as the reviewer sees them: the item's own declared
 * facts, then each standard result in its relies_on that exists and is verified (lead ruling
 * 2026-12-01, format agreed with S4 on #570), then each fact row in its relies_on_facts that
 * exists, is verified (owner-approved) and is not held (lead 2026-12-11). Anything else is left
 * out, so a claim leaning on it stays unbacked.
 */
export function declaredFacts(item, standardResults = new Map(), factRows = new Map()) {
  const own = (Array.isArray(item.facts) ? item.facts : []).map((f) => ({
    statement: f.statement,
  }));
  const results = (Array.isArray(item.relies_on) ? item.relies_on : [])
    .map((id) => standardResults.get(id))
    .filter((r) => r && r.verification?.status === 'verified')
    .map((r) => ({ statement: r.statement, resultId: r.id, route: r.route }));
  const rows = (Array.isArray(item.relies_on_facts) ? item.relies_on_facts : [])
    .map((id) => factRows.get(id))
    .filter((r) => r && r.verification?.status === 'verified' && r.held !== true)
    .map((r) => ({ statement: r.statement, factRowId: r.id }));
  return [...own, ...results, ...rows];
}

/** The audit name of a shared fact: "standard result <id>", "fact row <id>", or null if own. */
const sharedName = (f) =>
  f.resultId ? `standard result ${f.resultId}` : f.factRowId ? `fact row ${f.factRowId}` : null;

export function reviewPrompt(item, { standardResults, factRows, claimScope } = {}) {
  const scope = claimScopeOf(claimScope);
  const answerPath = scope === 'answer-path';
  const shown = Object.fromEntries(
    PARTS.filter((k) => item[k] !== undefined).map((k) => [k, item[k]]),
  );
  // Option numbers count from 0 (answer.option, distractor:N). Say so and show the correct
  // option's text: a reviewer reading them as 1-based fails correct items as wrong answers.
  const choices = Array.isArray(item.options) && typeof item.answer?.option === 'number';
  if (choices) {
    shown.answer = {
      ...item.answer,
      correct_option_text: item.options[item.answer.option],
    };
  }
  const numbering = choices
    ? [
        '',
        'Options are numbered from 0: "option": 0 is the first option. In the sources,',
        '"distractor:N" means wrong option N, also counted from 0.',
      ]
    : [];
  // The answer normaliser (#133) marks typed answers fairly, so the reviewer must not ask for
  // forms it already accepts (packages/core/src/answer-normalise.ts).
  const typed = Array.isArray(item.answer?.accepted)
    ? [
        '',
        'Typed answers are normalised before marking. For maths answers, spaces and case are ignored; ×, ·, * (and x between two numbers) are one multiply sign, left out where it is not needed; −, – and — are a minus; ÷ is /; superscripts are ^; ≤ and ≥ are <= and >=; √ and sqrt are the same. For word answers, case and extra spaces are ignored. So do not report missing versions that differ only in these ways.',
      ]
    : [];
  // What the maths engine really checked (mathsChecks in scripts/content/validate.mjs): a numeric
  // answer against verify.expression; a worked answer, and its model solution steps when it has
  // them. Never the explanation or the hint, so the reviewer must not be told they were checked.
  // A CS template item (S5) is checked by the CS engine: it wrote the answer and the template's
  // recheck recomputed it by a second method. Only a passing check says so (agreed with S4).
  const csCheck = (item.verification?.checks ?? []).find(
    (c) => c.name === 'maths-engine' && c.tool === 'revisionden-cs-engine' && c.result === 'pass',
  );
  const csChecked = Boolean(csCheck);
  const checked = csChecked
    ? 'the answer'
    : item.type === 'numeric'
      ? 'the answer'
      : item.type === 'worked_maths'
        ? Array.isArray(item.steps) && item.steps.length > 0
          ? 'the answer and the model solution steps'
          : 'the answer'
        : null;
  // Lead ruling 2026-12-01: say exactly what the recheck established for this item, from the
  // check's own record (each template writes it; services/maths tests tie it to the check).
  const engine = csChecked
    ? `The CS engine checked this item. Its record of what its recheck established: "${csCheck.notes ?? 'the answer was computed and a second method agreed.'}" It checked nothing else.`
    : checked
      ? `The maths engine has checked ${checked}, and nothing else.`
      : 'The maths engine has not checked this item.';
  // A CS item always says what its engine checked, so a correct computed answer is not reported
  // as unsupported (blind failures still go to individual review, lead ruling 2026-11-27).
  const engineNote = csChecked ? ['', engine] : [];
  // A hint nudges the method: what the engine checked backs it, not necessarily the specification
  // text. A new fact in it still needs a source (rule 7).
  const hint =
    typeof item.hint === 'string' && item.hint.trim() !== ''
      ? [
          '',
          `The hint is a method nudge, not a statement of the specification. ${engine} Judge the hint against ${checked ?? 'the quoted sources'}${checked ? ' and the quoted sources' : ''}. ${
            answerPath
              ? 'Report a problem only if the hint reveals the answer (wording), is not consistent with ' +
                (checked ?? 'the item') +
                ' (factual_error), or is not mathematically correct and suitable for the age group (factual_error or wording). A fact in the hint needs no quoted source, but check every fact in it for truth: report any you believe false or doubtful as factual_error. Do not report a hint as outside_specification only because its method is not described in the quoted sources.'
              : `Report a problem only if the hint reveals the answer (wording), is not consistent with ${checked ?? 'the item'} (factual_error), is not mathematically correct and suitable for the age group (factual_error or wording), or makes a new factual claim that ${checked ? 'the checked work does not show' : 'the quoted sources do not support'}; a new factual claim needs a quoted source like any other (unsupported_claim), even if the explanation repeats it. Do not report a hint as outside_specification or unsupported_claim only because its method is not described in the quoted sources.`
          } A method, picture or mnemonic in it is a strategy, not a claim, but most rely on a fact: if you list it, set content to "strategy" and put the fact it relies on in fact, leaving fact empty only if it relies on none.`,
        ]
      : [];
  // The explanation is never engine-checked: the reviewer checks it independently (Codex on #262).
  const explanation =
    typeof item.explanation === 'string' && item.explanation.trim() !== ''
      ? [
          '',
          answerPath
            ? 'The explanation has not been checked by the maths engine. Check it yourself, step by step, as independently as the rest of the item: a fact in it needs no quoted source, but check every fact in it for truth and report any you believe false or doubtful as factual_error; any step that gives a wrong value is a factual_error.'
            : 'The explanation has not been checked by the maths engine. Check it yourself, step by step, as independently as the rest of the item: any factual claim in it needs a quoted source (unsupported_claim), and any step that gives a wrong value is a factual_error.',
        ]
      : [];
  // any_order (#133): marking accepts reordered answers, so the reviewer must not ask for them.
  const order =
    item.answer?.any_order === true
      ? [
          '',
          'The answer has "any_order": true. Marking accepts products and sums in any order, a ' +
            'list of values in any order and an equation either way round, so do not report ' +
            'missing reordered versions of the accepted answers. Coordinates and inequalities ' +
            'are never reordered.',
        ]
      : [];
  // Declared standard facts (decision 0009) and decision-0008 definitions (lead's ruling for S4):
  // a matching claim is checked elsewhere (step 4b, or a person), so it is not "unsupported", but
  // a false or misapplied one is still an error, and anything neither cited nor declared still
  // needs a source.
  const allFacts = declaredFacts(item, standardResults, factRows);
  const ownCount = allFacts.filter((f) => !sharedName(f)).length;
  const resultCount = allFacts.filter((f) => f.resultId).length;
  const definition = item.needs_human_approval ? definitionOf(item) : null;
  const factLine = (f, i) =>
    f.resultId
      ? `${i + 1}. ${f.statement} (standard result ${f.resultId}; route: ${f.route})`
      : f.factRowId
        ? `${i + 1}. ${f.statement} (fact row ${f.factRowId}; approved by the owner)`
        : `${i + 1}. ${f.statement}`;
  const declared =
    allFacts.length || definition
      ? [
          '',
          ...(ownCount
            ? [
                'Declared standard facts (each is checked separately at step 4b, the fact check):',
                ...allFacts.slice(0, ownCount).map(factLine),
              ]
            : []),
          ...(resultCount
            ? [
                `Shared standard results this item relies on (each verified once for every item that uses it), numbered as declared facts${ownCount ? ' after the ones above' : ''}:`,
                ...allFacts.map(factLine).slice(ownCount, ownCount + resultCount),
              ]
            : []),
          ...(allFacts.length > ownCount + resultCount
            ? [
                `Fact rows this item relies on (each approved by the owner once for every item that uses it), numbered as declared facts${ownCount + resultCount ? ' after the ones above' : ''}:`,
                ...allFacts.map(factLine).slice(ownCount + resultCount),
              ]
            : []),
          ...(definition
            ? [
                `Declared standard definitions (decision 0008; this item is approved individually by a person): ${definition}`,
              ]
            : []),
          `A claim that matches a declared fact or definition${csChecked ? ', or is what the engine established,' : ''} is backed: if you list it, give that backing in backed_by and backed_ref, and it does not count against the item. A declared fact or standard result backs only the claim it states: one that does not itself state the claim does not back it. Still report factual_error if a declared fact or definition is false or misapplied here, and still report unsupported_claim for any claim that is neither cited nor declared${csChecked ? ' nor established by the engine' : ''}. A citation by location only does not count as citing a claim. List in facts_relied_on the numbers of the declared facts you relied on.`,
        ]
      : [];
  // Decision 0013 and the OCR ruling (2026-12-01): a board document cited by location only has
  // no quoted text by policy. It places the question in the specification; it is no reason to
  // fail the item, but it never backs a factual claim.
  const located = item.citations.some((c) => c.source_type === 'location');
  const location = located
    ? [
        '',
        'Some sources are cited by location only, by policy: the publisher does not allow its text to be quoted, so no quoted text is shown. Such a source shows where the topic sits in the specification. Its missing text is not grounds for outside_specification or unsupported_claim. It never supports a factual claim: only quoted sources, declared facts and definitions, and what the engine checked do.',
      ]
    : [];
  const sources = item.citations.map(
    (c, i) =>
      `${i + 1}. ${c.publisher}, ${c.title} (${c.document_ref}), ${c.location}; supports ${c.supports.join(', ')}:\n` +
      (c.source_type === 'location'
        ? '   (cited by location only, by policy; no quoted text)'
        : `   "${c.quote ?? '(no quote yet)'}"`),
  );
  return {
    system: systemFor(scope),
    prompt: [
      `Item:\n${JSON.stringify(shown, null, 2)}`,
      ...numbering,
      ...typed,
      ...engineNote,
      ...hint,
      ...explanation,
      ...order,
      ...declared,
      ...location,
      '',
      'Official sources:',
      ...sources,
    ].join('\n'),
  };
}

/** Audit notes for the declared facts the reviewer relied on ("relied on declared fact 1 (...)"). */
function relied(item, numbers, standardResults, factRows) {
  const facts = declaredFacts(item, standardResults, factRows);
  return numbers
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= facts.length)
    .map((n) => {
      const f = facts[n - 1];
      return sharedName(f)
        ? `relied on ${sharedName(f)} (declared fact ${n})`
        : `relied on declared fact ${n} (${f.statement})`;
    });
}

// Lead, 2026-12-08 (limit 4): the reviewer copies the words of the backing that state the claim
// (backing_quote); the pointer resolves only if those words are really in it. One normaliser, the
// quote checker's (normaliseText: spacing, curly quotes, dashes and minus signs, ligatures); case
// and words stay exact. At least MIN_BACKING_WORDS words, so a short common phrase cannot match.
export const MIN_BACKING_WORDS = 3;
const WORD_CHAR = /[\p{L}\p{N}_]/u;
const DIGIT = /\p{N}/u;

/** True if the copy of `wanted` at `at` in `source` starts and ends on whole words and numbers. */
function wholeAt(source, wanted, at) {
  const before = source[at - 1] ?? '';
  const after = source[at + wanted.length] ?? '';
  const afterNext = source[at + wanted.length + 1] ?? '';
  const first = wanted[0];
  const last = wanted[wanted.length - 1];
  if (WORD_CHAR.test(first) && WORD_CHAR.test(before)) return false;
  // A number starts at its sign, decimal point or thousands separator: "3" is not "-3" or "1.3".
  if (DIGIT.test(first) && /[-.,]/.test(before)) return false;
  if (WORD_CHAR.test(last) && WORD_CHAR.test(after)) return false;
  // "1" does not end "1.5" or "1,500"; a full stop after a number still ends the sentence.
  if (DIGIT.test(last) && /[.,]/.test(after) && DIGIT.test(afterNext)) return false;
  return true;
}

function quotedIn(text, words) {
  if (typeof text !== 'string' || typeof words !== 'string') return false;
  const wanted = normaliseText(words).replace(/\.$/, '');
  if (wanted.split(' ').filter(Boolean).length < MIN_BACKING_WORDS) return false;
  const source = normaliseText(text);
  for (let at = source.indexOf(wanted); at !== -1; at = source.indexOf(wanted, at + 1)) {
    if (wholeAt(source, wanted, at)) return true;
  }
  return false;
}

/**
 * What a problem's backed_by points at on this item, as an audit label ("declared_fact 2"), or
 * null if the pointer is missing, does not resolve, or does not contain the problem's
 * backing_quote. A quoted source needs quoted text: a citation by location only never backs a
 * claim. With `strategy`, only a verified standard result the item relies on can back it.
 */
export function backing(item, problem, { standardResults, factRows, strategy = false } = {}) {
  const ref = problem.backed_ref;
  const words = problem.backing_quote;
  const inRange = (list) => Number.isInteger(ref) && ref >= 1 && ref <= list.length;
  if (strategy && problem.backed_by !== 'declared_fact') return null;
  switch (problem.backed_by) {
    case 'declared_fact': {
      const facts = declaredFacts(item, standardResults, factRows);
      if (!inRange(facts)) return null;
      const f = facts[ref - 1];
      if ((strategy && !f.resultId) || !quotedIn(f.statement, words)) return null;
      return sharedName(f) ? `declared_fact ${ref} (${sharedName(f)})` : `declared_fact ${ref}`;
    }
    case 'definition': {
      const definition = item.needs_human_approval ? definitionOf(item) : null;
      return definition && quotedIn(definition, words) ? 'definition' : null;
    }
    case 'engine_record':
      return (item.verification?.checks ?? []).some(
        (c) => c.name === 'maths-engine' && c.result === 'pass' && quotedIn(c.notes, words),
      )
        ? 'engine_record'
        : null;
    case 'quoted_source': {
      const citations = item.citations ?? [];
      if (!inRange(citations)) return null;
      const c = citations[ref - 1];
      if (c.source_type === 'location') return null;
      return quotedIn(c.quote, words) ? `quoted_source ${ref}` : null;
    }
    default:
      return null;
  }
}

/** Runs the adversarial review for one item: { id, result, problems, check }. */
export async function runAdversarialReview(
  item,
  provider,
  { now = () => new Date(), standardResults, factRows, claimScope } = {},
) {
  const scope = claimScopeOf(claimScope);
  const {
    output,
    modelVersion,
    responseId = null,
  } = await provider.complete({
    ...reviewPrompt(item, { standardResults, factRows, claimScope: scope }),
    schema: REVIEW_SCHEMA,
    schemaName: 'adversarial_review',
  });
  const { problems: listed, confidence, facts_relied_on: reliedOn = [] } = output;
  // An unsupported_claim is not counted only when its backed_by points at something this item
  // really has (lead ruling 2026-12-01, #532); a missing or unresolved pointer counts as unbacked.
  // Lead ruling 2026-12-01 (#532): a computation that names no rule, definition or convention is
  // not a sourced fact; one that names a rule needs a backing like an unsupported_claim. A missing
  // rule field counts as naming one, so the model cannot skip it.
  // Lead ruling 2026-12-08 (#625): an unsupported_claim whose content is a bare computation is
  // treated the same way, and a strategy or mnemonic that encodes no fact is not a claim. A strategy
  // that encodes a fact needs that fact backed. A missing or unknown content counts as a fact, and
  // a strategy with no fact field counts as encoding one, so the model cannot skip either.
  const blank = (v) => typeof v === 'string' && v.trim() === '';
  // Lead review of #629: a bare computation names no rule and no fact; a bare strategy names
  // neither either, and only a hint or an explanation can hold one (elsewhere it is a fact).
  const strategyPart = (p) =>
    typeof p.part === 'string' && /^(hint|explanation)\b/i.test(p.part.trim());
  const content = (p) => {
    if (p.kind !== 'unsupported_claim' || !CONTENT.includes(p.content)) return 'fact';
    return p.content === 'strategy' && !strategyPart(p) ? 'fact' : p.content;
  };
  const pureComputation = (p) =>
    (p.kind === 'computation' || content(p) === 'computation') && blank(p.rule) && blank(p.fact);
  const bareStrategy = (p) => content(p) === 'strategy' && blank(p.fact) && blank(p.rule);
  const encodes = (p) =>
    content(p) === 'strategy' && typeof p.fact === 'string' && !blank(p.fact)
      ? ` encoding "${p.fact.trim()}"`
      : '';
  const needsSource = (p) =>
    (p.kind === 'unsupported_claim' && !pureComputation(p) && !bareStrategy(p)) ||
    (p.kind === 'computation' && !pureComputation(p));
  const backs = (p) =>
    backing(item, p, { standardResults, factRows, strategy: content(p) === 'strategy' });
  const backed = (p) => needsSource(p) && backs(p) !== null;
  // Answer-path mode (owner approved 2026-12-08): in the hint and the explanation a claim needs
  // no quote. Only the sourcing kinds are let through; a false, doubtful, wrong or badly worded
  // hint still counts.
  const acceptedUnquoted = (p) =>
    scope === 'answer-path' && needsSource(p) && strategyPart(p) && !backed(p);
  // Lead, 2026-12-09 (S4 pilot 3b, #745): a wrong option is not a claim the item makes, so in
  // answer-path mode a sourcing flag on one is not counted. Only a part that names a numbered
  // option other than the answer qualifies; a wrong option that is right (second_correct_option)
  // or false (factual_error) still counts.
  const wrongOption = (p) =>
    scope === 'answer-path' &&
    needsSource(p) &&
    !backed(p) &&
    Array.isArray(item.options) &&
    typeof item.answer?.option === 'number' &&
    (() => {
      const m =
        typeof p.part === 'string' && p.part.match(/^\s*(?:options?|distractor)\W*(\d+)\W*$/i);
      if (!m) return false;
      const n = Number(m[1]);
      return n < item.options.length && n !== item.answer.option;
    })();
  const exempt = (p) =>
    pureComputation(p) || bareStrategy(p) || backed(p) || acceptedUnquoted(p) || wrongOption(p);
  const problems = listed.filter((p) => !exempt(p));
  const label = (p) => (content(p) === 'fact' ? p.kind : content(p));
  const notCounted = listed.filter(exempt).map((p) => {
    if (p.kind === 'computation' && pureComputation(p))
      return `not counted: ${p.kind} (${p.part}): ${p.description}`;
    if (pureComputation(p))
      return `not counted: ${p.kind} (${p.part}) computation: ${p.description}`;
    if (bareStrategy(p)) return `not counted: strategy (${p.part}): ${p.description}`;
    if (acceptedUnquoted(p)) return `accepted without a quote (${p.part}): ${p.description}`;
    if (wrongOption(p))
      return `not counted: ${p.kind} on a wrong option (${p.part}): ${p.description}`;
    return `not counted: ${label(p)} (${p.part})${encodes(p)} backed by ${backs(p)} ("${p.backing_quote.replace(/\s+/g, ' ').trim()}"): ${p.description}`;
  });
  // A review with no counted problems passes whatever its stated confidence (lead ruling
  // 2026-12-01); the confidence is recorded for the person who approves the item.
  const result = problems.length === 0 ? 'pass' : 'fail';
  const uses = (p) =>
    p.kind === 'computation' && typeof p.rule === 'string' && p.rule.trim() !== ''
      ? ` (uses ${p.rule.trim()})`
      : '';
  const claimed = (p) =>
    needsSource(p) && p.backed_by && p.backed_by !== 'nothing'
      ? ` (claimed backing ${p.backed_by}${p.backed_ref ? ` ${p.backed_ref}` : ''} does not resolve)`
      : '';
  const found = problems.length
    ? problems
        .map(
          (p) =>
            `${p.kind} (${p.part}): ${p.description}${uses(p)}${encodes(p) ? ` (encodes "${p.fact.trim()}")` : ''}${claimed(p)}`,
        )
        .join('; ')
    : 'no problems found';
  return {
    id: item.id,
    result,
    problems,
    responseId,
    check: {
      name: 'adversarial-review',
      result,
      tool: `${provider.provider}:${provider.model}`,
      tool_version: modelVersion,
      at: stamp(now()),
      notes: [
        found,
        ...notCounted,
        ...relied(item, reliedOn, standardResults, factRows),
        ...(confidence === 'high' ? [] : [`confidence ${confidence}`]),
        ...(scope === 'strict' ? [] : [`claim scope ${scope}`]),
      ].join('; '),
    },
  };
}

/**
 * The review as the pipeline records it (lead ruling 2026-12-01, variance study): two separate
 * runs, which pass only if both pass. If they disagree the review fails as "reviewer unstable —
 * individual review". Both runs' notes are kept, each with the provider's response id, so a
 * later reader can see they were separate draws. One run alone is never a review pass.
 */
export async function runReviewTwice(
  item,
  provider,
  { now = () => new Date(), standardResults, factRows, claimScope } = {},
) {
  const runs = [];
  for (let i = 0; i < 2; i += 1)
    runs.push(
      await runAdversarialReview(item, provider, { now, standardResults, factRows, claimScope }),
    );
  const { result, notes, tool_version } = combineRuns(
    runs.map((r) => ({
      passed: r.result === 'pass',
      notes: r.check.notes,
      responseId: r.responseId,
      version: r.check.tool_version,
    })),
    { unstable: 'reviewer unstable — individual review' },
  );
  return {
    id: item.id,
    result,
    problems: runs.flatMap((r) => r.problems),
    runs,
    check: {
      ...runs[runs.length - 1].check,
      result,
      tool_version,
      notes,
    },
  };
}
