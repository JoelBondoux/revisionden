import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '../../mocks/server';
import { resetSchoolReportMocks } from './mocks';
import type { ReportPhoto } from './photo';
import { SchoolReportPage } from './SchoolReportPage';

const toJpeg = vi.fn(async () => '/9j/AAAA');
const close = vi.fn();
const photo: ReportPhoto = { url: 'blob:test', width: 1200, height: 1600, toJpeg, close };
const openPhoto = vi.fn<(file: File, page?: number) => Promise<ReportPhoto>>(async () => photo);

function open() {
  render(
    <MemoryRouter
      initialEntries={[{ pathname: '/parent/school-report/s1', state: { nickname: 'demo_fox' } }]}
    >
      <Routes>
        <Route
          path="/parent/school-report/:studentId"
          element={<SchoolReportPage openPhoto={openPhoto} today={() => '2026-12-30'} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

const file = new File(['x'], 'report.jpg', { type: 'image/jpeg' });
const chooseFile = async () => {
  await userEvent.upload(await screen.findByLabelText('Choose a photo or PDF'), file);
  await screen.findByRole('heading', { name: 'Cover the names' });
};
const covered = () => screen.getByRole('checkbox', { name: /names and the school are covered/ });
const read = () => screen.getByRole('button', { name: 'Read the grades' });

beforeEach(() => {
  resetSchoolReportMocks();
  vi.clearAllMocks();
  openPhoto.mockResolvedValue(photo);
});

describe('adding a school report from a photo', () => {
  it('sends the covered photo only once the parent says the names are hidden', async () => {
    open();
    await chooseFile();
    expect(read()).toBeDisabled();
    expect(screen.getByText(/Anthropic's Claude/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Cut off the top'), { target: { value: '20' } });
    await userEvent.click(covered());
    await userEvent.click(read());
    expect(await screen.findByRole('heading', { name: 'Check the grades' })).toHaveFocus();
    expect(toJpeg).toHaveBeenCalledWith({ top: 20, bottom: 0 }, []);
    expect(close).toHaveBeenCalled();
    expect(
      within(screen.getByRole('group', { name: 'Subject 1' })).getByLabelText('Subject'),
    ).toHaveValue('Maths');
  });

  it('asks again after the covering changes', async () => {
    open();
    await chooseFile();
    await userEvent.click(covered());
    fireEvent.change(screen.getByLabelText('Cut off the bottom'), { target: { value: '5' } });
    expect(covered()).not.toBeChecked();
    expect(read()).toBeDisabled();
  });

  it('draws black boxes over the photo, with undo', async () => {
    open();
    await chooseFile();
    await userEvent.click(screen.getByRole('button', { name: 'Black out an area' }));
    const area = screen.getByTestId('cover-area');
    area.getBoundingClientRect = () => new DOMRect(0, 0, 100, 200);
    const drag = (x: number, y: number, x2: number, y2: number) => {
      fireEvent.pointerDown(area, { clientX: x, clientY: y, pointerId: 1 });
      fireEvent.pointerMove(area, { clientX: x2, clientY: y2, pointerId: 1 });
      fireEvent.pointerUp(area, { clientX: x2, clientY: y2, pointerId: 1 });
    };
    drag(10, 20, 60, 40);
    drag(0, 100, 100, 200);
    await userEvent.click(screen.getByRole('button', { name: 'Undo last box' }));
    await userEvent.click(covered());
    await userEvent.click(read());
    await screen.findByRole('heading', { name: 'Check the grades' });
    expect(toJpeg).toHaveBeenCalledWith({ top: 0, bottom: 0 }, [
      { x: 0.1, y: 0.1, width: 0.5, height: 0.1 },
    ]);
  });

  it.each([
    [422, 'report_not_read', /couldn't find any grades there/],
    [429, 'ai_limit_reached', /This month's AI allowance is used up/],
    [503, 'ai_unavailable', /isn't available right now/],
    [502, 'ai_failed', /couldn't read that/],
  ])('says what went wrong (%s %s) and still offers typing', async (status, code, words) => {
    server.use(
      http.post('*/v1/students/:id/school-report-reading', () =>
        HttpResponse.json({ error: { code, message: 'x', ref: 'RD-ABCDEF' } }, { status }),
      ),
    );
    open();
    await chooseFile();
    await userEvent.click(covered());
    await userEvent.click(read());
    expect(await screen.findByRole('alert')).toHaveTextContent(words);
    await userEvent.click(screen.getByRole('button', { name: 'Type it in instead' }));
    expect(screen.getByRole('group', { name: 'Subject 1' })).toBeInTheDocument();
  });

  it('says so when it cannot open a file', async () => {
    openPhoto.mockRejectedValue(new Error('no'));
    open();
    await userEvent.upload(await screen.findByLabelText('Choose a photo or PDF'), file);
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't open that file/);
  });
});

describe('adding a school report from a PDF', () => {
  const pdf = new File(['x'], 'report.pdf', { type: 'application/pdf' });
  const choosePdf = async () =>
    userEvent.upload(await screen.findByLabelText('Choose a photo or PDF'), pdf);

  it('lets the parent turn to the page with the grades, covering each page afresh', async () => {
    openPhoto.mockImplementation(async (_file: File, page = 1) => ({
      ...photo,
      url: `blob:page-${page}`,
      page,
      pages: 2,
    }));
    open();
    await choosePdf();
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous page' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Cut off the top'), { target: { value: '20' } });
    await userEvent.click(covered());
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
    expect(openPhoto).toHaveBeenLastCalledWith(pdf, 2);
    expect(close).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:page-2');
    expect(screen.getByLabelText('Cut off the top')).toHaveValue('0');
    expect(covered()).not.toBeChecked();
    expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeInTheDocument();
  });

  it('shows no page buttons for a single page', async () => {
    openPhoto.mockResolvedValue({ ...photo, page: 1, pages: 1 });
    open();
    await choosePdf();
    await screen.findByRole('heading', { name: 'Cover the names' });
    expect(screen.queryByText(/Page 1/)).not.toBeInTheDocument();
  });

  it('explains when the PDF has a password', async () => {
    openPhoto.mockRejectedValue(Object.assign(new Error('no'), { name: 'PasswordException' }));
    open();
    await choosePdf();
    expect(await screen.findByRole('alert')).toHaveTextContent(/has a password/);
  });
});

describe('checking and saving', () => {
  const typeIn = async () => {
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Type it in instead' }));
  };

  it('saves what the parent typed and lists it', async () => {
    let sent: unknown;
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST') sent = await request.clone().json();
    });
    await typeIn();
    fireEvent.change(screen.getByLabelText('Report date'), { target: { value: '2026-12-01' } });
    const row = within(screen.getByRole('group', { name: 'Subject 1' }));
    await userEvent.type(row.getByLabelText('Subject'), 'French');
    await userEvent.type(row.getByLabelText('Grade now'), '6');
    await userEvent.click(screen.getByRole('button', { name: 'Add a subject' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save report' }));
    const list = await screen.findByRole('region', { name: 'Saved reports' });
    await waitFor(() => expect(list).toHaveTextContent('1 December 2026'));
    expect(list).toHaveTextContent('French: now 6');
    expect(sent).toEqual({
      date: '2026-12-01',
      effortScale: null,
      rows: [{ subject: 'French', current: '6', target: null, effort: null }],
    });
    server.events.removeAllListeners();
  });

  it('explains what is missing and saves nothing', async () => {
    await typeIn();
    const save = screen.getByRole('button', { name: 'Save report' });
    await userEvent.click(save);
    expect(screen.getByRole('alert')).toHaveTextContent('Pick the date on the report');
    fireEvent.change(screen.getByLabelText('Report date'), { target: { value: '2027-01-01' } });
    await userEvent.click(save);
    expect(screen.getByRole('alert')).toHaveTextContent('in the future');
    fireEvent.change(screen.getByLabelText('Report date'), { target: { value: '2026-12-01' } });
    await userEvent.click(save);
    expect(screen.getByRole('alert')).toHaveTextContent('Add at least one subject');
    const row = within(screen.getByRole('group', { name: 'Subject 1' }));
    await userEvent.type(row.getByLabelText('Subject'), 'French');
    await userEvent.click(save);
    expect(screen.getByRole('alert')).toHaveTextContent('French needs a grade or an effort score');
    await userEvent.clear(row.getByLabelText('Subject'));
    await userEvent.type(row.getByLabelText('Effort'), '2');
    await userEvent.click(save);
    expect(screen.getByRole('alert')).toHaveTextContent('Subject 1 needs a name');
  });

  it('removes a saved report after asking', async () => {
    resetSchoolReportMocks([
      {
        id: 'r1',
        date: '2026-07-10',
        effortScale: '1 to 4',
        rows: [{ subject: 'History', current: '5', target: '7', effort: '3' }],
      },
    ]);
    open();
    const list = await screen.findByRole('region', { name: 'Saved reports' });
    await waitFor(() => expect(list).toHaveTextContent('History: now 5, target 7, effort 3'));
    await userEvent.click(within(list).getByRole('button', { name: 'Remove 10 July 2026' }));
    await userEvent.click(within(list).getByRole('button', { name: 'Keep it' }));
    expect(list).toHaveTextContent('History');
    await userEvent.click(within(list).getByRole('button', { name: 'Remove 10 July 2026' }));
    await userEvent.click(within(list).getByRole('button', { name: 'Yes, remove' }));
    await waitFor(() => expect(list).toHaveTextContent('No reports saved yet'));
  });
});
