import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderRoute } from '../../test/render';
import { mockProgramCard } from '../learn/mocks';

// W29: a card made from a program-tracing question shows its program with the card, outside the
// turnable card (a scrollable block inside a button would trap taps and confuse screen readers).
describe('a flashcard with a program', () => {
  it('shows the program with the card, and keeps it in view after the turn', async () => {
    mockProgramCard();
    renderRoute('/cards');
    await screen.findByText('Demo: what does this print?');
    const program = screen.getByRole('region', { name: 'Program (OCR pseudocode), 4 lines' });
    expect([...program.querySelectorAll('.program__text')].map((l) => l.textContent)).toContain(
      '    demo = demo * 2',
    );
    expect(screen.getByTestId('flip-card')).not.toContainElement(program);
    // Codex on #517: Explain sits on the card's corner, positioned against the card's wrap, so the
    // program must sit outside that wrap or the button would cover its last lines.
    expect(screen.getByTestId('flip-card-wrap')).not.toContainElement(program);
    await userEvent.click(screen.getByTestId('flip-card'));
    expect(screen.getByRole('region', { name: 'Program (OCR pseudocode), 4 lines' })).toBeVisible();
  });
});
