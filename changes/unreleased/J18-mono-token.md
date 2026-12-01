### What's new

- Program code in questions and cards now shows in a fixed-width font, so its lines and indents stay lined up, even with the dyslexia-friendly font switched on.

### Added

- J18 (for W29, A-Level Computer Science program tracing): a `--font-mono` design token (`ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace`) in `design/tokens.ts` and `tokens.css`. `pre`, `code`, `kbd` and `samp` use it everywhere, and keep it under the dyslexia-friendly font (`design/base.css`), because indentation and columns carry meaning when tracing a program. Tests: `design/tokens.test.ts`, and `e2e/tests/looks.spec.ts` (code stays monospace with the dyslexia-friendly font on, and every character has the same width). OpenDyslexicMono is not bundled yet: the `@fontsource/opendyslexic` package has no Mono variant, and its licence could not be checked at the official source, so the system monospace stays for now.
