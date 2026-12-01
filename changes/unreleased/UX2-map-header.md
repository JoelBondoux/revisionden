### What's new

- The topic map's top is slimmer: your subject and level now sit on one small button (tap it to change subject, the same button as on Home and Cards), and your streak moves up beside Pip, so more of your path shows straight away.

### Changed

- UX-2 (owner-approved UX report): the map's title row, big subject box and qualification line (about 40% of a 412 x 915 phone before the path) are one compact line: the subject and level on UX-1's subject chip (`.subject-switcher`, name "Maths · Higher, change subject", `levelOf` in `pages/MapPage.tsx`) opening the shared Your subjects sheet. On `/map` the top bar leaves out its own switcher (one subject control, lead ruling) and shows the streak in a new `top-bar-slot` (AppLayout); the "Topic map" heading is visually hidden; the unit dots sit under the unit heading. The path now starts at 205px (was 342). Petal Glow dark's road is a lighter lavender (0.42, was 0.55) so the current flower's edge keeps 3:1 where the road crosses the pink glow. New e2e: the path starts in the top third at 412 x 915, and the map has exactly one subject control.
