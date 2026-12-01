### What's new

- In lessons, your XP count now sits on its own little panel, so it is always easy to read, whatever the background behind it.

### Fixed

- J19 (found by W's sweep on #517; lead priority): the lesson header's XP count was look-coloured words on bare page art. Garden Grow dark's page glow stays put while the lesson scrolls, so on a page taller than the screen, scrolled 33px, "0 XP" read 3.52:1 ("0" 4.06). The header is not sticky; nothing scrolls under it. The count now sits on a solid `--color-surface` chip (`features/learn/learn.css`). Its `--color-primary-edge` words are tested at 4.5:1 or better on the surface in every look, light and dark, colour-blind included (`design/controlContrast.test.ts`). A new e2e (`e2e/tests/lesson.spec.ts`) measures the painted count in every look and both modes on pages taller than the screen, scrolled 0, 33 and 100px.
