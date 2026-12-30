import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FoldCard } from './FoldCard';

describe('FoldCard', () => {
  it('shows its title and note, and opens and closes on tap', async () => {
    render(
      <FoldCard title="Parents" note="2">
        <p>Inside</p>
      </FoldCard>,
    );
    const button = screen.getByRole('button', { name: 'Parents 2' });
    expect(screen.getByRole('heading', { level: 2 })).toContainElement(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Inside')).not.toBeInTheDocument();
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Inside')).toBeInTheDocument();
    await userEvent.click(button);
    expect(screen.queryByText('Inside')).not.toBeInTheDocument();
  });

  it('opens by itself when something inside needs attention, even if that is known later', () => {
    const { rerender } = render(<FoldCard title="Parents">Inside</FoldCard>);
    expect(screen.queryByText('Inside')).not.toBeInTheDocument();
    rerender(
      <FoldCard title="Parents" attention>
        Inside
      </FoldCard>,
    );
    expect(screen.getByText('Inside')).toBeInTheDocument();
  });
});
