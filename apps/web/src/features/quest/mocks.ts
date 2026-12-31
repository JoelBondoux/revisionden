import { http, HttpResponse, type RequestHandler } from 'msw';

/** Demo answers for the family picture (no real data). */
export const questHandlers: RequestHandler[] = [
  http.get('*/v1/student/quest', () =>
    HttpResponse.json({ on: true, parts: 2, finished: 2, picture: 2 }),
  ),
  http.get('*/v1/family/quest', () => HttpResponse.json({ on: false, children: 2 })),
  http.put('*/v1/family/quest', async ({ request }) =>
    HttpResponse.json({ on: ((await request.json()) as { on: boolean }).on, children: 2 }),
  ),
];
