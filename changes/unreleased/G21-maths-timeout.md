### Changed

- G21: a request to the maths engine on Cloud Run that runs past 30 seconds now gets HTTP 504 (`--timeout 30s` in `deploy-maths.yml`) instead of waiting up to the platform default of 300. The check itself may keep running until the instance is recycled; a deadline inside the service is a follow-up. uvicorn has no request limit of its own. The heaviest working check measured locally (50 lines) took under a second, and content checks run the engine locally, not through the service, so nothing normal comes near the limit.
