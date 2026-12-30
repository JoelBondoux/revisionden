import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startAuthentication } from '@simplewebauthn/browser';
import { Button } from '../../components';
import { ErrorRef, refOf, type ErrorDetails } from '../../api/ErrorRef';
import { safeReturnTo } from '../../api/unlock';
import { useStudent } from '../../session/StudentContext';
import { readDeviceMarker, saveDeviceMarker } from '../../session/deviceMarker';
import { rememberLastProblem } from '../feedback/details';
import type { DeviceType } from '@revisionden/core';
import { OnboardingApiError } from './api';
import { detectDeviceType } from './LinkPage';
import { useOnboardingApi } from './OnboardingApiContext';
import { describePhoneError, passkeyErrorName } from './passkeyErrors';
import './unlock.css';

/** The browser's passkey prompt. An object so tests can stub it. */
export const passkeyBrowser = {
  authenticate: (options: Record<string, unknown>): Promise<unknown> =>
    startAuthentication({ optionsJSON: options as never }),
};

/** What kind of device this is; an object so tests can stub it. */
export const unlockEnv = {
  deviceType: (): DeviceType => detectDeviceType(),
};

type Failure =
  | { kind: 'no-passkey' }
  /** E11: a passkey was given, but the server refused it (unlinked, or not one it knows). */
  | { kind: 'not-accepted'; ref: string | undefined }
  | { kind: 'other'; ref: ErrorDetails | undefined }
  /** E10: signing in with the phone failed; `ref` is the code to give when asking for help. */
  | { kind: 'phone'; message: string; ref: string };

/** E11: the sign-in under way: with which passkey, and whether the browser has handed it over. */
interface Attempt {
  usePhone: boolean;
  step: 'prompt' | 'verify';
}

/** None on this device, or the student cancelled (browsers report both the same, on purpose). */
function isNoPasskey(err: unknown): boolean {
  const name = (err as { name?: unknown } | null)?.name;
  return name === 'NotAllowedError' || name === 'InvalidStateError' || name === 'SecurityError';
}

const isNotAccepted = (err: unknown) =>
  err instanceof OnboardingApiError && err.code === 'passkey_not_verified';

/** The short code to quote; the error's name goes in the report, never on the screen. */
function HelpCode({ code }: { code: string }) {
  return (
    <p className="secondary-text">
      If you ask for help, give this code: <code className="unlock-code">{code}</code>
    </p>
  );
}

/**
 * "Unlock with my passkey" for a student device (I5): asks the API for a challenge with no
 * credential ids (so any RevisionDen passkey on this device can answer), lets the browser prompt
 * for face, fingerprint or screen lock, then starts a new 12-hour student session. On a computer
 * or tablet, or once no passkey was found, "Use my phone instead" (E10) does the same with the
 * passkey on the student's phone: the browser shows a QR code to scan (WebAuthn hybrid).
 *
 * E11: while it works, the pressed button says what it is waiting for and nothing greys out. The
 * other button stays usable during the browser's prompt: pressing it drops that prompt (the
 * browser library cancels the earlier one) and starts the other way in.
 */
export function StudentUnlock({ label, returnTo }: { label: string; returnTo?: string | null }) {
  const api = useOnboardingApi();
  const navigate = useNavigate();
  const { chooseStudent } = useStudent();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  // The newest attempt; an older one that ends later is ignored.
  const latest = useRef(0);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [onPhone] = useState(() => unlockEnv.deviceType() === 'phone');
  const [hasFailed, setHasFailed] = useState(false);
  // E10: offered on computers and tablets, and anywhere once no passkey was found.
  const offerPhone = !onPhone || hasFailed;

  const phoneFailure = (err: unknown): Failure => {
    const name = passkeyErrorName(err);
    const { kind, message } = describePhoneError(name);
    const ref = api.reportPasskeyError(name, '/unlock');
    rememberLastProblem(`phone:${name}:${ref}`);
    return kind === 'notLinked' ? { kind: 'not-accepted', ref } : { kind: 'phone', message, ref };
  };

  const unlockFailure = (err: unknown): Failure => {
    if (isNoPasskey(err)) return { kind: 'no-passkey' };
    const details = refOf(err);
    if (!isNotAccepted(err)) return { kind: 'other', ref: details };
    if (details) rememberLastProblem(details.ref);
    return { kind: 'not-accepted', ref: details?.ref };
  };

  const unlock = async (usePhone: boolean) => {
    if (attempt && (attempt.step === 'verify' || attempt.usePhone === usePhone)) return;
    const id = ++latest.current;
    const replaced = () => latest.current !== id;
    setAttempt({ usePhone, step: 'prompt' });
    setFailure(null);
    try {
      const start = await api.unlockOptions(usePhone ? { usePhone: true } : undefined);
      if (replaced()) return;
      const response = await passkeyBrowser.authenticate(start.options);
      if (replaced()) return;
      setAttempt({ usePhone, step: 'verify' });
      const deviceMarker = readDeviceMarker();
      const done = await api.unlockVerify({
        challengeId: start.challengeId,
        response,
        ...(deviceMarker ? { deviceMarker } : {}),
      });
      saveDeviceMarker(done.deviceMarker);
      chooseStudent(done.student.id);
      navigate(safeReturnTo(returnTo), { replace: true });
    } catch (err) {
      if (replaced()) return;
      setFailure(usePhone ? phoneFailure(err) : unlockFailure(err));
      setHasFailed(true);
      setAttempt(null);
    }
  };

  const button = (usePhone: boolean, idleLabel: string) => {
    const working = attempt?.usePhone === usePhone;
    const waitingLabel = usePhone ? 'Waiting for your phone…' : 'Waiting for your passkey…';
    const workingLabel = attempt?.step === 'verify' ? 'Signing you in…' : waitingLabel;
    return (
      // aria-disabled, not disabled: it keeps its colours and the keyboard focus.
      <Button
        block
        variant="secondary"
        className={working ? 'unlock-working' : undefined}
        aria-disabled={working || attempt?.step === 'verify' ? true : undefined}
        onClick={() => void unlock(usePhone)}
      >
        {working ? workingLabel : idleLabel}
      </Button>
    );
  };

  return (
    <div className="stack">
      {failure?.kind === 'no-passkey' && (
        <div role="alert">
          <p>No RevisionDen passkey was found on this device.</p>
          <p>Ask a parent to link this device.</p>
        </div>
      )}
      {failure?.kind === 'not-accepted' && (
        <div role="alert" className="unlock-problem">
          <p>
            <strong>That passkey didn&apos;t work</strong>
          </p>
          <p>It may be an old one, or it may belong to someone else.</p>
          <ul>
            <li>If you see more than one passkey, try again and pick yours.</li>
            <li>Still stuck? Ask a parent to link this device again from their RevisionDen.</li>
          </ul>
          {failure.ref && <HelpCode code={failure.ref} />}
        </div>
      )}
      {failure?.kind === 'other' && (
        <div role="alert">
          <p>We could not unlock RevisionDen. Please try again.</p>
          <ErrorRef code={failure.ref} />
        </div>
      )}
      {failure?.kind === 'phone' && (
        <div role="alert">
          <p>{failure.message}</p>
          <HelpCode code={failure.ref} />
        </div>
      )}
      {button(false, label)}
      {offerPhone && (
        <>
          {button(true, 'Use my phone instead')}
          <p className="secondary-text">
            Your browser shows a QR code. Scan it with the phone you use for RevisionDen.
          </p>
        </>
      )}
      <p role="status" className="unlock-status">
        {attempt?.step === 'prompt' && 'Follow the steps your device shows you.'}
      </p>
    </div>
  );
}
