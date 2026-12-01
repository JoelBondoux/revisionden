### What's new

- Typed maths working: if we can't read a line (say a symbol slipped in), we now ask you to fix that line instead of marking it wrong, and nothing counts against you. You can also type √ and ± from your phone keyboard.

### Fixed

- F27 (lead, owner ruling 2026-12-01): a line of typed working the maths engine cannot read was an error for the student; now the engine names it (`UnreadableLine`, 400 with `unreadable_line`) and the API returns `{ unreadable: true, itemId, line }` with nothing saved (no attempt, score, XP, streak, mastery, review, flashcard or helped flag). The lesson and starting test keep the working and say how to type it. The engine reads `√` (`2√2`, `√(x + 1)`) as a square root and one `±` in an equation as its two solutions.
