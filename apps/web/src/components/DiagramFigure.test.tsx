import { render, screen } from '@testing-library/react';
import type { LearnItem } from '@revisionden/core';
import { ItemInput } from '../features/learn/parts';
import { cardSpeechText, itemSpeechText } from '../features/read-aloud/maths';
import { DiagramFigure } from './DiagramFigure';

// Made-up demo drawing, not content.
const diagram = {
  svg:
    '<svg viewBox="0 0 320 120"><polygon class="d-shape" points="20,100 200,100 20,20"/>' +
    '<text class="d-label d-ask" x="120" y="50" text-anchor="middle">x cm</text></svg>',
  alt: 'Demo: a triangle with a side of 6 cm².',
};

describe('a diagram drawn with a question', () => {
  it('is one picture named by its words, each part named by what it is, never coloured itself', () => {
    render(<DiagramFigure diagram={diagram} />);
    const picture = screen.getByRole('img', { name: diagram.alt });
    expect(picture).toHaveAttribute('viewBox', '0 0 320 120');
    expect(picture.querySelector('polygon')).toHaveAttribute('class', 'd-shape');
    const label = screen.getByText('x cm');
    expect(label).toHaveAttribute('class', 'd-label d-ask');
    expect(label).toHaveAttribute('text-anchor', 'middle');
  });

  it('shows its words when the drawing breaks the rules, and none of the drawing', () => {
    render(<DiagramFigure diagram={{ ...diagram, svg: '<svg><script>alert(1)</script></svg>' }} />);
    expect(screen.getByText(diagram.alt)).toBeVisible();
    expect(document.querySelector('svg, script')).toBeNull();
  });
});

const base = {
  id: '00000000-0000-4000-8000-0000000000c1',
  topicId: 'demo-topic-a',
  topicTitle: 'Demo topic A',
  draft: true,
  diagram,
};
const prompt = 'Demo: work out x.';
const items: LearnItem[] = [
  { ...base, type: 'short_answer', prompt },
  { ...base, type: 'numeric', prompt },
  { ...base, type: 'multiple_choice', prompt, options: ['4', '8'] },
  { ...base, type: 'worked_maths', prompt },
  { ...base, type: 'extended_answer', prompt },
  { ...base, type: 'flashcard', front: prompt, back: '8' },
];

describe('a question with a diagram', () => {
  it.each(items.map((item) => [item.type, item] as const))(
    'shows it between the prompt and the answer, and reads it aloud after the prompt: %s',
    (_type, item) => {
      render(<ItemInput item={item} draft={null} disabled={false} onChange={() => {}} />);
      const picture = screen.getByRole('img', { name: diagram.alt });
      const answer =
        screen.queryByRole('textbox') ??
        screen.queryAllByRole('radio')[0] ??
        screen.getByRole('button');
      const follows = Node.DOCUMENT_POSITION_FOLLOWING;
      expect(screen.getByText(prompt).compareDocumentPosition(picture) & follows).toBeTruthy();
      expect(picture.compareDocumentPosition(answer) & follows).toBeTruthy();
      expect(itemSpeechText(item)).toMatch(
        /^Demo: work out x\. Diagram: Demo: a triangle with a side of 6 square centimetres\./,
      );
    },
  );

  it('is read with the front of a card, not with its back', () => {
    const card = { front: 'Demo front', back: 'Demo back', diagram };
    expect(cardSpeechText(card, false)).toContain('Diagram: Demo: a triangle');
    expect(cardSpeechText(card, true)).toBe('Demo back');
  });
});
