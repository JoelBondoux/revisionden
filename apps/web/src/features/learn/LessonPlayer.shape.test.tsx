import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { resetPrizes } from '../rewards/waitingPrizes';
import { StudentProvider } from '../../session/StudentContext';
import { LessonPlayer } from './LessonPlayer';
import { demoItems, mockNextRewards } from './mocks';

const show = (count: number, props: Partial<React.ComponentProps<typeof LessonPlayer>> = {}) =>
  render(
    <StudentProvider storage={{ getItem: () => 'student-1', setItem: () => undefined }}>
      <MemoryRouter>
        <LessonPlayer
          title="Demo lesson"
          items={Array.from({ length: count }, (_, i) => ({
            ...demoItems[0]!,
            contentId: `c${i}`,
          }))}
          draftContent={false}
          {...props}
        />
      </MemoryRouter>
    </StudentProvider>,
  );
const press = async (name: string) => userEvent.click(await screen.findByRole('button', { name }));
const answer = async (option = 'Option B') => {
  await userEvent.click(await screen.findByRole('radio', { name: option }));
  await press('Check');
  await screen.findByRole('status', { name: 'Answer feedback' });
};

/** PL11: a lesson has a shape: a marked last question, and prizes opened at the end. */
describe('The shape of a lesson', () => {
  beforeEach(() => resetPrizes());

  it('marks the final question, and only that one', async () => {
    show(2);
    await screen.findByRole('radio', { name: 'Option B' });
    expect(screen.queryByText('Final question')).not.toBeInTheDocument();
    await answer();
    await press('Continue');
    expect(screen.getByText('Final question')).toBeInTheDocument();
  });

  it('marks nothing in a lesson of one question, or in the warm-up', async () => {
    const one = show(1);
    await screen.findByRole('radio', { name: 'Option B' });
    expect(screen.queryByText('Final question')).not.toBeInTheDocument();
    one.unmount();
    show(2, { recall: true });
    await answer();
    await press('Continue');
    expect(screen.queryByText('Final question')).not.toBeInTheDocument();
  });

  it('says a prize was won straight away, and opens it at the end', async () => {
    show(2);
    mockNextRewards([{ id: 'streak-7', name: '7-day streak', rarity: 'common' }]);
    await answer();
    expect(screen.getByRole('status', { name: 'New rewards' })).toHaveTextContent(
      'You won 7-day streak. Open it at the end.',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await press('Continue');
    await answer();
    await press('Finish');
    await press('Open your prize');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
