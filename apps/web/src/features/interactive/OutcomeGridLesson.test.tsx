import { MemoryRouter } from 'react-router-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { outcomeGrid } from '@revisionden/core';
import { OutcomeGridLesson } from './OutcomeGridLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const status = () => screen.getByRole('status');
const cells = () => within(screen.getByRole('grid')).getAllByRole('button');
const press = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }));
function show(onFinish = vi.fn()) {
  render(<OutcomeGridLesson lesson={{ topic: 'p7', hints }} onFinish={onFinish} />, {
    wrapper: MemoryRouter,
  });
  return onFinish;
}

describe('the outcome grid lesson (AP16)', () => {
  it('marks the outcomes of each puzzle, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = show();
    for (const [i, task] of outcomeGrid.lessons.p7.entries()) {
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(task.prompt);
      const all = outcomeGrid.outcomes(task);
      expect(cells().map((c) => c.getAttribute('aria-label'))).toEqual(all.map((o) => o.name));
      for (const o of all.filter((o) => o.fits)) await press(user, o.name);
      await press(user, 'Check');
      expect(status()).toHaveTextContent('Spot on!');
      expect(status()).toHaveTextContent(task.explanation);
      expect(onFinish).not.toHaveBeenCalled();
      await press(user, i === 2 ? 'Try a question' : 'Next puzzle');
    }
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('counts marks without judging them, unmarks on a second tap, and hints after a miss', async () => {
    const user = userEvent.setup();
    show();
    expect(status()).toHaveTextContent('Tap every outcome the question asks for.');
    const wrong = screen.getByRole('button', { name: '2: 1st 1, 2nd 1' });
    const right = screen.getByRole('button', { name: '7: 1st 3, 2nd 4' });
    await user.click(wrong);
    expect(wrong).toHaveAttribute('aria-pressed', 'true');
    expect(status()).toHaveTextContent('You have marked 1 of the 36 outcomes.');
    await user.click(right);
    expect(status()).toHaveTextContent('You have marked 2 of the 36 outcomes.');
    await press(user, 'Check');
    expect(status()).toHaveTextContent('Try again. First hint');
    // The pupil's marks stay, so they can put them right.
    expect(right).toHaveAttribute('aria-pressed', 'true');
    await user.click(wrong);
    expect(wrong).toHaveAttribute('aria-pressed', 'false');
    expect(status()).toHaveTextContent('You have marked 1 of the 36 outcomes.');
  });

  it('is one tab stop, moved with the arrow keys', async () => {
    const user = userEvent.setup();
    show();
    expect(cells().filter((c) => c.tabIndex === 0)).toHaveLength(1);
    cells()[0]!.focus();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(cells()[7]).toHaveFocus();
    await user.keyboard(' ');
    expect(cells()[7]).toHaveAttribute('aria-pressed', 'true');
    expect(cells().filter((c) => c.tabIndex === 0)).toEqual([cells()[7]]);
  });

  it('keeps a solved grid as it is', async () => {
    const user = userEvent.setup();
    show();
    for (const o of outcomeGrid.outcomes(outcomeGrid.lessons.p7[0]).filter((o) => o.fits))
      await press(user, o.name);
    await press(user, 'Check');
    await user.click(cells()[0]!);
    expect(cells()[0]).toHaveAttribute('aria-pressed', 'false');
    expect(status()).toHaveTextContent('Spot on!');
  });
});
