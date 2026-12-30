import { http, HttpResponse } from 'msw';
import type { SaveSchoolReport, SchoolReport, SchoolReportReading } from '@revisionden/core';

let reports: SchoolReport[] = [];

export function resetSchoolReportMocks(saved: SchoolReport[] = []) {
  reports = saved;
}

/** School reports (workstream SR1). Made-up grades. */
export const schoolReportHandlers = [
  http.post('*/v1/students/:id/school-report-reading', () =>
    HttpResponse.json({
      date: '2026-12-11',
      effortScale: '1 (best) to 4',
      rows: [
        { subject: 'Maths', current: '6', target: '7', effort: '2' },
        { subject: 'French', current: '5', target: '6', effort: '1' },
      ],
    } satisfies SchoolReportReading),
  ),
  http.get('*/v1/students/:id/school-reports', () => HttpResponse.json({ reports })),
  http.post('*/v1/students/:id/school-reports', async ({ request }) => {
    const report = {
      id: `r${reports.length + 1}`,
      ...((await request.json()) as SaveSchoolReport),
    };
    reports = [report, ...reports].sort((a, b) => b.date.localeCompare(a.date));
    return HttpResponse.json(report, { status: 201 });
  }),
  http.delete('*/v1/students/:id/school-reports/:reportId', ({ params }) => {
    reports = reports.filter((r) => r.id !== params.reportId);
    return new HttpResponse(null, { status: 204 });
  }),
];
