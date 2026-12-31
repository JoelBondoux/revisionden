### What's new

- Signing in with a passkey is clearer: the button tells you what it is waiting for instead of greying out, and if a passkey doesn't work, the page says why in plain words and what to do next.

### Changed

- Student unlock (E11): the pressed button shows its progress and keeps its colours and focus; the
  other button stays usable during the browser's prompt and switches to the other way in.

### Fixed

- A refused passkey (`passkey_not_verified`) no longer shows its error name on the sign-in screens,
  or reads as "No RevisionDen passkey was found". The RD-… code is still shown, and the error name
  is still reported.
