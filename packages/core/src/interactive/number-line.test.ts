import { it, expect } from 'vitest';
import * as line from './number-line';
import n1 from '../../../../content/items/gcse-maths-higher/number/n1.json';
import p3 from '../../../../content/items/gcse-maths-higher/probability/p3.json';
import a22 from '../../../../content/items/gcse-maths-higher/algebra/a22.json';

const cases = [
  ['n1', [-3, 1, 10], ['-3', '0.405', '2/3']],
  ['p3', [0, 10, 5], ['0', '1', 'Even chance']],
  ['a22', [5, 7, 3], ['x > 5', 'x < 7', 'x ≤ 3']],
] as const;
for (const [topic, answers, keys] of cases) {
  it('matches every ' + topic + ' source and accepts exactly one position per task', () => {
    const steps = line.lessons[topic];
    expect(steps).toHaveLength(3);
    steps.forEach((step, i) => {
      const item = [...n1, ...p3, ...a22].find((c) => c.id === step.source)!;
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(
        item.verification.checks.some((c) => c.name === 'quote-check' && c.result === 'pass'),
      ).toBe(true);
      const key =
        item.back ??
        (item.answer && 'accepted' in item.answer ? item.answer.accepted?.[0] : undefined) ??
        item.options?.[item.answer?.option ?? -1];
      expect(key).toBe(keys[i]);
      expect(step.max - step.min).toBeLessThanOrEqual(10);
      expect(step.start).not.toBe(answers[i]);
      for (let tick = step.min - 1; tick <= step.max + 1; tick++) {
        const side = i === 0 ? 'right' : 'left';
        const choice = { tick, side, closed: i === 2 } as const;
        expect(line.judge(step, choice)).toBe(tick === answers[i] ? 'correct' : 'position');
        if (tick === answers[i] && topic === 'a22') {
          expect(line.judge(step, { ...choice, side: side === 'left' ? 'right' : 'left' })).toBe(
            'direction',
          );
          expect(line.judge(step, { ...choice, closed: i !== 2 })).toBe('endpoint');
        }
      }
    });
  });
}
it('uses integer ticks to avoid rounding the fraction or decimal', () => {
  expect(line.label(line.lessons.n1[1], 1)).toBe('0.405');
  expect(line.label(line.lessons.n1[1], 10)).toBe('0.45');
  expect(line.label(line.lessons.n1[2], 9)).toBe('0.6');
  expect(line.label(line.lessons.n1[2], 10)).toBe('2/3');
  expect(line.label(line.lessons.p3[2], 5)).toBe('0.5');
});

it('names the shown sources only for a number-line topic', () => {
  expect(line.shownSources('gcse-maths-h-p3')).toEqual([
    'gcse-maths-h-p3-0110',
    'gcse-maths-h-p3-0109',
    'gcse-maths-h-p3-0102',
  ]);
  expect(line.shownSources('gcse-maths-h-a17')).toEqual([]);
  expect(line.lineTopicOf('gcse-maths-h-a22')).toBe('a22');
  expect(line.lineTopicOf('gcse-maths-h-n10')).toBeUndefined();
});
