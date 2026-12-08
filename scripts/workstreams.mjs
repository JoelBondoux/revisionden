#!/usr/bin/env node
// docs/WORKSTREAMS.md has one table row per workstream id (G14). Merges used to keep both sides
// of a changed row (merge=union), leaving silent duplicates and even whole copied tables.
//
//   node scripts/workstreams.mjs check    fails on a duplicate id (formatting: pnpm format:check)
//   node scripts/workstreams.mjs dedupe   keeps one row per id: the newest version (git blame),
//                                         in the place the id first appears; drops emptied tables
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export const PAGE = 'docs/WORKSTREAMS.md';

const isRow = (line) => line.startsWith('|');
const isHeader = (line) => /^\|\s*ID\s*\|/.test(line);
const isDivider = (line) => /^\|\s*-{3,}\s*\|/.test(line);
/** The workstream id of a data row, or null for headers, dividers and other lines. */
export function rowId(line) {
  if (!isRow(line) || isHeader(line) || isDivider(line)) return null;
  const id = line.split('|')[1]?.trim();
  return id ? id : null;
}

/** Ids that have more than one row anywhere on the page, in first-seen order. */
export function duplicateIds(page) {
  const counts = new Map();
  for (const line of page.split('\n')) {
    const id = rowId(line);
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts].filter(([, n]) => n > 1).map(([id]) => id);
}

/**
 * One row per id. `choose(candidates)` gets every row for a duplicated id as
 * `{ line, index }` (page order) and returns the one to keep; it is placed where the id first
 * appears. Tables left with no rows lose their header and divider, and runs of blank lines
 * collapse to one.
 */
export function dedupeWorkstreams(page, choose) {
  const lines = page.split('\n');
  const byId = new Map();
  lines.forEach((line, index) => {
    const id = rowId(line);
    if (id) byId.set(id, [...(byId.get(id) ?? []), { line, index }]);
  });
  if (![...byId.values()].some((rows) => rows.length > 1)) return page;

  const out = [];
  const placed = new Set();
  for (const line of lines) {
    const id = rowId(line);
    if (!id) {
      out.push(line);
      continue;
    }
    if (placed.has(id)) continue;
    placed.add(id);
    const rows = byId.get(id);
    out.push(rows.length > 1 ? choose(rows).line : line);
  }

  // Drop a header + divider with no rows under it, then collapse blank runs.
  const kept = out.filter((line, i) => {
    if (isHeader(line)) return rowId(out[i + 2] ?? '') !== null;
    if (isDivider(line)) return rowId(out[i + 1] ?? '') !== null;
    return true;
  });
  return kept.filter((line, i) => !(line === '' && kept[i - 1] === '')).join('\n');
}

/** Commits that changed `path` only in whitespace (formatting), as of `rev`. */
export function formatOnlyCommits(path, { cwd, rev = 'HEAD' } = {}) {
  const run = (args) => execFileSync('git', args, { cwd, encoding: 'utf8' });
  const commits = run(['log', '--no-merges', '--format=%H', rev, '--', path])
    .split('\n')
    .filter(Boolean);
  return commits.filter((c) => {
    try {
      execFileSync('git', ['diff', '-w', '--quiet', `${c}^`, c, '--', path], {
        cwd,
        stdio: 'ignore',
      });
      return true; // no change once whitespace is ignored
    } catch {
      return false; // a real change (or a root commit)
    }
  });
}

/**
 * The newest candidate by git blame time (uncommitted lines count as newest). Blame ignores
 * whitespace (-w) and skips formatting-only commits, so re-padding a stale row by a formatter
 * does not make it look newer than the row that really changed (Codex on #537).
 */
export function newestByBlame(path, { cwd, rev } = {}) {
  const ignore = formatOnlyCommits(path, { cwd, rev }).flatMap((c) => ['--ignore-rev', c]);
  const porcelain = execFileSync(
    'git',
    ['blame', '-w', ...ignore, '--line-porcelain', ...(rev ? [rev] : []), '--', path],
    { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  const times = [];
  let time = 0;
  for (const line of porcelain.split('\n')) {
    if (line.startsWith('author-time ')) time = Number(line.slice(12));
    else if (line.startsWith('\t')) times.push(time);
  }
  return (rows) =>
    rows.reduce((best, row) => ((times[row.index] ?? 0) >= (times[best.index] ?? 0) ? row : best));
}

function main([command]) {
  const page = readFileSync(PAGE, 'utf8');
  if (command === 'check') {
    const dups = duplicateIds(page);
    if (dups.length) {
      console.error(
        `::error file=${PAGE}::Duplicate workstream rows: ${dups.join(', ')}. ` +
          'Run pnpm workstreams:dedupe (keeps the newest row of each) and pnpm format.',
      );
      return 1;
    }
    console.log(`${PAGE}: one row per workstream id.`);
    return 0;
  }
  if (command === 'dedupe') {
    const dups = duplicateIds(page);
    writeFileSync(PAGE, dedupeWorkstreams(page, newestByBlame(PAGE)));
    console.log(dups.length ? `Kept the newest row for: ${dups.join(', ')}.` : 'No duplicates.');
    return 0;
  }
  console.error('usage: workstreams.mjs check | dedupe');
  return 2;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = main(process.argv.slice(2));
