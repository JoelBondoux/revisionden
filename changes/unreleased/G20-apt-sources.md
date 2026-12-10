### Fixed

- G20: Playwright's system install no longer fails on a runner with no Ubuntu apt source. On trains #769 and #772 a runner's `apt-get update` fetched nothing at all, so every font package was "Unable to locate" in all three attempts. A new `scripts/apt-sources.sh` runs before the install and before each retry: it drops the unsigned Microsoft source (G12) but never a file that also lists Ubuntu, prints the sources apt will use, and adds the runner's Azure mirror for the release when no active Ubuntu source is left.
