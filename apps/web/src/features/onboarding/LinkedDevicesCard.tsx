import { useCallback, useEffect, useState } from 'react';
import type { DeviceType, LinkedDevice } from '@revisionden/core';
import { Button, FoldCard, LinkButton } from '../../components';
import { useOnboardingApi } from './OnboardingApiContext';

const TYPE_LABELS: Record<DeviceType, string> = {
  phone: 'Phone',
  tablet: 'Tablet',
  computer: 'Computer',
};

const linkedOn = (iso: string) =>
  `Linked ${new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/London',
  })}`;

/**
 * Parent home: the chosen child's linked devices (type, date linked), with Remove and a way to
 * link another. Folded behind their number; open when none is linked yet, as that comes first.
 */
export function LinkedDevicesCard({
  studentId,
  nickname,
}: {
  studentId: string;
  nickname: string;
}) {
  const api = useOnboardingApi();
  const [devices, setDevices] = useState<LinkedDevice[]>();
  const [confirming, setConfirming] = useState<string>();
  const [error, setError] = useState<string>();

  const load = useCallback(
    () =>
      api.listDevices(studentId).then(setDevices, (err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load the devices.');
      }),
    [api, studentId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (deviceId: string) => {
    setError(undefined);
    try {
      await api.removeDevice(studentId, deviceId);
      setConfirming(undefined);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the device.');
    }
  };

  if (!devices && !error) return null;

  return (
    <FoldCard
      title="Linked devices"
      note={devices && String(devices.length)}
      attention={devices?.length === 0 || error !== undefined}
      className="linked-devices"
    >
      <div className="stack">
        {devices?.length === 0 && <p className="secondary-text">No devices linked yet.</p>}
        {devices && devices.length > 0 && (
          <ul aria-label={`${nickname}'s devices`} className="linked-devices__list">
            {devices.map((d) => (
              <li key={d.id} className="linked-devices__item">
                <span className="profile__text">
                  <span className="profile__name">
                    {d.deviceType ? TYPE_LABELS[d.deviceType] : 'Device'}
                  </span>
                  <span className="secondary-text">{linkedOn(d.linkedAt)}</span>
                </span>
                {confirming === d.id ? (
                  <span className="stack">
                    <span>This signs the device out. Link it again to use it.</span>
                    <Button variant="danger" onClick={() => remove(d.id)}>
                      Yes, remove it
                    </Button>
                    <Button variant="secondary" onClick={() => setConfirming(undefined)}>
                      Keep it
                    </Button>
                  </span>
                ) : (
                  <Button variant="secondary" onClick={() => setConfirming(d.id)}>
                    Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="field__error">
            {error}
          </p>
        )}
        <LinkButton to={`/onboarding?link=${encodeURIComponent(studentId)}`} variant="secondary">
          Link a device
        </LinkButton>
      </div>
    </FoldCard>
  );
}
