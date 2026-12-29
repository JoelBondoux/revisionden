import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { percentBar } from '@revisionden/core';
import { BarModelLesson } from './BarModelLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const status = () => screen.getByRole('status');
const cells = () => screen.getAllByTestId('percent-part');
const [cut, grow, back] = percentBar.lessons;

describe('the percentage bar (AP8, R9)', () => {
  it('runs all three R9 puzzles by buttons, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<BarModelLesson lesson={{ topic: 'r9', hints }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    const press = (name: string, times = 1) =>
      (async () => {
        for (let n = 0; n < times; n++) await user.click(screen.getByRole('button', { name }));
      })();

    // 0102: £45 reduced by 20%.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(cut.prompt);
    expect(screen.getByText('£45')).toBeInTheDocument();
    await press('Another part', 3);
    await press('Check');
    expect(status()).toHaveTextContent('Try again. First hint');
    await press('Another part');
    await press('Check');
    await press('Higher', 8);
    expect(status()).toHaveTextContent('5 × £9 = £45');
    await press('Check');
    await press('Shrink the bar');
    expect(status()).toHaveTextContent('4 parts: 80% = £36');
    // The part taken away is dashed and labelled by its state, never colour alone.
    expect(cells().map((c) => c.dataset.change)).toEqual([
      'kept',
      'kept',
      'kept',
      'kept',
      'removed',
      'empty',
      'empty',
      'empty',
    ]);
    await press('Check');
    expect(status()).toHaveTextContent('★ Spot on! ' + percentBar.solvedText(cut, 5, 4, 9));
    await press('Next puzzle');

    // 0106: 20 cm to 27 cm. Ten parts are fair but cannot show the rise: not a miss.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(grow.prompt);
    await press('Another part', 9);
    await press('Check');
    expect(status()).toHaveTextContent(percentBar.ui.notWhole);
    expect(status()).not.toHaveTextContent('Try again');
    await press('Another part', 10);
    await press('Check');
    await press('Higher');
    await press('Lower');
    expect(status()).toHaveTextContent('20 × 1 cm = 20 cm');
    await press('Check');
    expect(screen.getByText(percentBar.ui.start)).toBeVisible();
    for (let n = 0; n < 7; n++) {
      await press('Grow the bar');
      // The rise is the answer, so no live line states a percentage.
      expect(status()).not.toHaveTextContent('%');
    }
    expect(status()).toHaveTextContent('27 parts = 27 cm');
    expect(cells().filter((c) => c.dataset.change === 'added')).toHaveLength(7);
    await press('Check');
    expect(status()).toHaveTextContent(percentBar.solvedText(grow, 20, 27, 1));
    await press('Next puzzle');

    // 0108: the whole is "?", so the change comes first, then one part from the £68.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(back.prompt);
    expect(screen.getByText('?')).toBeInTheDocument();
    await press('Another part', 19);
    await press('Check');
    await press('Shrink the bar', 3);
    expect(status()).toHaveTextContent('17 parts: 85%');
    expect(status()).not.toHaveTextContent('£');
    await press('Check');
    expect(screen.getByRole('slider', { name: 'One part' })).toHaveAttribute('max', '68');
    await press('Higher', 3);
    expect(status()).toHaveTextContent('17 × £4 = £68');
    await press('Check');
    expect(status()).toHaveTextContent(percentBar.solvedText(back, 20, 17, 4));
    await press('Try a question');
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'PercentBar.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each|percent\w*)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
