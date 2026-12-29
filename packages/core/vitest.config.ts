import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The exhaustive tests take several seconds on a busy machine; vitest 4 enforces the limit.
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/index.ts'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
