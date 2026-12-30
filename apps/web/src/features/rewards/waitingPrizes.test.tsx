import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { RewardCardResponse } from '@revisionden/core';
import { StudentProvider } from '../../session/StudentContext';
import { PrizesLeft } from './PrizesLeft';
import { PrizesToOpen } from './PrizesToOpen';
import { keepPrizes, resetPrizes } from './waitingPrizes';

const prize = (id: string, name: string): RewardCardResponse => ({
  id,
  name,
  rarity: 'common',
  items: [],
  earned: true,
  current: 1,
  target: 1,
});
const show = (ui: React.ReactNode, studentId = 'child-1') =>
  render(
    <StudentProvider storage={{ getItem: () => studentId, setItem: () => undefined }}>
      <MemoryRouter>{ui}</MemoryRouter>
    </StudentProvider>,
  );

/** PL11: prizes won in a lesson wait for its end, and are never lost by leaving early. */
describe('Prizes waiting to be opened', () => {
  beforeEach(() => resetPrizes());

  it('are opened by the child at the end, all together', async () => {
    show(<PrizesToOpen />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    act(() => {
      keepPrizes('child-1', [prize('streak-7', '7-day streak')]);
      keepPrizes('child-1', [prize('correct-100', '100 right answers')]);
      keepPrizes('child-1', [prize('correct-100', '100 right answers')]);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open your 2 prizes' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'New rewards' })).toHaveTextContent(
      'New reward: 7-day streak',
    );
  });

  it('open on the next page when the lesson was left early, once', async () => {
    keepPrizes('child-1', [prize('streak-7', '7-day streak')]);
    const first = show(<PrizesLeft />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    first.unmount();
    show(<PrizesLeft />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('are never shown to another child on the same device', () => {
    keepPrizes('child-1', [prize('streak-7', '7-day streak')]);
    show(<PrizesLeft />, 'child-2');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
