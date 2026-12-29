### Changed

- `react-router-dom` 6.30.6 → 7.18.7 in the web app, which fixes a slowdown an unusual link could
  cause (GHSA-x8j4-g9rr-8j87) and three moderate advisories. No screen or address changed.

### Fixed

- The API refuses a request body over 32 KB (128 KB for `POST /v1/review/batches`) with 413
  `body_too_large`, before reading it as JSON. One huge list could otherwise use up the server's
  memory, without signing in (zod 3, GHSA-mrhx-c7xc-m3w5).
