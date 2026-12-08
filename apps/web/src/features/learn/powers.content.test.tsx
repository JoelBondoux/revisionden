import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import type { LearnItem } from '@revisionden/core';
import { ItemInput } from './parts';

/**
 * F9 / F38: every real content item that shows a power ("x^2") is drawn with it raised and no
 * visible ^, through the same ItemInput the lesson and the starting test use. This covers every
 * item, quickly and without a browser; the Playwright sweep (e2e/tests/powers.spec.ts) checks a
 * fixed sample per subject and item type on the real page.
 */
const CONTENT = join(import.meta.dirname, '../../../../../content/items');

type Raw = Record<string, unknown> & { id: string; type: string; topic: string };

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.json') ? [path] : [];
  });
}

function itemsIn(path: string): Raw[] {
  const data = JSON.parse(readFileSync(path, 'utf8')) as Raw | Raw[] | { items: Raw[] };
  if (Array.isArray(data)) return data;
  return 'items' in data && Array.isArray(data.items) ? data.items : [data as Raw];
}

const shown = (i: Raw) =>
  [i.prompt, i.front, i.back, i.hint, ...((i.options as string[] | undefined) ?? [])].filter(
    (s): s is string => typeof s === 'string',
  );

const items = files(CONTENT)
  .flatMap(itemsIn)
  .filter((i) => typeof i?.type === 'string' && shown(i).some((s) => s.includes('^')));

/** The shape the lesson API sends for a content item (no answers), as in the e2e sweep. */
function learnItem(i: Raw): LearnItem {
  const base = {
    id: '00000000-0000-4000-8000-0000000000f9',
    topicId: i.topic,
    topicTitle: 'Demo topic',
    draft: false,
  };
  if (i.type === 'flashcard')
    return { ...base, type: 'flashcard', front: i.front, back: i.back } as LearnItem;
  return {
    ...base,
    type: i.type,
    prompt: i.prompt,
    ...(i.options ? { options: i.options } : {}),
    ...(i.type === 'area_model' ? { mode: i.mode, quadratic: i.quadratic } : {}),
    ...(typeof (i.answer as { unit?: unknown })?.unit === 'string'
      ? { unit: (i.answer as { unit: string }).unit }
      : {}),
  } as LearnItem;
}

/** A caret that raises something must never be visible; a lone ^ ("Use ^ for powers") stays. */
const RAW_POWER = /\^[-−\d(A-Za-z]/;

/** What a person can see: screen-reader-only words left out. */
function visibleText(root: HTMLElement): string {
  const copy = root.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('.visually-hidden').forEach((e) => e.remove());
  return copy.textContent ?? '';
}

function draw(item: LearnItem) {
  const { container } = render(
    <ItemInput item={item} draft={null} disabled={false} onChange={() => {}} />,
  );
  return container;
}

describe('every real item with a power shows it raised (F9, F38)', () => {
  it('finds the content to check', () => {
    expect(items.length).toBeGreaterThan(100);
  });

  it('would catch a raw power, so the check below can fail', () => {
    const plain = document.createElement('main');
    plain.textContent = 'Work out x^2 + 3';
    expect(visibleText(plain)).toMatch(RAW_POWER);
  });

  it('draws every item with a superscript and no visible ^', () => {
    const leaks: string[] = [];
    const unraised: string[] = [];
    for (const raw of items) {
      const root = draw(learnItem(raw));
      if (RAW_POWER.test(visibleText(root))) leaks.push(raw.id);
      // A flashcard's answer is on the back, which the question side does not draw.
      if (raw.type !== 'flashcard' && root.querySelector('sup') === null) unraised.push(raw.id);
      cleanup();
    }
    expect(leaks).toEqual([]);
    expect(unraised).toEqual([]);
  });
});
