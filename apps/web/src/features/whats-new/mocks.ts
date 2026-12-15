import { http, HttpResponse } from 'msw';

/** W10 "What's new for you": nothing new by default, the normal case today. */
export const whatsNewHandlers = [
  http.get('*/v1/student/whats-new', () => HttpResponse.json({ seenAt: null, topics: [] })),
  http.post('*/v1/student/whats-new/seen', () => new HttpResponse(null, { status: 204 })),
];
