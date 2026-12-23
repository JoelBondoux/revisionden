import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { barModel } from '@revisionden/core';
import { BarModelLesson } from './BarModelLesson';

const lesson: { topic: barModel.Topic; hints: [string, string, string] } = {
  topic: 'r5',
  hints: ['First hint', 'Second hint', 'Third hint'],
};
const status = () => screen.getByRole('status');

async function solve(
  user: ReturnType<typeof userEvent.setup>,
  index: number,
  { slips, topic = 'r5' }: { slips: boolean; topic?: barModel.Topic },
) {
  const task = barModel.lessons[topic][index]!;
  const parts = task.parts[0] + task.parts[1];
  const one = task.known
    ? task.known.amount / task.parts[task.known.share]
    : (task.total ?? 0) / parts;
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
  if (task.answer !== 'fraction') await value(user, task, parts, one);
  // Pick the share the item asks for.
  const shares = [0, 1].map((s) =>
    screen.getByRole('button', {
      name:
        (s ? 'Second share: ' : 'First share: ') +
        (task.answer === 'fraction'
          ? barModel.fractionOf(task, s as 0 | 1, parts)
          : barModel.money(task, barModel.shareValue(task, s as 0 | 1))),
    }),
  );
  await user.click(shares[task.ask === 0 ? 1 : 0]!);
  expect(status()).toHaveTextContent('Try again. ' + hintsFor(index));
  await user.click(shares[task.ask]!);
  expect(status()).toHaveTextContent(task.explanation);
}
const hintsFor = (index: number) => lesson.hints[index];

/** One part: the bar works out what the counted parts come to. */
async function value(
  user: ReturnType<typeof userEvent.setup>,
  task: barModel.Share,
  parts: number,
  one: number,
) {
  const slider = screen.getByRole('slider', { name: 'One part' });
  for (let v = 1; v < one; v++) await user.click(screen.getByRole('button', { name: 'Higher' }));
  expect(slider).toHaveValue(String(one));
  expect(status()).toHaveTextContent(barModel.unitCheck(task, parts, one));
  await user.click(screen.getByRole('button', { name: 'Check' }));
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

  it.each(['n11', 'n12'] as const)('runs every %s puzzle, then hands over', async (topic) => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<BarModelLesson lesson={{ ...lesson, topic }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    for (const index of [0, 1, 2]) {
      await solve(user, index, { slips: index === 0, topic });
      await user.click(
        screen.getByRole('button', { name: index === 2 ? 'Try a question' : 'Next puzzle' }),
      );
    }
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('accepts a finer split and its equivalent fraction (correct maths is always right)', async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={{ ...lesson, topic: 'n11' }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    for (let n = 1; n < 8; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).not.toHaveTextContent('Try again');
    // A fraction question shows no part values and no size for the whole.
    expect(screen.getAllByTestId('bar-part').map((p) => p.textContent)).toEqual(Array(8).fill(''));
    expect(screen.queryByText('?')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'First share: 2/8' }));
    // The pupil's own eight parts, then the item's way, set apart (Codex on #1097).
    expect(status()).toHaveTextContent(
      'There are 8 parts and the share is 2 of them: 2/8. Another way: ' +
        barModel.lessons.n11[0].explanation,
    );
  });

  it("works out a finer R5 split from the pupil's own bar (Codex on #1097)", async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={lesson} onFinish={() => {}} />, { wrapper: MemoryRouter });
    for (let n = 1; n < 10; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Higher' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'First share: 4' }));
    expect(status()).toHaveTextContent(
      'There are 10 parts, so one part is 20 ÷ 10 = 2. The share is 2 parts: 2 × 2 = 4.',
    );
    expect(status()).toHaveTextContent('Another way: ' + barModel.lessons.r5[0].explanation);
  });

  it('shows the known share and an unknown whole for N11 0005', async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={{ ...lesson, topic: 'n11' }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    for (const index of [0, 1]) {
      await solve(user, index, { slips: false, topic: 'n11' });
      await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    }
    for (let n = 1; n < 7; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    expect(screen.getByText('Second share: 24')).toBeInTheDocument();
    expect(screen.getByText('?')).toBeInTheDocument();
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
