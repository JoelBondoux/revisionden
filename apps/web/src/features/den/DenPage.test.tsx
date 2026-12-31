import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { FURNITURE } from './furniture';

const topics = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    topicId: `t${i}`,
    title: `Topic ${i + 1}`,
    subject: 'Maths',
  }));
const open = async (n: number) => {
  server.use(http.get('*/v1/student/rewards/den', () => HttpResponse.json({ topics: topics(n) })));
  renderRoute('/den');
  await screen.findByRole('heading', { level: 1, name: "Pip's den" });
};
const drawn = () => document.querySelectorAll('[data-furniture]');

/** PL16: every topic mastered brings one thing to Pip's den, and it stays. */
describe("Pip's den", () => {
  it('starts as a bare den and says what brings the first thing', async () => {
    await open(0);
    expect(drawn()).toHaveLength(0);
    expect(screen.getByText(/Master a topic and Pip gets a rug/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'What is in the den' })).not.toBeInTheDocument();
  });

  it('puts in one thing for each topic mastered, and says which topic brought it', async () => {
    await open(2);
    expect(drawn()).toHaveLength(2);
    const list = screen.getByRole('list', { name: 'What is in the den' });
    const things = within(list).getAllByRole('listitem');
    expect(things.map((t) => t.textContent)).toEqual([
      'Rug from Topic 1, Maths',
      'Lamp from Topic 2, Maths',
    ]);
    expect(screen.getByText(/What you bring stays for good/)).toBeInTheDocument();
  });

  it('never runs out: once it is furnished, each topic is a book on the shelf', async () => {
    await open(FURNITURE.length + 3);
    expect(drawn()).toHaveLength(FURNITURE.length);
    expect(document.querySelectorAll('[data-book]')).toHaveLength(3);
    expect(screen.getByText(/Master another topic and Pip gets a book/)).toBeInTheDocument();
  });

  it('draws no second Pip', async () => {
    await open(1);
    expect(document.querySelectorAll('.den .pip-figure')).toHaveLength(0);
  });

  it('is one tap from My rewards', async () => {
    renderRoute('/rewards');
    expect(await screen.findByRole('link', { name: "Pip's den" })).toHaveAttribute('href', '/den');
  });
});
