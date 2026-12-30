import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { family } from '../../mocks/data';
import { renderRoute } from '../../test/render';
import { passkeyBrowser, unlockEnv } from './StudentUnlock';

/**
 * E11: signing in with a passkey says what it is waiting for instead of greying both buttons out,
 * and a passkey the server refuses gets plain words and next steps, never an error name.
 */
const CHILD = family.children[0]!.student;
const UNLOCK = { name: 'Unlock with my passkey' };
const PHONE = { name: 'Use my phone instead' };

function promise() {
  let resolve!: (value: unknown) => void;
  let reject!: (err: unknown) => void;
  const waiting = new Promise<unknown>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { waiting, resolve, reject };
}

const named = (name: string) => Object.assign(new Error('browser text, never shown'), { name });

function refusePasskeys() {
  server.use(
    http.post('*/v1/device/unlock/verify', () =>
      HttpResponse.json(
        {
          error: {
            code: 'passkey_not_verified',
            message: 'The passkey could not be checked.',
            ref: 'RD-7K2M9Q',
          },
        },
        { status: 400 },
      ),
    ),
  );
}

beforeEach(() => {
  vi.spyOn(unlockEnv, 'deviceType').mockReturnValue('computer');
});

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('While a passkey is being checked', () => {
  it('shows the pressed button as working, not greyed out, and says what to do', async () => {
    vi.spyOn(passkeyBrowser, 'authenticate').mockReturnValue(promise().waiting);
    renderRoute('/unlock', { studentId: null });
    await userEvent.click(await screen.findByRole('button', UNLOCK));
    const working = await screen.findByRole('button', { name: 'Waiting for your passkey…' });
    expect(working).not.toBeDisabled();
    expect(working).toHaveAttribute('aria-disabled', 'true');
    expect(working).toHaveFocus();
    expect(screen.getByText('Follow the steps your device shows you.')).toHaveAttribute(
      'role',
      'status',
    );
  });

  it('asks for one passkey only, however often the working button is pressed', async () => {
    const authenticate = vi
      .spyOn(passkeyBrowser, 'authenticate')
      .mockReturnValue(promise().waiting);
    renderRoute('/unlock', { studentId: null });
    await userEvent.click(await screen.findByRole('button', UNLOCK));
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole('button', { name: 'Waiting for your passkey…' }));
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(authenticate).toHaveBeenCalledTimes(1);
  });

  it('leaves the other button ready, and pressing it switches to the phone', async () => {
    const first = promise();
    const authenticate = vi
      .spyOn(passkeyBrowser, 'authenticate')
      .mockReturnValueOnce(first.waiting)
      .mockReturnValueOnce(promise().waiting);
    renderRoute('/unlock', { studentId: null });
    await userEvent.click(await screen.findByRole('button', UNLOCK));
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    const phone = screen.getByRole('button', PHONE);
    expect(phone).toBeEnabled();
    expect(phone).not.toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(phone);
    expect(
      await screen.findByRole('button', { name: 'Waiting for your phone…' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(authenticate).toHaveBeenCalledTimes(2));
    // The browser drops the first prompt; that is not a failure to tell the student about.
    await act(async () => first.reject(named('AbortError')));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Waiting for your phone…' })).toBeInTheDocument();
    expect(screen.getByRole('button', UNLOCK)).toBeEnabled();
  });

  it('says it is signing in once the passkey is given, and takes no other presses', async () => {
    const verify = promise();
    server.use(
      http.post('*/v1/device/unlock/verify', async () => {
        await verify.waiting;
        return HttpResponse.json({ student: CHILD });
      }),
    );
    const authenticate = vi
      .spyOn(passkeyBrowser, 'authenticate')
      .mockResolvedValue({ id: 'cred-1', response: {} });
    const { router } = renderRoute('/unlock', { studentId: null });
    await userEvent.click(await screen.findByRole('button', UNLOCK));
    expect(await screen.findByRole('button', { name: 'Signing you in…' })).toBeInTheDocument();
    const phone = screen.getByRole('button', PHONE);
    expect(phone).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(phone);
    expect(authenticate).toHaveBeenCalledTimes(1);
    verify.resolve(undefined);
    await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
  });

  it('keeps the phone button on a phone while trying again after a failure', async () => {
    vi.spyOn(unlockEnv, 'deviceType').mockReturnValue('phone');
    vi.spyOn(passkeyBrowser, 'authenticate')
      .mockRejectedValueOnce(named('NotAllowedError'))
      .mockReturnValueOnce(promise().waiting);
    renderRoute('/unlock', { studentId: null });
    await userEvent.click(await screen.findByRole('button', UNLOCK));
    await screen.findByRole('alert');
    await userEvent.click(screen.getByRole('button', UNLOCK));
    await screen.findByRole('button', { name: 'Waiting for your passkey…' });
    expect(screen.getByRole('button', PHONE)).toBeInTheDocument();
  });
});

describe('When the passkey is not accepted', () => {
  it.each([
    ['on this device', UNLOCK],
    ['on the phone', PHONE],
  ])('explains it and what to do next, with no error name (%s)', async (_where, button) => {
    refusePasskeys();
    vi.spyOn(passkeyBrowser, 'authenticate').mockResolvedValue({ id: 'cred-x', response: {} });
    renderRoute('/unlock', { studentId: null });
    await userEvent.click(await screen.findByRole('button', button));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("That passkey didn't work");
    expect(alert).toHaveTextContent('If you see more than one passkey, try again and pick yours.');
    expect(alert).toHaveTextContent('Ask a parent to link this device again');
    expect(alert).toHaveTextContent(/If you ask for help, give this code: RD-[A-Z0-9]{6}/);
    expect(alert).not.toHaveTextContent(/passkey_not_verified|Details:|No RevisionDen passkey/);
    expect(screen.getByRole('button', button)).toBeEnabled();
  });
});
