### Fixed

- Security updates: the maths engine moves to FastAPI 0.170.6 and Starlette 1.11.2, and the API to hono 4.13.28. Two packages the build tools bring in, esbuild and minimatch, are held at fixed versions. The one alert left is zod 3, whose flaw the request size limit already keeps out of reach.
