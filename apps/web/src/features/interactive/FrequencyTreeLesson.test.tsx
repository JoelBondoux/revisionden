import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { frequencyTree } from '@revisionden/core';
import { FrequencyTreeLesson } from './FrequencyTreeLesson';

const hints: [string, string, string] = ['First hint', 'Second hint', 'Third hint'];
const tasks = frequencyTree.lessons.p9;
const status = () => screen.getByRole('status');
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** A box on the tree, by its full name whatever it holds. */
const box = (name: string) =>
  screen
    .getAllByRole('button')
    .find((b) => b.getAttribute('aria-label')?.replace(/: \d+$/, '') === name)!;
const start = (onFinish = () => {}) =>
  render(<FrequencyTreeLesson lesson={{ topic: 'p9', hints }} onFinish={onFinish} />, {
    wrapper: MemoryRouter,
  });
type User = ReturnType<typeof userEvent.setup>;

async function set(user: User, name: string, count: number) {
  await user.click(box(name));
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(count) } });
}
async function fill(user: User, index: number) {
  const task = tasks[index]!;
  for (const b of frequencyTree.FILL)
    await set(user, frequencyTree.nameOf(task, b), frequencyTree.target(task, b));
  await user.click(button('Check'));
}
async function pick(user: User, index: number) {
  for (const b of tasks[index]!.choose)
    await user.click(box(frequencyTree.nameOf(tasks[index]!, b)));
  await user.click(button('Check'));
}

describe('the frequency tree lesson (AP17)', () => {
  it('fills each tree, picks its boxes, then hands over', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    start(onFinish);
    for (const [index, task] of tasks.entries()) {
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(task.prompt);
      expect(screen.getByText(`Puzzle ${index + 1} of 3`)).toBeVisible();
      await fill(user, index);
      expect(status()).toHaveTextContent('Tap every box the question chooses from.');
      await pick(user, index);
      expect(status()).toHaveTextContent('Spot on! ' + task.explanation);
      expect(onFinish).not.toHaveBeenCalled();
      await user.click(button(index === 2 ? 'Try a question' : 'Next puzzle'));
    }
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('sets the chosen box one at a time and says its split, without judging it', async () => {
    const user = userEvent.setup();
    start();
    expect(status()).toHaveTextContent('Tap a box, then set its number.');
    expect(box('Boys')).toHaveAttribute('aria-pressed', 'true');
    await user.click(button('More'));
    await user.click(button('More'));
    await user.click(button('Fewer'));
    expect(status()).toHaveTextContent('Boys: 1. 1 + 0 = 1.');
    await user.click(box('Girls, no chess'));
    expect(box('Boys')).toHaveAttribute('aria-pressed', 'false');
    expect(box('Girls, no chess')).toHaveAttribute('aria-pressed', 'true');
    expect(status()).toHaveTextContent('Girls, no chess: 0. 0 + 0 = 0.');
    await set(user, 'Girls, no chess', 18);
    expect(box('Girls, no chess')).toHaveAccessibleName('Girls, no chess: 18');
    expect(status()).toHaveTextContent('Girls, no chess: 18. 0 + 18 = 18.');
    // Each split shows its live sum on the tree too.
    expect(screen.getByText('0 + 18 = 18')).toBeVisible();
  });

  it('says which split does not fit after Check, and keeps what was filled in', async () => {
    const user = userEvent.setup();
    start();
    await fill(user, 0);
    // Back to the start of a new tree: one box wrong.
    await pick(user, 0);
    await user.click(button('Next puzzle'));
    await set(user, 'Adults', 30);
    await set(user, 'Children', 20);
    await set(user, 'Adults, said yes', 18);
    await set(user, 'Adults, did not say yes', 11);
    await user.click(button('Check'));
    expect(status()).toHaveTextContent(
      'Try again. Adults: 30. Said yes and did not say yes: 18 + 11 = 29.',
    );
    expect(box('Adults, did not say yes')).toHaveAccessibleName('Adults, did not say yes: 11');
    expect(screen.getByRole('slider')).toBeVisible();
  });

  it('keeps the numbers while picking, names what is picked, and lets a pick be undone', async () => {
    const user = userEvent.setup();
    start();
    // The whole group is a box to read, not to fill.
    expect(box('The club')).toBeDisabled();
    await fill(user, 0);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
    for (const b of screen.getAllByTestId('tree-box'))
      expect(b).toHaveAttribute('aria-pressed', 'false');
    await user.click(box('The club'));
    expect(status()).toHaveTextContent('Picked: The club.');
    await user.click(box('The club'));
    expect(status()).toHaveTextContent('No box picked yet.');
    await user.click(box('Girls, chess'));
    await user.click(button('Check'));
    expect(status()).toHaveTextContent('Try again. First hint');
    // A miss keeps the pick: only the missing box is needed.
    expect(box('Girls, chess')).toHaveAttribute('aria-pressed', 'true');
    await user.click(box('Boys, chess'));
    expect(status()).toHaveTextContent('Picked: Boys, chess; Girls, chess.');
    await user.click(button('Check'));
    expect(status()).toHaveTextContent('Spot on!');
    expect(box('Boys, chess')).toHaveAccessibleName('Boys, chess: 12');
    expect(box('Boys, chess')).toBeDisabled();
  });

  it('shows a tick on a picked box, never colour alone', async () => {
    const user = userEvent.setup();
    start();
    expect(screen.queryByText('✓')).toBeNull();
    await fill(user, 0);
    await user.click(box('Girls, chess'));
    expect(box('Girls, chess')).toHaveTextContent('✓');
    expect(box('Boys, chess')).not.toHaveTextContent('✓');
  });

  it('shows the item’s own hint, and hides it again', async () => {
    const user = userEvent.setup();
    start();
    await user.click(button('Hint'));
    expect(status()).toHaveTextContent('Hint: First hint');
    await user.click(button('Hint'));
    expect(status()).toHaveTextContent('Pip: Tap a box, then set its number.');
  });

  it('adds no wording that states maths', () => {
    const source = readFileSync(join(__dirname, 'FrequencyTreeLesson.tsx'), 'utf8');
    const said = [...source.matchAll(/'([^'\n]*[a-z] [^'\n]*)'|>\s*([A-Z][^<{}\n]*)</g)].map((m) =>
      (m[1] ?? m[2])!.trim(),
    );
    const maths =
      /[<>≤≥=]|\d|\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each)\b/i;
    expect(said.filter((s) => maths.test(s))).toEqual([]);
  });
});
