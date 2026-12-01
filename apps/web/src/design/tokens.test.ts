import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { arenaTextPairs, contrastRatio, textPairs, tokens } from './tokens';

const tokensCss = readFileSync(join(__dirname, 'tokens.css'), 'utf8').toLowerCase();

const requiredTokens = [
  '--color-primary',
  '--color-primary-edge',
  '--color-text',
  '--color-text-secondary',
  '--color-border',
  '--color-surface',
  '--color-background',
  '--color-success',
  '--color-success-edge',
  '--color-warning',
  '--color-warning-text',
  '--color-danger',
  '--color-danger-edge',
  '--color-gold',
  '--color-streak',
  '--color-mastery-fill',
  '--color-weak',
  '--color-locked',
  '--color-locked-soft',
  '--color-challenge',
  '--color-pip',
  '--color-pip-side',
  '--color-pip-ears',
  '--color-pip-muzzle',
  '--font-family',
  '--font-mono',
  '--font-weight-bold',
  '--font-weight-extrabold',
  '--font-weight-black',
  '--space-1',
  '--space-2',
  '--space-3',
  '--space-4',
  '--space-6',
  '--space-8',
  '--radius-sm',
  '--radius-md',
  '--radius-lg',
  '--radius-pill',
  '--shadow-3d-primary',
  '--shadow-3d-success',
  '--shadow-card',
  '--tap-target',
] as const;

describe('design tokens', () => {
  it('exports every named token', () => {
    for (const name of requiredTokens) {
      expect(tokens, name).toHaveProperty([name]);
    }
  });

  it('uses the colours from the approved mockups', () => {
    expect(tokens['--color-primary']).toBe('#6C47F5');
    expect(tokens['--color-primary-edge']).toBe('#4B2BC9');
    expect(tokens['--color-text']).toBe('#2B2B3A');
    expect(tokens['--color-success']).toBe('#0B8457');
    expect(tokens['--shadow-3d-primary']).toBe('0 5px 0 #4B2BC9');
    expect(tokens['--color-mastery-fill']).toBe('#D9CFFF');
    expect(tokens['--color-weak']).toBe('#C2541A');
    expect(tokens['--color-locked']).toBe('#C4C4CF');
    expect(tokens['--color-locked-soft']).toBe('#E5E5EC');
    expect(tokens['--color-challenge']).toBe('#2B2B3A');
  });

  it('defines every token in the CSS file with the same value', () => {
    for (const [name, value] of Object.entries(tokens)) {
      expect(tokensCss, name).toContain(`${name}: ${value};`.toLowerCase());
    }
  });
});

describe('contrast check', () => {
  it('measures black on white as 21 to 1 and a colour on itself as 1 to 1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#6C47F5', '#6C47F5')).toBeCloseTo(1, 5);
  });

  it('gives the same answer whichever colour comes first', () => {
    expect(contrastRatio('#2B2B3A', '#FFFFFF')).toBe(contrastRatio('#FFFFFF', '#2B2B3A'));
  });

  it('checks the topic map colour pairs', () => {
    const names = textPairs.map((p) => p.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'mastery text on mastery fill',
        'secondary text on locked hex',
        'gold on challenge hex',
        'white on challenge hex',
      ]),
    );
  });

  it.each(textPairs)('$name reaches at least 4.5 to 1', ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('arena theme (practice screens, mockup 22)', () => {
  it('has a deep purple background, chunky answer colours and neon sparks', () => {
    for (const name of [
      '--arena-bg',
      '--arena-raised',
      '--arena-text',
      '--arena-text-secondary',
      '--arena-option-1',
      '--arena-option-2',
      '--arena-option-3',
      '--arena-option-4',
      '--arena-correct',
      '--arena-glow',
      '--arena-spark-0',
      '--arena-spark-3',
    ] as const) {
      expect(tokens, name).toHaveProperty([name]);
    }
  });

  it.each(arenaTextPairs)('$name reaches at least 4.5 to 1', ({ foreground, background }) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps an empty progress track visible: 3 to 1 on the arena (J10f)', () => {
    expect(contrastRatio(tokens['--arena-track'], tokens['--arena-bg'])).toBeGreaterThanOrEqual(3);
  });
});

describe('motion tokens', () => {
  it('matches the timings in the game feel guide', () => {
    expect(tokens['--motion-shake']).toBe('400ms');
    expect(tokens['--motion-burst']).toBe('800ms');
    expect(tokens['--ease-spring']).toMatch(/^cubic-bezier\(/);
  });

  it('never pulses faster than 3 times a second (WCAG 2.3.1)', () => {
    expect(Number.parseInt(tokens['--motion-pulse'], 10)).toBeGreaterThanOrEqual(334);
  });
});

// J18 (W29, program tracing in A-Level Computer Science): code is set in a monospace font, and
// keeps it under the dyslexia-friendly font, because its indentation and columns carry meaning.
describe('the monospace font for code', () => {
  const baseCss = readFileSync(join(__dirname, 'base.css'), 'utf8').replace(/\s+/g, ' ');

  it('is a system monospace stack', () => {
    expect(tokens['--font-mono']).toMatch(/^ui-monospace,.*monospace$/);
  });

  it('sets pre, code, kbd and samp in it', () => {
    expect(baseCss).toMatch(/pre, code, kbd, samp \{ font-family: var\(--font-mono\); \}/);
  });

  it('keeps code monospace when the dyslexia-friendly font is on', () => {
    expect(baseCss).toContain(
      ":root[data-reading-font='dyslexic'] body :is(pre, code, kbd, samp), :root[data-reading-font='dyslexic'] body :is(pre, code, kbd, samp) * { font-family: var(--font-mono) !important; }",
    );
  });
});
