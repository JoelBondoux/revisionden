import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { DiagramSchema } from '@revisionden/core';
import { readContentDir } from './content-files';
import { diagramsById, itemBody } from './content-sync';

const contentDir = fileURLToPath(new URL('../../../../content', import.meta.url));

describe('reading content/', () => {
  it('reads every topic tree and every item file', async () => {
    const content = await readContentDir(contentDir);
    expect(content.topicTrees.map((t) => t.id)).toContain('gcse-maths-edexcel-1ma1-higher');
    expect(content.items.length).toBeGreaterThan(0);
    expect(content.items.every((i) => typeof i.id === 'string' && i.verification)).toBe(true);
  });

  it('reads the mark schemes, so review snapshots can include them', async () => {
    const content = await readContentDir(contentDir);
    expect(content.markSchemes.map((m) => m.id)).toContain(
      'gcse-maths-ms-consecutive-integers-proof',
    );
  });

  it('reads the diagrams, so every question that points at one is stored with it', async () => {
    const content = await readContentDir(contentDir);
    const diagrams = diagramsById(content.diagrams);
    const drawn = content.items.filter((i) => i.diagram_ref);
    expect(drawn.length).toBeGreaterThan(0);
    for (const item of drawn)
      expect(DiagramSchema.parse(itemBody(item, diagrams).diagram)).toBeTruthy();
  });
});
