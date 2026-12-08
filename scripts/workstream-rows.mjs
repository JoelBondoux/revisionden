#!/usr/bin/env node
// One file per workstream row (G14b). Each workstream keeps its row in
// docs/workstreams/<ID>.md; docs/WORKSTREAMS.md is generated from those files and the page
// template docs/workstreams/_page.md, so two pull requests never edit the same line.
//
//   node scripts/workstream-rows.mjs build      writes docs/WORKSTREAMS.md (idempotent; never
//                                               reads the old page, so it is safe after a merge
//                                               conflict in it: take either side, then build)
//   node scripts/workstream-rows.mjs check      the row files are valid (one per id, known section)
//   node scripts/workstream-rows.mjs check-pr --base <ref> --head <branch>
//                                               PRs must not edit the page; trains must commit
//                                               exactly what build produces
//   node scripts/workstream-rows.mjs page-only-edits --base <ref> <head>...
//                                               for a train: names merged heads that edited the
//                                               page but no row file (exit 1 if any)
//   node scripts/workstream-rows.mjs split      one-off migration: page -> template + row files
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const PAGE = 'docs/WORKSTREAMS.md';
export const ROWS_DIR = 'docs/workstreams';
export const TEMPLATE = `${ROWS_DIR}/_page.md`;
const MARKER = (section) => `<!-- workstream rows: ${section} -->`;
const MARKER_RE = /^<!-- workstream rows: (.+) -->$/;

const isRow = (l) => l.startsWith('|');
const isHeader = (l) => /^\|\s*ID\s*\|/.test(l);
const isDivider = (l) => /^\|\s*-{3,}/.test(l);
const cells = (row) =>
  row
    .split('|')
    .slice(1, -1)
    .map((c) => c.trim());
const compact = (row) => `| ${cells(row).join(' | ')} |`;

/** The page as a template (rows replaced by one marker per table) and its rows in order. */
export function splitPage(page) {
  const template = [];
  const rows = [];
  let section = '';
  let order = 0;
  for (const line of page.split('\n')) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      section = heading[1];
      order = 0;
    }
    if (isRow(line) && !isHeader(line) && !isDivider(line)) {
      if (order === 0) template.push(MARKER(section));
      order += 10;
      rows.push({ id: cells(line)[0], section, order, row: compact(line) });
      continue;
    }
    template.push(line);
  }
  return { template: template.join('\n'), rows };
}

/** The template with each marker replaced by its section's rows (by order, then id). */
export function assemblePage(template, rows) {
  const sorted = [...rows].sort(
    (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.id.localeCompare(b.id, 'en'),
  );
  return template
    .split('\n')
    .flatMap((line) => {
      const m = line.match(MARKER_RE);
      return m ? sorted.filter((r) => r.section === m[1]).map((r) => r.row) : [line];
    })
    .join('\n');
}

/** The finished page: assembled, then formatted with the repository's Prettier settings. */
export async function buildPage(template, rows) {
  const prettier = await import('prettier');
  const options = (await prettier.resolveConfig(PAGE)) ?? {};
  return prettier.format(assemblePage(template, rows), { ...options, parser: 'markdown' });
}

export function fileNameFor(id) {
  return `${id.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(16)}`)}.md`;
}

export function formatRowFile({ section, order, row }) {
  return `section: ${section}\n${order === undefined ? '' : `order: ${order}\n`}${row}\n`;
}

export function parseRowFile(text, name) {
  const section = text.match(/^section:\s*(.+?)\s*$/m)?.[1];
  const order = text.match(/^order:\s*(\d+)\s*$/m)?.[1];
  const row = text.split('\n').find(isRow);
  if (!section) throw new Error(`${name}: no "section:" line`);
  if (!row) throw new Error(`${name}: no "| ID | ... |" row`);
  return {
    id: cells(row)[0],
    section,
    order: order === undefined ? undefined : Number(order),
    row: compact(row),
  };
}

export function readRows(dir) {
  const path = dir instanceof URL ? fileURLToPath(dir) : dir;
  if (!existsSync(path)) return [];
  return readdirSync(path)
    .filter((f) => f.endsWith('.md') && f !== '_page.md')
    .sort()
    .map((file) => ({ ...parseRowFile(readFileSync(`${path}/${file}`, 'utf8'), file), file }));
}

/** What is wrong with a set of row files, as readable sentences (empty when all is well). */
export function rowProblems(rows, template) {
  const sections = new Set(
    template.split('\n').flatMap((l) => (l.match(MARKER_RE) ? [l.match(MARKER_RE)[1]] : [])),
  );
  const problems = [];
  const byId = new Map();
  for (const r of rows) byId.set(r.id, [...(byId.get(r.id) ?? []), r.file]);
  for (const [id, files] of byId) {
    if (files.length > 1) problems.push(`${id} has more than one row file: ${files.join(', ')}`);
  }
  for (const r of rows) {
    if (r.file !== fileNameFor(r.id)) {
      problems.push(`${r.file} holds the row for ${r.id}; rename it ${fileNameFor(r.id)}`);
    }
    if (!sections.has(r.section)) {
      problems.push(`${r.file} names section "${r.section}", which ${TEMPLATE} does not have`);
    }
  }
  return problems;
}

/**
 * The pull request rule. `changed`: paths the PR changes; `head`: its branch; `upToDate`:
 * whether the committed page equals what the row files build.
 */
export function pageCheck({ changed, head, upToDate }) {
  const build = `run pnpm workstreams:build and commit ${PAGE}`;
  if (head.startsWith('train/')) {
    return upToDate
      ? { ok: true, reason: 'merge train with a freshly built page' }
      : { ok: false, reason: `${PAGE} is not what the row files build: ${build}` };
  }
  if (!changed.includes(PAGE)) return { ok: true, reason: 'page untouched' };
  if (changed.includes(TEMPLATE)) {
    return upToDate
      ? { ok: true, reason: 'page template changed and the page rebuilt' }
      : { ok: false, reason: `the template changed but the page is stale: ${build}` };
  }
  return {
    ok: false,
    reason:
      `${PAGE} is generated: edit your own row in ${ROWS_DIR}/<ID>.md instead ` +
      `(the merge train rebuilds the page)`,
  };
}

/**
 * For a merge train: which merged heads changed the generated page but no file under
 * docs/workstreams/. Their row edit would be lost when the train rebuilds the page.
 * `changesByHead`: { head: [changed paths] }.
 */
export function pageOnlyEdits(changesByHead) {
  return Object.entries(changesByHead)
    .filter(([, paths]) => paths.includes(PAGE) && !paths.some((p) => p.startsWith(`${ROWS_DIR}/`)))
    .map(([head]) => head);
}

async function builtFromDisk() {
  return buildPage(readFileSync(TEMPLATE, 'utf8'), readRows(ROWS_DIR));
}

async function main(argv) {
  const [command, ...rest] = argv;
  const value = (n) => (rest.includes(n) ? rest[rest.indexOf(n) + 1] : undefined);
  if (command === 'split') {
    const { template, rows } = splitPage(readFileSync(PAGE, 'utf8'));
    const names = rows.map((r) => fileNameFor(r.id).toLowerCase());
    if (new Set(names).size !== names.length) throw new Error('two ids share a file name');
    mkdirSync(ROWS_DIR, { recursive: true });
    writeFileSync(TEMPLATE, `${template.trimEnd()}\n`);
    for (const r of rows) writeFileSync(`${ROWS_DIR}/${fileNameFor(r.id)}`, formatRowFile(r));
    console.log(`Wrote ${TEMPLATE} and ${rows.length} row files.`);
    return 0;
  }
  if (command === 'build') {
    const problems = rowProblems(readRows(ROWS_DIR), readFileSync(TEMPLATE, 'utf8'));
    if (problems.length) throw new Error(problems.join('\n'));
    writeFileSync(PAGE, await builtFromDisk());
    console.log(`Built ${PAGE} from ${ROWS_DIR}/.`);
    return 0;
  }
  if (command === 'check') {
    const problems = rowProblems(readRows(ROWS_DIR), readFileSync(TEMPLATE, 'utf8'));
    for (const p of problems) console.error(`::error::${p}`);
    if (!problems.length) console.log(`${ROWS_DIR}/: one valid row file per workstream.`);
    return problems.length ? 1 : 0;
  }
  if (command === 'check-pr') {
    const base = value('--base') ?? 'origin/dev';
    const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], {
      encoding: 'utf8',
    })
      .split('\n')
      .filter(Boolean);
    const upToDate = (await builtFromDisk()) === readFileSync(PAGE, 'utf8');
    const result = pageCheck({ changed, head: value('--head') ?? '', upToDate });
    if (!result.ok) {
      console.error(`::error::Workstreams: ${result.reason}`);
      return 1;
    }
    console.log(`Workstreams: ok (${result.reason}).`);
    return 0;
  }
  if (command === 'page-only-edits') {
    const base = value('--base') ?? 'origin/dev';
    const heads = rest.filter((a, i) => !a.startsWith('--') && rest[i - 1] !== '--base');
    const changes = Object.fromEntries(
      heads.map((h) => [
        h,
        execFileSync('git', ['diff', '--name-only', `${base}...${h}`], { encoding: 'utf8' })
          .split('\n')
          .filter(Boolean),
      ]),
    );
    const lost = pageOnlyEdits(changes);
    for (const h of lost) {
      console.error(
        `::warning::${h} edited ${PAGE} but no file in ${ROWS_DIR}/: its row change is lost when ` +
          `the page is rebuilt. Ask that session to move it into ${ROWS_DIR}/<ID>.md.`,
      );
    }
    if (!lost.length) console.log('No merged head edited the page without its row file.');
    return lost.length ? 1 : 0;
  }
  console.error(
    'usage: workstream-rows.mjs build | check | check-pr --base <ref> --head <branch> | ' +
      'page-only-edits --base <ref> <head>... | split',
  );
  return 2;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (error) => {
      console.error(`::error::${error.message}`);
      process.exitCode = 1;
    },
  );
}
