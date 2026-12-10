### Changed

- G21: the maths engine on Cloud Run now stops any one request after 30 seconds (`--timeout 30s` in `deploy-maths.yml`) instead of the platform default of 300, so a runaway check cannot hold an instance for five minutes. uvicorn has no request limit of its own. The heaviest working check measured locally (50 lines) took under a second, and content checks run the engine locally, not through the service, so nothing normal comes near the limit.
