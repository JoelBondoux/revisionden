import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoItems } from './mocks';

// A puzzle topic's lesson can be short while drafts are on, because its puzzle's sources are left
// out of the marked questions. It must run to its end as usual: progress, the finish screen and
// XP all count the questions actually served, never a fixed ten.
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0));
afterEach(() => vi.restoreAllMocks());

it('runs a three-question lesson to its end, counting three questions', async () => {
  server.use(
    http.get('*/v1/student/learn/lesson', () =>
      HttpResponse.json({ items: [demoItems[0], demoItems[1], demoItems[2]], draftContent: true }),
    ),
  );
  renderRoute('/learn/topic/demo-topic-a');
  const progress = await screen.findByRole('progressbar', { name: 'Lesson progress' });
  expect(progress).toHaveAttribute('aria-valuemax', '3');
  await userEvent.click(await screen.findByRole('radio', { name: 'Option B' }));
  await click('Check');
  await click('Continue');
  await userEvent.type(await screen.findByLabelText('Your answer'), 'demo answer');
  await click('Check');
  await click('Continue');
  await userEvent.type(await screen.findByLabelText('Your answer'), '4');
  await click('Check');
  await click(/Continue|Finish/);
  expect(await screen.findByText('Lesson complete')).toBeInTheDocument();
  expect(screen.getByText('3 of 3')).toBeInTheDocument();
  // 10 + 15 + 15 from the three answers, nothing for questions that were never served.
  expect(screen.getByText('+40 XP')).toBeInTheDocument();
});
