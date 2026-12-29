import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type {
  ContentDiagram,
  ContentItem,
  ContentMarkScheme,
  ContentSubject,
  ContentTopicTree,
} from './content-sync';

async function jsonFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith('.json'))
    .map((e) => join(e.parentPath, e.name))
    .sort();
}

const readJsonFile = async (path: string) => JSON.parse(await readFile(path, 'utf8')) as unknown;

/**
 * Reads topic trees, items, mark schemes, diagrams and subjects from a content/ folder (Node only, for the
 * sync CLI).
 */
export async function readContentDir(dir: string): Promise<{
  topicTrees: ContentTopicTree[];
  items: ContentItem[];
  markSchemes: ContentMarkScheme[];
  diagrams: ContentDiagram[];
  subjects: ContentSubject[];
}> {
  const topicTrees = await Promise.all(
    (await jsonFiles(join(dir, 'topic-trees'))).map(
      async (f) => (await readJsonFile(f)) as ContentTopicTree,
    ),
  );
  const items = (
    await Promise.all(
      (await jsonFiles(join(dir, 'items'))).map(
        async (f) => (await readJsonFile(f)) as ContentItem[],
      ),
    )
  ).flat();
  const markSchemes = await Promise.all(
    (await jsonFiles(join(dir, 'mark-schemes'))).map(
      async (f) => (await readJsonFile(f)) as ContentMarkScheme,
    ),
  );
  const diagrams = await Promise.all(
    (await jsonFiles(join(dir, 'diagrams'))).map(
      async (f) => (await readJsonFile(f)) as ContentDiagram,
    ),
  );
  // F39: subjects, for `draws_on` (Combined Science).
  const subjects = await Promise.all(
    (await jsonFiles(join(dir, 'subjects'))).map(
      async (f) => (await readJsonFile(f)) as ContentSubject,
    ),
  );
  return { topicTrees, items, markSchemes, diagrams, subjects };
}
