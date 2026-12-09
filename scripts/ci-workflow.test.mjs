import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');

function job(name) {
  const start = workflow.search(new RegExp(`^ {2}${name}:$`, 'm'));
  assert.notEqual(start, -1, `ci.yml has a "${name}" job`);
  const rest = workflow.slice(start + 1);
  const next = rest.search(/^ {2}[a-z0-9-]+:$/m);
  return next === -1 ? rest : rest.slice(0, next);
}

test('content validation runs the whole-bank exact check (units, equations, sheets) (G16)', () => {
  const content = job('content');
  assert.match(content, /run: pnpm content:exact-check\s*$/m);
  assert.doesNotMatch(content, /content:exact-check[^\n]*--write/, 'CI must never rewrite content');
});
