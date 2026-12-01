import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { renderRoute } from '../../test/render';
import { demoItems } from './mocks';

const worked = demoItems[3]!;
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

describe('a line of working the maths engine cannot read (F27)', () => {
  it('names the line, says how to type it, keeps the working and lets them check again', async () => {
    let calls = 0;
    server.use(
      http.get('*/v1/student/learn/lesson', () =>
        HttpResponse.json({ items: [worked], draftContent: false }),
      ),
      http.post('*/v1/student/learn/attempts', () => {
        calls += 1;
        return HttpResponse.json({ unreadable: true, itemId: worked.id, line: 1 });
      }),
    );
    renderRoute('/learn/topic/demo-topic-b');
    const box = await screen.findByLabelText('Your working (one step per line)');
    await userEvent.type(box, 'x + 1 = 3{enter}x = 2 @');
    await click('Check');
    const note = await screen.findByRole('alert');
    expect(note).toHaveTextContent(/couldn.t read line 2/i);
    expect(note).toHaveTextContent(/not marked/i);
    expect(note).toHaveTextContent(/x\^2/);
    expect(note).toHaveTextContent(/sqrt\(5\)/);
    // Not a wrong answer, not skipped: the working stays and can be checked again.
    expect(screen.queryByText(/Not quite/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    expect(box).toHaveValue('x + 1 = 3\nx = 2 @');
    expect(box).toBeEnabled();
    await userEvent.type(box, '{backspace}{backspace}');
    await click('Check');
    expect(calls).toBe(2);
  });
});
