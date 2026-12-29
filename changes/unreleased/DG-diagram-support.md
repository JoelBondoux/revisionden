### What's new

- Questions can now come with a diagram, drawn to scale from the question's own numbers. Read aloud
  describes it too.

### Added

- DG: diagrams with questions (`docs/DIAGRAMS.md`). `packages/core/src/diagram.ts` reads a small,
  strict subset of SVG; content validation, the API and the app all use it. A question's
  `diagram_ref` is resolved by the content sync, sent with the question and with cards made from
  it, shown under the prompt, read aloud from its words and shown to reviewers.
- `pnpm content:diagrams` draws the sets in `scripts/content/diagrams/sets/` into
  `content/diagrams/` and points their questions at them. First diagram: GCSE Maths Higher G20 0101.
- Content validation refuses a diagram that breaks the drawing rules, gives the answer away, or is
  less checked than its question.
