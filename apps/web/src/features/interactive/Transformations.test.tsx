import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { linePlotter } from '@revisionden/core';
import { LinePlotterLesson } from './LinePlotterLesson';
import { unbroken } from './plot-parts';

// AP14: G7 and G8 on the grid's point puzzle. The pupil moves the point the question names to
// its image; the start, the centre and a named mirror line are drawn, and nothing that gives the
// answer away.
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
const show = (topic: 'g7' | 'g8') =>
  render(<LinePlotterLesson lesson={{ topic, hints }} onFinish={() => {}} />, {
    wrapper: MemoryRouter,
  });

describe('transformations on the grid (AP14)', () => {
  it('starts on the labelled start mark and moves the point to its image (G7)', async () => {
    const user = userEvent.setup();
    show('g7');
    const [reflect, rotate, enlarge] = linePlotter.lessons.g7;
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(unbroken(reflect.prompt));
    expect(status()).toHaveTextContent('Point at (3, 5).');
    // The start is its own shape with its own label, drawn under the pupil's point.
    const mark = document.querySelector('.plot-mark')!;
    expect(mark.querySelector('rect')).not.toBeNull();
    expect(mark).toHaveTextContent('Start');
    const point = document.querySelector('.plot-point')!;
    expect(mark.compareDocumentPosition(point) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // No centre or mirror line for a reflection in the x-axis.
    expect(screen.queryByTestId('centre')).toBeNull();
    expect(screen.queryByTestId('mirror-line')).toBeNull();
    await walk(user, reflect.start, reflect.target);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('★ Spot on! ' + reflect.explanation);
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    // A turn about the origin draws the centre, labelled.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(unbroken(rotate.prompt));
    expect(screen.getByTestId('centre')).toHaveTextContent('Centre');
    await walk(user, rotate.start, rotate.target);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(unbroken(enlarge.prompt));
    expect(screen.getByTestId('centre')).toBeInTheDocument();
  });

  it("says where a point stopped at the item's middle position is, and offers the hint (G8)", async () => {
    const user = userEvent.setup();
    show('g8');
    const [twice] = linePlotter.lessons.g8;
    await walk(user, twice.start, twice.middle!);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Your point is at (2, −3). First hint');
    expect(status()).not.toHaveTextContent(/Try again|nearly|almost|step/i);
    // Anywhere else that is not the answer is the usual try again.
    await walk(user, twice.middle!, [1, -3]);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('Try again. First hint');
    await walk(user, [1, -3], twice.target);
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(status()).toHaveTextContent('★ Spot on! ' + twice.explanation);
  });

  it('draws the mirror line y = x, labelled, only where the question names it (G8 0105)', async () => {
    const user = userEvent.setup();
    show('g8');
    expect(screen.queryByTestId('mirror-line')).toBeNull();
    for (const task of linePlotter.lessons.g8.slice(0, 2)) {
      await walk(user, task.start, task.target);
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    }
    expect(screen.getByTestId('mirror-line')).toBeInTheDocument();
    expect(screen.getByTestId('mirror-label')).toHaveTextContent('y = x');
    expect(screen.getByTestId('centre')).toBeInTheDocument();
  });

  it('describes what is drawn to a screen reader, outside the live region, for all six', async () => {
    const user = userEvent.setup();
    for (const topic of ['g7', 'g8'] as const) {
      const view = show(topic);
      for (const [i, task] of linePlotter.lessons[topic].entries()) {
        const group = screen.getByRole('group', { name: 'Grid' });
        const words = document.getElementById('plot-words-' + i)!;
        expect(group.getAttribute('aria-describedby')!.split(' ')).toContain(words.id);
        expect(words).toHaveTextContent(linePlotter.drawnText(task));
        expect(words).toHaveClass('visually-hidden');
        expect(words.closest('[role="status"]')).toBeNull();
        expect(words).not.toHaveAttribute('aria-live');
        // Exactly one mark, and it is the start: nothing marks the image.
        const marks = document.querySelectorAll('.plot-mark');
        expect(marks).toHaveLength(1);
        expect(marks[0]!.getAttribute('transform')).toBe(
          `translate(${task.start[0]} ${-task.start[1]})`,
        );
        if (i < 2) {
          await walk(user, task.start, task.target);
          await user.click(screen.getByRole('button', { name: 'Check' }));
          await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
        }
      }
      view.unmount();
    }
  });

  it('keeps "y = x", "x-axis" and "y-axis" together when the question wraps, in the display only', async () => {
    const user = userEvent.setup();
    show('g8');
    const heading = () => screen.getByRole('heading', { level: 2 }).textContent!;
    expect(heading()).toContain('x\u2011axis');
    expect(heading()).toContain('y\u2011axis');
    expect(heading()).not.toContain('x-axis');
    for (const task of linePlotter.lessons.g8.slice(0, 2)) {
      await walk(user, task.start, task.target);
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await user.click(screen.getByRole('button', { name: 'Next puzzle' }));
    }
    expect(heading()).toContain('y\u00a0=\u00a0x');
    // The item's own text is unchanged.
    expect(linePlotter.lessons.g8[2].prompt).toContain('the line y = x');
  });

  it('marks a move button as ended at the edge of the grid, keeps focus, and never disables it', async () => {
    const user = userEvent.setup();
    show('g7');
    // G7 0101 starts at (3, 5): already at the top edge.
    const up = screen.getByRole('button', { name: 'Up' });
    expect(up).toHaveAttribute('aria-disabled', 'true');
    const right = screen.getByRole('button', { name: 'Right' });
    expect(right).toHaveAttribute('aria-disabled', 'false');
    right.focus();
    await user.keyboard('{Enter}{Enter}');
    expect(status()).toHaveTextContent('Point at (5, 5).');
    expect(right).toHaveAttribute('aria-disabled', 'true');
    expect(right).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(status()).toHaveTextContent('Point at (5, 5).');
    for (const b of screen.getAllByRole('button')) expect(b).not.toBeDisabled();
  });
});
