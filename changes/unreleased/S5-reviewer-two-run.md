### Changed

- S5: the adversarial review runs twice and passes only if both separate runs pass; runs that disagree fail as "reviewer unstable — individual review", and both runs' notes and the providers' response ids are kept (lead ruling 2026-12-01, after a variance study where one run flipped 10 of 40 verdicts). `--single-run` explores with one run and never records it. Providers now return their response id and never pin temperature or seed.
