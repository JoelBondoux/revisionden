import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoItems } from './mocks';

const worked = demoItems[3]!;
const short = demoItems[1]!;
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

describe('starting test: a line the maths engine cannot read (F27)', () => {
  it('stays on the question with the working kept, and says how to type it', async () => {
    server.use(
      http.post('*/v1/student/learn/starting-tests', () =>
        HttpResponse.json(
          {
            id: '00000000-0000-4000-8000-000000000900',
            subjectId: 'gcse-maths',
            timeLimitSeconds: 300,
            items: [worked, short],
            draftContent: false,
          },
          { status: 201 },
        ),
      ),
      http.post('*/v1/student/learn/attempts', () =>
        HttpResponse.json({ unreadable: true, itemId: worked.id, line: 0 }),
      ),
    );
    renderRoute('/learn/subject/gcse-maths/start');
    await click('Start');
    const box = await screen.findByLabelText('Your working (one step per line)');
    await userEvent.type(box, 'x @ 2');
    await click('Next');
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn.t read line 1/i);
    expect(screen.getByLabelText('Your working (one step per line)')).toHaveValue('x @ 2');
    expect(screen.queryByLabelText('Your answer')).toBeNull();
  });
});
