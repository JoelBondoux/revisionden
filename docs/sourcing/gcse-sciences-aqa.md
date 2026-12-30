# Sourcing record: GCSE Biology, Chemistry, Physics and Combined Science (AQA)

> Live record (workstream S8, started 2026-12-08). What was read, what each source may back and
> what is still open.

## Board and course

- Target board: **AQA** for GCSE Biology, Chemistry, Physics and Combined Science
  (`project_memory/domain/product-facts.md`). All four are tiered (Foundation and Higher).
- **Combined and separate (owner, 2026-12-08, recorded by the lead):** "Offer combined and
  separate." RevisionDen offers GCSE Combined Science and the three separate sciences. Proposal
  for how: `docs/design/combined-science.md` (not built). The build serves both: the separate-science
  trees are the full set, and each learning point is flagged as in Combined, separate-only, and
  Higher-only where that applies.

## Sources read (2026-12-08)

| Document                                                                   | Version                                       | URL                                                                                                                | SHA-256 (as fetched 2026-12-08)                                    |
| -------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| DfE, "Biology, Chemistry and Physics: GCSE subject content" (52 PDF pages) | © Crown copyright 2015; file updated May 2019 | https://assets.publishing.service.gov.uk/media/5cd2b951ed915d50c208b4d5/GCSE_single_science_updated_May_2019.pdf   | `511abad44dc6752a4d92bd8176e6a56e5eae3bd2f3159f10e18638c65039ad62` |
| DfE, "Combined science: GCSE subject content" (43 PDF pages)               | © Crown copyright 2015; file updated May 2019 | https://assets.publishing.service.gov.uk/media/5cd2b8b4ed915d50b6c44ffa/Combined_science_GCSE_updated_May_2019.pdf | `3449916da7a1be1d512521613422d773cd2a672d7b46bde7a74306ed39dd6c2c` |

Landing pages: https://www.gov.uk/government/publications/gcse-single-science and
https://www.gov.uk/government/publications/gcse-combined-science. The files are not committed
(public repository); the quote checker caches them outside the repo.

Both documents state on their last page that they may be reused "under the terms of the Open
Government Licence v3.0", and both landing pages carry the same licence. They are the **only
quoted sources** for S8.

What the DfE documents give us:

- Subject content for each science, with Higher-only content shown **only by underlining**. Text
  extraction loses underlining, so Higher-only flags must be read from the page image and
  checked by a person before they are trusted.
- **Appendix 1, the physics equations** (single sciences: contents page 46; combined: page 37).
  It is headed "Equations required for higher tier only are underlined". The body text
  separates equations students must recall from those they select from a list.
- Appendix 2 (units) and the "use of mathematics" and "working scientifically" sections.
- Comparing the two documents line by line gives the Combined versus separate-only split
  without opening a board document.

## AQA documents: none read

- AQA's terms were checked first (`docs/research/aqa-terms-2026-12.md`). AQA has an explicit AI
  clause, permits no reproduction without written permission, and its website terms limit
  downloading to personal non-commercial or school use.
- So far S8 has **not** downloaded, read, quoted or stored any AQA specification, paper or mark
  scheme.
- Rule for S8 (decision 0014): no AQA document is read, quoted, stored or machine-processed, and
  no AQA section number is recorded until a person supplies it.

## Ruling (lead, 2026-12-08; decision 0014)

DfE-first. No session reads any AQA document. Trees are built from the DfE documents, AQA
section numbers stay empty (`board_spec_ref: []`) until a person supplies them, and Higher-only
flags are provisional until a person has checked `docs/SCIENCE_TIER_SIGNOFF.md`.

## Topic trees

How each tree is made (the same for all three sciences):

- One leaf per bullet under "GCSE <subject> specifications should require students to" in the
  DfE single-science document, in document order: topic heading > bold sub-heading > bullet. The
  six "key ideas" bullets in each subject's introduction are not learning points and are left
  out. "Uses of mathematics" bullets are kept as leaves.
- `spec_ref` is our own numbering of that order (`DfE-P3.2.2` = Physics, topic 3, group 2,
  bullet 2). It is not a board number.
- Titles are our own wording. The citation quotes the DfE bullet (a bullet over 50 words or 400
  characters, or one that runs over a page, is quoted from its start up to a clause break).
- **Combined or separate:** each bullet is compared with the DfE combined-science document after
  stripping punctuation and case. A bullet with no match (below 95% similar) is `separate_only`.
- **Higher only:** the DfE underlines Higher-only content with thin drawn lines. A script reads
  those lines from the PDF page and marks a wholly underlined bullet `higher_only`; a partly
  underlined bullet gets two learning points, one for both tiers and one with `tier: "higher"`.
  The two DfE documents agree on every Higher flag for the bullets they share.

### Physics (`content/topic-trees/gcse-physics-aqa.json`, 2026-12-08)

- 10 topics, 43 groups, 123 leaves (DfE pages 34 to 45).
- 23 leaves are Higher only; 2 are part Higher (DfE-P1.2.4 and DfE-P3.3.3). DfE-P6.4.3 has a
  Higher learning point too, by the owner's ruling of 2026-12-23, not by underlining.
- 36 leaves are separate-only. All 87 physics bullets of the combined document are matched: 83
  word for word, 3 with small differences (a maths reference, and two typing slips in the single
  document, "expain" and "and and", which our quotes keep as printed), and 1 that is the first
  half of DfE-P3.3.3 (so that leaf is in Combined, and only its Higher learning point is
  separate-only).
- Quote check (`pnpm content:quote-check --only gcse-physics-aqa`), 2026-12-08: pass; all 123
  quotes exact on their stated page.
- Draft. Tier flags provisional.

### Chemistry (`content/topic-trees/gcse-chemistry-aqa.json`, 2026-12-08)

- 9 topics, 45 groups, 161 leaves (DfE pages 21 to 32).
- 23 leaves are Higher only. 19 are wholly underlined; 4 are underlined except for a superscript
  or the maths reference in brackets and are treated as wholly Higher (DfE-C7.4.1, C7.5.1,
  C7.7.2, C7.7.5). 3 are part Higher (DfE-C3.1.3 and C3.1.4: half equations and ionic equations;
  C5.3.3: only the maths reference "4e" is underlined, read as the tangent part of the skill).
- 43 leaves are separate-only. All 118 chemistry bullets of the combined document are matched;
  one is a shorter version of DfE-C2.5.4 (Combined stops at atoms), so that leaf is in Combined
  and has a separate-only learning point for nanoparticles.
- Three quotes are a clean part of the bullet, because subscripts and superscripts do not
  survive text extraction (DfE-C7.4.1, C7.5.1, C8.2.2). DfE-C7.5.2 ends with a comma in the DfE
  document; DfE-C6.3.4 has the DfE's slip "arew".
- Quote check (`pnpm content:quote-check --only gcse-chemistry-aqa`), 2026-12-08: pass; all 161
  quotes exact on their stated page.
- Draft. Tier flags provisional.

### Biology (`content/topic-trees/gcse-biology-aqa.json`, 2026-12-08)

- 7 topics, 33 groups, 144 leaves: 143 from the single-science document (DfE pages 10 to 19) and
  one Combined-only leaf from the combined-science document (DfE-B6.6.7, percentiles under
  Ecosystems, page 15; added 2026-12-09).
- 21 leaves are Higher only; 1 is part Higher (DfE-B4.3.2: gibberellins and ethene).
- 36 leaves are separate-only. 106 of the 107 biology bullets of the combined document are
  matched word for word.
- **One Combined bullet has no twin.** Under Ecosystems, "Use of mathematics", the combined
  document says "understand and use percentiles (1c)" where the single-science document says
  "Use fractions and percentages (1c)" (DfE-B6.6.4, so marked separate-only). No leaf was added
  for it: percentiles are already covered for both courses by DfE-B2.5.5. So the single-science
  tree is a superset of Combined in content, though not bullet for bullet.
- Two quotes are a clean part of the bullet because the superscript in "πr²" does not survive
  text extraction (DfE-B1.4.5 and B3.5.5, which are the same DfE bullet printed under two
  topics).
- Quote check (`pnpm content:quote-check --only gcse-biology-aqa`), 2026-12-09: pass; all 144
  quotes exact on their stated page (143 in the single-science document, 1 in the combined one).
- Draft. Tier flags provisional.

The Combined Science subject (how it draws on the three
trees) is not built yet either; the proposal is `docs/design/combined-science.md`.

## Physics set: waves in matter

**13 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/waves/`: DfE-P4.1.1 (5),
4.1.2 (4) and 4.1.3 (4). The owner approved all 13 on 2026-12-29. They replace three drafts from pull
request 1131 (wave-properties-01, -02 and -04), which is not merged.

- **Two new definition results** (decision 0008), because the DfE names these ideas (pages 37 and 38) but
  does not define them: `gcse-physics-result-wave-quantities` (amplitude, wavelength, frequency, period)
  and `gcse-physics-result-transverse-and-longitudinal`. The owner approved the exact
  words of both on 2026-12-29; they stay drafts until the quote check has been run. The nine questions on 4.1.1 and 4.1.2 rest on them.
- For 4.1.3 the DfE line itself states that ripples and sound travel while the water and air do not.
- The distances, times and frequencies, and how rock moves in a P wave, are given in the questions.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or the two definitions: the session could not
  reach the DfE document. Run `pnpm content:quote-check` before any release.

## Physics equations (`content/standard-results/gcse-physics.json`, 2026-12-08)

- The 28 equations of DfE Appendix 1, "Equations in physics", as shared standard results on the
  quote route: list (a), which students recall (19, page 46), and list (b), which they select
  from a list (9, page 47). Each statement restates the DfE line in words and adds nothing (no
  symbols, units or names the DfE line does not give), because the "quote states the result"
  check fails a statement that says more than its quote.
- Quote check, 2026-12-08: all 28 exact. Squared terms keep the extracted spacing, "(speed) 2".
- Higher only (underlined): momentum, force on a conductor, transformer turns ratio, pressure
  due to a column of liquid. Listed in `docs/SCIENCE_TIER_SIGNOFF.md`.
- Transformer power is not underlined in either DfE appendix, but the owner classed it as Higher
  in both courses (2026-12-23). It is in the combined-science appendix (page 38), so its
  questions sit on DfE-P6.4.3, on a Higher learning point, and cite that line too.
- Checked 2026-12-23: every equation's questions sit on a topic that matches the combined
  appendix (pages 37 and 38) and the underlining, transformer power's tier aside.
- Not in the DfE combined-science appendix (so separate-only): moment of a force, pressure,
  transformer turns ratio, gases (pressure x volume), pressure due to a column of liquid.
- "Quote states the result" check (lead's go-ahead, run once, 2026-12-08): all 28 passed both
  runs (56 calls, 16,038 input and 3,467 output tokens, about $0.09 at the list prices used in
  `docs/VERIFICATION.md`). Each run is recorded on its result; none was re-run.
- Owner's wording (relayed by the lead, 2026-12-08): three statements now say "gravitational
  field strength (g)": "Weight equals mass multiplied by ..." (gravity force), "Gravitational
  potential energy equals ..." and the pressure due to a column of liquid. The DfE quotes are
  unchanged. Each was checked again against its quote and passed both runs. On the way,
  potential energy passed only one run of two while its statement still began "In a gravity
  field," (words the short quote does not contain); the lead ruled to drop them, and the
  earlier failed record is in git history at commit 5b2085f. 8 more calls in all, about $0.02.
- Signed off by the owner on 2026-12-08; the lead recorded a `human-approval` check on each
  (#671), so all 28 are verified.
- Not yet declared: symbols and SI units. These will be
  definition results or DfE quotes (Appendix 2 lists the units) when the templates need them.
- Deceleration (2026-12-15, lead ruling): `gcse-physics-result-deceleration` is a **draft
  definition** (decision 0008), needed before any braking question. The DfE document names
  decelerations (page 37; also page 45, as a rate of change of speed) but does not define the
  term, so the row rests on the page 37 bullet (quote check: exact) and needs the owner's
  individual approval, which only the lead records. The owner approved it as worded on
  2026-12-15, so it is verified. No item relies on it yet.

## Physics calculation items (`content/items/gcse-physics/templated/`, 2026-12-08)

- 529 draft template items from 113 templates (21 two-factor relations, each asked three ways). Batch 1:
  force = mass × acceleration, momentum = mass × velocity (Higher only), distance travelled =
  speed × time, wave speed = frequency × wavelength. Batch 2: work done = force × distance,
  charge flow = current × time, potential difference = current × resistance, power = potential
  difference × current, energy transferred = power × time. Batch 3 (the DfE's division forms):
  power = work done ÷ time, acceleration = change in velocity ÷ time, density = mass ÷ volume,
  pressure = force ÷ area (separate-only). Batch 4: energy transferred = charge flow ×
  potential difference. Decimals batch: force = extension × spring constant, and potential
  difference and charge flow again with a current to one decimal place. Sixth batch
  (2026-12-11): moment = force × distance (separate-only) and thermal energy for a change of
  state = mass × specific latent heat, with no material named. Seventh batch (2026-12-15):
  weight = mass × gravitational field strength, with the field strength given in the question
  and no planet named. Three-factor batch (2026-12-15): gravitational potential energy = mass ×
  height × gravitational field strength, asked four ways, whole numbers only; then change in thermal energy = mass × specific heat
  capacity × change in temperature, with no material named; then force on a conductor =
  magnetic flux density × current × length (Higher), always at right angles to the field;
  then pressure due to a column of liquid = height × density × gravitational field strength
  (Higher, separate-only), with no liquid and no planet named. Efficiency (2026-12-15):
  efficiency = output energy transfer ÷ input energy transfer, the efficiency as a decimal
  with no unit. Squared-term shape (2026-12-15): kinetic energy = 0.5 × mass × speed², asked
  three ways, the speed found by an exact square root; then energy transferred in stretching
  = 0.5 × spring constant × extension², the extension in tenths of a metre. Uniform
  acceleration (2026-12-15): final velocity² − initial velocity² = 2 × acceleration × distance,
  from rest and already moving, speeding up only. Power = current² × resistance (2026-12-15):
  the second form of the DfE electrical power line, whole amperes and ohms, the current found
  by an exact square root. Braking to rest (2026-12-15): the same uniform-acceleration
  equation for a car that comes to rest, asking for the distance, the initial velocity or
  the deceleration (a typed negative deceleration is also marked right, with a note);
  these also rely on the deceleration definition. Slowing down (2026-12-15): the same
  equation for a car that slows from one velocity to another without stopping, asking for
  the distance, the deceleration or the final velocity. Two equal products (2026-12-23):
  transformer power (Higher, separate and Combined), transformer turns (Higher, separate-only) and pressure × volume for a
  gas (separate-only), each asked four ways, two questions each; these were the last of the 28
  equations without a question. `docs/TEMPLATES.md`, preview
  `docs/TEMPLATE_PREVIEW_PHYSICS.md`.
- Each item cites its leaf's DfE bullet and the DfE Appendix 1 equation; quote check 2 of 2
  exact on all 255. Engine check, recheck and units check pass on all 255.
- Exact values in SI units (whole numbers, or one decimal place held as exact fractions). No
  AQA document, no AQA wording, no constants.
- Still to do before any can be released: the tier flags' sign-off (the
  equations' sign-off is done), the blind-answer and adversarial review model checks (paid, lead's say-so), the
  owner's template approval.

## Chemistry standard results (`content/standard-results/gcse-chemistry.json`, 2026-12-08)

The DfE document states **no chemistry formulas** (physics has Appendix 1; chemistry has
nothing like it), so each formula is a definition that rests on the DfE bullet naming it and
needs the owner's individual approval (decision 0008). 22 results, all draft:

- **Nine formula and unit definitions:** percentage yield, atom economy, concentration in
  g/dm³, gas volume from moles, 1 dm³ = 1000 cm³, relative formula mass, moles from mass,
  concentration in mol/dm³, and the Avogadro constant's value.
- **One quote:** the molar gas volume at room temperature and pressure, "assumed to be 24dm 3"
  in the DfE bullet DfE-C7.4.1 (quote check exact; the two-run "quote states the result" check
  passed both runs, 2026-12-08, under a cent).
- **Twelve "taken as" relative atomic masses** (H 1, C 12, N 14, O 16, Na 23, Mg 24, Al 27,
  S 32, Cl 35.5, K 39, Ca 40, Cu 63.5). Each cites CIAAW's "Abridged Standard Atomic Weights
  2024" by page and row only; the table is not copied and nothing fetches it automatically.
  The rounding is ours: nearest whole number, with chlorine and copper to one decimal place.
  Checked by reading the twelve rows on 2026-12-08: eleven round without doubt; **chlorine's
  CIAAW value sits exactly halfway between two one-decimal values**, so 35.5 would be rounding half
  up. At sign-off (2026-12-08) the owner replaced that result's wording with "For GCSE
  calculations, chlorine's relative atomic mass is taken as 35.5.", which makes no rounding claim
  (chlorine's standard atomic weight is an interval reflecting natural isotopic variation). The
  owner signed off all 22 chemistry results the same day. On 2026-12-11 the owner approved
  adding the symbol: "For GCSE calculations, the relative atomic mass of chlorine (Cl) is taken
  as 35.5." (value unchanged).
- **The Avogadro constant** cites BIPM's "SI defining constants" page (Creative Commons
  Attribution 4.0). It is a definition, not a quote, because the content tools only quote-check
  DfE and gov.uk documents.
- Terms of BIPM, CIAAW and IUPAC: `docs/research/chemistry-constants-terms-2026-12.md`. Nothing
  from iupac.org is used.
- Still to do: CIAAW's acknowledgement on the credits page
  (workstreams L and W); the commercial-use question before any paid tier.
- First chemistry items (2026-12-08): 15 draft percentage-yield items from 3 templates in
  `content/items/gcse-chemistry/templated/` (`docs/TEMPLATES.md`). They rely on the
  percentage-yield definition and cite only their DfE leaf (DfE-C8.7.1); engine check, recheck,
  units check and quote check pass on all 15.
- Second batch (2026-12-10): 35 more draft items from 7 templates (concentration in g/dm³,
  DfE-C7.3.5; moles from mass, DfE-C7.3.2; gas volume at room temperature and pressure,
  DfE-C7.4.1). Same checks pass on all 35. No substance is named: formulas and balanced
  equations are facts awaiting a source and the owner's approval, so relative formula mass from
  a formula and atom economy wait.
- Third batch (2026-12-10): 15 more draft items from 3 templates (concentration in mol/dm³,
  DfE-C7.5.1). Same checks pass on all 15.
- Fourth batch (2026-12-11): 15 draft items from 3 templates, relative formula mass
  (DfE-C7.2.3). Each states one owner-approved formula row word for word and uses only
  owner-approved relative atomic masses. The four rows with chlorine are included: the owner
  approved the chlorine result naming its symbol (Cl) on 2026-12-11.
- Fifth batch (2026-12-11): 12 draft items from 3 templates, atom economy (DfE-C8.7.4), from the
  8 owner-approved balanced equations and the owner-approved relative atomic masses. Three
  equations need rounding; the question says "to 1 decimal place".
  Reading of the definition (confirmed by the lead, 2026-12-11): the desired product is counted
  as many times as the balanced equation shows, like each reactant (2H2O counts for 36 in the
  methane equation). This is the standard meaning of atom economy and what the approved
  definition's wording covers; it is why a one-product equation gives 100%.
- Sixth batch (2026-12-16): concentration by mass with the volume given in cm³ (DfE-C7.3.5,
  Higher): 2 templates, 10 draft items, look-alike family `concentration-volume-in-cm3`
  (`services/maths/app/templates/gcse_chemistry_volumes.py`). Two steps: change the volume to
  dm³, then use concentration = mass of solute ÷ volume of solution; asked for the
  concentration and for the mass of solute (difficulty 3, two marks). They rely on two
  owner-approved definitions, `gcse-chemistry-result-concentration-mass` and
  `gcse-chemistry-result-dm3-cm3`, and name no substance. The concentration is a whole even
  number of g/dm³ (2 to 80) and the volume a multiple of 50 cm³ (100 to 500), so a mass ends
  within one decimal place (more than 1 g, at most 40 g); nothing is rounded. No answer is a
  number the question, the hint or the working shows; answers within a template differ;
  neither template reuses the other's numbers; a given number appears in at most two items.
  A third template (2026-12-16) asks for the volume in cm³ (5 more draft items; 15 in the
  family): the volume is worked out in dm³ and then changed to cm³.
  The same family for concentration in mol/dm³ (2026-12-16, leaf 7.5.1, Higher and
  separate-only): 3 templates, 15 draft items, relying on the verified results
  `gcse-chemistry-result-concentration-moles` and `gcse-chemistry-result-dm3-cm3`.

## Physics understanding questions

**Set 1a, energy stores (2026-12-23):** 9 draft items, written by hand, in
`content/items/gcse-physics/energy/`: three each for DfE-P1.1.2, 1.1.4 and 1.1.5. Most rest on the
DfE GCSE text itself. The lead cleared one more source the same day, on gov.uk under the Open
Government Licence v3.0: the **DfE key stage 3 science programme of study** (September 2013, page 10,
"Changes in systems"), for which energy store goes up or down. Condition: the question states every
visible change the answer relies on (speed, height, temperature, stretch).

**Not allowed: the MOD flying manual AP3456**, including its Volume 13, "Maths and Physics". It is on
an allowed host, and its gov.uk release page has the usual Open Government Licence footer, but the
manual's own introduction says it may not be copied or shared with unauthorised people and allows
downloads for personal use only. Do not clear it on the strength of the footer.

## Physics set: forces and graphs

**10 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/forces-and-graphs/`:
DfE-P2.1.3 (5, Higher only), 3.4.3 (5, Higher only). They replace two drafts (forces-interactions-03 and
motion-graphs-03) from pull request 1131, which is not merged.

- **Two new definition results** (decision 0008), because the DfE names these ideas (pages 35 and 37) but
  does not state them: `gcse-physics-result-free-body-diagrams`,
  `gcse-physics-result-area-under-a-velocity-time-graph`. The
  owner approved all 10 questions and the exact words of both definitions on 2026-12-29; the definitions
  stay drafts until the quote check has been run. All 10 questions rest on them. No question needs a drawing: each diagram or graph is described in
  words.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: static electricity and the grid

**15 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/static-and-the-grid/`:
DfE-P6.4.2 (3), 6.4.3 (4), 6.5.1 (4, separate Physics only), 6.5.2 (4, separate Physics only). They cover topics that had no understanding questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (pages 40 and 41) but
  does not state them: `gcse-physics-result-domestic-devices`, `gcse-physics-result-efficient-transmission`,
  `gcse-physics-result-static-electricity`, `gcse-physics-result-electric-fields`. The owner approved all 15 questions and the exact words of the four definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 15 questions rest on them.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: magnetic fields and motors

**15 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/magnetic-fields-and-motors/`: DfE-P7.1.2 (3), 7.1.3 (3), 7.2.1 (3), 7.2.2 (3),
7.2.5 (3, Higher only). They cover topics that had no understanding questions.

- **Five new definition results** (decision 0008), because the DfE names these ideas (page 41) but does not
  state them: `gcse-physics-result-magnetic-fields`, `gcse-physics-result-compasses-and-the-earth`,
  `gcse-physics-result-field-around-a-wire`, `gcse-physics-result-solenoids`,
  `gcse-physics-result-electric-motors`. The owner approved all 15 questions and the exact words of the five definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 15
  questions rest on them. No question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: induction and sound devices

**11 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/induction-and-sound-devices/`: DfE-P7.3.1 (7, Higher and separate Physics only),
7.4.1 (4, Higher and separate Physics only). They cover topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 42) but does not
  state them: `gcse-physics-result-induced-potential-difference`,
  `gcse-physics-result-alternators-and-dynamos`, `gcse-physics-result-microphones-and-loudspeakers`. The owner approved all 11 questions and the exact words of the three definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 11 questions rest on them. No question needs a
  drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: density and changes of state

**12 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/density-and-changes-of-state/`: DfE-P8.1.1 (4), 8.1.2 (4), 8.2.1 (4). They cover
topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 42) but does not
  state them: `gcse-physics-result-density-and-states-of-matter`, `gcse-physics-result-changes-of-state`,
  `gcse-physics-result-heating-a-system`. The owner approved all 12 questions and the exact words of the three definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 12
  questions rest on them. No question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: compressing gases

**9 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/compressing-gases/`:
DfE-P8.3.1 (3, separate Physics only), 8.3.2 (3, separate Physics only), 8.3.3 (3, Higher and separate
Physics only). They cover topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 43) but does not
  state them: `gcse-physics-result-compressing-gases`, `gcse-physics-result-gas-volume-and-pressure`,
  `gcse-physics-result-doing-work-on-a-gas`. The owner approved all 9 questions and the exact words of the three definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 9
  questions rest on them. No question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: models of the atom

**14 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/models-of-the-atom/`:
DfE-P9.1.1 (3), 9.1.2 (3), 9.1.3 (4), 9.1.5 (4). They cover topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 43) but does not
  state them: `gcse-physics-result-sizes-of-atoms`, `gcse-physics-result-atomic-models`,
  `gcse-physics-result-representing-isotopes`. The owner approved all 14 questions and the exact words of the three definitions on 2026-12-30; the definitions stay drafts until the quote check has been run.
  Eleven of the 14 questions rest on them. The DfE line itself states the answers on 9.1.1. No question
  needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: models of the atom

**14 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/models-of-the-atom/`:
DfE-P9.1.1 (3), 9.1.2 (3), 9.1.3 (4), 9.1.5 (4). They cover topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 43) but does not
  state them: `gcse-physics-result-sizes-of-atoms`, `gcse-physics-result-atomic-models`,
  `gcse-physics-result-representing-isotopes`. All are drafts until the owner approves the exact words.
  Eleven of the 14 questions rest on them. The DfE line itself states the answers on 9.1.1. No question
  needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: radioactive decay

**18 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/radioactive-decay/`:
DfE-P9.2.1 (3), 9.2.2 (4), 9.2.3 (3), 9.5.1 (4), 9.2.4 (4). They cover topics that had no understanding
questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (pages 43 and 44) but
  does not state them: `gcse-physics-result-electrons-and-radiation`,
  `gcse-physics-result-nuclear-emissions`, `gcse-physics-result-balancing-decay-equations`,
  `gcse-physics-result-half-life-and-randomness`. The owner approved all 18 questions and the exact words of the four definitions on 2026-12-30; the definitions stay drafts until the quote check has been run.
  All 18 questions rest on them. No question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: radioactive decay

**18 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/radioactive-decay/`:
DfE-P9.2.1 (3), 9.2.2 (4), 9.2.3 (3), 9.2.4 (4), 9.5.1 (4). They cover topics that had no understanding
questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (pages 43 and 44) but
  does not state them: `gcse-physics-result-electrons-and-radiation`,
  `gcse-physics-result-nuclear-emissions`, `gcse-physics-result-balancing-decay-equations`,
  `gcse-physics-result-half-life-and-randomness`. All are drafts until the owner approves the exact words.
  All 18 questions rest on them. No question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: uses of radiation, fission and fusion

**14 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/uses-of-radiation-fission-and-fusion/`: DfE-P9.3.1 (3), 9.3.2 (3), 9.4.1 (4),
9.4.2 (4). They cover topics that had no understanding questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (page 44) but does not
  state them: `gcse-physics-result-half-life-and-hazard`, `gcse-physics-result-radiation-in-medicine`,
  `gcse-physics-result-nuclear-fission`, `gcse-physics-result-nuclear-fusion`. The owner approved all 14 questions and the exact words of the four definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 14 questions rest on them. All of it is separate Physics only. No
  question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: uses of radiation, fission and fusion

**14 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/uses-of-radiation-fission-and-fusion/`: DfE-P9.3.1 (3), 9.3.2 (3), 9.4.1 (4),
9.4.2 (4). They cover topics that had no understanding questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (page 44) but does not
  state them: `gcse-physics-result-half-life-and-hazard`, `gcse-physics-result-radiation-in-medicine`,
  `gcse-physics-result-nuclear-fission`, `gcse-physics-result-nuclear-fusion`. All are drafts until the
  owner approves the exact words. All 14 questions rest on them. All of it is separate Physics only. No
  question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: waves at boundaries

**13 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/waves-at-boundaries/`:
DfE-P4.2.1 (3, separate Physics only), 4.2.2 (3, Higher and separate Physics only), 4.2.3 (4, Higher and
separate Physics only), 4.3.2 (3, separate Physics only). They cover topics that had no understanding
questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (page 38) but does not
  state them: `gcse-physics-result-waves-at-boundaries`, `gcse-physics-result-sound-and-hearing`,
  `gcse-physics-result-waves-for-detection`, `gcse-physics-result-sound-changing-medium`. The owner approved all 13 questions and the exact words of the four definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 13 questions rest on them. All of it is separate Physics
  only. No question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: waves at boundaries

**13 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/waves-at-boundaries/`:
DfE-P4.2.1 (3, separate Physics only), 4.2.2 (3, Higher and separate Physics only), 4.2.3 (4, Higher and
separate Physics only), 4.3.2 (3, separate Physics only). They cover topics that had no understanding
questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (page 38) but does not
  state them: `gcse-physics-result-waves-at-boundaries`, `gcse-physics-result-sound-and-hearing`,
  `gcse-physics-result-waves-for-detection`, `gcse-physics-result-sound-changing-medium`. All are drafts
  until the owner approves the exact words. All 13 questions rest on them. All of it is separate Physics
  only. No question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: light and the spectrum

**15 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/light-and-the-spectrum/`:
DfE-P5.1.1 (3), 5.2.1 (3, Higher only), 5.2.3 (3), 5.6.1 (3), 5.6.2 (3, separate Physics only). They cover
topics that had no understanding questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (pages 38 and 39) but
  does not state them: `gcse-physics-result-light-as-a-wave`,
  `gcse-physics-result-wavelength-and-materials`, `gcse-physics-result-radiation-from-atoms-and-nuclei`,
  `gcse-physics-result-drawing-ray-diagrams`. The owner approved all 15 questions and the exact words of the four definitions on 2026-12-30; the definitions stay drafts until the quote check has been run.
  Thirteen of the 15 questions rest on them. The ray diagram questions describe each drawing in words, so no
  question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: light and the spectrum

**15 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/light-and-the-spectrum/`:
DfE-P5.1.1 (3), 5.2.1 (3, Higher only), 5.2.3 (3), 5.6.1 (3), 5.6.2 (3, separate Physics only). They cover
topics that had no understanding questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (pages 38 and 39) but
  does not state them: `gcse-physics-result-light-as-a-wave`,
  `gcse-physics-result-wavelength-and-materials`, `gcse-physics-result-radiation-from-atoms-and-nuclei`,
  `gcse-physics-result-drawing-ray-diagrams`. All are drafts until the owner approves the exact words.
  Thirteen of the 15 questions rest on them. The ray diagram questions describe each drawing in words, so no
  question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: light and the spectrum

**15 draft items, written by hand (2026-12-30)**, in `content/items/gcse-physics/light-and-the-spectrum/`:
DfE-P5.1.1 (3), 5.2.1 (3, Higher only), 5.2.3 (3), 5.6.1 (3), 5.6.2 (3, separate Physics only). They cover
topics that had no understanding questions.

- **Four new definition results** (decision 0008), because the DfE names these ideas (pages 38 and 39) but
  does not state them: `gcse-physics-result-light-as-a-wave`,
  `gcse-physics-result-wavelength-and-materials`, `gcse-physics-result-radiation-from-atoms-and-nuclei`,
  `gcse-physics-result-drawing-ray-diagrams`. All are drafts until the owner approves the exact words.
  Thirteen of the 15 questions rest on them. The ray diagram questions describe each drawing in words, so no
  question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: levers, vectors and motion graphs

**13 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/levers-vectors-and-motion-graphs/`: DfE-P2.4.2 (4, separate Physics only), 2.5.1
(4, Higher only), 3.4.2 (5). They cover topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (pages 36 and 37) but
  does not state them: `gcse-physics-result-levers-and-gears`, `gcse-physics-result-vector-diagrams`,
  `gcse-physics-result-reading-motion-graphs`. The owner approved all 13 questions and the exact words of the three definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All
  13 questions rest on them. The graph and scale drawing questions describe each drawing in words, so no
  question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: levers, vectors and motion graphs

**13 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/levers-vectors-and-motion-graphs/`: DfE-P2.4.2 (4, separate Physics only), 2.5.1
(4, Higher only), 3.4.2 (5). They cover topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (pages 36 and 37) but
  does not state them: `gcse-physics-result-levers-and-gears`, `gcse-physics-result-vector-diagrams`,
  `gcse-physics-result-reading-motion-graphs`. All are drafts until the owner approves the exact words. All
  13 questions rest on them. The graph and scale drawing questions describe each drawing in words, so no
  question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: circuits and the solar system

**12 draft items, written by hand (2026-12-30)**, in
`content/items/gcse-physics/circuits-and-the-solar-system/`: DfE-P6.2.2 (4), 6.6.2 (4), 10.1.1 (4, separate
Physics only). They cover topics that had no understanding questions.

- **Three new definition results** (decision 0008), because the DfE names these ideas (pages 40, 41 and 45)
  but does not state them: `gcse-physics-result-series-circuits-and-components`,
  `gcse-physics-result-graphs-of-components`, `gcse-physics-result-the-solar-system`. The owner approved all 12 questions and the exact words of the three definitions on 2026-12-30; the definitions stay drafts until the quote check has been run. All 12 questions rest on them. The graph questions describe each graph
  in words, so no question needs a drawing.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics understanding questions: energy transfers

**Set 1b, energy transfers (2026-12-23):** 15 draft items, written by hand, in
`content/items/gcse-physics/energy/`: DfE-P1.2.1 (3), 1.2.2 (3), 1.2.3 (6, three for each of its two
learning points) and 1.2.4 (3 Higher questions; calculating efficiency itself is for both tiers). Most rest on the DfE GCSE text itself. The lead cleared one
more source the same day, on gov.uk under the Open Government Licence v3.0: **"Retrofit Internal Wall
Insulation: Guide to Best Practice"** (September 2021, glossary, page 3). It is for insulation only:
insulation that is missing, thinner or a better conductor in one place means more heat loss there.
Ask about heat loss, never the rate of cooling. Each part of the glossary entry is its own exact
quote.

**Gaps, no source yet, so no questions:**

- Bare wall thickness and the rate at which a building cools (rest of DfE-P1.2.3). The source above
  covers insulation only.
- Named ways to make a particular machine more efficient (DfE-P1.2.4).
- Why lubrication works, that is, that rubbing surfaces heat up (DfE-P1.2.3).

## Physics set: space

**13 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/space/`: DfE-P10.1.2 (4,
Higher only), 10.1.3 (4), 10.2.1 (5). They replace four drafts (space-physics-01 to -04) from pull request
1131, which is not merged.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 45) but does not
  state them: `gcse-physics-result-circular-orbits`, `gcse-physics-result-life-of-a-stable-star`,
  `gcse-physics-result-red-shift-and-the-big-bang`. The owner approved all 13 questions and the exact words
  of all three definitions on 2026-12-29; the definitions stay drafts until the quote check has been run.
  Eleven of the 13 questions rest on them. All three topics are separate-only. Two questions on 10.1.3 rest
  on the DfE line itself.

## Physics set: atoms and radioactivity

**14 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/atoms-and-radioactivity/`:
DfE-P9.1.4 (4), 9.2.5 (4), 9.2.6 (3), 9.5.2 (3, Higher only). They replace four drafts
(atomic-radioactivity-01 to -04) from pull request 1131, which is not merged.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 44) but does not
  state them: `gcse-physics-result-penetration-of-radiation`,
  `gcse-physics-result-contamination-and-irradiation`, `gcse-physics-result-half-life-and-activity`. The
  owner approved all 14 questions and the exact words of all three definitions on 2026-12-29; the
  definitions stay drafts until the quote check has been run. Ten of the 14 questions rest on them. For 9.1.4 the DfE
  line itself states the facts tested.

## Physics set: pressure and particles

**15 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/pressure-and-particles/`:
DfE-P2.3.2 (3, separate-only), 2.3.3 (5, Higher and separate-only), 8.2.2 (4), 8.2.3 (3). They replace four
drafts (work-pressure-03 and -04, particle-model-02 and -03) from pull request 1131, which is not merged.

- **Four new definition results** (decision 0008), because the DfE names these ideas (pages 35, 36, 42 and 43) but does not state them: `gcse-physics-result-atmospheric-pressure`,
  `gcse-physics-result-liquid-pressure-and-floating`, `gcse-physics-result-heat-capacity-and-latent-heat`,
  `gcse-physics-result-gas-temperature-and-pressure`. The owner approved all 15 questions and the exact words
  of all four definitions on 2026-12-29; the definitions stay drafts until the quote check has been run. All
  15 questions rest on them.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set 2: energy resources and choosing equations

**13 draft items, written by hand (2026-12-23)**, in `content/items/gcse-physics/energy-resources/`
(DfE-P1.2.5, 1.2.6, 1.3.1 and 2.5.2). The calculations rest on the DfE GCSE text. The lead cleared
these gov.uk documents the same day, all under the Open Government Licence v3.0:

- **National Planning Policy Framework** (August 2026, glossary, page 114): what renewable energy is.
  Ask which source fits the definition. Biomass is not the thing being tested.
- **National Policy Statement for Energy, EN-1** (December 2025, pages 32 and 37): wind and solar need
  other supply alongside them, and nuclear is continuous. Facts about supply only, never which source
  is best. Leave wave power out, because the next sentence ties it to the wind. The nuclear
  sentence (paragraph 3.3.51, page 37) is cited as two exact quotes, because the PDF splits the
  word "provides" between them and one longer quote only nearly matches.
- **UK Energy in Brief 2025** (page 29): generation by fuel. Every question names the UK and the year
  and gives the figures. The figures were checked by eye against the table in the PDF.
- **Digest of UK Energy Statistics 2026, chapter 6** (page 9): for 2016 only, lower wind speeds, sun
  hours and rainfall kept renewable output flat although capacity grew.

- **Electricity statistics: Technical information & methodologies** (DESNZ, January 2026, section
  1.2.1, page 5): coal, oil and gas are fossil fuels, which cannot be replenished. For nuclear it
  says "Low carbon includes all forms of renewable generation, plus nuclear generation", which counts
  nuclear separately from renewables but does not call it non-renewable. Cited for why the wrong
  options in `gcse-physics-1-2-5-0101` do not fit.

1 N m = 1 J follows from the approved work done equation (force in N × distance in m gives J).

**Gaps, no source yet, so no questions:**

- That fossil fuels or nuclear fuel will run out.
- A source that calls nuclear fuel "non-renewable" in so many words.
- What each source is used for besides electricity (transport, heating).
- That the tides are predictable. EN-1 page 38 says only "relatively predictable", so no question
  uses it.

## Physics set: magnetism

**12 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/magnetism/`: DfE-P7.1.1 (4),
7.2.3 (4, Higher only) and 7.3.2 (4, Higher only, separate-only). They replace three drafts from pull request
1131 (magnetism-motor-01, -02 and -04), which is not merged. Its fourth, magnetism-motor-03, is a force on a
conductor calculation, which the template questions on DfE-P7.2.4 already cover.

- **Three new definition results** (decision 0008), because the DfE names these ideas (pages 41 and 42) but
  does not state them: `gcse-physics-result-magnets`, `gcse-physics-result-motor-effect` and
  `gcse-physics-result-transformers`. The owner approved all 12 questions and the exact words of all three
  definitions on 2026-12-29; the definitions stay drafts until the quote check has been run. Ten of the
  questions rest on them, and the other two on the approved transformer turns equation.
- No question needs a drawing: the directions for Fleming's left-hand rule are given in words, and a test
  works out the direction of the force.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics understanding, set 3: forces and Newton's laws (2026-12-23)

15 draft questions, written by hand, in `content/items/gcse-physics/forces/`: DfE-P2.1.1 (3), P2.1.4 (3),
P3.2.1 (3), P3.2.3 (3, Higher) and P3.2.4 (3). Eight are multiple choice. No paid model check was run.

- **Newton's first and third laws.** The DfE document names both (pages 36 and 37) but states
  neither. No official source we may use states them well enough: the key stage 3 programme of
  study does not say "resultant". So each is a definition result (decision 0008),
  `gcse-physics-result-newton-first-law` and `gcse-physics-result-newton-third-law`, resting on
  the DfE bullet that names it. The owner approved both wordings on 2026-12-23; that
  approval is recorded on each, so both are verified.
- **Non-contact forces:** the key stage 3 programme of study (page 11) lists gravity, magnets and
  static electricity. The DfE bullet names friction and the normal contact force as contact forces.
- **Friction and air resistance:** the key stage 3 programme of study, page 10 (not page 11).
- **Inertial mass:** the DfE bullet runs over two pages, so it is cited as two exact quotes (pages
  36 and 37). It gives inertial mass as force over acceleration.

**Gap, no source yet, so no question:** that a force arrow shows size and direction. The DfE
bullet only says "represent such forces as vectors".

## Physics set: circuits and mains electricity

**13 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/circuits/`: DfE-P6.2.1 (5),
6.3.1 (4) and 6.3.2 (4), all in Combined Science too. They replace three drafts from pull request 1131
(circuits-iv-04, mains-grid-01 and -02), which is not merged.

- **Three new definition results** (decision 0008), because the DfE names these ideas (page 40) but does not
  state them: `gcse-physics-result-series-and-parallel`, `gcse-physics-result-direct-and-alternating` and
  `gcse-physics-result-mains-wires`. The owner approved all 13 questions and
  the exact words of all three definitions on 2026-12-29; the definitions stay drafts until the quote check
  has been run. Twelve of the questions rest on them.
- For 6.3.1 the DfE line itself states that the UK supply is a.c., at 50 Hz and about 230 V.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set 4a: scalars, vectors and circular orbits

**6 draft items, written by hand (2026-12-23)**, in `content/items/gcse-physics/motion/`: DfE-P3.1.1
(3) and 3.1.3 (3, Higher).

**Scalars and vectors** are a definition result (decision 0008),
`gcse-physics-result-scalars-and-vectors`, because the DfE names the distinction (page 36) but does not
define it. The owner settled the exact words on 2026-12-23, and that sign-off is recorded, so it is
verified. DfE-P3.1.1 rests on it, and so do the questions about changing velocity in a
circular orbit (3.1.3). The DfE states that motion in a circular orbit has "constant speed but changing
velocity (qualitative only)", so no question on it asks for a calculation (lead ruling, 2026-12-27).

## Physics set 4b: describing motion

**12 draft items, written by hand (2026-12-23)**, in `content/items/gcse-physics/motion/`: DfE-P3.1.2
(6, three for each of its two learning points), 3.1.4 (3) and 3.4.1 (3). The owner approved all 12 on
2026-12-29. The calculations rest on the
DfE GCSE text. The DfE names the values to recall in 3.1.2 but does not give them, so the lead
cleared these three documents the same day:

- **Free fall, about 9.8 m/s²: Rail Accident Investigation Branch, "Derailment of a freight train at
  Carrbridge, Badenoch and Strathspey, 4 January 2010", Report 03/2011** (footnote 17, page 24).
  © Crown copyright 2011. Its own terms, page 2: "You may re-use this document/publication (not
  including departmental or agency logos) free of charge in any format or medium. You must re-use it
  accurately and not in a misleading context. The material must be acknowledged as Crown copyright
  and you must give the title of the source publication." The footnote is the report's own text, not
  third-party material. 9.81 and 10 are also marked right, and 9.8 and 10 are never rival options.
- **Walking, about 1.3 m/s: Department for Transport, "Journey Time Statistics: Notes and
  Definitions"** (2019, page 5, 4.8 km/h). The figure is an assumption used in modelling, not a
  measurement. Open Government Licence v3.0 from the gov.uk site terms; the PDF prints no licence.
- **Cycling, about 4.5 to 6.7 m/s: Department for Transport, "Cycle Infrastructure Design", LTN 1/20**
  (paragraph 5.1.2, PDF page 39, printed page 40, 10 to 15 mph in towns). Open Government Licence
  v3.0. Cited as two exact quotes, because the sentence is split across a line.

**Not allowed: Traffic Signs Manual chapter 6** (walking at 1.2 m/s). Its own terms allow
non-commercial use only.

**Gaps, no source yet, so no questions:** the speed of sound, typical wind speeds and typical running
speeds (rest of DfE-P3.1.2).

## Physics set 5a: road safety

**12 draft items, written by hand (2026-12-23, revised after review on 2026-12-29)**, in
`content/items/gcse-physics/road/`: DfE-P3.3.1
(3), 3.3.2 (3) and 3.3.3 (6, three for each of its two learning points). The owner approved all 12 on
2026-12-29, with two changes: the wet road question now states the Highway Code rule it uses, and the
alcohol question shows "increases" as its answer. The calculations rest on
the DfE GCSE text and equations, or on an equation given in the question. Two questions in 3.3.2 rest
on facts the DfE names but does not state:

- **Wet roads: Department for Transport, "Safe Use of Automated Lane Keeping System (ALKS): Call for
  evidence"** (2020, page 45), which quotes Highway Code rule 227: "In wet weather, stopping
  distances will be at least double those required for stopping on dry roads". This is a reprint; the
  live rule 227 on gov.uk was read on 2026-12-23 and 2026-12-29 and has the same wording. © Crown
  copyright 2020, Open Government Licence v3.0 (page 2), not including logos or third-party material. The
  source is about stopping distances, so the question is not about braking distances.
- **Alcohol: Department for Transport, "Enforcement Procedures against Drink Drivers and Other
  Offenders: A Consultation Document"** (November 2012, page 18), "having slower reaction times ...
  as alcohol concentrations increase". Paragraph 5.1 is
  the Department's own statement of fact, not a respondent's view or a quotation; the North Review it
  names is the source of the chart that follows. The question claims only that alcohol slows
  reactions. © Crown copyright 2011, Open Government Licence (page 71),
  not including logos or third-party material.

Both are PDFs. The same facts are in the live Highway Code (rules 227 and 95), but the item quote
check cannot confirm a web page that has no page number or specification code.

One question in 3.3.3, a loose bag in a crash, rests on the owner-approved wording of Newton's first
law (`gcse-physics-result-newton-first-law`).

**Gaps, no usable source, so no questions:** ways of measuring reaction time (questions describe the
test in full instead), typical reaction times to recall, injuries caused by large decelerations, worn
tyres and brakes, tiredness slowing reactions, and the Highway Code's stopping distance chart. The
terms "thinking distance" and "braking distance" are not used until the owner approves a definition.

## Physics set: light, colour and radiation

**17 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/light/`: DfE-P5.3.1 (6),
5.4.1 (4), 5.5.1 (3) and 5.5.2 (4, Higher only). All four topics are separate-only. They replace the four
`lenses-radiation` drafts from pull request 1131, which is not merged.

- **Four new definition results** (decision 0008), because the DfE names these ideas (page 39) but does not
  state them: `gcse-physics-result-reflection-and-refraction`,
  `gcse-physics-result-convex-and-concave-lenses`, `gcse-physics-result-colour-of-objects` and
  `gcse-physics-result-radiation-and-temperature`. The owner approved all 17
  questions and the exact words of all four definitions on 2026-12-29; the definitions stay drafts until the
  quote check has been run. Sixteen of the questions rest on them.
- For 5.5.1 the DfE line itself states that all bodies emit radiation, which answers one question.
- No question needs a ray diagram: each works from its words alone.
- Each quote is word for word a quote already checked in the DfE document, and a test holds it to that. The
  quote checker itself has **not** been run on these items or definitions: the session could not reach the
  DfE document. Run `pnpm content:quote-check` before any release.

## Physics set: electromagnetic waves

**14 draft items, written by hand (2026-12-29)**, in `content/items/gcse-physics/em-waves/`:
DfE-P5.1.2 (4), 5.1.3 (4), 5.2.2 (3, Higher) and 5.2.4 (3). The owner approved all 14 on 2026-12-29. They replace four drafts from pull request
1131 (em-spectrum-01 to -04), which is not merged. The DfE lines state the facts tested: the waves are
transverse, share one velocity in space and carry energy from source to absorber; the groups in order;
radio waves and oscillations in circuits; the three groups with hazards. No new definition is needed.

- Each quote is word for word a quote already checked in the DfE document (the topic tree and the
  equation results), and a test holds it to that. The quote checker itself has **not** been run on these
  items: the session that wrote them could not reach the DfE document. Run `pnpm content:quote-check`
  before any release.
- The pulse times and distances, the three frequencies in 5-1-3-0104 and the transmitter's frequency
  are given in the questions.
- Too much of any group can heat the body, so each hazard question also points to its answer by
  wavelength or frequency.

**Gap, no source yet, so no question:** the practical uses of each group (first half of DfE-P5.2.4). The
DfE line asks for examples but gives none.

## Biology set 1: cells and cell division

**12 draft items, written by hand (2026-12-27)**, in `content/items/gcse-biology/cells/`: DfE-B1.1.1,
1.1.2, 1.2.1 and 1.2.4, three each. Some started as drafts made with another AI tool (pull request 1131) and were reworked. The owner approved all 12 on 2026-12-27.

Each cites its DfE line for the question only, because the line names the topic without stating the
facts. The facts come from verified rows of `content/fact-tables/gcse-biology.json`, named and pinned
on each item. Figures the rows do not state are given in the question (46 chromosomes in a human skin
cell, the sizes and magnifications of the images, 1 mm = 1000 µm).

## Biology set 2: cancer, meiosis, enzymes and respiration

**12 draft items, written by hand (2026-12-27)**, in `content/items/gcse-biology/enzymes/`:
DfE-B1.2.3, 1.2.6, 1.3.1 and 1.3.3, three each. The owner approved all 12
on 2026-12-27, with wording changes. Sourced as set 1: the DfE line is cited for the
question only, and the facts come from verified rows of the biology fact table. Figures the rows do
not state are given in the question (38 chromosomes in the nucleus of a cat's body cell, 4 in a fruit fly's gamete,
and a student's enzyme timings, which are made up for the question).

## Biology set 3: transport, exchange surfaces, the heart and blood

**12 draft items, written by hand (2026-12-27)**, in `content/items/gcse-biology/transport/`:
DfE-B2.1.1, 2.2.1, 2.3.1 and 2.3.2, three each. The owner approved all 12 on 2026-12-27, with changes. Sourced as set 1: the DfE line is cited for the
question only, and the facts come from verified rows of the biology fact table.

## Biology set 4: plants, and substances moved into and out of organisms

**15 draft items, written by hand (2026-12-27)**, in `content/items/gcse-biology/plants/`:
DfE-B2.2.2 and 2.4.1 to 2.4.4, three each. The owner approved all 15 on 2026-12-27, with changes. Sourced as set 1. The figures in the potometer question are
made up for the question. Why heat and moving air speed up transpiration is left out: those fact rows
are still drafts.

Points added in the product owner's review (2026-12-27) now rest on verified rows: glucose is converted
to sucrose for transport, and sucrose is the main sugar in phloem (2-4-1-0102; rows 2-4-3-006 and
2-4-3-007); stomata open wider in brighter light (2-4-4-0102; row 2-4-4-007). Still a gap: humidity
affects water uptake (2-4-4-0103). Row 2-4-4-005 stays a draft: no DfE line names humidity, and the two
model checks did not agree on a line that covers it. That item cannot be verified yet.

## Biology set 5: health, infection and the body's defences

**15 draft items, written by hand (2026-12-27)**, in `content/items/gcse-biology/infection/`:
DfE-B3.1.1, 3.1.2, 3.2.1, 3.2.3 and 3.2.4, three each. The owner approved all 15 on 2026-12-27, with changes. Sourced as set 1. The survey, river and
greenhouse in the questions are made up. Vaccines, medicines and named human infections are left out:
those fact rows are held until the NHS terms have been checked.

Points added in the product owner's review (2026-12-27) now rest on verified rows: mucus is moved to
the throat and swallowed or coughed out (3-2-3-0102; row 3-2-3-004); antitoxins are antibodies that
bind to and neutralise toxins (3-2-4-0102; row 3-2-4-004).

## Biology set 6: cell processes

**15 draft items, written by hand (2026-12-27)**, in `content/items/gcse-biology/cell-processes/`:
DfE-B1.1.3, 1.2.2, 1.2.5, 1.3.2 and 1.3.4, three each. The owner approved all 15 on 2026-12-27, with changes. Sourced as set 1. The incubator setting, the
seed flasks and the number of fat molecules are made up for the questions.

Points added in the product owner's review (2026-12-27) now rest on verified rows: obtaining embryonic
stem cells can involve destroying an embryo (1-2-5-0103; row 1-2-5-004); starch is made from glucose
molecules (1-3-4-0101; row 1-3-4-001, reworded); one glycerol with three fatty acids describes a fat
(triglyceride), not every lipid (1-3-4-0103; row 1-3-4-003, reworded).

## Biology set 7: defences

**18 draft items, written by hand (2026-12-27)**, in `content/items/gcse-biology/defences/`:
DfE-B3.1.3 and 3.2.5 to 3.2.9, three each. The owner approved all 18 on 2026-12-28, with changes. Sourced as set 1. The infection study, the hormone figures and
the mint experiment's result are made up for the questions.

Points the owner approved on 2026-12-28 that now rest on verified rows: anxiety is accepted beside
depression (3-1-3-0102; row 3-1-3-004); a pregnancy test detects a hormone made by the developing
placenta (3-2-6-0101; row 3-2-6-004); the leaf cuticle is waxy and reduces water loss (3-2-7-0101; row
3-2-7-003). The cell wall is made of cellulose (3-2-7-0103): the row on this alone was dropped
because no DfE line covers it, but row 5-1-2-002 (2026-12-29) says plants use glucose to build
cellulose for cell walls, so the item now rests on that.

## Biology set 8: coordination

**12 draft items, written by hand (2026-12-29)**, in `content/items/gcse-biology/coordination/`:
DfE-B4.1.1 to 4.1.4, three each. The owner approved all 12 on 2026-12-29. Sourced as set 1. The axon length and impulse speeds are made up for
the question.

Three points the owner approved on 2026-12-29 now rest on verified rows: the pupil becomes smaller in
bright light (4-1-3-0101; row 4-1-3-006); a thicker, more curved lens refracts light more strongly
(4-1-3-0102; row 4-1-3-007); concave lenses spread light out (4-1-4-0103; row 4-1-4-004).

## Biology set 9: photosynthesis

**10 draft items, written by hand (2026-12-29)**, in `content/items/gcse-biology/photosynthesis/`:
DfE-B5.1.1 and 5.1.2, three each, and 5.1.3, four. The owner approved all 10 on 2026-12-29, with a new explanation for 5-1-1-0103 and narrower accepted answers for 5-1-2-0102. Sourced as set 1. The wheat field and the oxygen
rates are made up for the questions.

Three points the owner approved on 2026-12-29 now rest on verified rows: an endothermic reaction takes in
energy from its surroundings (5-1-1-0102; row 5-1-1-004); some glucose is converted into insoluble
starch for storage (5-1-1-0103; row 5-1-1-005); glucose is used to build biomass, including cellulose
for cell walls (5-1-2-0101 and -0103; row 5-1-2-002).

DfE-B5.1.4, factors limiting the rate together (Higher only), now has a fact row (5-1-4-001) but no
questions yet.

## Biology calculations set: areas, ratios, percentages and the inverse square law

**12 draft items, written by hand (2026-12-29)**, in `content/items/gcse-biology/calculations/`:
DfE-B1.4.5, 2.5.1, 2.5.5 and 5.2.5 (Higher only), three each. The owner approved all 12 on 2026-12-29,
with 1-4-5-0103 reworded to ask about colonies. They rework six drafts from pull request 1131. All
measurements are made up for the questions. Five items need only the figures given, so they rest on no fact row; the other seven rest on verified rows.

The quote check passed on all 12 (2026-12-29). `gcse-biology-2-5-1-0103` compares 1 cm and 3 cm cubes,
because the first version used the same 2 cm cube as `gcse-biology-2-2-1-0101`.

The DfE lines name the inverse square law and percentiles without stating them, so two fact rows were
added (2026-12-29, wording approved by the owner): `gcse-biology-fact-5-2-5-001`, from NASA (which names the law and states the doubling case), and
`gcse-biology-fact-2-5-5-001`, stated by the Treasury's Green Book. `gcse-biology-2-5-5-0103` and the
three items on DfE-B5.2.5 rest on them. Percentiles are in the DfE content itself (DfE-B2.5.5, "use
percentiles and calculate percentage gain and loss of mass"), so they are not for one board only.

## Biology set 10: the brain and hormones

**15 draft items, written by hand (2026-12-29)**, in `content/items/gcse-biology/brain-hormones/`:
DfE-B4.1.5 (separate Biology), 4.1.6 and 4.1.7 (separate Biology, Higher only), 4.2.1 and 4.2.2 (Higher
only), three each. The owner approved all 15 on 2026-12-29. Sourced as set 1. The drug concentrations, heart
rates and volume of blood per beat are made up for the questions.

Points not in a verified row: the cerebellum is at the back of the head (4-1-5-0101), the medulla is the
lowest part of the brain stem (the hint of 4-1-5-0102), functional MRI scans can show active areas
without opening the skull (4-1-6-0102), one case of brain damage cannot show that no other area is
involved (4-1-6-0103), impulses cannot pass badly damaged axons in the spinal cord (4-1-7-0101), and the
pituitary gland is called the "master gland" and is just below the brain (4-2-1-0103).

## Chemistry set 1: atomic structure

**16 draft items, written by hand (2026-12-29)**, in `content/items/gcse-chemistry/atomic-structure/`:
DfE-C1.1.1 (3), 1.1.3 (4), 1.1.4 (3) and 1.1.5 (6: three on atoms and isotopes, three on ions). They
replace eight drafts made with another AI tool (pull request 1131, not merged). The owner approved the questions and their facts on 2026-12-29.

- DfE-C1.1.1 states its own facts (charge of the nucleus and electrons, size and mass of the nucleus),
  so its questions rest on that line alone.
- The other lines name their topic without stating the facts. The facts are 12 new draft rows (31 to 42) in `content/fact-tables/gcse-chemistry.json`, curriculum route. They still need the two model checks and the fact quote check, so no item that names one can be verified yet.
- Every citation is copied word for word from the topic tree, whose quotes were checked on 2026-12-08,
  and a test keeps them the same. The quote check of the items themselves has not been run: the
  session that wrote them could not reach the DfE document.
- The model atom (nucleus 2 mm, atom 10 000 times as wide) is made up for the question. Atomic numbers
  and mass numbers are given in the questions.

## Chemistry set 2: the Periodic Table

**13 draft items, written by hand (2026-12-29)**, in `content/items/gcse-chemistry/periodic-table/`:
DfE-C1.2.2 (4) and 1.2.6 (9: three each on Groups 0, 1 and 7). They replace four drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as chemistry set 1, with the same checks still to run.

- The facts are 11 new draft rows (43 to 53), and some rows of set 1.
- The mass numbers of argon and potassium, and the boiling points of argon and xenon, are given in the
  questions. The boiling points, the krypton value and the comparisons of tellurium with iodine are
  from general knowledge and have no citation yet.

## Chemistry set 3: bonding

**18 draft items, written by hand (2026-12-29)**, in `content/items/gcse-chemistry/bonding/`:
DfE-C2.2.1 (3), 2.2.2 (6: three each on ionic and covalent bonds) and 2.2.5 (9: three each on ionic
compounds, simple molecules and metals). They replace six drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as chemistry set 1, with the same checks still to run.

- The facts are 17 new draft rows (54 to 70), and some rows of sets 1 and 2.
- The melting points are given in the questions. They are from general knowledge and have no citation
  yet, like the statement that diamond is a giant covalent structure (2-2-1-0103).

## Chemistry set 4: structures and states

**15 draft items, written by hand (2026-12-29)**, in `content/items/gcse-chemistry/structures/`:
DfE-C2.1.1, 2.1.2 (Higher), 2.3.1, 2.3.3 and 2.4.2 (separate Chemistry only), three each. They replace
five drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as chemistry set 1, with
the same checks still to run.

- DfE-C2.3.1 states that carbon can form four covalent bonds, so its questions rest on that line alone.
- The other facts are 16 new draft rows (71 to 86).
- The bonds in ethane and ethene are described in the questions. That rust is a new substance, and that
  water boils at a higher temperature than methane, are from general knowledge and have no citation yet.

## Chemistry set 5: acids and gases

**19 draft items, written by hand (2026-12-29)**, in `content/items/gcse-chemistry/acids-and-gases/`:
DfE-C3.2.1 has four; 3.1.5, 3.3.2, 3.3.5, 3.3.7 (Higher) and 3.4.1 have three each. They replace seven
drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as chemistry set 1, with
the same checks still to run.

- DfE-C3.3.2, 3.3.5 and 3.3.7 state their facts, so those questions rest on the lines alone.
- The other facts are 8 new draft rows (87 to 94).
- That sodium chloride dissolves in water, how citric acid and litmus paper behave, and that calcium
  reacts faster with acid than zinc are given in the questions and have no citation yet.

## Chemistry set 6: electrolysis and redox

**12 draft items, written by hand (2026-12-29)**, in
`content/items/gcse-chemistry/electrolysis-and-redox/`: DfE-C3.5.2, 3.5.4, 3.6.1 and 3.6.2 (Higher),
three each. They replace four drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29.
Sourced as chemistry set 1, with the same checks still to run.

- DfE-C3.5.2 states its facts, so those questions rest on the line alone.
- The other facts are 5 new draft rows (95 to 99).
- The reactions and the reactivity of copper and potassium compared with hydrogen are given in the
  questions.

## Chemistry set 7: energy changes

**12 draft items, written by hand (2026-12-29)**, in `content/items/gcse-chemistry/energy-changes/`:
DfE-C4.1.1, 4.1.3, 4.1.4 (Higher) and 4.3.1 (separate Chemistry only), three each. They replace four
drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as chemistry set 1, with
the same checks still to run.

- DfE-C4.3.1 states its fact, so those questions rest on the line alone.
- The other facts are 5 new draft rows (100 to 104).
- The bond energies (945 and 436 kJ/mol) and the energies for hydrogen and chlorine (678 and 862
  kJ/mol) are given in the questions and have no citation yet. The temperatures are made up. That citric
  acid and sodium hydrogencarbonate react endothermically has no citation yet.

## Chemistry set 8: rates and equilibrium

**12 draft items, written by hand (2026-12-29)**, in
`content/items/gcse-chemistry/rates-and-equilibrium/`: DfE-C5.1.4, 5.1.5, 5.1.8 and 5.2.2, three
each. They replace four drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as
chemistry set 1, with the same checks still to run.

- DfE-C5.2.2 states its fact, so those questions rest on the line alone.
- The other facts are 5 new draft rows (105 to 109).
- That manganese dioxide is a catalyst for hydrogen peroxide is given in the question and has no
  citation yet. The equilibrium rates are made up.

## Chemistry set 9: organic chemistry

**12 draft items, written by hand (2026-12-29)**, in
`content/items/gcse-chemistry/organic-chemistry/`: DfE-C4.2.1, 3; DfE-C6.1.1 (separate Chemistry
only), 3; DfE-C6.3.1 (separate Chemistry only), 3; DfE-C6.3.3 (Higher, separate Chemistry only), 3. They replace 4 drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as
chemistry set 1, with the same checks still to run.

- The facts are 11 new draft rows (110 to 120).
- That propane is a hydrocarbon and the formulas of the other compounds follow from the formulas
  given in the questions.

## Chemistry set 10: chemical analysis

**15 draft items, written by hand (2026-12-29)**, in
`content/items/gcse-chemistry/chemical-analysis/`: DfE-C7.1.3, 3; DfE-C7.1.4, 3; DfE-C7.1.5, 3;
DfE-C7.1.7, 3; DfE-C7.2.2, 3. They replace 5 drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as chemistry set 1, with the same checks still to run.

- The facts are 12 new draft rows (121 to 132).
- The boiling points of ethanol (78 °C) and water (100 °C), and the melting point of aspirin (136
  °C), are given in the questions and have no citation yet. The other measurements are made up.

## Chemistry set 11: the atmosphere and water

**11 draft items, written by hand (2026-12-29)**, in
`content/items/gcse-chemistry/atmosphere-and-water/`: DfE-C9.2.1, 3; DfE-C9.3.1, 5; DfE-C9.4.1, 3.
They replace 4 drafts from pull request 1131. The owner approved the questions and their facts on 2026-12-29. Sourced as
chemistry set 1, with the same checks still to run.

- The facts are 11 new draft rows (133 to 143).
- That coal can contain sulfur is given in the question and has no citation yet.

## Open

1. **Combined or separate sciences:** answered 2026-12-08, both are offered. Grading and tiers
   for Combined are settled from two Ofqual documents on gov.uk (Open Government Licence, read
   2026-12-08; quotes and citations in `docs/design/combined-science.md`): one tier for the whole
   qualification, paired grades from 9-9 to 1-1. The AQA course is "Combined Science: Trilogy",
   specification code 8464, supplied by the owner by hand on 2026-12-08 (no AQA document read).
2. **AQA section numbers:** empty until the owner asks AQA or supplies them by hand.
3. **Higher-only flags:** need a person's check (`docs/SCIENCE_TIER_SIGNOFF.md`).
4. The app does not read `separate_only` yet.

Settled 2026-12-08 (S5, #636): the content validator now rejects a quoted AQA citation and
`aqa.org.uk` is no longer among the quote checker's hosts.

## Planned order

1. Topic trees: Physics, Chemistry and Biology (done, draft).
2. Physics calculations from the DfE equation list: standard results (done, draft), then
   engine-checked template items, Foundation and Higher (255 done, draft; the equations with
   squares, constants or three factors, and decimals, unit conversions and rounding, to follow).
3. Chemistry calculations. Recall and explain questions come last, to a plan agreed with the
   lead.
