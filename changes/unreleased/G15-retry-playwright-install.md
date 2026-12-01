### Fixed

- G15: CI retries `playwright install --with-deps chromium` up to three times (20 s, then 40 s apart) in the end-to-end and painted contrast workflows, through a new `scripts/retry.sh`, after pointing apt at the runner's Azure mirror (azure.archive.ubuntu.com) instead of security.ubuntu.com and setting `Acquire::Retries "5"`, so an apt mirror dropping the connection ("Could not wait for server fd", exit 100) no longer fails a whole run. Tests in `scripts/e2e-workflow.test.mjs`; `docs/TESTING.md` updated.
