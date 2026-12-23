# Bar model: solid share colours (owner feedback, 23 Dec)

The owner found the stripe and dot fills on "Group the bars" hard to read. Every bar-model view now
uses solid colours from the look: a strong and a light tint of the look's primary, or in dark looks
a deeper shade of its surface for the second share, so the two shares differ in lightness.
Left-over blocks are empty with a dashed outline. Labels, separate rows, group outlines and the
dashed left-overs keep meaning off colour alone.

`e2e/tests/bar-model-fills.spec.ts` checks all ten looks in light and dark: no patterned fill, text
on a fill at least 4.5:1, edges, unit lines and group outlines at least 3:1, and the two shares at
least 1.4:1 apart.

Captured from the built app in headless Chromium against a stubbed lesson response, 1× at 390 ×
844, reduced motion, indexed to 128 colours.

| View                              | Before                                                                                    | After                                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Group the bars, Doodle Diary      | [Light](before-group-doodle-diary-light.png) · [Dark](before-group-doodle-diary-dark.png) | [Light](after-group-doodle-diary-light.png) · [Dark](after-group-doodle-diary-dark.png) |
| Group the bars, Garden Grow light | [Before](before-group-garden-grow-light.png)                                              | [After](after-group-garden-grow-light.png)                                              |
| Group the bars, Pop Burst dark    | [Before](before-group-pop-burst-dark.png)                                                 | [After](after-group-pop-burst-dark.png)                                                 |
| Share bar (R5, pick the share)    | [Before](before-share-doodle-diary-light.png)                                             | [After](after-share-doodle-diary-light.png)                                             |
| Parts in all (R4 0110, solved)    | [Before](before-parts-doodle-diary-light.png)                                             | [After](after-parts-doodle-diary-light.png)                                             |

Not changed, for the owner to decide: the faint ruled lines behind the number line
(`number-line.css`, `.line-track`): [light](number-line-track-light.png),
[dark](number-line-track-dark.png).
