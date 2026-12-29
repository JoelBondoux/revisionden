import { matchRoutes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { routes } from './routes';

describe('links made to freeze the app', () => {
  // GHSA-x8j4-g9rr-8j87: matching took time in proportion to the square of the slashes
  // (several seconds for this link); it now takes a few milliseconds.
  it('finds the page for a link stuffed with slashes without a pause', () => {
    const link = `/map${'/'.repeat(80_000)}x`;
    const started = performance.now();
    const matches = matchRoutes(routes, link);
    expect(performance.now() - started).toBeLessThan(1000);
    expect(matches?.at(-1)?.route.path).toBe('*');
  });
});
