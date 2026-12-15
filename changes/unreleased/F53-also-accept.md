### What's new

- Some braking questions now accept a minus sign on the deceleration: the answer counts as right, with a short note explaining why a deceleration is usually given as a positive size.

### Added

- F53 (owner ruling 2026-12-15): numeric items may set `answer.also_accept`, up to three entries of `{ value, note }`. Core `markNumeric` checks the stored value first, then each entry with the same unit, rounding and form rules; a match scores as right and carries the note. The API adds `feedback.note` in Learn mode only (Test mode still scores it as right and shows no feedback). The lesson player shows the note under the feedback and reads it aloud. The schema adds the field and the validator allows only the exact negative of the stored value (not 0). This amends the F52 signed-answers rule for items that opt in. Tests: core `learning.test.ts`, API `also-accept.test.ts`, web `LessonPlayer.note.test.tsx`, scripts `also-accept.test.mjs`.
