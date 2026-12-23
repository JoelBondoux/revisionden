import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { lineDraw, linePlotter } from '@revisionden/core';
import { LinePlotterLesson } from './LinePlotterLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const status = () => screen.getByRole('status');
type User = ReturnType<typeof userEvent.setup>;

async function walk(user: User, from: readonly number[], to: readonly number[]) {
  const [dx, dy] = [to[0]! - from[0]!, to[1]! - from[1]!];
  for (let i = 0; i < Math.abs(dx); i++)
    await user.click(screen.getByRole('button', { name: dx < 0 ? 'Left' : 'Right' }));
  for (let i = 0; i < Math.abs(dy); i++)
    await user.click(screen.getByRole('button', { name: dy < 0 ? 'Down' : 'Up' }));
}
const choose = (user: User, name: 'First point' | 'Second point') =>
  user.click(screen.getByRole('button', { name }));

describe('drawing a line (AP9, A9 and A10)', () => {
  it('draws each A9 line from one or two points, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<LinePlotterLesson lesson={{ topic: 'a9', hints }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    const [steep, parallel, crossing] = linePlotter.lessons.a9;

    // 0104: (2, 1) is given; the pupil places one more point.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(steep.prompt);
    expect(screen.queryByRole('button', { name: 'First point' })).toBeNull();
    // The given point's label sits beside it, clear of the steep line and the axis numbers.
    const label = screen.getByText('(2, 1)');
    expect(label).toHaveAttribute('text-anchor', 'start');
    expect(Number(label.getAttribute('x'))).toBeGreaterThan(0.3);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Try again. First hint');
    await walk(user, [0, 0], [3, -2]);
    expect(status()).toHaveTextContent('Your point at (3, −2). Across 1, down 3.');
    // A9 never says right or wrong before Check.
    expect(status()).not.toHaveTextContent('fit');
    expect(screen.getByTestId('drawn-line')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('★ Spot on! ' + lineDraw.solvedText(steep, [[3, -2]]));
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));

    // 0109: the given line y = 5x + 2 is drawn beside (0, −3).
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(parallel.prompt);
    expect(screen.getByTestId('given-line')).toBeInTheDocument();
    await walk(user, [0, 0], [1, 2]);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Spot on!');
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));

    // 0111: two points of the pupil's own, chosen in turn.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(crossing.prompt);
    expect(screen.getByRole('button', { name: 'First point' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await walk(user, [-3, 0], [0, -4]);
    await choose(user, 'Second point');
    await walk(user, [3, 0], [1, 3]);
    expect(status()).toHaveTextContent('Second point at (1, 3). Across 1, up 7.');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent(
      lineDraw.solvedText(crossing, [
        [0, -4],
        [1, 3],
      ]),
    );
    await user.click(screen.getByRole('button', { name: 'Try a question' }));
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('checks each A10 point in the item’s own equation as it moves', async () => {
    const user = userEvent.setup();
    render(<LinePlotterLesson lesson={{ topic: 'a10', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    const [twoY] = linePlotter.lessons.a10;
    await walk(user, [-3, 0], [-1, 1]);
    expect(status()).toHaveTextContent(
      'First point (−1, 1): 2 × 1 = 2 and 6 × (−1) + 8 = 2, so it fits.',
    );
    await choose(user, 'Second point');
    await walk(user, [3, 0], [0, 3]);
    expect(status()).toHaveTextContent(
      'Second point (0, 3): 2 × 3 = 6 and 6 × 0 + 8 = 8, so it does not fit.',
    );
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Try again. First hint');
    await user.click(screen.getByRole('button', { name: 'Up' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent(
      lineDraw.solvedText(twoY, [
        [-1, 1],
        [0, 4],
      ]),
    );
  });

  it('moves the chosen point with the arrow keys, and says when both are in one place', async () => {
    const user = userEvent.setup();
    render(<LinePlotterLesson lesson={{ topic: 'a10', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    const grid = screen.getByRole('group', { name: 'Grid' });
    await choose(user, 'Second point');
    for (let i = 0; i < 6; i++) fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    expect(status()).toHaveTextContent('Second point (−3, 0):');
    expect(status()).toHaveTextContent('Both points are in the same place.');
    expect(screen.queryByTestId('drawn-line')).toBeNull();
  });
});
