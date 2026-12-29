import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { moveCards } from '@revisionden/core';
import { MoveCardsLesson } from './MoveCardsLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const status = () => screen.getByRole('status');
const line = () => screen.getByText(/^Your line:/);
const tap = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }));

describe('the move-cards lesson (AP11)', () => {
  it('forms each A21 equation from the words, solves it and hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<MoveCardsLesson lesson={{ topic: 'a21', hints }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    const runs = [
      { form: ['× 5'], fix: ['+ 5'], solve: [] },
      { form: ['× 4', '− 7'], fix: [], solve: ['+ 7', '÷ 4'] },
      { form: ['+ b', '+ 3'], fix: [], solve: ['Collect the terms', '− 3', '÷ 2'] },
    ];
    for (const [i, run] of runs.entries()) {
      const task = moveCards.lessons.a21[i]!;
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(task.prompt);
      for (const card of run.form) await tap(user, card);
      if (run.fix.length) {
        // A wrong form is not accepted; start again and build the right one.
        await tap(user, 'Check');
        expect(status()).toHaveTextContent('Try again. ' + hints[i]);
        await tap(user, 'Start again');
        for (const card of run.fix) await tap(user, card);
      }
      expect(line()).toHaveTextContent(task.form!.target);
      await tap(user, 'Check');
      for (const card of run.solve) await tap(user, card);
      if (run.solve.length) await tap(user, 'Check');
      expect(line()).toHaveTextContent(task.target);
      expect(status()).toHaveTextContent(task.explanation);
      await tap(user, i === 2 ? 'Try a question' : 'Next puzzle');
    }
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('makes x the subject with cards, says each move plainly and can undo', async () => {
    const user = userEvent.setup();
    render(<MoveCardsLesson lesson={{ topic: 'a5', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    expect(line()).toHaveTextContent('y = x + 5');
    await tap(user, '+ 5');
    expect(line()).toHaveTextContent('y + 5 = x + 10');
    expect(status()).toHaveTextContent('5 added to both sides.');
    await tap(user, 'Undo');
    expect(line()).toHaveTextContent('y = x + 5');
    await tap(user, '− 5');
    await tap(user, 'Check');
    // The line has moved on, so the item's first-move hint no longer applies.
    expect(status()).toHaveTextContent('Try again. ' + moveCards.ui.hintLater);
    await tap(user, 'Swap sides');
    expect(status()).toHaveTextContent('Sides swapped.');
    expect(line()).toHaveTextContent('x = y − 5');
    await tap(user, 'Check');
    expect(status()).toHaveTextContent(moveCards.lessons.a5[0].explanation);
  });

  it('shows an A5 hint only on the line it was written for (Codex P2)', async () => {
    const user = userEvent.setup();
    render(<MoveCardsLesson lesson={{ topic: 'a5', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    await tap(user, 'Hint');
    expect(status()).toHaveTextContent('Hint: ' + hints[0]);
    await tap(user, 'Hint');
    await tap(user, '− 5');
    await tap(user, 'Hint');
    expect(status()).toHaveTextContent(moveCards.ui.hintLater);
    expect(status()).not.toHaveTextContent(hints[0]);
    await tap(user, 'Hint');
    await tap(user, 'Check');
    expect(status()).toHaveTextContent('Try again. ' + moveCards.ui.hintLater);
    await tap(user, 'Undo');
    await tap(user, 'Hint');
    expect(status()).toHaveTextContent('Hint: ' + hints[0]);
  });

  it('accepts a correct equation built in another order and solves on from it (Codex P2)', async () => {
    const user = userEvent.setup();
    render(<MoveCardsLesson lesson={{ topic: 'a21', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    await tap(user, '+ 5');
    await tap(user, 'Check');
    await tap(user, 'Next puzzle');
    for (const card of ['× 4', '− 7']) await tap(user, card);
    await tap(user, 'Check');
    for (const card of ['+ 7', '÷ 4']) await tap(user, card);
    await tap(user, 'Check');
    await tap(user, 'Next puzzle');
    // Puzzle 3: 2b + 3 = 41 says the same as b + b + 3 = 41.
    await tap(user, '× 2');
    await tap(user, '+ 3');
    expect(line()).toHaveTextContent('2b + 3 = 41');
    await tap(user, 'Check');
    expect(status()).not.toHaveTextContent('Try again');
    expect(line()).toHaveTextContent('2b + 3 = 41');
    for (const card of ['− 3', '÷ 2']) await tap(user, card);
    await tap(user, 'Check');
    expect(status()).toHaveTextContent(moveCards.lessons.a21[2].explanation);
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'MoveCardsLesson.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(inverse|opposite|undoes|undoing|cancel\w*|subtract\w*|add\w*|multipl\w*|divid\w*|equal\w*|same|both|isolate\w*)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
