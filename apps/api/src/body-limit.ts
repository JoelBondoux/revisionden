import type { MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { MAX_REPORT_PHOTO_CHARS } from '@revisionden/core';
import { ApiError } from './errors';

/**
 * The most a request body may hold. The longest text any route takes is 5,000 characters, which
 * fits even when every character needs six bytes. Zod 3 reports every wrong entry in a list, even
 * one with a `max`, so without this a single request could use up the Worker's 128 MB of memory
 * (GHSA-mrhx-c7xc-m3w5).
 */
export const MAX_BODY_BYTES = 32 * 1024;

/** Review batches carry item snapshots, so they get more room (reviewers only). */
export const MAX_BATCH_BODY_BYTES = 128 * 1024;
/** A school report photo as base64 inside JSON (packages/core/src/school-report.ts). */
export const MAX_PHOTO_BODY_BYTES = MAX_REPORT_PHOTO_CHARS + 1024;
const PHOTO_PATH = /^\/v1\/students\/[^/]+\/school-report-reading$/;

const BATCH_PATH = '/v1/review/batches';

const onError = (): never => {
  throw new ApiError(413, 'body_too_large', 'That is too much to send at once');
};
const standard = bodyLimit({ maxSize: MAX_BODY_BYTES, onError });
const batch = bodyLimit({ maxSize: MAX_BATCH_BODY_BYTES, onError });
const photo = bodyLimit({ maxSize: MAX_PHOTO_BODY_BYTES, onError });

const limitFor = (path: string) => {
  if (path === BATCH_PATH) return batch;
  return PHOTO_PATH.test(path) ? photo : standard;
};

/** Refuses an oversized body with 413 before anything parses it. */
export const limitBodySize: MiddlewareHandler = (c, next) => limitFor(c.req.path)(c, next);
