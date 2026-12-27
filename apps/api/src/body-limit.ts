import type { MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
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
const BATCH_PATH = '/v1/review/batches';

const onError = (): never => {
  throw new ApiError(413, 'body_too_large', 'That is too much to send at once');
};
const standard = bodyLimit({ maxSize: MAX_BODY_BYTES, onError });
const batch = bodyLimit({ maxSize: MAX_BATCH_BODY_BYTES, onError });

/** Refuses an oversized body with 413 before anything parses it. */
export const limitBodySize: MiddlewareHandler = (c, next) =>
  (c.req.path === BATCH_PATH ? batch : standard)(c, next);
