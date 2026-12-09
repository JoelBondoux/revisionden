import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddChildForm } from './AddChildForm';

const VIEWS = [
  {
    subjectId: 'gcse-combined-science',
    drawsOn: ['gcse-biology', 'gcse-chemistry', 'gcse-physics'],
  },
];
const LINE =
  'Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick the separate sciences.';

// W36: a child takes Combined Science or the separate sciences, never both.
describe('AddChildForm: Combined Science or the separate sciences', () => {
  async function open() {
    const user = userEvent.setup();
    render(
      <AddChildForm
        onSubmit={vi.fn(async () => undefined)}
        onCancel={() => undefined}
        random={() => 0}
        today={new Date('2026-11-24')}
        subjectViews={VIEWS}
      />,
    );
    await user.click(screen.getByRole('radio', { name: 'Year 11' }));
    return user;
  }

  it('greys out the separate sciences once Combined Science is picked, and says why', async () => {
    const user = await open();
    expect(screen.queryByText(LINE)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Combined Science' }));
    for (const name of ['Biology', 'Chemistry', 'Physics']) {
      const chip = screen.getByRole('button', { name });
      expect(chip).toBeDisabled();
      expect(chip).toHaveAccessibleDescription(LINE);
    }
    expect(screen.getByRole('button', { name: 'Maths' })).toBeEnabled();
    expect(screen.getByText(LINE)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Combined Science' }));
    expect(screen.getByRole('button', { name: 'Biology' })).toBeEnabled();
    expect(screen.queryByText(LINE)).toBeNull();
  });

  it('greys out Combined Science once a separate science is picked', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Chemistry' }));
    expect(screen.getByRole('button', { name: 'Combined Science' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Biology' })).toBeEnabled();
  });
});
