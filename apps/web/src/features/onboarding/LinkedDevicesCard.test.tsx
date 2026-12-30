import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { family } from '../../mocks/data';
import { fakeOnboardingApi } from '../../test/fakeOnboardingApi';
import type { OnboardingApi } from './api';
import { LinkedDevicesCard } from './LinkedDevicesCard';
import { OnboardingApiProvider } from './OnboardingApiContext';

const [nova] = family.children;

function renderCard(api: OnboardingApi) {
  return render(
    <MemoryRouter>
      <OnboardingApiProvider api={api}>
        <LinkedDevicesCard studentId={nova!.student.id} nickname={nova!.student.nickname} />
      </OnboardingApiProvider>
    </MemoryRouter>,
  );
}

const open = async (user = userEvent.setup()) =>
  user.click(await screen.findByRole('button', { name: /^Linked devices/ }));

describe('LinkedDevicesCard (parent area)', () => {
  it("folds one child's devices behind their number, with type and date linked", async () => {
    const api = fakeOnboardingApi({
      listDevices: vi.fn(async () => [
        {
          id: 'd1',
          deviceType: 'phone' as const,
          linkedAt: '2026-11-24T10:00:00.000Z',
          lastUsedAt: null,
        },
      ]),
    });
    renderCard(api);
    const fold = await screen.findByRole('button', { name: 'Linked devices 1' });
    expect(screen.queryByText('Phone')).not.toBeInTheDocument();
    await userEvent.click(fold);
    expect(screen.getByText('Phone')).toBeInTheDocument();
    expect(screen.getByText('Linked 24 November 2026')).toBeInTheDocument();
    expect(api.listDevices).toHaveBeenCalledWith(nova!.student.id);
    expect(screen.getByRole('link', { name: 'Link a device' })).toHaveAttribute(
      'href',
      `/onboarding?link=${nova!.student.id}`,
    );
  });

  it('starts open when no device is linked yet, with the way to link one', async () => {
    renderCard(fakeOnboardingApi({ listDevices: vi.fn(async () => []) }));
    expect(await screen.findByText('No devices linked yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Link a device' })).toBeInTheDocument();
  });

  it('says so when the devices cannot be loaded, rather than that there are none', async () => {
    renderCard(
      fakeOnboardingApi({
        listDevices: vi.fn(async () => {
          throw new Error('Could not reach RevisionDen.');
        }),
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach RevisionDen.');
    expect(screen.queryByText('No devices linked yet.')).not.toBeInTheDocument();
  });

  it('removes a device after asking, which signs it out', async () => {
    let devices = [
      { id: 'd1', deviceType: null, linkedAt: '2026-11-24T10:00:00.000Z', lastUsedAt: null },
    ];
    const api = fakeOnboardingApi({
      listDevices: vi.fn(async () => devices),
      removeDevice: vi.fn(async () => {
        devices = [];
      }),
    });
    const user = userEvent.setup();
    renderCard(api);
    await open(user);
    expect(await screen.findByText('Device')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByText(/This signs the device out/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yes, remove it' }));
    expect(api.removeDevice).toHaveBeenCalledWith(nova!.student.id, 'd1');
    expect(await screen.findByText('No devices linked yet.')).toBeInTheDocument();
  });

  it('can back out of removing', async () => {
    const api = fakeOnboardingApi({
      listDevices: vi.fn(async () => [
        {
          id: 'd1',
          deviceType: 'tablet' as const,
          linkedAt: '2026-11-24T10:00:00.000Z',
          lastUsedAt: null,
        },
      ]),
    });
    const user = userEvent.setup();
    renderCard(api);
    await open(user);
    await user.click(await screen.findByRole('button', { name: 'Remove' }));
    await user.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(api.removeDevice).not.toHaveBeenCalled();
    expect(screen.getByText('Tablet')).toBeInTheDocument();
  });

  it('shows a remove error', async () => {
    const api = fakeOnboardingApi({
      listDevices: vi.fn(async () => [
        {
          id: 'd1',
          deviceType: 'computer' as const,
          linkedAt: '2026-11-24T10:00:00.000Z',
          lastUsedAt: null,
        },
      ]),
      removeDevice: vi.fn(async () => {
        throw new Error('Could not reach RevisionDen.');
      }),
    });
    const user = userEvent.setup();
    renderCard(api);
    await open(user);
    await user.click(await screen.findByRole('button', { name: 'Remove' }));
    await user.click(screen.getByRole('button', { name: 'Yes, remove it' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach RevisionDen.');
  });
});
