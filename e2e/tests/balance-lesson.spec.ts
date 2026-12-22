import { expect, test, type Page } from '@playwright/test';

async function lesson(page: Page, handoff = true) {
  const topic = { topicId: 'gcse-maths-h-a17', topicTitle: 'Linear equations', draft: true };
  const steps = ['0110', '0101', '0103'].map((id, i) => ({
    ...topic,
    id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a0' + i,
    type: 'balance',
    source: topic.topicId + '-' + id,
    prompt: ['Solve 3x = 18', 'Solve 4x + 7 = 31', 'Solve 7x - 4 = 3x + 20'][i],
  }));
  const items = [
    ...steps,
    {
      ...topic,
      id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a05',
      type: 'worked_maths',
      contentId: handoff ? 'gcse-maths-h-a17-0105' : 'test-ordinary-question',
      prompt: handoff ? 'Solve 2 - 3x = 11' : 'Ordinary question',
    },
  ];
  await page.addInitScript(() => localStorage.setItem('revisionden.studentId', 'student-e2e'));
  await page.route('**/v1/student/recall*', (r) => r.fulfill({ status: 404, json: {} }));
  await page.route('**/v1/student/learn/lesson*', (r) =>
    r.fulfill({ json: { items, draftContent: true } }),
  );
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/learn/')) posts.push(r.url());
  });
  await page.goto('/learn/topic/' + topic.topicId);
  if (handoff) await expect(page.getByText("What's in the bag?")).toBeVisible();
  return posts;
}
test('keyboard moves keep a level scale and reach the ordinary question without submitting attempts', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const posts = await lesson(page);
  const press = async (name: RegExp) => {
    const b = page.getByRole('button', { name });
    await expect(b).toBeInViewport({ ratio: 1 });
    await expect(b).toBeEnabled();
    await b.press('Enter');
  };
  await press(/find out/);
  await press(/Lift 3/);
  await expect(page.locator('.eq')).toContainText('3x ≠ 15');
  await press(/Split both/);
  await press(/Keep one/);
  await press(/Next puzzle/);
  await press(/Hint/);
  await expect(page.getByRole('status').filter({ hasText: 'Undo' })).toBeVisible();
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.locator('.eq')).toHaveText('4x + 6 = 30');
  await press(/Hint/);
  await expect(page.locator('.say')).toContainText('6 cubes');
  await expect(page.getByRole('button', { name: /Sweep/ })).toContainText('6');
  await page.getByRole('slider').press('End');
  await expect(page.locator('.eq')).toHaveText('4x = 24');
  await press(/Hint/);
  await expect(page.locator('.say')).toContainText('4 equal groups');
  await page.evaluate(() => (document.documentElement.dataset.effectStyle = 'pixel-arcade'));
  await press(/Split both/);
  await press(/Keep one/);
  await press(/Next puzzle/);
  await press(/Add 4/);
  await expect(page.getByText(/Ooh, bold/)).toBeVisible();
  await press(/Take 3x/);
  await press(/Add 4/);
  await press(/Divide both/);
  await press(/Hang on/);
  await press(/Open the bag/);
  await expect(page.getByText('It clicks!')).toBeVisible();
  await press(/Try one/);
  await expect(page.locator('.question__prompt')).toContainText('11');
  expect(posts).toEqual([]);
});
test('the scale fits enlarged text and tips when a bag is dragged off', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await lesson(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await page.getByRole('button', { name: /find out/ }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const bag = page.locator('.scene .bag').first();
  await bag.dragTo(page.locator('.scene'), { targetPosition: { x: 10, y: 10 } });
  await expect(page.locator('.eq')).toContainText('≠');
});
test('a draft stays labelled and the scale moves with motion on', async ({ page }) => {
  await lesson(page);
  await expect(page.getByRole('note').filter({ hasText: 'Draft content' })).toBeVisible();
  await page.getByRole('button', { name: /find out/ }).click();
  const beam = page.locator('.balance #beam');
  await page.getByRole('button', { name: /Lift 3/ }).click();
  await expect(page.locator('.eq')).toContainText('≠');
  await expect(page.getByText(/Clonk!/)).toBeVisible();
  const tilt = await beam.getAttribute('transform');
  await expect(page.getByRole('button', { name: /Split both/ })).toBeVisible({ timeout: 9000 });
  await expect(beam).not.toHaveAttribute('transform', tilt!);
  await expect(page.locator('.eq')).toHaveText('3x = 18');
});
test('dragged cubes can be restored with the slider and the bag opens by touch', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await lesson(page);
  const tap = async (name: RegExp) => page.getByRole('button', { name }).click();
  await tap(/find out/);
  await tap(/Split both/);
  await tap(/Keep one/);
  await tap(/Next puzzle/);
  const scene = page.locator('.scene');
  const off = { targetPosition: { x: 12, y: 12 } };
  await scene.locator('.cube').first().dragTo(scene, off);
  await expect(page.locator('.eq')).toContainText('≠');
  await scene.locator('.cube[data-id="11"]').dragTo(scene, off);
  await expect(page.locator('.eq')).toHaveText('4x + 6 = 30');
  await page.getByRole('slider').press('Home');
  await expect(page.locator('.eq')).toHaveText('4x + 7 = 31');
  await page.getByRole('slider').press('End');
  await tap(/Split both/);
  await tap(/Keep one/);
  await tap(/Next puzzle/);
  await tap(/Take 3x/);
  await tap(/Add 4/);
  await tap(/Divide both/);
  await tap(/Hang on/);
  await page.locator('.bag').click();
  await expect(page.getByText('It clicks!')).toBeVisible();
});

test('the player falls straight through to ordinary practice without the hand-off', async ({
  page,
}) => {
  const posts = await lesson(page, false);
  await expect(page.locator('.question__prompt')).toHaveText('Ordinary question');
  await expect(page.getByText("What's in the bag?")).toHaveCount(0);
  expect(posts).toEqual([]);
});
