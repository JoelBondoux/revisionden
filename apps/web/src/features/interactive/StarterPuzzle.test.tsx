import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { LearnItem } from '@revisionden/core';
import { ItemInput, toAnswer, type Draft } from '../learn/parts';

const base = {
  id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
  topicId: 'test-topic',
  topicTitle: 'Test topic',
  draft: true,
  puzzle: true as const,
  prompt: 'The question.',
};
const typed = (
  contentId: string,
  type: 'numeric' | 'short_answer' | 'worked_maths',
): LearnItem => ({
  ...base,
  type,
  contentId,
});
const choice = (contentId: string, options: string[]): LearnItem => ({
  ...base,
  type: 'multiple_choice',
  contentId,
  options,
});

/** Shows the item as the lesson does and returns what Check would send. */
function open(item: LearnItem, disabled = false) {
  let draft: Draft = null;
  function Harness() {
    const [value, setValue] = useState<Draft>(null);
    draft = value;
    return <ItemInput item={item} draft={value} disabled={disabled} onChange={setValue} />;
  }
  render(<Harness />);
  return { answer: () => toAnswer(item, draft) };
}
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const slide = (name: string | RegExp, value: number) =>
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });
const pick = (group: string | RegExp, name: string | RegExp) =>
  fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('radio', { name }));

describe('a starter puzzle as the answer to a question', () => {
  it('works through calculation steps, with undo', () => {
    const { answer } = open(typed('alevel-maths-b1-0101', 'numeric'));
    expect(screen.getByText('The question.')).toBeInTheDocument();
    expect(answer()).toBeNull();
    press('Square');
    expect(answer()).toBe('729');
    press('Undo');
    expect(answer()).toBeNull();
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute('aria-disabled', 'true');
    press('Cube root');
    press('Square');
    expect(answer()).toBe('9');
    expect(screen.getByRole('status')).toHaveTextContent('Your answer: 9');
  });

  it('keeps the value when a step runs off the end', () => {
    const { answer } = open(typed('gcse-cs-ocr-1-2-3-a-0102', 'numeric'));
    press('× 1,000');
    press('× 1,000');
    expect(answer()).toBe('48000000');
    expect(screen.getByRole('status')).toHaveTextContent('too big or too small');
  });

  it('sorts cards, asking for just one in the answer’s place', () => {
    const options = ['chaud', 'chou', 'choix', 'chien'];
    const { answer } = open(choice('gcse-fr-vowels-nasals-0102', options));
    for (const word of options) pick(word, /Same sound/);
    expect(answer()).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Leave just one card in: Same sound as “beau”',
    );
    for (const word of options.slice(1)) pick(word, 'Different sound');
    expect(answer()).toBe(0);
    expect(screen.getByRole('status')).toHaveTextContent('Your answer: chaud');
  });

  it('spells a gap with letter tiles', () => {
    const { answer } = open(typed('gcse-fr-vowels-nasals-0201', 'short_answer'));
    press('i');
    press('Undo');
    press('a');
    expect(answer()).toBeNull();
    press('i');
    expect(answer()).toBe('ai');
    press('o');
    expect(answer()).toBe('ai');
  });

  it('places amounts on one scale', () => {
    const options = ['5,000 KB', '4 MB', '0.006 GB', '16,000,000 bits'];
    const { answer } = open(choice('gcse-cs-ocr-1-2-3-a-0103', options));
    slide('5,000 KB', 5);
    slide('4 MB', 4);
    slide('0.006 GB', 5);
    expect(answer()).toBeNull();
    slide('16,000,000 bits', 2);
    expect(screen.getByRole('status')).toHaveTextContent('Two are level');
    slide('0.006 GB', 6);
    expect(answer()).toBe(2);
    expect(screen.getByRole('slider', { name: '0.006 GB' })).toHaveAttribute(
      'aria-valuetext',
      '6 MB',
    );
  });

  it('builds a description from one choice in each row', () => {
    const options = [
      'It has a positive charge and most of the atom’s mass.',
      'It has a negative charge and most of the atom’s mass.',
    ];
    const { answer } = open(choice('gcse-chemistry-1-1-1-0101', options));
    pick(/Charge/, 'Negative');
    expect(answer()).toBeNull();
    pick(/mass/, 'Most of it');
    expect(answer()).toBe(1);
  });

  it('runs processes on a time line', () => {
    const { answer } = open(typed('alevel-cs-ocr-1-2-1-d-t-fcfs-finish-01', 'short_answer'));
    for (const p of 'ABCD') press(new RegExp(`^Run ${p}`));
    expect(answer()).toBe('15');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'A: 0 to 3',
      'B: 3 to 10',
      'C: 10 to 13',
      'D: 13 to 15',
    ]);
    press(/^Run A/);
    expect(answer()).toBe('15');
    press('Undo');
    expect(answer()).toBeNull();
  });

  it('completes the square, then sends the roots alone', () => {
    const { answer } = open(typed('alevel-fm-b1-0001', 'worked_maths'));
    slide('Number inside the bracket', 2);
    slide('Number added outside', 9);
    expect(answer()).toBeNull();
    slide('Real part', -2);
    slide('Imaginary part', 3);
    expect(answer()).toEqual({ lines: ['z = -2 + 3i or z = -2 - 3i'] });
  });

  it('lets the pupil answer the usual way instead, from a clean start', () => {
    const { answer } = open(typed('alevel-maths-b1-0101', 'numeric'));
    press('Square');
    press('Answer the usual way');
    expect(answer()).toBeNull();
    const box = screen.getByRole('textbox', { name: 'Your answer' });
    expect(box).toHaveFocus();
    fireEvent.change(box, { target: { value: '9' } });
    expect(answer()).toBe('9');
  });

  it('locks once the answer is checked', () => {
    open(typed('alevel-maths-b1-0101', 'numeric'), true);
    expect(screen.getByRole('button', { name: 'Square' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Answer the usual way' })).toBeNull();
  });

  it('shows the ordinary question when the puzzle is not known to this version of the app', () => {
    open(typed('not-a-starter', 'numeric'));
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeInTheDocument();
  });
});
