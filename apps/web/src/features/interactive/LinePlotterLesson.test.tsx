import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { linePlotter } from '@revisionden/core';
import { LinePlotterLesson } from './LinePlotterLesson';
import { unbroken } from './plot-parts';

const lesson: { topic: 'a8'; hints: [string, string, string] } = {
  topic: 'a8',
  hints: ['First hint', 'Second hint', 'Third hint'],
};
const status = () => screen.getByRole('status');

async function walk(
  user: ReturnType<typeof userEvent.setup>,
  from: readonly number[],
  to: readonly number[],
) {
  const [dx, dy] = [to[0]! - from[0]!, to[1]! - from[1]!];
  for (let i = 0; i < Math.abs(dx); i++)
    await user.click(screen.getByRole('button', { name: dx < 0 ? 'Left' : 'Right' }));
  for (let i = 0; i < Math.abs(dy); i++)
    await user.click(screen.getByRole('button', { name: dy < 0 ? 'Down' : 'Up' }));
}

describe('the line plotter lesson (AP5)', () => {
  it('moves the point with buttons, checks it and hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<LinePlotterLesson lesson={lesson} onFinish={onFinish} />, { wrapper: MemoryRouter });
    for (const [i, task] of linePlotter.lessons.a8.entries()) {
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(unbroken(task.prompt));
      expect(status()).toHaveTextContent(
        linePlotter.ui.how + ' Point at ' + linePlotter.pointText(task.start),
      );
      // One square short first: the check says try again with the item's hint.
      const near = [
        task.target[0],
        task.target[1] + (task.target[1] < linePlotter.RANGE ? 1 : -1),
      ] as const;
      await walk(user, task.start, near);
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(status()).toHaveTextContent('Try again. ' + lesson.hints[i]);
      await walk(user, near, task.target);
      expect(status()).toHaveTextContent('Point at ' + linePlotter.pointText(task.target));
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(status()).toHaveTextContent(task.explanation);
      await user.click(
        screen.getByRole('button', { name: i === 2 ? 'Try a question' : 'Next puzzle' }),
      );
    }
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('moves the point with the arrow keys on the grid', async () => {
    const user = userEvent.setup();
    render(<LinePlotterLesson lesson={lesson} onFinish={() => {}} />, { wrapper: MemoryRouter });
    screen.getByRole('group', { name: 'Grid' }).focus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowUp}');
    expect(status()).toHaveTextContent('Point at (−2, 1)');
  });

  it('labels the given points on the grid', async () => {
    const user = userEvent.setup();
    render(<LinePlotterLesson lesson={lesson} onFinish={() => {}} />, { wrapper: MemoryRouter });
    await walk(user, [0, 0], [-3, -2]);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    expect(screen.getByText('Start')).toBeInTheDocument();
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'LinePlotterLesson.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(positive|negative|sign|axis|axes|origin|coordinates?|same|equal\w*|add\w*|subtract\w*|plus|minus|more|less|greater|larger|smaller)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
