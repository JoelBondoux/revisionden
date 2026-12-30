import { expect, test, type Page } from '@playwright/test';
import { axeWhenSettled } from './support/axe';

/*
 * SR1: a school report as a PDF (docs/PRODUCT_RULES.md "School reports"). The PDF is turned into a
 * picture in the browser, which unit tests can't do, so this drives the built app: open a two-page
 * PDF, turn to page 2, cut off the top, and check the picture sent has the grades' part and none of
 * the covered part. Everything is made up; the API is stubbed.
 */

const CHILD = '00000000-0000-4000-8000-0000000000b1';

/** Two pages. On each, the top quarter (where a name would be) is red; page 2 is blue below. */
function madeUpPdf() {
  const page = (below: string, words: string) =>
    `1 0 0 rg 0 600 600 200 re f ${below} rg 0 0 600 600 re f 0 g BT /F1 40 Tf 40 300 Td (${words}) Tj ET`;
  const stream = (s: string) => `<< /Length ${s.length} >>\nstream\n${s}\nendstream`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    ...[5, 6].map(
      (n) =>
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Contents ${n} 0 R /Resources << /Font << /F1 7 0 R >> >> >>`,
    ),
    stream(page('1 1 1', 'Comments')),
    stream(page('0.8 0.8 1', 'Maths 6')),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let body = '%PDF-1.4\n';
  const starts = objects.map((object, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const table = starts.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('');
  return Buffer.from(
    `${body}xref\n0 8\n0000000000 65535 f \n${table}trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n${body.length}\n%%EOF`,
  );
}

/** How much of a JPEG is red (covered), and how much is page 2's blue. */
const colours = (page: Page, image: string) =>
  page.evaluate(async (data) => {
    const picture = new Image();
    picture.src = `data:image/jpeg;base64,${data}`;
    await picture.decode();
    const canvas = document.createElement('canvas');
    canvas.width = picture.width;
    canvas.height = picture.height;
    const draw = canvas.getContext('2d')!;
    draw.drawImage(picture, 0, 0);
    const { data: px } = draw.getImageData(0, 0, canvas.width, canvas.height);
    let red = 0;
    let blue = 0;
    let dark = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i]! > px[i + 1]! + 60) red++;
      if (px[i + 2]! > px[i]! + 30) blue++;
      if (px[i]! + px[i + 1]! + px[i + 2]! < 150) dark++;
    }
    return { red, blueShare: blue / (px.length / 4), dark };
  }, image);

test('a parent adds a report from page 2 of a PDF, and the covered part is never sent', async ({
  page,
}) => {
  let sent = '';
  await page.route('**/v1/**', (route) => {
    const url = route.request().url();
    if (url.endsWith('/school-reports')) return route.fulfill({ json: { reports: [] } });
    if (url.endsWith('/school-report-reading')) {
      sent = (route.request().postDataJSON() as { image: string }).image;
      const rows = [{ subject: 'Maths', current: '6', target: null, effort: null }];
      return route.fulfill({ json: { date: null, effortScale: null, rows } });
    }
    return route.fulfill({
      status: 404,
      json: { error: { code: 'not_found', message: 'Not stubbed', ref: 'RD-E2E000' } },
    });
  });
  await page.goto(`/parent/school-report/${CHILD}`);
  await page
    .getByLabel('Choose a photo or PDF')
    .setInputFiles({ name: 'report.pdf', mimeType: 'application/pdf', buffer: madeUpPdf() });
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByLabel('Cut off the top').fill('26');
  expect((await axeWhenSettled(page)).violations).toEqual([]);

  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Read the grades' }).click();
  await expect(page.getByRole('heading', { name: 'Check the grades' })).toBeVisible();
  const seen = await colours(page, sent);
  expect(seen.red).toBe(0);
  expect(seen.blueShare).toBeGreaterThan(0.9);
  expect(seen.dark).toBeGreaterThan(500); // the words were drawn, though the PDF carries no font
});
