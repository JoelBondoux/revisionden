import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoPuzzle } from './mocks';

const puzzle = (n: number, over: object = {}) => ({
  topicId: `topic-${n}`,
  title: `Made-up topic ${n}`,
  subject: 'Maths',
  matched: 0,
  doneToday: false,
  ...over,
});
const list = (puzzles: object[], limitReached = false) =>
  server.use(http.get('*/v1/student/puzzles', () => HttpResponse.json({ puzzles, limitReached })));

/** PL17: puzzles to choose freely. No clock, no score to beat, nothing that runs out. */
describe('Puzzles', () => {
  it('offers every puzzle, today’s pick first, and says how each one stands', async () => {
    list([
      puzzle(1, { matched: 2 }),
      puzzle(2, { today: true }),
      puzzle(3, { matched: 3, doneToday: true }),
      puzzle(4, { matched: 3 }),
    ]);
    renderRoute('/puzzles');
    const links = within(await screen.findByRole('list', { name: 'Puzzles' })).getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual([
      'Made-up topic 2 Maths Today’s pick',
      'Made-up topic 1 Maths 2 of 3 matched. Can you get them all?',
      'Made-up topic 4 Maths All matched. Play it again',
    ]);
    // Done today: still there to see, and back tomorrow, so nobody grinds one puzzle.
    expect(screen.getByText('All matched today. Back tomorrow')).toBeInTheDocument();
    expect(screen.queryByText(/faster|seconds|best time/i)).not.toBeInTheDocument();
  });

  it('stops for the day at the daily limit, kindly', async () => {
    list([puzzle(1)], true);
    renderRoute('/puzzles');
    expect(await screen.findByText(/That's today's time used up/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Puzzles' })).not.toBeInTheDocument();
  });

  it('says so when there are none yet', async () => {
    list([]);
    renderRoute('/puzzles');
    expect(await screen.findByText(/No puzzles are ready/)).toBeInTheDocument();
  });

  it('plays one to its end, then offers another', async () => {
    renderRoute('/puzzles/demo-topic-a');
    await screen.findByRole('heading', { name: 'Match them up' });
    for (const answer of within(screen.getByRole('group', { name: 'Answers' })).getAllByRole(
      'button',
    ))
      await userEvent.click(answer);
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('region', { name: 'Puzzle complete' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'More puzzles' })).toHaveAttribute(
      'href',
      '/puzzles',
    );
  });

  it('rests a finished puzzle when its page is opened again', async () => {
    server.use(
      http.get('*/v1/student/puzzles/:topicId', () =>
        HttpResponse.json({ ...demoPuzzle, doneToday: true }),
      ),
    );
    renderRoute('/puzzles/demo-topic-a');
    expect(await screen.findByText('All matched today. Back tomorrow')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Demo topic A' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Match them up' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'More puzzles' })).toHaveAttribute('href', '/puzzles');
  });

  it('is offered on Home', async () => {
    renderRoute('/home');
    expect(await screen.findByRole('link', { name: 'Play a puzzle' })).toHaveAttribute(
      'href',
      '/puzzles',
    );
  });
});
