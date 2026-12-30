import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

/*
 * `LessonPip.tsx` beside `lessonPip.ts` works on Linux, but on Windows and most Macs an import of
 * './lessonPip' finds the wrong file: the type check and every web test fail there. CI runs on
 * Linux and cannot notice, so this looks at the names themselves (PL0).
 */
const SOURCE = /\.(test\.)?(ts|tsx|mts|js|jsx|mjs)$/;

/** Groups of modules whose paths, without the extension, differ only by capital letters. */
export function capitalsClashes(paths) {
  const byLower = new Map();
  for (const path of paths.filter((p) => SOURCE.test(p))) {
    const name = path.replace(/\.[a-z]+$/, '');
    const key = name.toLowerCase();
    byLower.set(key, (byLower.get(key) ?? new Set()).add(name));
  }
  return [...byLower.values()].filter((names) => names.size > 1).map((names) => [...names].sort());
}

test('finds two modules that differ only by capitals, and nothing else', () => {
  assert.deepEqual(capitalsClashes(['a/Pip.tsx', 'a/pip.ts', 'b/pip.ts', 'a/links.css']), [
    ['a/Pip', 'a/pip'],
  ]);
  assert.deepEqual(capitalsClashes(['a/Pip.tsx', 'a/Pip.test.tsx', 'a/Pip.ts']), []);
});

test('no two source files in the repository differ only by capitals', () => {
  const files = execFileSync('git', ['ls-files'], {
    encoding: 'utf8',
    maxBuffer: 1 << 26,
    windowsHide: true,
  }).split('\n');
  assert.deepEqual(capitalsClashes(files), []);
});
