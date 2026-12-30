import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudentProvider } from '../../session/StudentContext';
import { Shelf } from './Shelf';
import { resetWorn, wornBy } from './wear/worn';

const show = (earned: string[]) =>
  render(
    <StudentProvider storage={{ getItem: () => 'child-1', setItem: () => undefined }}>
      <Shelf earnedIds={earned} />
    </StudentProvider>,
  );

/** PL10: what a child has won, to look at and to wear. */
describe('the shelf', () => {
  beforeEach(resetWorn);

  it('puts an earned frame on, says so, and takes it off again', async () => {
    show(['level-3']);
    const frames = screen.getByRole('group', { name: 'Frames' });
    const ring = within(frames).getByRole('button', { name: 'Simple ring' });
    expect(ring).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(ring);
    expect(ring).toHaveAttribute('aria-pressed', 'true');
    expect(wornBy('child-1')).toEqual({ frame: 'simple-ring' });
    expect(screen.getByRole('status')).toHaveTextContent('Simple ring is on.');
    await userEvent.click(ring);
    expect(wornBy('child-1')).toEqual({});
  });

  it('shows the next ones with how to win them, and never gives a secret away', () => {
    show([]);
    const frames = screen.getByRole('group', { name: 'Frames' });
    expect(within(frames).getByText('Level 3')).toBeInTheDocument();
    expect(within(frames).queryAllByRole('button')).toEqual([]);
    // A streak is never dangled as the next thing to win.
    expect(screen.queryByText(/streak/)).not.toBeInTheDocument();
    expect(screen.queryByText(/First Light|Bug Hunter|Comeback/)).not.toBeInTheDocument();
  });

  it('shows earned badges as pictures with their names', () => {
    show(['correct-100']);
    expect(
      within(screen.getByRole('group', { name: 'Badges' })).getByText('100 right answers'),
    ).toBeInTheDocument();
  });
});
