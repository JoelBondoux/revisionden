import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { numberLine } from '@revisionden/core';
import { NumberLineLesson } from './NumberLineLesson';

const lesson: { topic: 'n15'; hints: [string, string, string] } = {
  topic: 'n15',
  hints: ['First hint', 'Second hint', 'Third hint'],
};
const status = () => screen.getByRole('status');

describe('the error-interval puzzles (AP6)', () => {
  it('sets both ends and their symbols, checks them and hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<NumberLineLesson lesson={lesson} onFinish={onFinish} />, { wrapper: MemoryRouter });
    for (const [i, task] of numberLine.lessons.n15.entries()) {
      const want = task.interval!;
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(task.prompt);
      const low = screen.getByRole('slider', { name: 'Lower end' });
      const high = screen.getByRole('slider', { name: 'Upper end' });
      // Ends in the wrong place first.
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(status()).toHaveTextContent('Try another spot');
      fireEvent.change(low, { target: { value: String(want.low) } });
      fireEvent.change(high, { target: { value: String(want.high) } });
      // Both ends included: the symbols are wrong, so the item's hint shows.
      await user.click(screen.getByRole('button', { name: 'Upper end ≤' }));
      await user.click(screen.getByRole('button', { name: 'Lower end ≤' }));
      expect(screen.getByText(/^Your interval:/)).toHaveTextContent(
        numberLine.intervalText(task, { ...want, highClosed: true }),
      );
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(status()).toHaveTextContent('Not quite. ' + lesson.hints[i]);
      await user.click(screen.getByRole('button', { name: 'Upper end <' }));
      expect(screen.getByText(/^Your interval:/)).toHaveTextContent(
        numberLine.intervalText(task, want),
      );
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(status()).toHaveTextContent(task.explanation);
      expect(low).toBeDisabled();
      await user.click(
        screen.getByRole('button', { name: i === 2 ? 'Try a question' : 'Next puzzle' }),
      );
    }
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('stops the ends crossing, so the drawing never shades a span the inequality does not describe (Codex P2)', () => {
    render(<NumberLineLesson lesson={lesson} onFinish={() => {}} />, { wrapper: MemoryRouter });
    const low = screen.getByRole('slider', { name: 'Lower end' });
    const high = screen.getByRole('slider', { name: 'Upper end' });
    fireEvent.change(high, { target: { value: '840' } });
    fireEvent.change(low, { target: { value: '848' } });
    expect(low).toHaveValue('840');
    expect(screen.getByText(/^Your interval:/)).toHaveTextContent('8.4 ≤ l ≤ 8.4');
    fireEvent.change(high, { target: { value: '832' } });
    expect(high).toHaveValue('840');
  });

  it('says each slider value in words', () => {
    render(<NumberLineLesson lesson={lesson} onFinish={() => {}} />, { wrapper: MemoryRouter });
    const low = screen.getByRole('slider', { name: 'Lower end' });
    fireEvent.change(low, { target: { value: '836' } });
    expect(low).toHaveAttribute('aria-valuetext', '8.36');
  });
});
