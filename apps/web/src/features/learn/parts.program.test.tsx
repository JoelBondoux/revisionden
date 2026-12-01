import { render, screen } from '@testing-library/react';
import type { LearnItem } from '@revisionden/core';
import { ItemInput } from './parts';

// W29: a program-tracing question shows its program under the prompt, before the answer, in the
// lesson and the starting test (both use ItemInput). Made-up demo program, not content.
const code = 'demo = 1\nwhile demo < 4\n    demo = demo * 2\nprint(demo)';
const base = {
  id: '00000000-0000-4000-8000-0000000000c1',
  topicId: 'demo-topic-a',
  topicTitle: 'Demo topic A',
  draft: true,
  code,
};

const items: LearnItem[] = [
  { ...base, type: 'short_answer', prompt: 'Demo: what is printed?' },
  { ...base, type: 'numeric', prompt: 'Demo: what is printed?' },
  { ...base, type: 'multiple_choice', prompt: 'Demo: what is printed?', options: ['4', '8'] },
  { ...base, type: 'worked_maths', prompt: 'Demo: what is printed?' },
  { ...base, type: 'extended_answer', prompt: 'Demo: what is printed?' },
  { ...base, type: 'flashcard', front: 'Demo: what is printed?', back: '8' },
];

describe('a question with a program (W29)', () => {
  it.each(items.map((item) => [item.type, item] as const))(
    'shows the program between the prompt and the answer: %s',
    (_type, item) => {
      render(<ItemInput item={item} draft={null} disabled={false} onChange={() => {}} />);
      const program = screen.getByRole('region', { name: 'Program, 4 lines' });
      const prompt = screen.getByText('Demo: what is printed?');
      expect(
        prompt.compareDocumentPosition(program) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      const answer =
        screen.queryByRole('textbox') ??
        screen.queryAllByRole('radio')[0] ??
        screen.getByRole('button');
      expect(
        program.compareDocumentPosition(answer) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    },
  );

  it('shows no program block for a question without one', () => {
    render(
      <ItemInput
        item={{ ...base, code: undefined, type: 'short_answer', prompt: 'Demo plain' }}
        draft={null}
        disabled={false}
        onChange={() => {}}
      />,
    );
    expect(screen.queryByRole('region', { name: /^Program/ })).toBeNull();
  });
});
