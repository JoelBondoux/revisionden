import { it, expect } from 'vitest';
import { challenges, expand } from './factor-grid';
import bank from '../../../../content/items/gcse-maths-higher/algebra/a4.json';
for (const task of challenges) {
  it(
    'matches the checked source and every grid agrees with direct multiplication for ' + task.id,
    () => {
      const item = bank.find((i) => i.id === task.id)!;
      expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
      expect(item.prompt).toBe(task.prompt);
      // The hint state shows the verified item's own hint, never new maths.
      expect(task.hint).toBe(item.hint);
      const matches = task.choices.map((c) => expand(task, c)).filter((r) => r.correct);
      expect(matches).toHaveLength(1);
      expect(matches[0]!.brackets.replaceAll('−', '-')).toBe(item.options![item.answer!.option!]);
      for (const option of task.choices) {
        const { a, b, c, correct } = expand(task, option);
        for (const x of [-7, -1, 0, 1, 3, 7]) {
          // At a root the factored expression can evaluate to JavaScript's negative zero.
          expect(Math.abs(a * x * x + b * x + c - (task.a * x + option.p) * (x + option.q))).toBe(
            0,
          );
        }
        expect(correct).toBe(b === task.b && c === task.c);
      }
    },
  );
}
