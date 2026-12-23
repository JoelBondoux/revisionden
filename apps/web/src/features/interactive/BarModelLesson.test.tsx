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
  if (!barModel.isShare(task)) throw new Error('a share puzzle');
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
  // Pick the share the item asks for. P2 names a share by the bar itself ("1 part: 20").
  const shares = screen
    .getAllByRole('button')
    .filter((b) => b.hasAttribute('data-share') && b.closest('.bar-controls'));
  expect(shares.map((b) => b.textContent)).toEqual(
    ([0, 1] as const).map((s) =>
      task.trials
        ? barModel.countLabel(task, s, parts)
        : (s ? 'Second share: ' : 'First share: ') +
          (task.answer === 'fraction'
            ? barModel.fractionOf(task, s, parts)
            : barModel.money(task, barModel.shareValue(task, s))),
    ),
  );
  // The other share is refused only when it is worth something else.
  const other = task.ask === 0 ? 1 : 0;
  if (task.parts[other] !== task.parts[task.ask]) {
    await user.click(shares[other]!);
    expect(status()).toHaveTextContent('Try again. ' + hintsFor(index));
  }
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

  it.each(['n11', 'n12', 'p2'] as const)('runs every %s puzzle, then hands over', async (topic) => {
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

  it('names P2 puzzles by what the items ask, and accepts a finer split of the trials (AP15)', async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={{ ...lesson, topic: 'p2' }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    expect(screen.getByText('What to expect')).toBeInTheDocument();
    // 0103: 90 flips in 1 : 1. Ten parts of 9 is as right as two parts of 45.
    await solve(user, 0, { slips: false, topic: 'p2' });
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    for (let n = 1; n < 10; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).not.toHaveTextContent('Try again');
  });

  it.each([2, 6])(
    'accepts either coin share, worth 45 each, and marks the one tapped (P2 0103 in %i parts)',
    async (parts) => {
      for (const tapped of [0, 1] as const) {
        const user = userEvent.setup();
        const view = render(
          <BarModelLesson lesson={{ ...lesson, topic: 'p2' }} onFinish={() => {}} />,
          {
            wrapper: MemoryRouter,
          },
        );
        await solve(user, 0, { slips: false, topic: 'p2' });
        await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
        for (let n = 1; n < parts; n++)
          await user.click(screen.getByRole('button', { name: 'Another part' }));
        await user.click(screen.getByRole('button', { name: 'Check' }));
        for (let v = 1; v < 90 / parts; v++)
          await user.click(screen.getByRole('button', { name: 'Higher' }));
        await user.click(screen.getByRole('button', { name: 'Check' }));
        expect(status()).toHaveTextContent('Tap how many times you would expect.');
        const picks = Array.from(document.querySelectorAll('.bar-controls button[data-share]'));
        expect(picks.map((b) => b.textContent)).toEqual(
          Array(2).fill(`${parts / 2} part${parts === 2 ? '' : 's'}: 45`),
        );
        // No first or second share key on a P2 bar.
        expect(document.querySelector('.bar-key')).toBeNull();
        await user.click(picks[tapped]!);
        expect(status()).toHaveTextContent('★');
        expect(picks[tapped]).toHaveAttribute('aria-pressed', 'true');
        expect(picks[1 - tapped]).toHaveAttribute('aria-pressed', 'false');
        const marked = screen.getAllByTestId('bar-part').filter((p) => p.dataset.picked === 'true');
        expect(marked.map((p) => p.dataset.share)).toEqual(
          Array(parts / 2).fill(tapped ? 'second' : 'first'),
        );
        view.unmount();
      }
    },
  );

  it('says a fair coin split whose parts are not whole is not a miss, as R9 does (P2 0103)', async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={{ ...lesson, topic: 'p2' }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    await solve(user, 0, { slips: false, topic: 'p2' });
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    for (let n = 1; n < 4; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent(barModel.ui.notWhole);
    expect(status()).not.toHaveTextContent('Try again.');
  });

  it.each([
    ['n11', 2, 7],
    ['n12', 0, 4],
    ['p2', 0, 6],
  ] as const)(
    'shows nothing at the right split (%s puzzle %i) that a wrong split does not show, before Check',
    async (topic, index, right) => {
      const user = userEvent.setup();
      render(<BarModelLesson lesson={{ ...lesson, topic }} onFinish={() => {}} />, {
        wrapper: MemoryRouter,
      });
      for (let i = 0; i < index; i++) {
        await solve(user, i, { slips: false, topic });
        await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
      }
      const look = () => ({
        shares: screen.getAllByTestId('bar-part').map((p) => p.dataset.share),
        key: document.querySelector('.bar-key')?.textContent ?? null,
        figure: screen.getByRole('figure').textContent,
      });
      for (let n = 1; n < right - 1; n++)
        await user.click(screen.getByRole('button', { name: 'Another part' }));
      const wrong = look();
      await user.click(screen.getByRole('button', { name: 'Another part' }));
      const atRight = look();
      expect(atRight.shares.every((s) => s === wrong.shares[0])).toBe(true);
      expect(atRight.key).toBe(wrong.key);
      expect(atRight.figure).toBe(wrong.figure);
      // N11 0005 gives one share's amount: its value shows from the start.
      if (topic === 'n11') expect(atRight.key).toContain('24');
    },
  );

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

  it('marks each share by its own label as well as its colour, never colour alone', async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={lesson} onFinish={() => {}} />, { wrapper: MemoryRouter });
    for (let n = 1; n < 5; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    // The shares show once the split has passed Check (AP15), never before.
    await user.click(screen.getByRole('button', { name: 'Check' }));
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

  it('counts the parts in all for R4, then groups both bars, then hands over (AP7b)', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<BarModelLesson lesson={{ ...lesson, topic: 'r4' }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    const [parts, simplest, unit] = barModel.lessons.r4;
    // 0110: the split is the answer, so a right split solves it with the item's explanation.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(parts.prompt);
    for (let n = 1; n < 8; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Try again. First hint');
    await user.click(screen.getByRole('button', { name: 'Another part' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('★ Spot on! ' + parts.explanation);
    expect(screen.queryByRole('slider')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));

    // 0101: two bars of blocks, grouped by the pupil.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(simplest.prompt);
    expect(screen.getAllByTestId('bar-block')).toHaveLength(30);
    expect(screen.getByRole('button', { name: 'Shrink the groups' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    const grow = () => user.click(screen.getByRole('button', { name: 'Grow the groups' }));
    await grow();
    await grow();
    expect(status()).toHaveTextContent(barModel.groupText(simplest as barModel.Groups, 3));
    // An equal ratio that still groups further is not the simplest form.
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Try again. Second hint');
    await grow();
    expect(status()).toHaveTextContent('Groups of 4: 18 leaves 2 over.');
    await grow();
    await grow();
    expect(status()).toHaveTextContent('so 12 : 18 = 2 : 3.');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('★ Spot on! ' + simplest.explanation);
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));

    // 0111: make the first bar one group.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(unit.prompt);
    await grow();
    expect(status()).toHaveTextContent('Groups of 2: 3 leaves 1 over.');
    await grow();
    expect(screen.getByRole('button', { name: 'Grow the groups' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('★ Spot on! ' + unit.explanation);
    await user.click(screen.getByRole('button', { name: 'Try a question' }));
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('shows groups and left-over blocks by shape and label, never colour alone', async () => {
    const user = userEvent.setup();
    render(<BarModelLesson lesson={{ ...lesson, topic: 'r4' }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    for (let n = 1; n < 9; n++)
      await user.click(screen.getByRole('button', { name: 'Another part' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    for (let n = 1; n < 4; n++)
      await user.click(screen.getByRole('button', { name: 'Grow the groups' }));
    const blocks = screen.getAllByTestId('bar-block');
    const second = blocks.filter((b) => b.dataset.bar === 'second');
    expect(second).toHaveLength(18);
    expect(second.slice(-3).map((b) => b.dataset.group)).toEqual(['3', 'over', 'over']);
    expect(screen.getByText('First share')).toBeVisible();
    expect(screen.getByText('Second share')).toBeVisible();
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
