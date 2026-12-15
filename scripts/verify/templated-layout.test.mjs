// Template items are laid out exactly as the content tools write them (prettier over
// JSON.stringify), so `pnpm content:templates` and a check that writes a record back never
// rewrite each other's files (lead, 2026-12-10). No model is called here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { canonicalJson } from './content-files.mjs';
import { REPO_ROOT } from './sources.mjs';

async function templatedFiles(dir = join(REPO_ROOT, 'content/items')) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await templatedFiles(path)));
    else if (entry.name.endsWith('.json') && dir.endsWith('templated')) found.push(path);
  }
  return found;
}

test('canonical layout is prettier over compact JSON, whatever layout the text had', async () => {
  const expanded = '[\n  {\n    "id": "a",\n    "answer": {\n      "value": "£3"\n    }\n  }\n]\n';
  assert.equal(await canonicalJson(expanded), '[{ "id": "a", "answer": { "value": "£3" } }]\n');
  assert.equal(await canonicalJson(await canonicalJson(expanded)), await canonicalJson(expanded));
});

test('every template item file is in the layout the content tools write', async () => {
  const files = await templatedFiles();
  assert.ok(files.length > 0);
  const off = [];
  for (const path of files) {
    const text = await readFile(path, 'utf8');
    if (text !== (await canonicalJson(text))) off.push(relative(REPO_ROOT, path));
  }
  assert.deepEqual(
    off,
    [],
    `These template files are not in the standard layout: ${off.join(', ')}. ` +
      'Run `pnpm content:templates` to rewrite them (never edit template items by hand).',
  );
});
