import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { axeWhenSettled } from './support/axe';

/**
 * docs/DIAGRAMS.md: a question's diagram on a phone. Every diagram in content/diagrams/ is shown
 * in a real lesson screen, with the usual font and the wider dyslexia-friendly one: no label may
 * leave the drawing or touch another, and the answer and Check stay on the screen with it.
 */
const STUDENT_ID = '00000000-0000-4000-8000-0000000000d4';
const folder = new URL('../../content/diagrams/', import.meta.url);
interface Drawn {
  id: string;
  svg: string;
  alt: string;
}
const drawn = readdirSync(folder, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as Drawn);

async function showLesson(page: Page, { svg, alt }: Drawn) {
  await page.addInitScript(
    (id) => window.localStorage.setItem('revisionden.studentId', id),
    STUDENT_ID,
  );
  await page.route('**/v1/student/recall*', (route) => route.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/avatar', (route) =>
    route.fulfill({ json: { avatarCode: '1' + '0'.repeat(28), earnedRewardIds: [] } }),
  );
  const item = {
    id: '00000000-0000-4000-8000-000000000b01',
    topicId: 'demo-topic',
    topicTitle: 'Demo topic',
    draft: false,
    type: 'numeric',
    // As long as a usual question with a diagram, with a hint, so every control is on the screen.
    prompt:
      'Demo: a triangle has two shorter sides of 6 cm and 8 cm. Work out the length of the side.',
    unit: 'cm',
    hint: 'Demo hint.',
    diagram: { svg, alt },
  };
  await page.route('**/v1/student/learn/lesson**', (route) =>
    route.fulfill({ json: { items: [item], draftContent: false } }),
  );
  await page.goto('/learn/topic/demo-topic');
}

/** Swaps the drawing's parts for another diagram's, so all of them are measured on one page. */
const problemsWith = (page: Page, all: Drawn[], font: 'usual' | 'dyslexic') =>
  page.evaluate(
    async ({ all, font }) => {
      if (font === 'dyslexic') document.documentElement.dataset.readingFont = 'dyslexic';
      const svg = document.querySelector<SVGSVGElement>('.diagram svg')!;
      const found: string[] = [];
      for (const { id, svg: source } of all) {
        const next = new DOMParser().parseFromString(
          source.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'),
          'image/svg+xml',
        ).documentElement;
        svg.setAttribute('viewBox', next.getAttribute('viewBox')!);
        svg.replaceChildren(...Array.from(next.childNodes));
        for (const weight of [600, 800])
          await document.fonts.load(`${weight} 16px ${getComputedStyle(svg).fontFamily}`);
        const frame = svg.getBoundingClientRect();
        const scale = svg.getScreenCTM()!.a;
        const height = Number(next.getAttribute('viewBox')!.split(' ')[3]) * scale;
        const left = frame.x + (frame.width - 320 * scale) / 2;
        const boxes = Array.from(svg.querySelectorAll('text')).map((text) => {
          const { x, y, width, height: high } = text.getBoundingClientRect();
          // A line of text is taller than its letters: only the letters count.
          return { words: text.textContent!, x, y: y + high * 0.2, w: width, h: high * 0.6 };
        });
        // A label's outline hides a line behind its letters, but not between its words.
        const onScreen = svg.getScreenCTM()!;
        const drawnLines = Array.from(
          svg.querySelectorAll<SVGGeometryElement>('line, polyline, polygon, path, circle, rect'),
        ).filter((el) => getComputedStyle(el).stroke !== 'none');
        const points = drawnLines.flatMap((el) => {
          const long = el.getTotalLength();
          return Array.from({ length: Math.ceil(long) + 1 }, (_, i) =>
            el.getPointAtLength(Math.min(i, long)).matrixTransform(onScreen),
          );
        });
        for (const text of Array.from(svg.querySelectorAll('text'))) {
          const words = text.textContent!;
          for (let i = words.indexOf(' '); i !== -1; i = words.indexOf(' ', i + 1)) {
            const gap = text.getExtentOfChar(i);
            const from = new DOMPoint(gap.x, gap.y + gap.height * 0.3).matrixTransform(onScreen);
            const to = new DOMPoint(gap.x + gap.width, gap.y + gap.height * 0.7).matrixTransform(
              onScreen,
            );
            const crossed = points.some(
              (p) => p.x >= from.x && p.x <= to.x && p.y >= from.y && p.y <= to.y,
            );
            if (crossed) found.push(`${id}: a line shows between the words of "${words}"`);
          }
        }
        for (const [i, a] of boxes.entries()) {
          const inside =
            a.x >= left - 0.5 &&
            a.x + a.w <= left + 320 * scale + 0.5 &&
            a.y >= frame.y - 0.5 &&
            a.y + a.h <= frame.y + height + 0.5;
          if (!inside) found.push(`${id}: "${a.words}" leaves the drawing`);
          for (const b of boxes.slice(i + 1)) {
            const apart =
              a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
            if (!apart) found.push(`${id}: "${a.words}" touches "${b.words}"`);
          }
        }
      }
      return found;
    },
    { all, font },
  );

for (const font of ['usual', 'dyslexic'] as const) {
  test(`no label leaves its drawing, touches another or has a line through it, ${font} font`, async ({
    page,
  }) => {
    await showLesson(page, drawn[0]!);
    await page.getByRole('img', { name: drawn[0]!.alt }).waitFor();
    expect(await problemsWith(page, drawn, font)).toEqual([]);
  });
}

test('the tallest diagram leaves the answer and Check on one phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const height = ({ svg }: Drawn) => Number(/viewBox="0 0 320 (\d+)"/.exec(svg)![1]);
  const tallest = drawn.reduce((a, b) => (height(b) > height(a) ? b : a));
  await showLesson(page, tallest);
  await expect(page.getByRole('img', { name: tallest.alt })).toBeInViewport({ ratio: 1 });
  await expect(page.getByLabel('Your answer')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Check' })).toBeInViewport({ ratio: 1 });
  expect((await axeWhenSettled(page)).violations).toEqual([]);
});

test('a diagram never makes a 320px page scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await showLesson(page, drawn[0]!);
  await page.getByRole('img', { name: drawn[0]!.alt }).waitFor();
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`its lines and labels stand out from the page in every look, ${scheme}`, async ({
    page,
  }) => {
    await showLesson(page, drawn[0]!);
    await page.getByRole('img', { name: drawn[0]!.alt }).waitFor();
    const weak = await page.evaluate((theme) => {
      const root = document.documentElement;
      if (theme === 'dark') root.dataset.theme = 'dark';
      const svg = document.querySelector('.diagram svg')!;
      const ns = 'http://www.w3.org/2000/svg';
      const probe = (name: string, tag = 'path') => {
        const el = document.createElementNS(ns, tag);
        el.setAttribute('class', name);
        svg.append(el);
        return el;
      };
      const canvas = document.createElement('canvas').getContext('2d', {
        willReadFrequently: true,
      })!;
      const light = (colour: string) => {
        canvas.fillStyle = colour;
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const ratio = (a: string, b: string) => {
        const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
        return (x! + 0.05) / (y! + 0.05);
      };
      const shapes = [probe('d-shape'), probe('d-shape-2')];
      // A leaf's own colours never have words or the accent line on them.
      const leaf = [probe('d-green'), probe('d-white')];
      const strokes = ['d-line', 'd-thin', 'd-accent'].map((name) => [name, probe(name)] as const);
      const words = [probe('d-label', 'text'), probe('d-label d-ask', 'text')];
      const found: string[] = [];
      for (const look of [
        'doodle-diary',
        'sticker-book',
        'pop-burst',
        'garden-grow',
        'starlight',
        'comic-pop',
        'pixel-arcade',
        'petal-glow',
        'turbo-drive',
        'rainbow-parade',
      ]) {
        root.dataset.effectStyle = look;
        const page = getComputedStyle(document.querySelector('.diagram')!).backgroundColor;
        // On a dark page a coloured "?" is easily dimmer than the labels round it.
        const [label, ask] = words.map((el) => ratio(getComputedStyle(el).fill, page));
        if (theme === 'dark' && ask! < label! * 0.75)
          found.push(
            `${look}: the "?" is ${ask!.toFixed(1)}, dimmer than labels at ${label!.toFixed(1)}`,
          );
        const behind = [page, ...shapes.map((el) => getComputedStyle(el).fill)];
        for (const part of leaf) {
          const back = getComputedStyle(part).fill;
          for (const [name, el] of strokes.slice(0, 2)) {
            const r = ratio(getComputedStyle(el).stroke, back);
            if (r < 3) found.push(`${look}: ${name} on leaf colour ${back} is ${r.toFixed(2)}`);
          }
        }
        for (const back of behind) {
          for (const [name, el] of strokes) {
            const r = ratio(getComputedStyle(el).stroke, back);
            if (r < 3) found.push(`${look}: ${name} on ${back} is ${r.toFixed(2)}`);
          }
          for (const el of words) {
            const r = ratio(getComputedStyle(el).fill, back);
            if (r < 4.5)
              found.push(`${look}: ${el.getAttribute('class')} on ${back} is ${r.toFixed(2)}`);
          }
        }
      }
      return found;
    }, scheme);
    expect(weak).toEqual([]);
  });
}
