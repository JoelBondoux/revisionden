// Validates the content folder: schemas, unique ids, links between files, and maths answers.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createValidators } from './schemas.mjs';
import {
  ENGINE_COMPUTED_METHODS,
  ENGINE_SOLUTION_METHODS,
  liveExpectedAnswer,
} from '../../packages/core/src/live-expected.ts';
import { learnLinkErrors } from './learn-links.mjs';
import { hintErrors } from './hint-check.mjs';
import { diagramErrors, pairErrors } from './diagrams/rules.mjs';
import { factHash, factTableErrors } from './fact-tables.mjs';
import { controlCharacters, isTwoRunPass, isTwoRunReviewPass } from '../verify/record.mjs';
import {
  roundingOf,
  showsRounding,
  inForm,
  standardForm,
  withMinus,
} from '../../packages/core/src/answer-format.ts';

const FOLDERS = {
  subjects: 'subjects',
  topicTrees: 'topic-trees',
  items: 'items',
  markSchemes: 'mark-schemes',
  diagrams: 'diagrams',
  learnLinks: 'learn-links',
  standardResults: 'standard-results',
  factTables: 'fact-tables',
};
const SCHEMA_FOR = {
  subjects: 'subject',
  topicTrees: 'topicTree',
  items: 'item',
  markSchemes: 'markScheme',
  diagrams: 'diagram',
  learnLinks: 'learnLinks',
  standardResults: 'standardResults',
  factTables: 'factTable',
};
const MAX_QUOTE_WORDS = 50;
const FORBIDDEN_FILES = /\.(pdf|png|jpe?g|gif|webp|bmp|tiff?|heic|docx?)$/i;
const MATHS_TYPES = new Set(['numeric', 'worked_maths', 'area_model', 'balance']);
// Items whose answer the maths engine works out: the maths types, and multiple choice that carries
// engine claims for its options (S7, verify.mode: "matrix").
const engineWorked = (item) =>
  MATHS_TYPES.has(item.type) || (item.type === 'multiple_choice' && item.verify !== undefined);
// Verify methods whose answer is a list of solutions, not one expression.
const SOLUTION_METHODS = new Set(ENGINE_SOLUTION_METHODS);
// A-Level methods the engine works out from the function itself (services/maths: calculus.py,
// functions.py, partial_fractions.py, coordinate.py, sequences.py, trigonometry.py, differential.py, vectors.py).
// The verify block is sent as it is, under kind = method. F47: one list, in packages/core
// (live-expected.ts), shared with live marking.
const COMPUTED_METHODS = new Set(ENGINE_COMPUTED_METHODS);

async function filesUnder(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true, recursive: true });
    return entries
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath ?? e.path, e.name))
      .sort();
  } catch {
    return [];
  }
}

const jsonFiles = async (dir) => (await filesUnder(dir)).filter((f) => f.endsWith('.json'));

/** Reads every JSON file under the content folders. Item files hold arrays of items. */
export async function loadContent(root) {
  const content = {
    subjects: [],
    topicTrees: [],
    items: [],
    markSchemes: [],
    diagrams: [],
    learnLinks: [],
    standardResults: [],
    factTables: [],
    loadErrors: [],
  };
  for (const path of (await filesUnder(root)).filter((f) => FORBIDDEN_FILES.test(f))) {
    content.loadErrors.push({
      file: relative(root, path),
      message: 'do not commit copies of documents or raster images; link to the source instead',
    });
  }
  for (const [kind, folder] of Object.entries(FOLDERS)) {
    for (const path of await jsonFiles(join(root, folder))) {
      const file = relative(root, path);
      let data;
      try {
        data = JSON.parse(await readFile(path, 'utf8'));
      } catch (err) {
        content.loadErrors.push({ file, message: `invalid JSON: ${err.message}` });
        continue;
      }
      if (kind !== 'items') {
        content[kind].push({ file, data });
      } else if (!Array.isArray(data)) {
        content.loadErrors.push({ file, message: 'must contain a JSON array of items' });
      } else {
        content.items.push(...data.map((item) => ({ file, data: item })));
      }
    }
  }
  return content;
}

/** SHA-256 (hex) of a standard result's statement; items store it in verification.relies_on_hashes. */
export function statementHash(result) {
  return createHash('sha256').update(result.statement, 'utf8').digest('hex');
}

/** The shared standard results under root/standard-results, as a Map of id to result. */
export async function loadStandardResults(root) {
  const map = new Map();
  for (const path of await jsonFiles(join(root, FOLDERS.standardResults))) {
    const data = JSON.parse(await readFile(path, 'utf8'));
    for (const r of data.results ?? []) map.set(r.id, { ...r, subject: data.subject });
  }
  return map;
}

// A quoted standard result is backed only by DfE or gov.uk documents, never a board's formula
// sheet or specification (lead ruling 2026-12-01).
export const isOfficialQuote = (c) =>
  Boolean(c.quote) &&
  !isBoardOwnedCitation(c) &&
  (/^(dfe|department for education|ofqual)$/i.test(c.publisher ?? '') ||
    (URL.canParse(c.url) && /(^|\.)gov\.uk$/i.test(new URL(c.url).hostname)));

// What a verified result needs, by route (lead ruling 2026-12-01). Every route ends with the
// owner's one-batch sign-off of the results list (human-approval). A quote also needs the two-run
// model check that the quote states the result with nothing added; an engine proof replaces it.
const ROUTE_CHECKS = {
  quote: ['quote-check', 'quote-states-result', 'human-approval'],
  engine: ['maths-engine', 'human-approval'],
  'fact-check': ['fact-check', 'human-approval'],
  definition: ['human-approval'],
};

/** Shared standard results and the items that rely on them (S4 declaration pass). */
function standardResultErrors(content) {
  const errors = [];
  const subjects = new Set(content.subjects.map(({ data }) => data.id));
  const results = new Map();
  for (const { file, data } of content.standardResults ?? []) {
    if (!subjects.has(data.subject)) {
      errors.push({ file, message: `unknown subject ${data.subject}` });
    }
    for (const r of data.results) {
      const fail = (message) => errors.push({ file, id: r.id, message });
      if (!r.id.startsWith(`${data.subject}-result-`)) {
        fail(`a standard result id must start with ${data.subject}-result-`);
      }
      if (results.has(r.id)) fail(`standard result ${r.id} is declared more than once`);
      results.set(r.id, r);
      if (r.route === 'definition' && r.needs_human_approval !== true) {
        fail('a definition needs needs_human_approval: true (individual approval)');
      }
      if (r.route === 'engine' && !r.engine)
        fail('an engine result needs an engine proof (engine)');
      if (r.route === 'quote' && !(r.citations ?? []).some(isOfficialQuote)) {
        fail('the quote route needs a quoted DfE or gov.uk citation');
      }
      for (const c of r.citations ?? []) citationRuleErrors(c).forEach(fail);
      if (r.verification.status === 'verified') {
        for (const c of r.verification.checks.filter((c) => c.result === 'fail')) {
          fail(`a verified standard result has a failed ${c.name} check`);
        }
      }
      if (r.verification.status === 'verified') {
        for (const check of ROUTE_CHECKS[r.route] ?? []) {
          const ok = r.verification.checks.some((c) =>
            check === 'quote-states-result'
              ? isTwoRunPass(c, check)
              : c.name === check && c.result === 'pass',
          );
          if (!ok) fail(`a verified ${r.route} result needs a passing ${check} check`);
        }
      }
    }
  }
  for (const { file, data: item } of content.items) {
    const fail = (message) => errors.push({ file, id: item.id, message });
    const relies = item.relies_on ?? [];
    const hashes = item.verification?.relies_on_hashes ?? {};
    for (const id of Object.keys(hashes)) {
      if (!relies.includes(id)) fail(`stores a hash for ${id}, which it does not rely on`);
    }
    for (const id of relies) {
      const r = results.get(id);
      if (!r) {
        fail(`relies on unknown standard result ${id}`);
        continue;
      }
      if (item.verification?.status !== 'verified') continue;
      if (r.verification.status !== 'verified') fail(`relies on ${id}, which is not verified`);
      if (!hashes[id]) fail(`no stored hash for ${id}; re-run the review`);
      else if (hashes[id] !== statementHash(r)) {
        fail(`standard result ${id} has changed since it was checked; re-run the review`);
      }
    }
  }
  return errors;
}

/**
 * Items that rely on fact rows (lead 2026-12-11), by row id in relies_on_facts and pinned by
 * statement hash in verification.relies_on_fact_hashes. A row must exist and must not be held
 * (no question may use a held row); a stored hash must match the row's current statement, so a
 * reworded row makes the item stale; and a verified item needs every row verified (a verified row
 * carries the owner's approval) and pinned.
 */
function factRowLinkErrors(content) {
  const rows = new Map(
    (content.factTables ?? []).flatMap(({ data }) => (data?.rows ?? []).map((r) => [r.id, r])),
  );
  const errors = [];
  for (const { file, data: item } of content.items) {
    const fail = (message) => errors.push({ file, id: item.id, message });
    const ids = Array.isArray(item.relies_on_facts) ? item.relies_on_facts : [];
    const hashes = item.verification?.relies_on_fact_hashes ?? {};
    for (const id of Object.keys(hashes)) {
      if (!ids.includes(id)) fail(`stores a hash for fact row ${id}, which it does not rely on`);
    }
    for (const id of ids) {
      const row = rows.get(id);
      if (!row) {
        fail(`relies on unknown fact row ${id}`);
        continue;
      }
      if (row.held === true) fail(`relies on fact row ${id}, which is held and may not be used`);
      if (hashes[id] && hashes[id] !== factHash(row.statement)) {
        fail(`fact row ${id} has changed since it was checked; re-run the review`);
      }
      if (item.verification?.status !== 'verified') continue;
      if (row.verification?.status !== 'verified')
        fail(`relies on fact row ${id}, which is not verified`);
      if (!hashes[id]) fail(`no stored hash for fact row ${id}; re-run the review`);
    }
  }
  return errors;
}

function* walkTopics(nodes) {
  for (const node of nodes ?? []) {
    yield node;
    yield* walkTopics(node.children);
  }
}

function schemaErrors(content, validators) {
  const errors = [];
  for (const [kind, schema] of Object.entries(SCHEMA_FOR)) {
    for (const { file, data } of content[kind] ?? []) {
      const validate = validators[schema];
      if (!validate(data)) {
        for (const e of validate.errors) {
          const where = e.instancePath || '(root)';
          const extra = e.params?.missingProperty ?? e.params?.additionalProperty ?? '';
          errors.push({ file, id: data?.id, message: `${where} ${e.message} ${extra}`.trim() });
        }
      }
      // Said here, with the schema errors, because validation stops at them: the schema refuses a
      // mode in verify.domain, and this is the message that says what to write instead.
      if (kind === 'items') {
        for (const message of modeErrors(data ?? {})) errors.push({ file, id: data?.id, message });
      }
    }
  }
  return errors;
}

/**
 * The learning points a leaf topic declares, as a Map of id to tier (S4, lead ruling 2026-12-01).
 * Each id starts with the topic id and "-lp-", is listed once, and on a higher-only topic every
 * point is tier "higher". Foundation is every point without tier "higher"; an item's own tier can
 * only be "higher" (schema), so it can never widen its learning point.
 */
function learningPoints(node, file, errors) {
  const map = new Map();
  for (const point of node.learning_points) {
    const fail = (message) => errors.push({ file, id: node.id, message });
    if (!point.id.startsWith(`${node.id}-lp-`)) {
      fail(`learning point ${point.id} must start with ${node.id}-lp-`);
    }
    if (map.has(point.id)) fail(`learning point ${point.id} is listed twice`);
    if (node.higher_only && point.tier !== 'higher') {
      fail(`${node.id} is higher only, so learning point ${point.id} needs tier "higher"`);
    }
    map.set(point.id, point.tier ?? null);
  }
  return map;
}

/**
 * A-Level-only flags (lead, 2026-12-09, for S9's A-Level Physics tree): a leaf or learning point may
 * be a_level_only only in an A-Level subject's tree; every learning point of an A-Level-only leaf is
 * A-Level only too (as with higher_only); and a tree with any such flag records where the flags
 * came from and whether a person has checked them in level_flags.
 */
function levelErrors(content) {
  const errors = [];
  const levels = new Map(content.subjects.map(({ data }) => [data.id, data.level]));
  for (const { file, data: tree } of content.topicTrees) {
    const level = levels.get(tree.subject);
    const fail = (id, message) => errors.push({ file, id, message });
    let flagged = false;
    for (const node of walkTopics(tree.topics)) {
      const points = node.learning_points ?? [];
      const marked = [node.a_level_only ? node.id : null]
        .concat(points.filter((p) => p.a_level_only).map((p) => p.id))
        .filter(Boolean);
      if (marked.length) flagged = true;
      if (marked.length && level !== 'A-Level') {
        for (const id of marked) {
          fail(id, `${id} is A-Level only, but ${tree.subject} is a ${level} subject`);
        }
      }
      if (node.a_level_only) {
        for (const p of points.filter((p) => !p.a_level_only)) {
          fail(node.id, `${node.id} is A-Level only, so learning point ${p.id} needs a_level_only`);
        }
      }
    }
    if (flagged && !tree.level_flags) {
      fail(tree.id, `${tree.id} has A-Level-only topics, so it needs level_flags`);
    }
  }
  return errors;
}

/** Every topic node with whether it, or an ancestor, is combined only or separate only. */
function* walkWithFlags(nodes, inherited = { combined: false, separate: false }) {
  for (const node of nodes) {
    const flags = {
      combined: inherited.combined || node.combined_only === true,
      separate: inherited.separate || node.separate_only === true,
    };
    yield { node, flags };
    if (node.children) yield* walkWithFlags(node.children, flags);
  }
}

/**
 * Combined Science (docs/design/combined-science-schema.md). A subject with draws_on is built
 * from other subjects' trees and has none of its own; combined_only topics are in Combined
 * Science but in no separate science, and cite the combined document.
 */
function combinedErrors(content) {
  const errors = [];
  const subjects = new Map(content.subjects.map(({ file, data }) => [data.id, { file, data }]));
  const treesBySubject = new Map();
  for (const { data } of content.topicTrees) {
    if (!treesBySubject.has(data.subject)) treesBySubject.set(data.subject, new Set());
    treesBySubject.get(data.subject).add(data.board);
  }
  const drawnOn = new Set();
  for (const { file, data: subject } of content.subjects) {
    if (!subject.draws_on) continue;
    const fail = (message) => errors.push({ file, id: subject.id, message });
    for (const id of subject.draws_on) {
      drawnOn.add(id);
      if (id === subject.id) {
        fail(`${subject.id} may not draw on itself`);
        continue;
      }
      const other = subjects.get(id)?.data;
      if (!other) {
        fail(`${subject.id} draws on ${id}, which does not exist`);
        continue;
      }
      if (other.level !== subject.level) {
        fail(`${id} is ${other.level}, not ${subject.level}`);
      }
      if (other.draws_on) fail(`${id} draws on other subjects itself, so it cannot be drawn on`);
      for (const board of subject.boards) {
        if (!treesBySubject.get(id)?.has(board.board)) {
          fail(`${id} has no ${board.board} topic tree`);
        }
        const offered = new Set(other.boards.find((b) => b.board === board.board)?.tiers ?? []);
        for (const tier of board.tiers ?? []) {
          if (!offered.has(tier)) fail(`tier ${tier} on ${board.board} is not offered by ${id}`);
        }
      }
    }
  }
  for (const { file, data: tree } of content.topicTrees) {
    const fail = (id, message) => errors.push({ file, id, message });
    if (subjects.get(tree.subject)?.data.draws_on) {
      fail(tree.id, `${tree.subject} draws on other subjects, so it has no topic tree`);
    }
    let hasCombinedOnly = false;
    for (const { node, flags } of walkWithFlags(tree.topics)) {
      if (!flags.combined) continue;
      hasCombinedOnly = true;
      if (flags.separate) fail(node.id, `${node.id} is both combined only and separate only`);
      for (const point of node.learning_points ?? []) {
        if (point.separate_only) {
          fail(node.id, `learning point ${point.id} is separate only under a combined only topic`);
        }
      }
      const url = tree.combined_specification?.url;
      if (!node.children && url && !node.citations.some((c) => c.url === url)) {
        fail(node.id, `${node.id} is combined only, so it needs a citation of ${url}`);
      }
    }
    if (!hasCombinedOnly) continue;
    if (!drawnOn.has(tree.subject)) {
      fail(tree.id, `no subject draws on ${tree.subject}, so it can have no combined only topics`);
    }
    if (!tree.combined_specification) {
      fail(tree.id, `${tree.id} has combined only topics, so it needs combined_specification`);
    }
  }
  return errors;
}

function linkErrors(content) {
  const errors = [];
  const seen = new Map();
  const claim = (id, file) => {
    if (seen.has(id)) {
      errors.push({ file, id, message: `duplicate id ${id} (also in ${seen.get(id)})` });
    } else {
      seen.set(id, file);
    }
  };
  const subjects = new Set();
  const topics = new Map();
  const points = new Map();
  const markSchemes = new Set();
  const diagrams = new Map();

  for (const { file, data } of content.subjects) {
    claim(data.id, file);
    subjects.add(data.id);
  }
  const schemeLevels = new Map();
  for (const { file, data } of content.markSchemes) {
    claim(data.id, file);
    markSchemes.add(data.id);
    if (data.levels) schemeLevels.set(data.id, new Set(data.levels.map((l) => l.level)));
  }
  for (const { file, data } of content.diagrams ?? []) {
    claim(data.id, file);
    diagrams.set(data.id, data);
    for (const message of diagramErrors(data)) errors.push({ file, id: data.id, message });
  }
  for (const { file, data } of content.topicTrees) {
    claim(data.id, file);
    if (!subjects.has(data.subject)) {
      errors.push({ file, id: data.id, message: `subject ${data.subject} does not exist` });
    }
    for (const node of walkTopics(data.topics)) {
      claim(node.id, file);
      topics.set(node.id, { leaf: !node.children, tree: data });
      if (node.learning_points) points.set(node.id, learningPoints(node, file, errors));
    }
  }
  for (const { file, data: item } of content.items) {
    claim(item.id, file);
    const topic = topics.get(item.topic);
    const fail = (message) => errors.push({ file, id: item.id, message });
    if (!topic) fail(`topic ${item.topic} does not exist`);
    else if (!topic.leaf) fail(`topic ${item.topic} must be a leaf topic`);
    // S8 (lead ruling 2026-12-08): Higher-only flags read from page images are provisional until
    // a person has checked them, and until then nothing in that tree is released.
    if (topic?.tree.tier_flags === 'provisional' && item.verification?.status === 'verified') {
      fail(`the tier flags of ${topic.tree.id} are provisional, so its items stay draft`);
    }
    // Lead, 2026-12-09 (S9): A-Level-only flags read from bold text wait for a person's check the
    // same way.
    if (
      topic?.tree.level_flags?.status === 'provisional' &&
      item.verification?.status === 'verified'
    ) {
      fail(`the level flags of ${topic.tree.id} are provisional, so its items stay draft`);
    }
    // Once a topic declares its learning points, every item names one of them (S4 tiers).
    const declared = points.get(item.topic);
    if (declared && !item.learning_point) {
      fail(`topic ${item.topic} declares learning points, so the item needs one`);
    } else if (declared && !declared.has(item.learning_point)) {
      fail(`learning point ${item.learning_point} is not declared on topic ${item.topic}`);
    }
    if (item.mark_scheme_ref && !markSchemes.has(item.mark_scheme_ref)) {
      fail(`mark scheme ${item.mark_scheme_ref} does not exist`);
    }
    if (item.exemplars) {
      const scheme = schemeLevels.get(item.mark_scheme_ref);
      for (const e of item.exemplars) {
        if (scheme && !scheme.has(e.level)) {
          fail(`exemplar level ${e.level} is not in ${item.mark_scheme_ref}`);
        }
      }
    }
    if (item.diagram_ref) {
      const diagram = diagrams.get(item.diagram_ref);
      if (diagram) pairErrors(item, diagram).forEach(fail);
      else fail(`diagram ${item.diagram_ref} does not exist`);
    }
    if (item.type === 'multiple_choice' && item.answer.option >= item.options.length) {
      fail(`answer option ${item.answer.option} is not one of the ${item.options.length} options`);
    }
    if (engineWorked(item) && !item.checked_by.includes('maths-engine')) {
      fail('checked_by must include maths-engine for maths items');
    }
    if (item.type === 'multiple_choice' && item.verify) {
      if (item.verify.options.length !== item.options.length) {
        fail(`verify.options needs claims for each of the ${item.options.length} options`);
      }
    }
    codeErrors(item).forEach(fail);
    hintErrors(item).forEach(fail);
    if (item.type === 'numeric') {
      [
        ...roundingErrors(item),
        ...formErrors(item),
        ...alsoAcceptErrors(item),
        ...bearingErrors(item),
      ].forEach(fail);
    }
    if (item.type === 'worked_maths') workedFormErrors(item).forEach(fail);
    if (item.type === 'balance') {
      const original = content.items.find((r) => r.data.id === item.source)?.data;
      if (
        !original ||
        original.topic !== item.topic ||
        item.prompt !== (original.prompt ?? original.front) ||
        item.prompt !== 'Solve ' + item.verify.equation ||
        item.verify.method !== 'solve' ||
        item.verify.variable !== 'x' ||
        item.answer.solutions?.length !== 1 ||
        'x = ' + item.answer.solutions[0] !==
          (original.back ?? 'x = ' + original.answer?.solutions?.[0])
      )
        fail('balance step must match its source equation and answer');
    }
    if (item.type === 'area_model') areaModelErrors(item).forEach(fail);
    if (item.type === 'worked_maths' || item.type === 'balance') {
      const wants = SOLUTION_METHODS.has(item.verify.method) ? 'solutions' : 'expression';
      if (!(wants in item.answer))
        fail(`verify method ${item.verify.method} needs answer.${wants}`);
    }
  }
  return errors;
}

// Area model items (lesson pilot W8). The same rules as packages/core/src/interactive/area-model.ts
// (scope A: b and c positive and the quadratic factorises); kept here so the CLI needs no build.
const areaPairs = (c) => {
  const pairs = [];
  for (let p = 1; p * p <= c; p += 1) if (c % p === 0) pairs.push([p, c / p]);
  return pairs;
};
const areaQuadratic = ({ b, c }) => `x^2 + ${b === 1 ? 'x' : `${b}x`} + ${c}`;

/** The pair must split the middle term (multiply to c, add to b), smaller number first. */
function areaModelErrors(item) {
  const { quadratic, answer } = item;
  const [p, q] = answer.pair;
  const right = areaPairs(quadratic.c).find(([a, b]) => a + b === quadratic.b);
  if (!right) return [`${areaQuadratic(quadratic)} does not factorise with whole numbers`];
  if (p > q) return [`answer pair ${p}, ${q} must be written smaller number first`];
  if (p !== right[0] || q !== right[1]) {
    return [
      `answer pair ${p}, ${q} does not make ${areaQuadratic(quadratic)}: use ${right[0]}, ${right[1]}`,
    ];
  }
  return [];
}

// Words for an accuracy ("2 decimal places", "3 s.f.", "the nearest whole number").
const ACCURACY = /decimal place|significant figure|nearest whole number|\bd\.p\.|\bs\.f\./i;
// The question asks for the answer itself to be rounded: "give / write your answer (correct) to",
// "give the positive solution correct to", "round 7.8463 to", "your answer to 1 d.p.". Accuracy
// words about the working or a given measurement ("by rounding each number to 1 significant
// figure", "a mass is 4.6 kg, correct to 1 decimal place") do not count.
const ASKS_FOR_ROUNDING =
  /\b(?:give|write|leave|round|answers?)\b[^.?!]*?\bto\b[^.?!]*?(?:decimal place|significant figure|nearest whole number|\bd\.p\.|\bs\.f\.)/i;

/** The stored value with its sign changed, as written ("4" -> "-4", "-2.5" -> "2.5"). */
const negated = (value) => (value.startsWith('-') ? value.slice(1) : `-${value}`);

/**
 * F53 (owner ruling): answer.also_accept lists other values marked right with a note. For now each
 * must be exactly the negative of answer.value, written the same way ("-4" for "4").
 */
export function alsoAcceptErrors(item) {
  const value = String(item.answer.value).trim();
  return (item.answer.also_accept ?? [])
    .filter((entry) => String(entry.value).trim() !== negated(value) || Number(value) === 0)
    .map(
      (entry) =>
        `answer.also_accept value ${entry.value} must be the negative of answer.value ${value} (${negated(value)})`,
    );
}

// The question asks for a bearing itself, not for a length on a journey that has bearings.
const ASKS_FOR_BEARING =
  /\b(?:work out|find|calculate|write down|state|give|what is)\s+(?:the|its|their)\s+bearing\b/i;

/** Owner ruling 2026-12-29: a bearing is asked for and shown with three figures (035°). */
function bearingErrors(item) {
  const { value, unit, bearing } = item.answer;
  if (!bearing) {
    return ASKS_FOR_BEARING.test(item.prompt)
      ? ['the question asks for a bearing: set answer.bearing to true']
      : [];
  }
  if (unit !== '°' || !/^(0|[1-9]\d*)$/.test(value) || Number(value) > 360) {
    return ['a bearing answer is a whole number from 0 to 360 with the unit °'];
  }
  return Number(value) < 100 && !/three[- ]figure/i.test(item.prompt)
    ? ['the bearing is under 100°: the question must ask for three figures']
    : [];
}

/** A rounded numeric answer: the question says so, the answer says how, and its value is written so. */
function roundingErrors(item) {
  const rounding = roundingOf(item.answer);
  if (!rounding) {
    // A decimal point (7.8463) is not the end of a sentence.
    return ASKS_FOR_ROUNDING.test(item.prompt.replace(/(\d)\.(?=\d)/g, '$1'))
      ? ['the question asks for rounding: set answer.decimal_places or answer.significant_figures']
      : [];
  }
  const errors = [];
  if (!ACCURACY.test(item.prompt)) {
    errors.push('answer asks for rounding but the question does not say what to round to');
  }
  if (!showsRounding(item.answer.value, rounding)) {
    const how =
      rounding.decimal_places !== undefined
        ? `${rounding.decimal_places} decimal places`
        : `${rounding.significant_figures} significant figures`;
    errors.push(`answer.value ${item.answer.value} is not written to ${how}`);
  }
  return errors;
}

// The question asks for the answer in a form: "give / write / express your answer ... in its
// simplest form", "... as a fraction", "... in standard form", "write 360 in index form". Words
// about the question ("0.00045 is written in standard form as A × 10^n. Find n") do not count.
// The most specific form wins: "as an improper fraction in its simplest form" is an improper
// fraction, and "as a fraction in its simplest form" a simplest fraction.
const ASKS_FOR_FORM = [
  ['improper_fraction', /improper fraction/],
  ['simplest_fraction', /simplest form|lowest terms/],
  ['standard_form', /standard form/],
  ['index_form', /index form/],
  ['fraction', /\bas an? (?:improper )?fraction/],
].map(([form, words]) => [
  form,
  new RegExp(`\\b(?:give|write|express|leave|answers?)\\b[^.?!]*?(?:${words.source})`, 'i'),
]);
const FRACTION_FORMS = new Set(['fraction', 'simplest_fraction', 'improper_fraction']);

/** The form a question asks its answer in, or null. */
function askedForm(prompt) {
  // A decimal point (0.375) or the dots of a recurring decimal (0.2727...) end no sentence.
  const text = prompt.replace(/(\d)\.(?=\d)/g, '$1').replace(/\.{3}|…/g, '');
  return ASKS_FOR_FORM.find(([, asks]) => asks.test(text))?.[0] ?? null;
}

/**
 * One field, one meaning: verify.mode switches the maths engine's mode (complex); verify.domain is
 * a set of values (the interval an inverse or an integral is meant on). A mode written in
 * verify.domain is refused, with where it goes.
 */
export function modeErrors(item) {
  const domain = item.verify?.domain;
  if (typeof domain !== 'string') return [];
  return [`verify.domain is a set of values, not a mode: write verify.mode: "${domain}"`];
}

/** A numeric answer in a form: the question asks for it, the answer says so, and is in it. */
function formErrors(item) {
  const asked = askedForm(item.prompt);
  const { form } = item.answer;
  const errors = [];
  if (asked && form !== asked) {
    errors.push(`the question asks for ${asked.replace('_', ' ')}: set answer.form to "${asked}"`);
  }
  if (!form) return errors;
  if (!asked) errors.push(`answer.form is ${form} but the question does not ask for it`);
  if (!inForm(item.answer.value, form)) {
    errors.push(`answer.value ${item.answer.value} is not written as a ${form}`);
  }
  const rounded = ['tolerance', 'decimal_places', 'significant_figures'].some(
    (key) => item.answer[key] !== undefined,
  );
  if (FRACTION_FORMS.has(form) && rounded) {
    errors.push('a fraction answer cannot also set tolerance or rounding');
  }
  return errors;
}

/**
 * A worked answer may set answer.form (not required: "simplest form" for 3x + 10 is no fraction
 * form); when it does, the answer is written in it and verify.form is not set as well.
 */
function workedFormErrors(item) {
  const { form, expression, solutions } = item.answer;
  if (!form) return [];
  const errors = [];
  if (item.verify.form) errors.push('set either answer.form or verify.form, not both');
  if (expression !== undefined && !inForm(expression, form)) {
    errors.push(`answer.expression ${expression} is not written as a ${form}`);
  }
  for (const solution of solutions ?? []) {
    if (!inForm(solution, form)) errors.push(`solution ${solution} is not written as a ${form}`);
  }
  return errors;
}

const wordCount = (text) => text.trim().split(/\s+/).length;

// Decision 0013: Pearson's terms reserve text and data mining and AI training, so a Pearson
// document (by publisher or by web address) is cited by location only, never quoted. Lead ruling
// 2026-12-01 (docs/research/ocr-terms-2026-11.md): OCR grants no permission to republish its
// specifications, so OCR documents are cited the same way. Lead ruling 2026-12-08 (S8,
// docs/research/aqa-terms-2026-12.md): AQA's terms forbid download or storage beyond personal use
// and any AI-related use, so AQA documents are cited the same way too.
const BOARD_PUBLISHER = /pearson|edexcel|\bocr\b/i;
const BOARD_HOST = /(^|\.)(pearson\.com|ocr\.org\.uk)$/i;
const AQA_PUBLISHER = /\baqa\b/i;
const AQA_HOST = /(^|\.)aqa\.org\.uk$/i;
const hostMatches = (c, pattern) => URL.canParse(c.url) && pattern.test(new URL(c.url).hostname);
const isAqaCitation = (c) => AQA_PUBLISHER.test(c.publisher ?? '') || hostMatches(c, AQA_HOST);
export function isBoardOwnedCitation(c) {
  if (BOARD_PUBLISHER.test(c.publisher ?? '') || hostMatches(c, BOARD_HOST)) return true;
  return isAqaCitation(c);
}
const isLocation = (c) => c.source_type === 'location';

/** Every citations array in a piece of content, with the parts it belongs to. */
function citationsOf(kind, data) {
  if (kind === 'topicTrees') {
    return [...walkTopics(data.topics)].filter((n) => !n.children).flatMap((n) => n.citations);
  }
  return data.citations;
}

// Pipeline steps from docs/VERIFICATION.md section 3 that verified content must have passed.
function requiredChecks(kind, data) {
  if (kind !== 'items') return ['quote-check', 'schema'];
  // Extended answers have no single answer: blind marking of three exemplars replaces it.
  const blind = data.type === 'extended_answer' ? 'blind-marking' : 'blind-answer';
  const checks = ['grounded-writing', 'quote-check', blind, 'adversarial-review', 'schema'];
  if (engineWorked(data)) checks.push('maths-engine');
  // Exact checks (scripts/verify/exact) for the facts an item names in its exact block.
  if (data.exact?.quantity) checks.push('units');
  if (data.exact?.chemical_equation) checks.push('chemical-equation');
  if (data.exact?.equation_sheet) checks.push('equation-sheet');
  return checks;
}

function verificationErrors(kind, file, data) {
  const errors = [];
  const fail = (message) => errors.push({ file, id: data.id, message });
  const { verification } = data;
  if (verification.status !== 'verified') return errors;
  if (kind === 'items' && data.type === 'extended_answer') {
    const bands = new Set((data.exemplars ?? []).map((e) => e.band));
    if (!['top', 'middle', 'low'].every((b) => bands.has(b))) {
      fail('verified extended answers need exemplars for the top, middle and low bands');
    }
  }
  if (citationsOf(kind, data).some((c) => !c.quote && !isLocation(c))) {
    fail('verified content needs a quote in every citation');
  }
  if (!verification.reviewed_by) fail('verified content needs reviewed_by (a reviewer role)');
  const passed = (name) => verification.checks.some((c) => c.name === name && c.result === 'pass');
  // Lead ruling 2026-12-01 (docs/VERIFICATION.md): the review must have passed under the two-run
  // rule; a pass recorded from one run is checked again before the item is verified.
  if (
    kind === 'items' &&
    passed('adversarial-review') &&
    !verification.checks.some(isTwoRunReviewPass)
  ) {
    fail(
      'verified items need a two-run adversarial review pass ("2 of 2 runs passed."); check a single-run pass again first',
    );
  }
  // Decision 0009: a fact that fails the fact-check keeps the item for individual review, so a
  // failed fact-check is allowed only with needs_human_approval and a passing human-approval.
  const factFailAllowed = data.needs_human_approval === true && passed('human-approval');
  for (const c of verification.checks.filter((c) => c.result === 'fail')) {
    if (c.name === 'fact-check') {
      if (!factFailAllowed) {
        fail('a failed fact-check needs needs_human_approval and a passing human-approval check');
      }
    } else fail(`verified content has a failed ${c.name} check`);
  }
  if (kind === 'items' && data.facts?.length) {
    if (!verification.checks.some((c) => c.name === 'fact-check')) {
      fail('a verified item with facts needs a fact-check check (decision 0009)');
    }
  }
  for (const name of requiredChecks(kind, data)) {
    if (!passed(name)) fail(`verified content needs a passing ${name} check`);
  }
  if (data.needs_human_approval === true) {
    if (!passed('human-approval')) {
      fail('needs_human_approval items need a passing human-approval check');
    }
  } else if (kind === 'items' && data.type === 'extended_answer') {
    if (!passed('human-approval')) {
      fail('extended answers need a passing human-approval check (never batch sampling)');
    }
  } else if (!passed('human-approval') && !passed('batch-sample')) {
    fail('verified content needs a passing human-approval or batch-sample check');
  }
  return errors;
}

/** The rules every citation follows, wherever it appears. */
function citationRuleErrors(c) {
  const errors = [];
  if (isLocation(c) && (c.quote || c.retrieved_at || c.sha256)) {
    errors.push('a location citation has no quote, retrieved_at or sha256');
  }
  if (isBoardOwnedCitation(c) && (!isLocation(c) || c.quote)) {
    errors.push(
      isAqaCitation(c)
        ? 'AQA sources are cited by location only, with no quote (lead ruling 2026-12-08)'
        : 'Pearson and OCR sources are cited by location only, with no quote (decision 0013)',
    );
  }
  if (c.quote && wordCount(c.quote) > MAX_QUOTE_WORDS) {
    errors.push(`quote is ${wordCount(c.quote)} words; keep it to ${MAX_QUOTE_WORDS} or fewer`);
  }
  return errors;
}

function citationErrors(content) {
  const errors = [];
  for (const kind of ['items', 'topicTrees', 'markSchemes', 'diagrams']) {
    for (const { file, data } of content[kind] ?? []) {
      const fail = (message) => errors.push({ file, id: data.id, message });
      const citations = citationsOf(kind, data);
      for (const c of citations) {
        citationRuleErrors(c).forEach(fail);
        for (const part of c.supports.filter((p) => p.startsWith('distractor:'))) {
          const index = Number(part.split(':')[1]);
          if (data.type !== 'multiple_choice') fail('only multiple choice items have distractors');
          else if (index >= data.options.length) {
            fail(`${part} is not one of the ${data.options.length} options`);
          } else if (index === data.answer.option) fail(`${part} is the correct option`);
        }
      }
      // An item needs a quoted official source; without one a person reviews it individually.
      const unofficial = citations.every(
        (c) => c.source_type === 'other_authoritative' || isLocation(c),
      );
      if (kind === 'items' && unofficial && data.needs_human_approval !== true) {
        fail('only other_authoritative or location citations: set needs_human_approval: true');
      }
      errors.push(...verificationErrors(kind, file, data));
    }
  }
  return errors;
}

const KIND_LABEL = {
  items: 'item',
  topicTrees: 'topic-tree',
  markSchemes: 'mark-scheme',
  diagrams: 'diagram',
};

function scopeIds(content, filter) {
  if (!filter) return null;
  const ids = new Set([filter]);
  for (const { data: t } of content.topicTrees) {
    const inTree = t.id === filter || t.subject === filter;
    if (inTree) ids.add(t.id);
    const visit = (nodes, inside) => {
      for (const n of nodes ?? []) {
        const here = inside || n.id === filter;
        if (here) ids.add(n.id);
        visit(n.children, here);
      }
    };
    visit(t.topics, inTree);
  }
  for (const { data: item } of content.items) {
    if (ids.has(item.topic)) {
      ids.add(item.id);
      if (item.mark_scheme_ref) ids.add(item.mark_scheme_ref);
      if (item.diagram_ref) ids.add(item.diagram_ref);
    }
  }
  return ids;
}

/**
 * One row per item, topic, topic tree, mark scheme and diagram: sources and review status.
 * filter: an item, topic, topic tree or subject id. detail: include every citation and check.
 */
export function auditReport(content, { filter, detail = false } = {}) {
  const rows = [];
  const scope = scopeIds(content, filter);
  const row = (kind, file, id, citations, verification, extra = {}) => {
    if (scope && !scope.has(id)) return;
    const quoted = citations.filter((c) => c.quote).length;
    rows.push({
      id,
      kind,
      file,
      status: verification.status,
      version: verification.version,
      citations: citations.length,
      quoted,
      // A location citation never has a quote (decision 0013), so it is never missing one.
      needs_sourcing: quoted < citations.filter((c) => !isLocation(c)).length,
      needs_human_approval: extra.needs_human_approval === true,
      sources: citations.map((c) => `${c.publisher} ${c.document_ref} ${c.location}`),
      ...(detail && {
        detail: {
          citations,
          verification,
          checks: verification.checks,
          reviewed_by: verification.reviewed_by ?? null,
        },
      }),
    });
  };
  for (const kind of Object.keys(KIND_LABEL)) {
    for (const { file, data } of content[kind] ?? []) {
      row(KIND_LABEL[kind], file, data.id, citationsOf(kind, data), data.verification, data);
      if (kind === 'topicTrees') {
        for (const leaf of [...walkTopics(data.topics)].filter((n) => !n.children)) {
          row('topic', file, leaf.id, leaf.citations, data.verification);
        }
      }
    }
  }
  return rows;
}

function versioned(content) {
  const byId = new Map();
  for (const kind of Object.keys(KIND_LABEL)) {
    for (const { file, data } of content[kind] ?? []) byId.set(data.id, { file, data });
  }
  // Each shared standard result is versioned on its own, by its result id.
  for (const { file, data } of content.standardResults ?? []) {
    for (const r of data.results ?? []) byId.set(r.id, { file, data: r });
  }
  // So is each fact row, by its row id.
  for (const { file, data } of content.factTables ?? []) {
    for (const r of data.rows ?? []) byId.set(r.id, { file, data: r });
  }
  return byId;
}

/** Verified content is immutable: an edit needs a higher version, and versions never go down. */
export function immutabilityErrors(baseline, current) {
  const errors = [];
  const before = versioned(baseline);
  for (const [id, { file, data }] of versioned(current)) {
    const old = before.get(id)?.data;
    if (!old) continue;
    const was = old.verification.version;
    const now = data.verification.version;
    if (now < was) {
      errors.push({ file, id, message: `version went down from ${was} to ${now}` });
    } else if (
      old.verification.status === 'verified' &&
      now === was &&
      JSON.stringify(old) !== JSON.stringify(data)
    ) {
      errors.push({
        file,
        id,
        message: `verified version ${was} was changed; edits need version ${was + 1}`,
      });
    }
  }
  return errors;
}

/**
 * A numeric answer as the engine reads it. Standard form (6.4 × 10^8) goes as 640000000, or as
 * 6.4*10^8 when the answer must be in standard form, since the engine then checks the form too.
 */
function engineValue(answer) {
  const standard = standardForm(withMinus(answer.value));
  if (!standard) return answer.value;
  if (answer.form === 'standard_form') return `${standard.mantissa}*10^${standard.power}`;
  return standard.plain;
}

/**
 * Content checking and live marking must agree: each worked item's model answer, typed as one
 * line, has to pass the same check a learner's answer gets (form and subject included), and so
 * does the answer written another way (the engine writes it), while a near miss must fail. An
 * answer that is itself an equation (a line, a circle) is marked as an equation in any form.
 */
export function liveAnswerChecks(items) {
  const checks = [];
  for (const item of items) {
    if (item.type !== 'worked_maths') continue;
    const { verify, answer } = item;
    if (answer.expression === undefined) continue;
    // The reading content checking used. Live marking must be sent the same options on
    // /check-working: expected.mode for an item in one of the engine's modes (S7: complex,
    // matrix), or expected.euler and .real for the A-Level methods (e is Euler's number, letters
    // are real).
    const live =
      verify.mode !== undefined
        ? { mode: verify.mode }
        : COMPUTED_METHODS.has(verify.method)
          ? { euler: true, real: true }
          : {};
    // F47: the expected answer live marking sends (core liveExpectedAnswer), so the two agree. Null
    // where the engine has no live check (a complex-mode equation, a typed line or plane).
    const expected = liveExpectedAnswer(answer, verify);
    if (expected === null) continue;
    checks.push({
      id: `${item.id}#live`,
      kind: 'working',
      lines: [answer.expression],
      live,
      expected,
    });
  }
  return checks;
}

/** The checks to send to the maths engine (services/maths, app.content_check). */
export function mathsChecks(items) {
  const checks = [];
  for (const item of items) {
    // Complex mode and matrices (S7): only items that opt in are read that way.
    const complex = item.verify?.mode === 'complex';
    const roots = item.verify?.mode === 'roots';
    const matrix = item.verify?.mode === 'matrix';
    if (item.type === 'multiple_choice' && item.verify) {
      // The engine must prove the keyed option and prove every other option wrong.
      const check = { id: item.id, kind: 'matrix_choice' };
      if (item.verify.where) check.where = item.verify.where;
      checks.push({ ...check, options: item.verify.options, answer: item.answer.option });
    } else if (item.type === 'numeric') {
      const { method, ...fields } = item.verify;
      const check = {
        id: item.id,
        kind: complex
          ? 'complex_value'
          : matrix
            ? 'matrix_value'
            : roots
              ? 'roots_value'
              : (method ?? 'value'),
        ...(complex || matrix || roots ? { expression: item.verify.expression } : fields),
        // F47: the vectors or matrices the question names (matrix mode only).
        ...(matrix && item.verify.where ? { where: item.verify.where } : {}),
        answer: engineValue(item.answer),
      };
      for (const key of ['tolerance', 'decimal_places', 'significant_figures', 'form']) {
        if (item.answer[key] !== undefined) check[key] = item.answer[key];
      }
      checks.push(check);
    } else if (item.type === 'area_model') {
      const [p, q] = item.answer.pair;
      checks.push({
        id: item.id,
        kind: 'expression',
        expression: areaQuadratic(item.quadratic),
        answer: `(x + ${p})(x + ${q})`,
        form: 'factorised',
      });
    } else if (item.type === 'worked_maths' || item.type === 'balance') {
      const { verify, answer } = item;
      let expected;
      if (roots) {
        // Roots of polynomials (S7): the answer is plain notation; an answer with an = sign is an
        // equation, right when it is the expected polynomial = 0 times any number but 0.
        checks.push({
          id: item.id,
          kind: 'roots_expression',
          expression: verify.expression,
          answer: answer.expression,
        });
        if (item.steps) {
          checks.push({
            id: `${item.id}#steps`,
            kind: 'working',
            lines: item.steps,
            expected: { mode: 'roots', expression: verify.expression },
          });
        }
        continue;
      }
      if (matrix) {
        // F47: the vectors or matrices the question names go with its expression.
        const names = verify.where ? { where: verify.where } : {};
        checks.push({
          id: item.id,
          kind: 'matrix_value',
          expression: verify.expression,
          ...names,
          answer: answer.expression,
        });
        if (item.steps) {
          checks.push({
            id: `${item.id}#steps`,
            kind: 'working',
            lines: item.steps,
            expected: { mode: 'matrix', expression: verify.expression, ...names },
          });
        }
        continue;
      }
      if (complex) {
        const check =
          verify.method === 'solve'
            ? {
                id: item.id,
                kind: 'complex_solve',
                equation: verify.equation,
                variable: verify.variable ?? 'z',
                solutions: answer.solutions,
              }
            : {
                id: item.id,
                kind: 'complex_expression',
                expression: verify.expression,
                answer: answer.expression,
              };
        if (verify.form) check.form = verify.form;
        checks.push(check);
        if (item.steps) {
          // A model solution is followed line by line in complex mode too.
          const expected =
            verify.method === 'solve'
              ? { mode: 'complex', solutions: answer.solutions }
              : { mode: 'complex', expression: verify.expression };
          if (verify.form) expected.form = verify.form;
          checks.push({ id: `${item.id}#steps`, kind: 'working', lines: item.steps, expected });
        }
        continue;
      }
      if (verify.method === 'solve') {
        checks.push({
          id: item.id,
          kind: 'solve',
          equation: verify.equation,
          variable: verify.variable ?? 'x',
          solutions: answer.solutions,
          ...(answer.form ? { form: answer.form } : {}),
          ...(verify.real ? { real: true } : {}),
          ...(verify.euler ? { euler: true } : {}),
        });
        // The steps are read the way the answer was: e as Euler's number where the item says so.
        expected = { solutions: answer.solutions, ...(verify.euler ? { euler: true } : {}) };
        if (answer.form) expected.form = answer.form;
      } else if (COMPUTED_METHODS.has(verify.method)) {
        const { method, ...fields } = verify;
        const check = { id: item.id, kind: method, ...fields };
        if (SOLUTION_METHODS.has(method)) {
          check.solutions = answer.solutions;
          // An A-Level method: its steps are read with e as Euler's number and real letters.
          expected = { solutions: answer.solutions, euler: true, real: true };
        } else {
          check.answer = answer.expression;
          if (answer.subject) check.subject = answer.subject;
        }
        // The form the question asks for is enforced by the engine for every method, so a model
        // answer in the wrong form cannot be verified.
        if (answer.form) {
          check.form = answer.form;
          if (expected) expected.form = answer.form;
        }
        checks.push(check);
      } else {
        const check = {
          id: item.id,
          kind: 'expression',
          expression: verify.expression,
          answer: answer.expression,
        };
        // One form for the engine: the answer form (T2) or the expression form (factorised).
        const form = answer.form ?? verify.form;
        if (form) check.form = form;
        if (answer.subject) check.subject = answer.subject;
        checks.push(check);
        expected = { expression: verify.expression };
        if (form) expected.form = form;
        if (answer.subject) expected.subject = answer.subject;
      }
      if (item.steps) {
        checks.push({ id: `${item.id}#steps`, kind: 'working', lines: item.steps, expected });
      }
    }
  }
  return checks;
}

async function mathsErrors(content, checkMaths) {
  const fileOf = new Map(content.items.map(({ file, data }) => [data.id, file]));
  const data = content.items.map((i) => i.data);
  const results = await checkMaths([...mathsChecks(data), ...liveAnswerChecks(data)]);
  return results
    .filter((r) => !r.ok)
    .map((r) => {
      const [id, part] = r.id.split('#');
      const label =
        part === 'steps'
          ? 'model solution'
          : part === 'live'
            ? 'model answer, as live marking would mark it'
            : 'answer';
      return { file: fileOf.get(id), id, message: `maths engine: ${r.error} (${label})` };
    });
}

/**
 * Returns a list of { file, id, message } problems; empty means valid.
 * checkMaths(checks) => Promise<results>, or null to skip the maths engine.
 */
/** Control characters anywhere in any content file (they break the database sync). */
function controlCharacterErrors(content) {
  const errors = [];
  for (const list of Object.values(content)) {
    if (!Array.isArray(list)) continue;
    for (const { file, data } of list) {
      if (!file) continue;
      for (const { path, code } of controlCharacters(data)) {
        errors.push({ file, id: data?.id, message: `control character ${code} in ${path}` });
      }
    }
  }
  return errors;
}

// Lead ruling 2026-12-01 (S5 strand 4): a program is shown in `code` under the prompt.
export const CODE_LIMITS = { lines: 30, width: 60 };

const ranProgram = (check) =>
  check.name === 'maths-engine' &&
  check.tool === 'revisionden-cs-engine' &&
  check.result === 'pass';

export function codeErrors(item) {
  const errors = [];
  if (item.code_language !== undefined && item.code === undefined) {
    errors.push('code_language without code');
  }
  if (item.code === undefined) return errors;
  if (item.code_language === undefined) errors.push('code needs a code_language');
  // Nobody types a program's answer by hand: a template computes it, or the engine ran it.
  if (!item.template && !item.verification?.checks?.some(ranProgram)) {
    errors.push('code needs a template, or a passing maths-engine check by revisionden-cs-engine');
  }
  if (/\n/.test(item.prompt ?? '')) {
    errors.push('the prompt has a line break; the program belongs in code');
  }
  if (item.code.includes('\t')) errors.push('code uses a tab; indent with spaces');
  if (item.code.endsWith('\n')) errors.push('code ends with a newline');
  const lines = item.code.replace(/\n$/, '').split('\n');
  if (lines.length > CODE_LIMITS.lines) {
    errors.push(`code has ${lines.length} lines; at most ${CODE_LIMITS.lines}`);
  }
  lines.forEach((line, i) => {
    if (line.length > CODE_LIMITS.width) {
      errors.push(
        `line ${i + 1} of code has ${line.length} characters; at most ${CODE_LIMITS.width}`,
      );
    }
  });
  return errors;
}

export async function validateContent(content, { checkMaths, validators = createValidators() }) {
  const errors = [
    ...(content.loadErrors ?? []),
    ...controlCharacterErrors(content),
    ...schemaErrors(content, validators),
  ];
  if (errors.length) return errors;
  errors.push(
    ...linkErrors(content),
    ...combinedErrors(content),
    ...levelErrors(content),
    ...citationErrors(content),
    ...learnLinkErrors(content),
    ...standardResultErrors(content),
    ...factTableErrors(content, { citationRuleErrors }),
    ...factRowLinkErrors(content),
  );
  if (errors.length || !checkMaths) return errors;
  return mathsErrors(content, checkMaths);
}
