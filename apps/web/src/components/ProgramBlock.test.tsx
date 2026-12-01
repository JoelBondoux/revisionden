import { render, screen, within } from '@testing-library/react';
import { ProgramBlock } from './ProgramBlock';

// W29: A-Level Computer Science program tracing. The program shows as a real code block.
const code = ['total = 0', 'for i = 1 to 3', '    total = total + i', '', 'print(total)'].join(
  '\n',
);

describe('a program shown with a question', () => {
  it('is a code block named by its length, its lines in order with their indentation kept', () => {
    render(<ProgramBlock code={code} />);
    const block = screen.getByRole('region', { name: 'Program, 5 lines' });
    const pre = block.querySelector('pre');
    expect(pre).not.toBeNull();
    expect(pre!.querySelector('code')).not.toBeNull();
    const lines = [...block.querySelectorAll('.program__text')].map((l) => l.textContent);
    expect(lines).toEqual([
      'total = 0',
      'for i = 1 to 3',
      '    total = total + i',
      '',
      'print(total)',
    ]);
  });

  it('numbers its lines from 1 for the eye, without a screen reader reading the numbers', () => {
    render(<ProgramBlock code={code} />);
    const numbers = [...document.querySelectorAll('.program__number')];
    expect(numbers.map((n) => n.textContent)).toEqual(['1', '2', '3', '4', '5']);
    for (const n of numbers) expect(n).toHaveAttribute('aria-hidden', 'true');
  });

  it('can be scrolled with the keyboard, as a long program scrolls inside the block', () => {
    render(<ProgramBlock code="print(1)" />);
    const block = screen.getByRole('region', { name: 'Program, 1 line' });
    expect(block).toHaveAttribute('tabindex', '0');
    expect(within(block).getByText('print(1)')).toBeInTheDocument();
  });
});
