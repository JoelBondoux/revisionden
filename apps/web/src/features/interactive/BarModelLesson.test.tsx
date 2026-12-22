import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { barModel } from '@revisionden/core';
import { BarModelLesson } from './BarModelLesson';

const lesson: { topic: 'r5'; hints: [string, string, string] } = {
  topic: 'r5',
  hints: ['First hint', 'Second hint', 'Third hint'],
};
const status = () => screen.getByRole('status');

async function solve(
  user: ReturnType<typeof userEvent.setup>,
  index: number,
  { slips }: { slips: boolean },
) {
  const task = barModel.lessons.r5[index]!;
  const parts = task.parts[0] + task.parts[1];
  const one = task.total / parts;
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(task.prompt);
  for (let n = 1; n < parts - (slips ? 1 : 0); n++)
    await user.click(screen.getByRole('button', { name: 'Another part' }));
  if (slips) {
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Try again. ' + lesson.hints[index]);
    await user.click(screen.getByRole('button', { name: 'Another part' }));
  }
  expect(screen.getAllByTestId('bar-part')).toHaveLength(parts);
  expect(status()).toHaveTextContent('The bar has ' + parts + ' parts.');
  await user.click(screen.getByRole('button', { name: 'Check' }));
  // One part: the bar works out what the parts come to.
  const slider = screen.getByRole('slider', { name: 'One part' });
  for (let v = 1; v < one; v++) await user.click(screen.getByRole('button', { name: 'Higher' }));
  expect(slider).toHaveValue(String(one));
  expect(status()).toHaveTextContent(barModel.unitCheck(task, parts, one));
  await user.click(screen.getByRole('button', { name: 'Check' }));
  // Pick the share the item asks for.
  const shares = [0, 1].map((s) =>
    screen.getByRole('button', {
      name:
        (s ? 'Second share: ' : 'First share: ') +
        barModel.money(task, barModel.shareValue(task, s as 0 | 1)),
    }),
  );
  await user.click(shares[task.ask === 0 ? 1 : 0]!);
  expect(status()).toHaveTextContent('Try again. ' + lesson.hints[index]);
  await user.click(shares[task.ask]!);
  expect(status()).toHaveTextContent(task.explanation);
}

describe('the bar model lesson (AP4)', () => {
  it('splits, values and shares each bar with buttons, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<BarModelLesson lesson={lesson} onFinish={onFinish} />, { wrapper: MemoryRouter });
    await solve(user, 0, { slips: true });
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    await solve(user, 1, { slips: false });
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    await solve(user, 2, { slips: false });
    expect(onFinish).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Try a question' }));
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('marks each share with a pattern and a label, never colour alone', async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={lesson} onFinish={() => {}} />, { wrapper: MemoryRouter });
    for (let n = 1; n < 5; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    const parts = screen.getAllByTestId('bar-part');
    expect(parts.map((p) => p.dataset.share)).toEqual([
      'first',
      'second',
      'second',
      'second',
      'second',
    ]);
    expect(screen.getByText('First share')).toBeVisible();
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'BarModelLesson.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
