import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { angleTurner } from '@revisionden/core';
import { LinePlotterLesson } from './LinePlotterLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const status = () => screen.getByRole('status');
type User = ReturnType<typeof userEvent.setup>;
const press = async (user: User, name: string, times = 1) => {
  for (let i = 0; i < times; i++) await user.click(screen.getByRole('button', { name }));
};
const [line, cross, round] = angleTurner.lessons;

describe('turning an angle (AP13, G3)', () => {
  it('turns x on a line, across two lines and around a point, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<LinePlotterLesson lesson={{ topic: 'g3', hints }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    // 0101: x starts well away from the answer; the total shows, never a target.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(line.prompt);
    expect(status()).toHaveTextContent('x = 140°. 128° + 140° = 268°.');
    await press(user, 'Back a lot', 8);
    expect(status()).toHaveTextContent('x = 60°. 128° + 60° = 188°.');
    await press(user, 'Check');
    expect(status()).toHaveTextContent('Try again. First hint');
    await press(user, 'Back a little', 7);
    // Meeting the line gives no signal: the arm looks the same one degree either side.
    const arm = () => screen.getByTestId('pupil-arm');
    const before = arm().getAttribute('class');
    await press(user, 'Back a little');
    expect(status()).toHaveTextContent('x = 52°. 128° + 52° = 180°.');
    expect(arm().getAttribute('class')).toBe(before);
    await press(user, 'Check');
    expect(status()).toHaveTextContent('★ Spot on! ' + angleTurner.solvedText(line));
    await press(user, 'Next puzzle');

    // 0103: no total, only the pupil's x.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(cross.prompt);
    expect(status()).toHaveTextContent('Pip: Turn your arm to set x, then check. x = 130°.');
    await press(user, 'Back a lot', 8);
    await press(user, 'Back a little', 3);
    await press(user, 'Check');
    expect(status()).toHaveTextContent(angleTurner.solvedText(cross));
    await press(user, 'Next puzzle');

    // 0102: around a point.
    expect(status()).toHaveTextContent('x = 30°. 95° + 110° + 70° + 30° = 305°.');
    await press(user, 'On a lot', 5);
    await press(user, 'On a little', 5);
    await press(user, 'Check');
    expect(status()).toHaveTextContent(angleTurner.solvedText(round));
    await press(user, 'Try a question');
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('turns by arrow and page keys, stops cleanly at each end, and keeps its description', () => {
    render(<LinePlotterLesson lesson={{ topic: 'g3', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    const drawing = screen.getByRole('group', { name: 'The drawing' });
    const description = () =>
      document.getElementById(drawing.getAttribute('aria-describedby')!.split(' ')[1]!)!;
    expect(description()).toHaveTextContent(angleTurner.describe(line));
    fireEvent.keyDown(drawing, { key: 'ArrowRight' });
    expect(status()).toHaveTextContent('x = 141°.');
    fireEvent.keyDown(drawing, { key: 'PageDown' });
    expect(status()).toHaveTextContent('x = 131°.');
    for (let i = 0; i < 30; i++) fireEvent.keyDown(drawing, { key: 'PageUp' });
    expect(status()).toHaveTextContent('x = 359°.');
    expect(screen.getByRole('button', { name: 'On a little' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: 'On a lot' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    for (let i = 0; i < 40; i++) fireEvent.keyDown(drawing, { key: 'PageDown' });
    expect(status()).toHaveTextContent('x = 1°.');
    expect(screen.getByRole('button', { name: 'Back a little' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(description()).toHaveTextContent(angleTurner.describe(line));
  });

  it('keeps keyboard focus on a button that reaches an end, and does nothing when it is pressed', async () => {
    const user = userEvent.setup();
    render(<LinePlotterLesson lesson={{ topic: 'g3', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    const onLot = screen.getByRole('button', { name: 'On a lot' });
    onLot.focus();
    for (let i = 0; i < 25; i++) await user.keyboard('{Enter}');
    expect(status()).toHaveTextContent('x = 359°.');
    expect(onLot).toHaveFocus();
    expect(onLot).toHaveAttribute('aria-disabled', 'true');
    expect(onLot).not.toBeDisabled();
    await user.keyboard('{Enter}');
    expect(status()).toHaveTextContent('x = 359°.');
    // Turning back from the end lifts it again.
    await user.click(screen.getByRole('button', { name: 'Back a little' }));
    expect(onLot).toHaveAttribute('aria-disabled', 'false');
  });

  it('draws every label above the arm and its handle, so the arm never hides a label', () => {
    render(<LinePlotterLesson lesson={{ topic: 'g3', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    const arm = screen.getByTestId('pupil-arm');
    const handle = document.querySelector('.turn-hit')!;
    for (const label of Array.from(document.querySelectorAll('.turn-label'))) {
      // Later in the drawing is painted on top.
      expect(arm.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(handle.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'AngleTurner.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(equal\w*|add\w*|sum|total|straight|opposite|vertical\w*|around|full|right|acute|obtuse|reflex|bigger|smaller|more|less|too)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
