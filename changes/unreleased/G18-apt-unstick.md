### Fixed

- A stalled Playwright install no longer fails the shard after it is stopped. A stopped attempt left root's `apt-get` running and holding the dpkg lock, so both retries failed on the lock (merge batch #690). `scripts/retry.sh` gains `--before-retry <cmd>`, and the install now runs `scripts/apt-unstick.sh` before each retry: it kills the leftover apt, repairs dpkg and switches apt to another Ubuntu mirror. The mirror step also swaps the slow regional EC2 mirror on AWS-hosted runners for the Azure mirror (G18).
