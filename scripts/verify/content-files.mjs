// Writes updated content back to its JSON file, formatted like the rest of the repository.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import prettier from 'prettier';
import { REPO_ROOT } from './sources.mjs';

/** Replaces the entry with data.id in root/file (an item array or a single object) and saves. */
export async function replaceInFile(root, file, data) {
  const path = join(root, file);
  const current = JSON.parse(await readFile(path, 'utf8'));
  let next;
  if (Array.isArray(current)) {
    const at = current.findIndex((e) => e.id === data.id);
    if (at < 0) throw new Error(`${data.id} is not in ${file}`);
    next = current.with(at, data);
  } else if (Array.isArray(current.results)) {
    // A standard results file (S4): replace the one result with this id.
    const at = current.results.findIndex((e) => e.id === data.id);
    if (at < 0) throw new Error(`${data.id} is not in ${file}`);
    next = { ...current, results: current.results.with(at, data) };
  } else if (current.id === data.id) {
    next = data;
  } else {
    throw new Error(`${data.id} is not in ${file}`);
  }
  const options = (await prettier.resolveConfig(join(REPO_ROOT, 'package.json'))) ?? {};
  await writeFile(
    path,
    await prettier.format(JSON.stringify(next), { ...options, parser: 'json' }),
  );
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The guard on a whole-folder --write (lead, 2026-12-10): unless --only or --all is given, says how
 * many files and records a write would touch and returns false, so nothing is rewritten by accident.
 * writable: [{ file }] for each record the write would change; noun: [one, many], what they are called.
 */
export function wholeFolderWriteAllowed(values, writable, { err, noun }) {
  if (!values.write || values.only || values.all) return true;
  const files = new Set(writable.map((w) => w.file)).size;
  err(
    `--write without --only would rewrite ${plural(files, 'file')} (${plural(writable.length, ...noun)}). ` +
      'Add --all to write them all, or --only <id> to write one.',
  );
  return false;
}
