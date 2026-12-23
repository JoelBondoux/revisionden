import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { placeValue } from '@revisionden/core';
import { NumberLineLesson } from './NumberLineLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const status = () => screen.getByRole('status');
type User = ReturnType<typeof userEvent.setup>;
const press = async (user: User, name: string, times = 1) => {
  for (let i = 0; i < times; i++) await user.click(screen.getByRole('button', { name }));
};
const [point, told, other] = placeValue.lessons;

describe('sliding the digits (AP12, N2)', () => {
  it('slides each product through the columns, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<NumberLineLesson lesson={{ topic: 'n2', hints }} onFinish={onFinish} />, {
      wrapper: MemoryRouter,
    });
    // 0013: the item's calculation above; the product starts whole, in the ones.
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(point.prompt);
    expect(screen.getByText(point.calc)).toBeInTheDocument();
    expect(status()).toHaveTextContent('Your number: 6');
    expect(screen.getByRole('button', { name: 'Left' })).toHaveAttribute('aria-disabled', 'true');
    await press(user, 'Right');
    expect(status()).toHaveTextContent('Your number: 0.6');
    await press(user, 'Check');
    expect(status()).toHaveTextContent('Try again. First hint');
    await press(user, 'Right');
    expect(status()).toHaveTextContent('Your number: 0.06');
    // Placed zeros look different from the product's own digits.
    const cells = screen.getAllByTestId('pv-cell');
    expect(cells.map((c) => c.textContent)).toEqual(['', '', '', '0', '0', '6', '']);
    expect(cells.map((c) => c.dataset.kind)).toEqual([
      'empty',
      'empty',
      'empty',
      'zero',
      'zero',
      'digit',
      'empty',
    ]);
    await press(user, 'Check');
    expect(status()).toHaveTextContent('★ Spot on! ' + placeValue.solvedText(point));
    await press(user, 'Next puzzle');

    // 0009: 2368 slides three columns; it never drops a digit off the end.
    expect(screen.getByText(told.calc)).toBeInTheDocument();
    await press(user, 'Right', 3);
    expect(status()).toHaveTextContent('Your number: 2.368');
    expect(screen.getByRole('button', { name: 'Right' })).toHaveAttribute('aria-disabled', 'true');
    await press(user, 'Check');
    expect(status()).toHaveTextContent(placeValue.solvedText(told));
    await press(user, 'Next puzzle');

    // 0010: the product's own 0 is a digit, not a placed zero.
    await press(user, 'Right', 3);
    expect(screen.getAllByTestId('pv-cell')[4]).toHaveAttribute('data-kind', 'digit');
    await press(user, 'Check');
    expect(status()).toHaveTextContent(placeValue.solvedText(other));
    await press(user, 'Try a question');
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('slides with the arrow keys, and names every column for a screen reader', () => {
    render(<NumberLineLesson lesson={{ topic: 'n2', hints }} onFinish={() => {}} />, {
      wrapper: MemoryRouter,
    });
    const columns = screen.getByRole('group', { name: 'Columns' });
    fireEvent.keyDown(columns, { key: 'ArrowRight' });
    expect(status()).toHaveTextContent('Your number: 0.6');
    fireEvent.keyDown(columns, { key: 'ArrowLeft' });
    expect(status()).toHaveTextContent('Your number: 6');
    for (const c of placeValue.COLUMNS) expect(screen.getByText(c.name)).toBeInTheDocument();
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'PlaceValue.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(equal\w*|multiply\w*|divide\w*|times|places?|decimal|point|zero|smaller|bigger|larger|more|less)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
