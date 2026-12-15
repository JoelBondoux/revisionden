### Fixed

- End-to-end shards no longer hang until the 15-minute job limit when an apt download stalls during "Install Chromium for Playwright". `scripts/retry.sh` takes a new `--timeout <seconds>` option that stops an attempt still running past the limit and retries it. The Playwright install uses `--timeout 240`, and apt now gives up on a stalled connection after 30 s (`Acquire::http::Timeout "30"`), so a stall becomes a retried failure; `DPkg::Lock::Timeout "120"` lets a retry wait for a stopped attempt's apt to release the lock (G17).
