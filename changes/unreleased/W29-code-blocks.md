### What's new

- Computer Science questions can now show a short program to trace, laid out like real code with
  numbered lines; read aloud reads it line by line.
- The starting test now has a Read aloud button for each question.

### Added

- Optional `code` and `codeLanguage` (OCR pseudocode or Little Man Computer) on items and on
  cards made from them (`packages/core/src/program.ts`: at most 30 lines of 60 characters,
  spaces for indentation), passed through the content sync, the lesson
  and the cards API, and shown by `ProgramBlock`: a numbered monospace block under the prompt that
  scrolls inside itself, so the page never scrolls sideways and the answer stays on one screen.
- Read aloud for programs (`programToSpeech`), and two contrast-sweep states: a program in a
  question and on a card.
