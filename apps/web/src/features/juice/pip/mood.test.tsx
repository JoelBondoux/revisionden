import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoadingOrError } from '../../../api/LoadingOrError';
import type { ApiError } from '../../../api/client';
import { NotFoundPage } from '../../../pages/NotFoundPage';
import { PipHomeButton } from './PipHomeButton';

const show = (page: React.ReactNode, pip = true) =>
  render(
    <MemoryRouter>
      {pip && <PipHomeButton />}
      {page}
    </MemoryRouter>,
  );
const failed = (kind: 'network' | 'http') => (
  <LoadingOrError
    resource={{
      status: 'error',
      error: { kind, status: kind === 'http' ? 500 : undefined, message: 'x' } as ApiError,
      retry: () => undefined,
    }}
  />
);
const pose = (name: string) => document.querySelector(`.pip-figure--${name}`);

/** PL13: the one Pip on the page keeps you company while it loads, or when something breaks. */
describe('Pip while you wait, and when things go wrong', () => {
  it('looks about while a page loads, then goes back to normal', () => {
    const { rerender } = show(<LoadingOrError resource={{ status: 'loading' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(pose('search')).toBeInTheDocument();
    rerender(
      <MemoryRouter>
        <PipHomeButton />
        <p>Ready</p>
      </MemoryRouter>,
    );
    expect(pose('search')).toBeNull();
    expect(pose('rest')).toBeInTheDocument();
  });

  it('says it is not your fault when the server breaks', () => {
    show(failed('http'));
    expect(pose('puzzled')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('That one’s on us, not you.');
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
  });

  it('naps when there is no connection, and says finished work is safe', () => {
    show(failed('network'));
    expect(pose('nap')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Everything you’ve finished is safe.');
  });

  it('is puzzled by a page that is not there', () => {
    show(<NotFoundPage />);
    expect(pose('puzzled')).toBeInTheDocument();
  });

  it('never brings a second Pip, and stays out of pages without him', () => {
    const one = show(failed('http'));
    expect(document.querySelectorAll('.pip-figure')).toHaveLength(1);
    one.unmount();
    show(failed('http'), false);
    expect(document.querySelector('.pip-says-so')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('It is not you, it is us.');
  });
});
