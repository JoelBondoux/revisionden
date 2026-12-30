### Added

- Nine new verified GCSE Biology fact rows, in wording approved by the owner and passed by both model
  checks. Ten questions in sets 4 to 7 now rest on them or on the two reworded rows.
- `pnpm content:fact-rows --provider openai|gemini` runs one of the two model checks, for when the
  other provider is unavailable. A row still needs both before it can be verified.

### Changed

- The fact rows on starch and fat molecules carry the owner's tighter wording. The earlier versions are
  kept on each row.
