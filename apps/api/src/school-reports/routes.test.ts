import { afterEach, describe, expect, it } from 'vitest';
import { aiUsage, familyEvents, schoolReports } from '@revisionden/db';
import { ParentDashboardSchema } from '@revisionden/core';
import type { AiProvider, AiRequest } from '../ai/types';
import { createTestContext, jsonRequest, type TestContext } from '../test/helpers';

let ctx: TestContext;
afterEach(async () => ctx?.close());

const PHOTO = '/9j/4AAQSkZJRg==';
const RAW = {
  date: '2020-12-01',
  effortScale: '1 (best) to 5',
  rows: [
    { subject: 'Maths', current: '6', target: '7', effort: '2' },
    { subject: 'Art', current: '', target: '', effort: '' },
  ],
};
const REPORT = {
  date: '2020-12-01',
  effortScale: '1 (best) to 5',
  rows: [{ subject: 'Maths', current: '6', target: '7', effort: '2' }],
};

function reader(output: unknown = RAW) {
  const requests: AiRequest[] = [];
  const provider: AiProvider = {
    name: 'anthropic',
    async complete(request) {
      requests.push(request);
      return { output, usage: { inputTokens: 3000, outputTokens: 400 } };
    },
  };
  return { requests, provider };
}

async function setUp(options: Parameters<typeof createTestContext>[0] = {}) {
  ctx = await createTestContext(options);
  const family = await ctx.familyStudent('report_kid');
  const headers = family.parent.headers;
  const call = (method: string, path: string, body?: unknown, as = headers) =>
    ctx.app.request(
      `/v1/students/${family.studentId}/${path}`,
      body === undefined ? { method, headers: as } : jsonRequest(method, body, as),
    );
  return { ...family, headers, call };
}

describe('reading a school report photo', () => {
  it('sends only the picture to Claude and returns the grades to check, saving nothing', async () => {
    const ai = reader();
    const { call, studentId } = await setUp({ aiProviders: { anthropic: ai.provider } });
    const res = await call('POST', 'school-report-reading', { image: PHOTO });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(REPORT);

    const [request] = ai.requests;
    expect(request!.image).toEqual({ mediaType: 'image/jpeg', data: PHOTO });
    expect(request!.model).toBe('claude-haiku-5-5');
    expect(request!.system + request!.user).not.toContain('report_kid');

    expect(await ctx.db.select().from(schoolReports)).toEqual([]);
    const usage = await ctx.db.select().from(aiUsage);
    expect(usage).toHaveLength(1);
    expect(usage[0]).toMatchObject({ studentId, job: 'school_report_reading' });
    expect(JSON.stringify(usage)).not.toContain(PHOTO);
  });

  it('says when nothing could be read', async () => {
    const ai = reader({ date: '', effortScale: '', rows: [] });
    const { call } = await setUp({ aiProviders: { anthropic: ai.provider } });
    const res = await call('POST', 'school-report-reading', { image: PHOTO });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: { code: 'report_not_read' } });
  });

  it('takes a photo bigger than an ordinary request, but not a huge one', async () => {
    const ai = reader();
    const { call } = await setUp({ aiProviders: { anthropic: ai.provider } });
    const send = (length: number) =>
      call('POST', 'school-report-reading', { image: '/9j/' + 'A'.repeat(length) });
    expect((await send(400_000)).status).toBe(200);
    expect((await send(2_000_000)).status).toBe(413);
  });

  it('refuses anything that is not a JPEG, and says when AI is off', async () => {
    const { call } = await setUp();
    expect((await call('POST', 'school-report-reading', { image: 'iVBORw0K' })).status).toBe(400);
    const off = await call('POST', 'school-report-reading', { image: PHOTO });
    expect(off.status).toBe(503);
    expect(await off.json()).toMatchObject({ error: { code: 'ai_unavailable' } });
  });

  it('is rate limited like other AI requests', async () => {
    const ai = reader();
    const { call } = await setUp({ aiProviders: { anthropic: ai.provider }, aiLimit: 1 });
    expect((await call('POST', 'school-report-reading', { image: PHOTO })).status).toBe(200);
    expect((await call('POST', 'school-report-reading', { image: PHOTO })).status).toBe(429);
  });
});

describe('saved school reports', () => {
  it('keeps only what the parent checked, lists newest first and can be removed', async () => {
    const { call } = await setUp();
    const first = await call('POST', 'school-reports', REPORT);
    expect(first.status).toBe(201);
    await call('POST', 'school-reports', { ...REPORT, date: '2020-12-20' });

    const list = async () =>
      ((await (await call('GET', 'school-reports')).json()) as { reports: { id: string }[] })
        .reports;
    const reports = await list();
    expect(reports).toMatchObject([{ date: '2020-12-20' }, REPORT]);

    expect((await call('DELETE', `school-reports/${reports[0]!.id}`)).status).toBe(204);
    expect(await list()).toMatchObject([REPORT]);
    expect((await call('DELETE', `school-reports/${reports[0]!.id}`)).status).toBe(404);
    expect((await call('DELETE', 'school-reports/nope')).status).toBe(404);

    const kinds = (await ctx.db.select().from(familyEvents)).map((e) => e.kind);
    expect(kinds.filter((k) => k === 'report_added')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'report_removed')).toHaveLength(1);
  });

  it('refuses contact details and a date in the future', async () => {
    const { call } = await setUp();
    const withEmail = {
      ...REPORT,
      rows: [{ ...REPORT.rows[0], subject: 'sir@school.example.com' }],
    };
    expect((await call('POST', 'school-reports', withEmail)).status).toBe(400);
    expect((await call('POST', 'school-reports', { ...REPORT, date: '2999-01-01' })).status).toBe(
      400,
    );
  });

  it('is only for the child’s own parents', async () => {
    const { call } = await setUp();
    const other = await ctx.familyStudent('other_kid');
    const as = other.parent.headers;
    expect((await call('GET', 'school-reports', undefined, as)).status).toBe(404);
    expect((await call('POST', 'school-reports', REPORT, as)).status).toBe(404);
    expect((await call('POST', 'school-report-reading', { image: PHOTO }, as)).status).toBe(404);
    expect((await call('GET', 'school-reports', undefined, {})).status).toBe(401);
  });

  it('shows the latest effort scores on the parent dashboard', async () => {
    const { call } = await setUp();
    const effort = async () =>
      ParentDashboardSchema.parse(await (await call('GET', 'dashboard')).json()).effortScores;
    expect(await effort()).toBeNull();
    await call('POST', 'school-reports', REPORT);
    // A newer report without effort scores does not hide the last ones.
    const noEffort = [{ subject: 'Maths', current: '6', target: null, effort: null }];
    await call('POST', 'school-reports', { ...REPORT, date: '2020-12-20', rows: noEffort });
    expect(await effort()).toEqual({
      date: '2020-12-01',
      scores: [{ label: 'Maths', value: '2', scale: '1 (best) to 5' }],
    });
  });
});
