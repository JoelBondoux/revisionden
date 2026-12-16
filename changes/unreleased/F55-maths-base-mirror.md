### Fixed

- F55: the "Maths engine container smoke test" was red on every PR because Docker Hub refused anonymous pulls of `python:3.13-slim` from CI runners (401 and 429 from auth.docker.io). The maths engine Dockerfile now pulls the same official image through Google's Docker Hub mirror, `mirror.gcr.io/library/python:3.13-slim`, pinned by its multi-arch digest. The smoke test, `deploy-maths.yml` and the Cloud Run source deploy all build from this Dockerfile. Test: `scripts/maths-dockerfile.test.mjs` (the base must name a registry host and be pinned).
