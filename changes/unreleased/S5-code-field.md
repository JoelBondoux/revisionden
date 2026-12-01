### Added

- Content (S5, lead ruling 2026-12-01): an item may show a program in a new `code` field under its prompt, with `code_language` (`pseudocode` or `lmc`). The validator keeps it to template items, at most 30 lines of at most 60 characters, spaces not tabs and no trailing newline, and keeps line breaks out of the prompt. Template items copy it from their writer, and the adversarial review sees it. The app's code block display comes separately (W29).
