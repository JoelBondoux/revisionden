import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { FamilyPicture, FamilyPicturePanel } from '.';

const student = (body: object) =>
  server.use(http.get('*/v1/student/quest', () => HttpResponse.json(body)));

/** PL18: one weekly picture the children of a family fill together. */
describe('the family picture for a child', () => {
  it('shows how much is filled in and says nobody sees who did what', async () => {
    student({ on: true, parts: 2, finished: 3, picture: 3 });
    const { container } = render(<FamilyPicture />);
    expect(await screen.findByRole('heading', { name: 'Family picture' })).toBeInTheDocument();
    expect(screen.getByText('2 of 4 parts filled in this week.')).toBeInTheDocument();
    expect(screen.getByText(/Nobody can see who did what/)).toBeInTheDocument();
    expect(screen.getByText('3 pictures finished together.')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(2);
    // No blame, no hurry, and nobody to chase.
    expect(container.textContent).not.toMatch(/hurry|days left|only|behind|fail|lose/i);
  });

  it('celebrates a finished one, the same for everybody', async () => {
    student({ on: true, parts: 4, finished: 1, picture: 0 });
    render(<FamilyPicture />);
    expect(await screen.findByText(/You finished it together/)).toBeInTheDocument();
    expect(screen.getByText('1 picture finished together.')).toBeInTheDocument();
  });

  it('shows nothing when it is off or cannot be loaded', async () => {
    student({ on: false });
    const off = render(<FamilyPicture />);
    await new Promise((r) => setTimeout(r, 50));
    expect(off.container).toBeEmptyDOMElement();
    off.unmount();
    server.use(http.get('*/v1/student/quest', () => new HttpResponse(null, { status: 500 })));
    const failed = render(<FamilyPicture />);
    await new Promise((r) => setTimeout(r, 50));
    expect(failed.container).toBeEmptyDOMElement();
  });
});

describe('the family picture for a parent', () => {
  const parent = (children: number) => {
    let on = false;
    server.use(
      http.get('*/v1/family/quest', () => HttpResponse.json({ on, children })),
      http.put('*/v1/family/quest', async ({ request }) => {
        on = ((await request.json()) as { on: boolean }).on;
        return HttpResponse.json({ on, children });
      }),
    );
  };

  it('is off to start with, says what the children will see, and can be turned on and off', async () => {
    parent(2);
    render(<FamilyPicturePanel />);
    expect(await screen.findByText(/how full the picture is/)).toBeInTheDocument();
    expect(screen.getByText(/With two children/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Turn on the family picture' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Turn off the family picture' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Turn on the family picture' }),
    ).toBeInTheDocument();
  });

  it('is not offered with one child', async () => {
    parent(1);
    const { container } = render(<FamilyPicturePanel />);
    await new Promise((r) => setTimeout(r, 50));
    expect(container).toBeEmptyDOMElement();
  });
});
