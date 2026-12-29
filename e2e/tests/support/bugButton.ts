import { expect, type Page } from '@playwright/test';

/** What the bug button covers anywhere while the page scrolls: controls or blocks of content. */
export async function bugButtonOverlaps(page: Page) {
  await expect(page.getByRole('button', { name: 'Report a bug' })).toBeVisible();
  return page.evaluate(async () => {
    const button = document.querySelector('.bug-button')!;
    const hits = new Set<string>();
    const max = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; y <= max + 100; y += 100) {
      scrollTo(0, Math.min(y, max));
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const b = button.getBoundingClientRect();
      // Controls, plus every block of the page's content (cards, sections, headings): the button
      // must not float over any of it, even in the gap beside a control.
      const main = document.querySelector('main')!;
      const blocks = Array.from(main.children).filter((c) => !c.contains(button));
      const controls = Array.from(
        document.querySelectorAll('a, button, input, select, textarea, label'),
      );
      for (const el of [...blocks, ...controls]) {
        if (el === button || button.contains(el) || el.contains(button)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const apart =
          r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom;
        if (!apart) hits.add(el.outerHTML.slice(0, 80));
      }
    }
    return [...hits];
  });
}
