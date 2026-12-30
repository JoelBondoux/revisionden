import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ApiErrorSchema } from '@revisionden/core';
import { MAX_BATCH_BODY_BYTES, MAX_BODY_BYTES, MAX_PHOTO_BODY_BYTES } from './body-limit';
import { createTestContext, jsonRequest, TEST_CONFIG, type TestContext } from './test/helpers';

/** A JSON body of exactly `bytes` bytes: a list with one wrong entry after another. */
function oversizedList(key: string, bytes: number): string {
  const start = `{"${key}":[1`;
  const end = ']}';
  const room = bytes - start.length - end.length;
  return start + ',1'.repeat(Math.floor(room / 2)) + ' '.repeat(room % 2) + end;
}

const post = (body: BodyInit, headers: Record<string, string> = {}): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body,
});

describe('request size limit', () => {
  let t: TestContext;
  beforeAll(async () => {
    t = await createTestContext();
  });
  afterAll(async () => {
    await t.close();
  });

  const codeOf = async (res: Response) => ApiErrorSchema.parse(await res.json()).error.code;

  it('refuses a huge list on a route anyone can call, before checking each entry', async () => {
    const res = await t.app.request(
      '/v1/device/unlock/options',
      post(oversizedList('credentialIds', MAX_BODY_BYTES + 1)),
    );
    expect(res.status).toBe(413);
    const { error } = ApiErrorSchema.parse(await res.json());
    expect(error.code).toBe('body_too_large');
    expect(error.details).toBeUndefined();
    expect(error.ref).toMatch(/^RD-/);
  });

  it('lets only the school report photo route take a photo, up to its own limit', async () => {
    const status = async (path: string, bytes: number) =>
      (await t.app.request(path, post(oversizedList('image', bytes)))).status;
    const reading = '/v1/students/some-child/school-report-reading';
    expect(await status(reading, MAX_PHOTO_BODY_BYTES)).toBe(401); // Past the size check.
    expect(await status(reading, MAX_PHOTO_BODY_BYTES + 1)).toBe(413);
    expect(await status('/v1/students/some-child/school-reports', MAX_BODY_BYTES + 1)).toBe(413);
  });

  it('refuses a body whose stated length is over the limit', async () => {
    const res = await t.app.request(
      '/v1/device/unlock/options',
      post('{}', { 'content-length': String(MAX_BODY_BYTES + 1) }),
    );
    expect(res.status).toBe(413);
  });

  it('refuses a body sent in pieces with no stated length', async () => {
    const piece = new Uint8Array(MAX_BODY_BYTES / 2).fill(32);
    const pieces = new ReadableStream({
      start(controller) {
        for (let i = 0; i < 3; i += 1) controller.enqueue(piece);
        controller.close();
      },
    });
    const res = await t.app.request('/v1/client-errors', {
      ...post(pieces as unknown as BodyInit),
      duplex: 'half',
    } as RequestInit);
    expect(res.status).toBe(413);
  });

  it('covers the sign-in routes', async () => {
    const res = await t.app.request(
      '/api/auth/sign-in/social',
      post(oversizedList('provider', MAX_BODY_BYTES + 1), { origin: TEST_CONFIG.webOrigin }),
    );
    expect(res.status).toBe(413);
  });

  it('lets the web app read the answer (CORS headers are still set)', async () => {
    const res = await t.app.request(
      '/v1/client-errors',
      post(oversizedList('ref', MAX_BODY_BYTES + 1), { origin: TEST_CONFIG.webOrigin }),
    );
    expect(res.status).toBe(413);
    expect(res.headers.get('access-control-allow-origin')).toBe(TEST_CONFIG.webOrigin);
  });

  it('still reads and checks a body exactly at the limit', async () => {
    const res = await t.app.request(
      '/v1/device/unlock/options',
      post(oversizedList('credentialIds', MAX_BODY_BYTES)),
    );
    expect(res.status).toBe(400);
    expect(await codeOf(res)).toBe('invalid_request');
  });

  it('leaves room for the longest text a family can send, however it is encoded', async () => {
    // Complaint messages allow 5,000 characters; the longest JSON form is six bytes each.
    const body = JSON.stringify({ text: '\u0001'.repeat(5000) });
    expect(new TextEncoder().encode(body).length).toBeLessThan(MAX_BODY_BYTES);
    const { headers } = await t.signInParent();
    const res = await t.app.request(
      '/v1/complaints/00000000-0000-4000-8000-000000000001/messages',
      jsonRequest('POST', { text: 'é'.repeat(5000) }, headers),
    );
    expect(res.status).toBe(404);
  });

  it('gives review batches a larger limit, but still a limit', async () => {
    const send = (bytes: number) =>
      t.app.request('/v1/review/batches', post(oversizedList('items', bytes)));
    expect((await send(MAX_BODY_BYTES + 1)).status).toBe(401); // read, then asked to sign in
    expect((await send(MAX_BATCH_BODY_BYTES + 1)).status).toBe(413);
  });
});
