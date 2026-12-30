import {
  SchoolReportReadingSchema,
  SchoolReportSchema,
  SchoolReportsSchema,
  type SaveSchoolReport,
  type SchoolReport,
  type SchoolReportReading,
} from '@revisionden/core';
import { z, type ZodType } from 'zod';
import { apiRequest } from '../../api/client';

export interface SchoolReportApi {
  /** Reads the grades from a covered photo. Nothing is saved. */
  read(studentId: string, image: string): Promise<SchoolReportReading>;
  list(studentId: string): Promise<SchoolReport[]>;
  save(studentId: string, report: SaveSchoolReport): Promise<SchoolReport>;
  remove(studentId: string, reportId: string): Promise<void>;
}

/** Client for apps/api/src/school-reports. */
export function createSchoolReportApi(baseUrl: string): SchoolReportApi {
  const send = <T>(
    method: string,
    studentId: string,
    path: string,
    schema: ZodType<T, z.ZodTypeDef, unknown>,
    body?: unknown,
  ) =>
    apiRequest(
      { baseUrl },
      `v1/students/${encodeURIComponent(studentId)}/${path}`,
      schema as ZodType<T>,
      { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) },
    );
  return {
    read: (id, image) =>
      send('POST', id, 'school-report-reading', SchoolReportReadingSchema, { image }),
    list: async (id) => (await send('GET', id, 'school-reports', SchoolReportsSchema)).reports,
    save: (id, report) => send('POST', id, 'school-reports', SchoolReportSchema, report),
    remove: async (id, reportId) => {
      await send('DELETE', id, `school-reports/${encodeURIComponent(reportId)}`, z.unknown());
    },
  };
}
