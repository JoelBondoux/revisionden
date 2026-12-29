#!/usr/bin/env node
// pnpm content:diagrams [--check]
// Draws every diagram in scripts/content/diagrams/sets/ into content/diagrams/ and points its
// questions at it (docs/DIAGRAMS.md). --check writes nothing and fails if anything would change.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { canonicalJson } from '../../verify/content-files.mjs';
import { loadContent } from '../validate.mjs';
import { drawing } from './svg.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const CONTENT = join(HERE, '../../../content');

/** Every set's diagrams, each with the script that draws it. */
export async function loadSets(dir = join(HERE, 'sets')) {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.mjs')).sort();
  const sets = await Promise.all(
    files.map(async (file) => {
      const { diagrams } = await import(pathToFileURL(join(dir, file)).href);
      return diagrams.map((d) => ({ ...d, generator: `scripts/content/diagrams/sets/${file}` }));
    }),
  );
  return sets.flat();
}

/** The question's own sources for what it asks, as the sources of its diagram. */
function sourcesOf(item) {
  const seen = new Set();
  return item.citations
    .filter((c) => c.supports.some((part) => part === 'question' || part === 'front'))
    .map((c) => ({ ...c, supports: ['diagram'] }))
    .filter((c) => !seen.has(JSON.stringify(c)) && seen.add(JSON.stringify(c)));
}

/** A changed drawing has not been checked: its record starts again, as a new version once released. */
function recordFor(next, old) {
  if (!old) return { status: 'draft', version: 1, checks: [] };
  const { verification, ...rest } = old;
  if (isDeepStrictEqual(rest, next)) return verification;
  const released = verification.status !== 'draft';
  return { status: 'draft', version: verification.version + (released ? 1 : 0), checks: [] };
}

/**
 * Every diagram file the sets draw: [{ file, data, items: [{ file, id }] }]. An entry in a set is
 * { for: [item ids], height, data, alt, draw(d, data) } and may give its own `citations`.
 */
export function drawAll(sets, content) {
  const items = new Map(content.items.map((i) => [i.data.id, i]));
  const existing = new Map((content.diagrams ?? []).map((d) => [d.data.id, d.data]));
  return sets.map((entry) => {
    const linked = entry.for.map((id) => {
      const item = items.get(id);
      if (!item) throw new Error(`${entry.generator}: item ${id} does not exist`);
      if (item.file.includes('/templated/')) {
        throw new Error(`${id} is written by a template, so its template must give its diagram`);
      }
      return item;
    });
    const id = `${entry.for[0]}-diagram`;
    const d = drawing(entry.height);
    entry.draw(d, entry.data);
    const next = {
      id,
      generated_by: 'code',
      format: 'svg',
      svg: String(d),
      generator: entry.generator,
      data: entry.data,
      alt: entry.alt,
      citations: entry.citations ?? sourcesOf(linked[0].data),
    };
    const folder = linked[0].file.split('/')[1];
    return {
      file: `diagrams/${folder}/${id}.json`,
      data: { ...next, verification: recordFor(next, existing.get(id)) },
      items: linked.map((i) => ({ file: i.file, id: i.data.id })),
    };
  });
}

/** An item file's text with one item pointed at its diagram, every other character kept. */
export function withDiagramRef(text, itemId, diagramId) {
  const start = text.indexOf(`"id": "${itemId}"`);
  if (start < 0) throw new Error(`${itemId} is not in the file`);
  const line = /\n( *)"(?:prompt|front)": .*/g;
  line.lastIndex = start;
  const found = line.exec(text);
  const end = found.index + found[0].length;
  const after = /^\n *"diagram_ref": ".*",?/.exec(text.slice(end))?.[0] ?? '';
  const comma = after === '' || after.endsWith(',') ? ',' : '';
  const ref = `\n${found[1]}"diagram_ref": "${diagramId}"${comma}`;
  return text.slice(0, end) + ref + text.slice(end + after.length);
}

/** Every file that is not as the sets draw it: a Map of its path under content/ to its text. */
export async function changes(root = CONTENT, sets) {
  const content = await loadContent(root);
  const drawn = drawAll(sets ?? (await loadSets()), content);
  const texts = new Map();
  const read = async (file) => texts.get(file) ?? (await readFile(join(root, file), 'utf8'));
  const out = new Map();
  const put = (file, before, after) => {
    texts.set(file, after);
    if (after !== before) out.set(file, after);
  };
  for (const { file, data, items } of drawn) {
    put(file, await read(file).catch(() => null), await canonicalJson(JSON.stringify(data)));
    for (const item of items) {
      const before = await read(item.file);
      put(item.file, before, withDiagramRef(before, item.id, data.id));
    }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const changed = await changes();
  const check = process.argv.includes('--check');
  for (const [file, text] of changed) {
    if (!check) {
      await mkdir(dirname(join(CONTENT, file)), { recursive: true });
      await writeFile(join(CONTENT, file), text);
    }
    console.log(`${check ? 'out of date' : 'wrote'}: content/${file}`);
  }
  if (check && changed.size > 0) process.exitCode = 1;
  else console.log(`${changed.size} file(s) changed.`);
}
