# Product facts

Tags: #product #rules #limits #defaults

> Maintained page. Short, verified facts about what RevisionDen does. Update it in the same change
> as any code or rule change that alters a fact. Detail: `docs/PRODUCT_RULES.md`.

## Users and accounts

- One parent account per family; signs in with Google or Microsoft. Apple sign-in deferred (needs
  a paid Apple developer membership).
- Each sign-in provider is optional, but at least one must be set up; the welcome page shows only
  the configured ones (`GET /v1/auth/providers`). The owner is starting with Google only.
- Students have no outside account: nickname (2–16 letters, numbers, underscores and single spaces between words, trimmed at the ends), avatar code and
  year group only. Devices linked by a one-time QR token (10 minutes, single use: used up when the device finishes its passkey; reopening before then gets a fresh challenge, E8), then a passkey.
- Passkey set-up (E8, E8b): a failure shows a plain reason (try again, set up a screen lock, unlock instead, open in Chrome, or ask a parent for a new link) and a "Details: <error name> (RD-…)" line; only the error name is reported, as client-error kind `passkey`. Browsers without WebAuthn and in-app browsers (Google app/Lens, webviews, Instagram and similar) get "Open this page in Chrome" with Copy link and an Android intent link before the tap. When the child typed a short code, that card also shows "In Chrome, enter your code again: <code>"; the code is never put in the handed-over URL.
- Nicknames are unique within a family. A family is created the first time a parent signs in.
- Two parents (B3): a family can have two parents with equal control (Parent 1, Parent 2).
  Invite code or link 7 days, single use, hashed, 5 a day; either parent removes the other (access
  ends at once, notice next sign-in); deleting the family needs both when there are two; family
  activity log names parents only by number, important changes pushed to the other parent and
  shown as new in the parent home; log kept 12 months. Migration 0012.
- Sharing invite links (I8, `apps/web/src/pwa/ShareLink.tsx`): the second-parent invite and the
  child's device link show a big "Share link" button that opens the device's own share sheet
  where the browser has one (`navigator.share`), and "Copy link" otherwise or if sharing fails;
  closing the share sheet is not an error. Messages are short and name no child: "Join our family
  on RevisionDen as a parent: <link>" and "Set up RevisionDen on your phone: <link>". The QR code
  and short codes stay for setting up in person.
- Year group: Years 9 to 13 only (core schema and database check `students_year_group_range`,
  migration 0006).
- Google and Microsoft access, refresh and ID tokens are never stored: blanked in Better Auth's
  account hook (`apps/api/src/auth.ts`). Only the provider account id is kept.
- Export: a parent downloads all their and their own children's data as JSON (`GET /v1/export`,
  "Download your family's data" on the onboarding family list); secrets left out.
- Inactive accounts: a family unused (no parent or student request) for over 12 calendar months
  is deleted automatically with everything in it, including the parents' sign-in records. Use is
  recorded at most hourly in `families.last_active_at`. A parent returning after 11 months or
  more sees a warning (`GET /v1/family/activity`); no emails.
- The daily clean-up (03:17 UTC, production only) also deletes expired link codes, student and parent sessions, passkey
  challenges and sign-in checks (`apps/api/src/cleanup.ts`).
- The link token is redeemed with the family id from the QR code; a wrong family id does not use
  the token up. Tokens and sessions are stored only as hashes.
- Parents can also "Send a link instead": a shared link lasts 24 hours (the QR code 10 minutes),
  with no nickname in the link or message. Each link has an 8-character short code (no
  look-alikes, stored hashed) the child can type at `/link`; code attempts are rate-limited per
  address. Parents can cancel a link (it also stops a set-up already under way), see "Waiting for <nickname>'s device…", and are pushed
  "<nickname>'s device is set up". Parent home lists the chosen child's devices (type, date linked) with
  Remove.
- A student device session lasts 12 hours, then the student unlocks again with the passkey.
  Parents can unlink a device, which ends its session.
- Students unlock on the welcome page ("I'm a student: unlock with my passkey") or at `/unlock`,
  where a student screen sends them when its API call gets 401; they return to the page they were
  on (default `/map`). With no passkey on the device the page says "Ask a parent to link this
  device" and shows no account details. The welcome page (`/`) is the one sign-in page for
  parents and students; the sales site's "Sign in" goes there
  (`decisions/0007-student-passkey-unlock.md`). Implemented in
  `apps/web/src/features/onboarding/StudentUnlock.tsx`.
- "Use my phone instead" (E10, owner decision 2026-11-26): on computers and tablets, and anywhere
  after no passkey was found, the student can sign in with the passkey on their phone (WebAuthn
  hybrid: the browser shows a QR code). The API adds `hints: ['hybrid']` only for
  `{ usePhone: true }`; the normal unlock is unchanged. The computer becomes a new linked device,
  parents are told, one new device a day, as for synced passkeys. Parent-approved sessions were not
  chosen. `decisions/0007-student-passkey-unlock.md` "Using your phone".
- Sign-in feedback (E11): a refused passkey says "That passkey didn't work" with next steps and only
  an RD-… code, never an error name. While signing in, the pressed button says what it is waiting
  for and the other stays usable until the passkey is given.
- A passkey synced to another device (iCloud Keychain, Google Password Manager) unlocks there
  too, as a new device of its own (owner decision: allow, and tell the parents). Each device keeps
  a random marker in local storage (`revisionden.deviceMarker`; the API stores its hash in
  `device_markers`). An unknown browser adds a `devices` row and logs the important family event
  "RevisionDen noticed <nickname>'s passkey being used on a new device", pushed to both parents; at
  most one new device a day per passkey. The day is claimed with one conditional upsert on `passkey_new_device_claims`
  (migration 0027, B7), so two new browsers unlocking at the same moment add one device and one
  alert; claims are cleared after 24 hours. An unlinked device's browser is refused. Devices linked
  before markers are adopted quietly on their first unlock. Implemented in
  `apps/api/src/routes/devices.ts` (`deviceForUnlock`).
- Rate limits per address: 30 a minute on sign-in and device routes, 20 a minute on AI routes.
  Implemented in `apps/api`.
- Largest request the API reads: 32 KB, or 128 KB for `POST /v1/review/batches` (reviewers only;
  batches made from drafts are not affected). Larger is 413 `body_too_large`. This is what keeps
  zod 3's memory flaw (GHSA-mrhx-c7xc-m3w5, fixed only in zod 4.6.6) out of reach, so do not raise
  it without upgrading zod. Implemented in `apps/api/src/body-limit.ts`.
- Security audit of 2026-12-30 (`pnpm audit`, `pip-audit`): with the T-deps updates, `dev` has one open
  alert, zod 3 (see the size limit above). GitHub's own alert list scans `main`, so it goes on showing
  alerts already fixed on `dev` until the next release. Fixed versions of packages we only get through
  others are held under `overrides` in `pnpm-workspace.yaml`.

## Subjects

- GCSE: English Language, English Literature, Maths, Statistics, Combined Science, Biology,
  Chemistry, Physics, French, Spanish, German, Computer Science, History, Drama, Film Studies. A-Level: Maths,
  Further Maths, Computer Science, Physics. Implemented in `packages/core/src/onboarding.ts`.
- Exam boards and tiers are picked in the app; "not sure" is allowed and reminded later.
- GCSE Computer Science (owner, 2026-12-30): board **OCR J277**, no tiers. The owner approved its 70
  topics in 11 units; all draft. Set 1 has 18 owner-approved draft questions on 1.2.3 and 1.2.4
  (numbers). Set 2 has 18 more on 2.1.2, 2.2.1 and 2.4.1
  (logic gates and following code); its 12 programs are run by the computing engine in a test. Set 3 has 24 on 2.1.3 and 2.2.3
  (searching, sorting, text, arrays, functions). The computing engine also reads an array declared
  with its values (`array a = [1, 2]`). Commas and lowercase hexadecimal are marked right; 1 KB is 1,000 bytes, and where a
  question does not say so, 1,024 is marked right too. The app offers all four boards, but
  content is for OCR only. OCR is cited by location only; 63 topics also quote the DfE GCSE subject
  content, 7 are location only. Both papers are non-calculator. Record: `docs/sourcing/gcse-cs-ocr-j277.md`.
- GCSE Film Studies is offered only by WJEC Eduqas. GCSE Statistics only by AQA and Pearson Edexcel. Boards per subject and tiered GCSEs are listed
  in `docs/PRODUCT_RULES.md` "Onboarding".
- "Not sure" boards and tiers never block onboarding. They show on the finish screen, in Parent
  home ("Things to check: N", parent can set them) and in the student's Settings > My subjects
  (student can only turn Not sure into a value), with a nudge on the student's home until set.
- After onboarding, either parent can add, remove or change a child's subjects in Parent home >
  Subjects (E5; same picker as onboarding, Not sure allowed). Removing keeps the child's answers
  and mastery (only the enrolment goes), so progress comes back if re-added. Subjects with no
  questions yet say "Questions coming soon". Adds, removes and board or tier changes are important
  family log events.
- New children start from a Boy, Girl or Neutral look (Neutral preselected); only the avatar code
  is stored, never a gender. A newly linked device offers "Make it yours" (with "Maybe later").
- Avatar motion (E9, 2026-11-26): `AvatarSvg` takes `motion` (`idle`, `nod` right answer, `hop`
  goal or level, `hmm` wrong answer, `tap`, `still` default) and `paused` (questions and Test mode: no
  idle loop, reactions still play); `useAvatarMotion` in `features/avatar/motion.ts`. Whole parts
  (figure, head, eyes, mouth) move by CSS transforms, so any outfit moves together. Still with
  reduced motion; paused in a hidden tab. Placement in the nav is J15b. `docs/GAME_FEEL.md`.
- Most-used board per subject in England (Ofqual market report 2024 to 2025, share of
  certificates): AQA for GCSE English Language, English Literature, Biology, Chemistry, Physics,
  Combined Science, Drama, French and A-Level Physics; Pearson Edexcel for GCSE Maths, History and
  A-Level Maths, Further Maths; OCR for A-Level Computer Science; WJEC Eduqas only for GCSE Film
  Studies. AI terms: AQA forbids its material in AI-assisted works; Pearson's website terms reserve
  text and data mining and AI training rights (decision 0013); no AI clause found for OCR or WJEC Eduqas. Figures, quotes and
  the recommended build order: `docs/research/board-shares-2026-11.md` (research, 2026-11-25; not
  yet a decision).
- A-Level target boards (owner, 2026-11-27): Maths and Further Maths = Pearson Edexcel, Computer
  Science = OCR H446, Physics = AQA.
- OCR terms (research, read 2026-12-01): no clause on AI, AI training or text and data mining on
  OCR's copyright policy, website terms, H446 specification or robots.txt; but no permission to
  republish specification text outside OCR centres ("All rights reserved"; centres' internal use
  only; publishers must ask). Lead ruling 2026-12-01: OCR documents are cited by location only
  (code and page, no quoted text), as Pearson documents are (decision 0013); quoted support comes
  from the DfE subject content (Open Government Licence) where it covers the point. The content
  validator rejects a quoted OCR citation and the quote checker never fetches from
  `www.ocr.org.uk`. `docs/research/ocr-terms-2026-11.md`.
- AQA terms (S8, read 2026-12-08): AQA's AI clause is unchanged (no AQA material in connection
  with AI training, nor in or on a third-party work any part of which is AI-generated); it is on
  the copyright page and in the "Policy on the use of AQA material" (version 4.0, February 2024).
  AQA material may be reproduced only with written permission and never on third-party websites;
  linking is allowed. The website terms (last updated 16 September 2026, clauses 3.1 and 3.2)
  allow downloading only for personal non-commercial or school use. No text and data mining
  wording; `robots.txt` blocks no AI crawlers. Permission route: `copyright@aqa.org.uk`. No ruling
  yet. `docs/research/aqa-terms-2026-12.md`.
- A-Level Physics sourcing (S9, 2026-12-09; groundwork, nothing shipped): the primary quoted
  source is the DfE "GCE AS and A level subject content for biology, chemistry, physics and
  psychology" (April 2014; physics is Appendix 3, practical skills Appendix 5, maths skills
  Appendix 6c). The file names the Open Government Licence v2.0 and its GOV.UK page v3.0. It
  covers about 60 per cent of a specification, names no optional topics, has no equation list
  and no constants list; AS content is normal type and A-Level-only content bold. BIPM (SI
  Brochure and "SI defining constants" page, Creative Commons Attribution 4.0) is cited for
  units, prefixes and the seven defining constants. No AQA, Pearson or OCR document is read.
  Open questions (licence version, board options, constants BIPM does not state) and the
  wording: `docs/research/alevel-physics-sources-terms-2026-12.md`.
- A-Level Physics topic map (S9, 2026-12-09, draft): `content/subjects/alevel-physics.json` (AQA
  7408, a label; no tiers) and `content/topic-trees/alevel-physics-aqa.json`: 11 topics, 135
  leaves, one per DfE bullet (68 physics content from Appendix 3, 32 practical skills from
  Appendix 5a, 5b and 5c, 35 maths skills from Appendix 6c). This is the DfE common core only;
  the board's additions, optional topics and required practicals are not in it (open question).
  `spec_ref` is our numbering (`DfE-A3.39.2.1`); `board_spec_ref` is empty. 55 leaves are
  A-Level only and 2 partly (bold type, read from font data, provisional); the flags are listed
  in `docs/design/alevel-physics-topic-map.md`. The tree sets `a_level_only: true` on the 55 and
  `level_flags` `status: provisional` (lead, 2026-12-09; schema fields from S5, #754), so nothing
  in it can be verified until a person checks the flags; the 2 part-flagged leaves are unflagged
  until they have learning points.
  Quote check 135 of 135 exact. Test: `scripts/content/alevel-physics.test.mjs`.
- A-Level Physics equations and constants (S9, 2026-12-09): a draft list for the owner,
  `docs/drafts/alevel-physics-equations-constants.md`, **unapproved and not content**, numbered
  once, 1 to 79. Part A (1 to 16): relationships the DfE A-level document writes out, quote
  route. Part B (17 to 33): signed-off GCSE equations an A-Level bullet needs; the DfE GCSE
  equation list is the stating citation and the A-level document's "build on" paragraph the
  scope citation (lead, 2026-12-09). Part C (34 to 39): constants from the BIPM SI Brochure
  (c, h, e, k, standard gravity, 273.15 K): the exact value is kept and questions state a
  three-figure value in their text; the owner approves both. Part D (40 to 79): equations the
  DfE names by topic only, written by the build session, definition route, the owner approves
  each. Part E (F1 to F57): A-Level-only flags for a person's check. Five equations not clearly
  named by a DfE bullet are parked, unnumbered. G, the permittivity of free space, particle
  masses and the molar gas constant have no permitted source: questions state the value in
  their text; NIST is deferred. The DfE A-level document is attributed under OGL v3.0 (lead).
- A-Level Physics standard results (S9, lead 2026-12-11):
  `content/standard-results/alevel-physics.json` holds the 79 lines of that list as data, in
  the list's order. Each
  statement is the draft row's own cells under their column headings, and
  `scripts/content/alevel-physics-results.test.mjs` rebuilds it from the draft, so a wording
  change in either place fails. Routes: lines 1 to 16 `quote` (DfE A-level document); 17 to 33
  `quote` (the DfE GCSE equation as stating citation, plus the "build on" paragraph as scope);
  34 to 39 the six BIPM constants, filed as `definition` because the quote route accepts only
  DfE or gov.uk documents, cited by location with no quote-check (the BIPM host is not on the
  quote checker's source list); 40 to 79 `definition`, citing only the DfE bullet that names
  the topic. Quote check: 73 of 73 quoted lines exact. The `ask` questions are the build
  session's and were not part of what the owner read. Held, not in the data: G, the
  permittivity of free space, the electron, proton and neutron masses and the atomic mass unit
  (no permitted source), the five parked equations and the two flux definitions. The paid
  "quote states the result" check has not been run.
  Conditions and equivalent forms from the owner's review were added to lines 50, 53, 62,
  71, 73 to 77 and 79 (2026-12-09; ours, equations unchanged).
  Owner sign-off (recorded by the lead, 2026-12-11): the owner accepted lines 1 to 79 on
  2026-12-09, and on 2026-12-11 accepted the new wording of the ten reworded lines above. 44
  `definition` lines are `verified` with a `human-approval` check. Lines 73 and 75 are back
  to `draft` with no approval: they say "magnitude" but use signed charges, so the formula as
  written can be negative (review finding, 2026-12-11); a reworded line needs the owner. The 33 `quote` lines
  stay `draft` until the paid "quote states the result" check, which needs the owner's
  go-ahead.
- A-Level Physics calculation plan (S9, 2026-12-09; plan only, nothing built):
  `docs/design/alevel-physics-calculation-plan.md`. Order: unit prefix conversions; then
  y = a × b relations (F = ma, p = mv, I = Δq/Δt) on the GCSE `Relation` pattern; constant
  acceleration; three factors (mcΔθ); squares (circular motion, simple harmonic motion);
  standard form with constants (pV = NkT, E = mc²); exponentials and cosine. From the standard
  form batch on, a rounding and marking-tolerance rule is needed first. Nothing starts before
  the equation list is signed off and standard results exist.
- GCSE sciences sourcing (S8, 2026-12-08): the only quoted sources are the two DfE subject
  content documents under the Open Government Licence v3.0: "Biology, Chemistry and Physics"
  (52 pages) and "Combined science" (43 pages), both © Crown copyright 2015, files updated May 2019. Appendix 1 of each lists the physics equations; Higher-only content and equations are
  shown only by underlining, which text extraction loses, so Higher-only flags need a person's
  check. Combined or separate sciences: the owner said "Offer combined and separate"
  (2026-12-08, recorded by the lead), so RevisionDen offers GCSE Combined Science and the three
  separate sciences. Foundations built in F39 (see the Combined Science entry below); the proposal is `docs/design/combined-science.md` (the Combined
  view is the three trees without `separate_only` leaves and learning points: 312 of 427 leaves;
  no copied items). Combined Science grading and
  separate sciences. The content subject exists (S8, 2026-12-09):
  separate sciences. The app's foundations were built in F39 (see the Combined Science entry
  below). The content subject exists (S8, 2026-12-09):
  `content/subjects/gcse-combined-science.json`, a double award for AQA 8464 at both tiers that
  draws on `gcse-biology`, `gcse-chemistry` and `gcse-physics` and has no tree of its own. Its
  view is the three trees without `separate_only` leaves and learning points, 312 leaves, plus
  one `combined_only` biology leaf (`gcse-biology-6-6-7`, percentiles), so 313 of 428 leaves; no
  copied items (`docs/design/combined-science.md`,
  `docs/design/combined-science-schema.md`). Combined Science grading and
  tiers (Ofqual, read on gov.uk 2026-12-08): one tier for the whole qualification, no mixing;
  paired grades on a 17-grade scale from 9-9 down to 1-1; Foundation 1-1 to 5-5, Higher 4-4 to
  9-9 (4-3 allowed as a near miss). Quotes and citations in `docs/design/combined-science.md`.
  The AQA course is "Combined Science: Trilogy", specification code 8464: supplied by the owner
  by hand on 2026-12-08; no AQA document was read.
  `docs/sourcing/gcse-sciences-aqa.md`.
- Combined Science in the app (F39 foundations, F40 server readers; lead rulings and owner decision
  2026-12-09; rules in `docs/PRODUCT_RULES.md`, "Combined Science"):
  - A subject's `draws_on` is synced to `subject_views`. Topics and items carry `separate_only`
    and `combined_only` marks, inherited from the topics above and, for separate only, from the
    item's learning point.
  - A Combined pupil uses the drawn-on subjects' topics, never a separate-only item. A
    separate-science pupil never gets a combined-only item. A pupil holding both gets what
    either shows (`courseRoutes`, `itemShownInCourse` in core; `courseAllowedItem` in the API).
  - Owner (2026-12-09): a Combined pupil's progress shows three rows (Biology, Chemistry,
    Physics), with the paired Combined Science grade shown once alongside them.
  - Lead: one tier, from the Combined enrolment, for all three sciences. Only new study adds of
    Combined with a separate science are refused; an existing pair keeps working and the parent
    is asked to pick one. The rule is for study subjects only; interest subjects are unaffected.
  - F40: every reader (map, lessons, starting test, recall, Today's plan, deck, stats) uses
    `studentCourse`. A new clashing study add gets 409 `combined_clash` on every parent add path;
    an existing pair gets `clashesWith` on `GET /v1/students/:id/subjects`. `GET /v1/subjects`
    (public) lists every subject with `drawsOn`; map subjects and dashboard rows reached through
    Combined carry `course`; the dashboard's `pairedGrades` gives the Combined grade once.
  - Target grades for a content subject with `award: "double"` (synced to `subject_views.award`)
    use the double-award scale on any board: 9-9 to 1-1 (17 grades) and U; foundation 5-5 to
    1-1 and U; higher 9-9 to 4-4, 4-3 and U (`AWARD_GRADE_SCALES` in core target-grades; Ofqual
    qualification-level conditions, double award section, and Combined Science subject-level
    conditions, read on gov.uk 2026-12-09). Web screens to follow.
- Combined Science pickers (W36, owner decision and lead rulings 2026-12-09): the onboarding
  subject picker and the parent's Add a subject form (Study) grey out the separate sciences once
  Combined Science is chosen, and Combined Science once a separate science is, with the line
  "Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick the separate
  sciences." The relation comes from GET /v1/subjects (`drawsOn`, from subject_views); until it
  loads, nothing is greyed out and the server's refusal stops a clash. Interest subjects are
  exempt. A child who already has both for study keeps them; the parent's Subjects page shows a
  "Pick one" notice from the API's `clashesWith` (W36 part 2), asking them to remove the one the
  child is not taking. The notice names the course as the clashing subject GET /v1/subjects says
  draws on others (W38), so a one-to-one pair reads the same whichever order the server lists it. On the parent dashboard (and its PDF) a Combined pupil's Biology,
  Chemistry and Physics rows say "In the Combined Science grade", and one "Combined Science
  (paired grade)" row shows the pair's grade, with its target from the paired scale. The
  map's Subject selection labels a science reached through Combined Science.
- Combined Science content schema (S5, design `docs/design/combined-science-schema.md`, lead
  rulings 2026-12-08): a subject may set `draws_on` (the subjects whose trees make up its view,
  in display order; it then has no topic tree of its own; one level only, same level, every
  drawn-on subject has a tree for each of its boards and offers each of its tiers) and `award`
  (`"double"` for the paired grade scale; code reads `award`, never a subject id). A topic node
  at any level may set `combined_only` (in Combined Science but in no separate science; covers
  every topic below it; never together with `separate_only` on the topic or an ancestor; not on
  learning points). A tree with a `combined_only` topic must name a drawn-on subject, carry
  `combined_specification`, and each `combined_only` leaf cites that document's url. Checked by
  `scripts/content/validate.mjs`. The app reads `draws_on`, `combined_only` and `award` (F39,
  F40; see "Combined Science in the app" above).
- A-Level-only flags (S5, lead 2026-12-09, for S9's A-Level Physics tree): a topic leaf or a
  learning point may set `a_level_only: true` (assessed only in the full A-Level, not at AS), only in
  a tree whose subject is A-Level; every learning point of an A-Level-only leaf is A-Level only too
  (as with `higher_only`). A tree with any such flag carries `level_flags` (`status`: `provisional`
  or `checked`, and `source`: where and how the flags were read); while provisional, no item in the
  tree can be verified. Items carry no flag (they inherit their leaf's). Checked by
  `scripts/content/validate.mjs`; the app does not read it yet (no AS enrolment exists).
- GCSE sciences are DfE-first (decision 0014, lead ruling 2026-12-08): no session reads, quotes,
  stores or machine-processes any AQA specification, paper or mark scheme. Topic trees have one
  leaf per DfE bullet with our own titles and the DfE bullet quoted; `spec_ref` is our own
  numbering of the DfE order (`DfE-P3.2.2`), and `board_spec_ref` (AQA's section numbers) stays
  empty until a person supplies it. `separate_only` (leaf or learning point) marks content not
  in the DfE combined-science document. Higher-only flags come from the DfE's underlining and
  are provisional (`tier_flags: "provisional"` on the tree) until a person has checked
  `docs/SCIENCE_TIER_SIGNOFF.md`; the validator refuses a verified item in a provisional tree.
- Fact tables (S8, 2026-12-09; lead's ruling that S8 builds the schema and rules): fact rows live
  in `content/fact-tables/<subject>.json` (schema `content/schemas/fact-table.schema.json`, rules
  in `scripts/content/fact-tables.mjs`, run by `pnpm content:validate`). The first table is
  `content/fact-tables/gcse-biology.json`: 236 rows (12 on the dfe route, 58 official,
  166 curriculum; the 28 rows with an NHS citation in any role, 14 that rest on the NHS alone and
  14 curriculum rows with a partial NHS quote, are `held: true` and can never be used until the solicitor
  has looked at the NHS terms). The 166 curriculum rows carry both model checks, tied to the
  row's wording. Every row has a quote-check record: 232 pass; the four rows citing a USGS page
  (draft rows 100, 107, 108, 109) fail because that page refuses the tool's fetch (HTTP 403).
  The lead recorded the owner's approval on every row on 2026-12-09 (the owner read draft rows
  1 to 176 in three batches on 2026-12-08, with rows 16, 17, 24, 27, 30, 32, 33, 95, 110 and 138
  in the owner's own wording; each approval is tied to the row's present wording, which was
  compared word for word with what the owner read). Nine rows were added and two reworded (version 2) on
  2026-12-28 from the owner's reviews of the question sets, with Gemini asked by hand in its app
  (`gemini:app-by-hand`), and 26 more later that day on the nervous system, reflexes, the eye and
  photosynthesis (draft rows 186 to 211). Another 28 followed on 2026-12-29: light in the eye,
  photosynthesis, the brain, hormones and homeostasis (draft rows 212 to 239), and two
  more that day (240 and 241, the inverse square law and percentiles). 204 rows are verified; 32 stay draft: the 28
  held NHS rows and the four USGS rows. Each
  row keeps its number from the draft list as `draft_row`. The model-check spend record
  (US$1.1532 of the US$5 cap) is `docs/drafts/biology-fact-rows.spend.json`; a paid run of
  `scripts/verify/fact-rows-cli.mjs` now refuses to start without `--ledger <file>`. A
  row has an id `<subject>-fact-...`, a `topic` that is a leaf of that subject's tree, a
  `statement`, a `tier` (a Foundation row is refused on a Higher-only leaf), a `source_route` and
  citations with a `role`. Routes: `dfe` needs a DfE citation that states the fact; `official`
  needs any citation that states it; `curriculum` needs the DfE line it falls under (role
  `scope`, with quote and file hash) and is refused if a stating citation is attached; a
  `partial` quote never counts as stating. A verified row needs a passing quote-check and
  human-approval; on the curriculum route also passing model checks from two different
  providers, neither the drafting provider. Approvals and model checks store the SHA-256 of the
  statement they were run on (model checks also of the DfE quote), so a reworded or re-cited row
  cannot be verified on stale checks. The quote check for fact tables is `pnpm
content:fact-quote-check --table <file>` (`scripts/verify/fact-quote-check.mjs`, S8,
  2026-12-09; free, no model): every quote on a row, whatever its role, must be found word for
  word (a PDF quote on its stated page; a web page is cited whole). Its record stores a hash of
  the row's quotes, addresses, locations and recorded file hashes, and a verified row's quote check must match the
  current ones. It may read, besides the item checker's hosts, only `FACT_TABLE_HOSTS`
  (nhs.uk, genome.gov, cancer.gov, training.seer.cancer.gov, medlineplus.gov, nhlbi.nih.gov,
  niddk.nih.gov, usgs.gov, science.gsfc.nasa.gov), a list the item quote checker never uses. The validator refuses any row that cites an `nhs.uk` address in any role unless it is `held: true`
  (S8, 2026-12-09, after 14 partly NHS-quoted rows were found not held). A `held` row cannot be verified and is never among the
  rows a generator may use (`usableFactRows`). A verified row is immutable: an edit needs a new
  version. No two rows share an id or a statement. No board is quoted; quotes are 50 words at
  most.
- Two-model check for curriculum-cited fact rows (S8, 2026-12-08): `pnpm content:fact-rows --rows
<file>` (`scripts/verify/fact-rows.mjs`, `fact-rows-cli.mjs`). A dry run by default: it counts
  rows, estimates cost and calls no model. With `--paid` it asks OpenAI and Google (never the
  provider that drafted the rows) whether each statement is correct at GCSE level and falls under
  its quoted DfE line, without mentioning any approval; writes one `model-fact-check:<provider>`
  check per provider on the row; anything other than "correct" and "in scope" from either sends
  the row back to the owner. Spend is counted from the tokens each provider reports, against
  prices given in a file. The US$5 cap (the owner's cap for biology; `--budget` can only lower
  it) is a hard stop: every call carries an output limit (6,000 tokens, answer plus hidden
  reasoning); a row starts only if the worst case of both its calls (the whole output limit, and
  one input token per byte sent plus a margin) fits in what is left; each call is written to the
  ledger as a charge before it is sent ("held" at its worst case) and again when it returns
  ("settled" at the real cost, or "unresolved" and still counted at its worst case if it failed
  without usage figures); a provider that reports more output than the limit stops the run.
  No paid run has been made.
- Spending cap on the adversarial review (S4, lead ruling 2026-12-09): `pnpm content:model-check`
  with `--review` refuses to run without `--budget <usd>`, `--max-output-tokens <n>`, `--prices
<file>` and `--ledger <file>` (`scripts/verify/spend-cap.mjs`, reusing the fact-row pieces).
  Every call in such a run carries the output limit and is held at its worst case before it is
  sent; an item starts only if the worst case of all its review calls fits in what is left of the
  budget (including spend already in the ledger); charges go to the ledger as held, settled or
  unresolved; an unresolved charge, a refused call or a failed ledger write ends the run (writes are one at a time, to a temporary file then renamed; the budget counts the charges in memory), and a budget stop lists the
  items not started. All input is priced at the full rate (cached input over-counted). Blind-answer
  or fact-check runs without `--review` are not capped yet.
- Biology fact-row sources (lead's rulings, 2026-12-08): permitted are gov.uk (Open Government
  Licence), the NHS website (draft and checking only until the solicitor has looked at its clause
  3.6), genome.gov, cancer.gov and medlineplus.gov (text only, with conditions), ECDC (text
  only, CC BY 4.0), and four more US federal sites, text only with credit: nhlbi.nih.gov,
  training.seer.cancer.gov (under the National Cancer Institute's reuse policy), usgs.gov and
  niddk.nih.gov. Ruled out: OpenStax, AQA, Oak. Serlo is not a source on its own (not an
  official body). No ruling on NDLA or ZPE. If a non-English source is ever used, two independent
  translations must agree and a doubtful row stays draft. Details and terms read:
  `docs/research/biology-sources-terms-2026-12.md`, `docs/design/biology-fact-tables.md`.
- Biology rows with no stating source (owner, 2026-12-08, recorded by the lead: "go with 1 and
  2", then "Yes to both. But use 'curriculum-cited, human-approved'"): approved. Such a row cites
  the DfE subject content for scope, with the owner's recorded approval and two model checks
  (OpenAI and Google); rows are labelled "official source states it" or "curriculum-cited,
  human-approved"; a replaced DfE document flags its rows, which stay in use until re-reviewed;
  biology fact-table rows only; model-check spend capped at US$5 for biology. In force:
  `docs/VERIFICATION.md` sections 2 and 3 and `decisions/0015-curriculum-cited-fact-rows.md`. Rule:
  `docs/design/biology-curriculum-cited-rows.md`.
- GCSE Physics tree (S8, 2026-12-08): `content/topic-trees/gcse-physics-aqa.json`, subject
  `gcse-physics` (AQA 8463, Foundation and Higher, one tree for both): 10 topics, 123 leaves, 23
  Higher only, 3 part Higher (two by underlining, 6.4.3 by the owner's ruling of 2026-12-23), 36 separate-only (plus one separate-only Higher learning point);
  all 123 DfE quotes exact. Draft. The app does not read `separate_only` yet, and the Combined
  Science subject is not built.
- GCSE Chemistry tree (S8, 2026-12-08): `content/topic-trees/gcse-chemistry-aqa.json`, subject
  `gcse-chemistry` (AQA 8462, both tiers, one tree): 9 topics, 161 leaves, 23 Higher only, 3 part
  Higher, 43 separate-only (plus one separate-only learning point); all 161 DfE quotes exact.
  Draft; tier flags provisional.
- Units checker (`scripts/verify/exact/units.mjs`, S8 2026-12-08): it also knows the quantities
  `moment` (N m; the same dimension as energy, so a unit that does not fit is still named an
  energy unit) and `spring_constant` (N/m). Unknown units and unknown quantities are still
  refused.
- Question bank review (2026-12-30): an approved draft that is changed loses its `human-approval`
  check and is listed in `scripts/content/awaiting-approval.mjs` until the owner approves it again.
  Relative formula mass and atom economy templates show counts as subscripts (CH₄); the approved
  fact rows keep plain digits.
- Chemistry constants and formulas (S8, lead rulings 2026-12-08): the DfE document states no
  chemistry formulas, so each is a definition-route standard result for the owner's individual
  approval. `content/standard-results/gcse-chemistry.json` holds 22 results, all signed off by the owner on 2026-12-08 and verified: nine formula
  and unit definitions (percentage yield, atom economy, concentration in g/dm³ and mol/dm³, gas
  volume from moles, 1 dm³ = 1000 cm³, relative formula mass, moles from mass, the Avogadro
  constant), one DfE quote (molar gas volume at room temperature and pressure, 24 dm³) and
  twelve relative atomic masses "taken as" rounded values (H 1, C 12, N 14, O 16, Na 23, Mg 24,
  Al 27, S 32, Cl 35.5, K 39, Ca 40, Cu 63.5; our rounding, except chlorine, which carries the owner's wording with the symbol added on the owner's approval of 2026-12-11: "For GCSE
  calculations, the relative atomic mass of chlorine (Cl) is taken as 35.5."). Sources: BIPM is cited with Creative Commons Attribution 4.0 attribution; CIAAW is cited
  by page only (free for educational use with acknowledgement; commercial use needs CIAAW
  contacted first), its table never copied or fetched automatically; nothing from iupac.org is
  used. `docs/research/chemistry-constants-terms-2026-12.md`.
- PubChem (S8, terms read 2026-12-10): not used; parked by the owner on 2026-12-10 ("leave
  PubChem parked for now"), not rejected, and no compound page was opened. Its terms do not
  forbid citing it; NCBI restricts nothing itself, but third-party contributors may hold rights;
  it asks for at most 5 requests a second and a citation by numbered record address. The 29
  chemistry fact rows do not depend on it. `docs/research/pubchem-terms-2026-12.md`.
- GCSE Chemistry calculation items (S8, 2026-12-08): 15 draft percentage-yield items in
  `content/items/gcse-chemistry/templated/` from 3 templates
  (`services/maths/app/templates/gcse_chemistry.py`, course `gcse-chemistry`), on the
  separate-science leaf DfE-C8.7.1. They rely on the percentage-yield definition (signed off
  by the owner on 2026-12-08, verified) and cite only their DfE leaf; the items stay draft until
  their own checks are complete. Exact values, no rounding; a yield is
  never above 100%. Preview: `docs/TEMPLATE_PREVIEW_CHEMISTRY.md`.
  Second batch (2026-12-10): 35 more draft items from 7 templates, 50 chemistry items in all:
  concentration in g/dm³ (DfE-C7.3.5, three ways), moles from mass and a stated relative formula
  mass (DfE-C7.3.2, two ways) and gas volume at room temperature and pressure with the molar gas
  volume 24 dm³ (DfE-C7.4.1, two ways). They reuse the physics relation template and rely only on
  signed-off results. No substance is named and no formula is shown: a compound's name, formula
  or balanced equation is a chemistry fact that needs a source and the owner's approval (lead's
  ruling 2026-12-10), so relative formula mass from a formula and atom economy were not built in that batch.
  The units checker knows `mass_concentration` (g/dm³).
  Third batch (2026-12-10): 15 more draft items from 3 templates, 65 chemistry items in all:
  concentration in mol/dm³ (DfE-C7.5.1, three ways), relying on the signed-off
  concentration-in-moles definition.
  Fourth batch (2026-12-11, lead's go-ahead once the formula rows were approved and on dev): 15
  more draft items from 3 templates, 80 chemistry items in all: relative formula mass
  (DfE-C7.2.3, both tiers). Each question states one owner-approved formula row word for word
  and gives relative atomic masses from owner-approved results; the code holds no name, formula
  or mass. An item names its fact row in `relies_on_facts`. All 21 formula rows can be asked, in
  sets by number of atoms (two, three, four or more); the four rows with chlorine were added
  once the owner approved the chlorine result naming its symbol (Cl) on 2026-12-11 (recorded by
  the lead).
  Fifth batch (2026-12-11, lead's go-ahead): 12 more draft items from 3 templates, 92 chemistry
  items in all: atom economy (DfE-C8.7.4, separate science only). Each question states one of
  the 8 owner-approved balanced equations word for word and names the desired product by its
  formula; the desired product is counted as many times as the equation shows (reading
  confirmed by the lead on 2026-12-11 and recorded in `docs/sourcing/gcse-sciences-aqa.md`). One-product
  equations always give 100% (3 items, the easy level, look-alike family
  `atom-economy-one-product`); two give whole numbers (4 items); three do not end as decimals,
  so the question asks for 1 decimal place (5 items, `decimal_places: 1`, rounded half up
  exactly, none on a rounding boundary). A template can set its own `count` of items.
- GCSE Chemistry concentration with the volume in cm³ (S8, sixth batch, 2026-12-16): leaf
  `gcse-chemistry-7-3-5` (Higher), 2 templates, 10 draft items, look-alike family
  `concentration-volume-in-cm3`, from `services/maths/app/templates/gcse_chemistry_volumes.py`.
  Find the concentration in g/dm³ or the mass of solute, converting cm³ to dm³ first
  (difficulty 3, two marks). Relies on `gcse-chemistry-result-concentration-mass` and
  `gcse-chemistry-result-dm3-cm3` (its first use). Concentration 2 to 80 g/dm³ (even), volume
  100 to 500 cm³ in fifties, mass more than 1 g and at most 40 g with at most one decimal
  place (lead, 2026-12-16: whole or one decimal place where possible, never more than two);
  nothing rounded. A third template asks for the volume in cm³ (5 draft items, difficulty 3,
  two marks; the unit wanted is in the ending only), so the family is 3 templates and 15
  items. The same family in mol/dm³ (leaf 7.5.1, Higher, separate sciences only; family
  `molar-concentration-volume-in-cm3`): 3 templates, 15 draft items, difficulty 3, two marks;
  amounts of solute may have two decimal places, concentrations one, volumes are whole
  numbers of cm³ (lead's ruling, 2026-12-16). In this family no item of a template shares
  one given number with another while the other is a whole multiple (lead, 2026-12-16). Chemistry has 122
  calculation items. The owner approved all 30 on 2026-12-29 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.
  Tier change (owner, 2026-12-30): **finding the mass of solute in g/dm³ is for both tiers.** Its 10
  items (5 with the volume in dm³, 5 in cm³) moved from DfE-C7.3.5 (Higher) to DfE-C7.7.3, "Changing the
  subject of an equation" (both tiers), with the same words, numbers and answers. Finding the
  concentration or the volume, and everything in mol/dm³, stay Higher. Reason: the owner checked the exam board's published page by hand on 2026-12-30 and reported that only the explaining point is marked Higher there.
- GCSE Chemistry fact rows (S8, 2026-12-10): `content/fact-tables/gcse-chemistry.json` holds 56
  draft rows behind the hand-written questions (31 to 143, approved by the owner, model and quote checks still to run) and 29 rows on the curriculum route, signed off by the owner on 2026-12-10 and verified (21 formulas under DfE-C3.1.1 and 8 balanced equations
  under DfE-C3.1.3). All 29 passed the two-model check the lead ran on 2026-12-10 (spend in
  `docs/drafts/chemistry-fact-rows.spend.json`) and the quote check of their DfE line. A thirtieth
  row, on hydrochloric acid, failed one model and was dropped by the owner. The owner approved rows 1-21 and 23-30 as worded (2026-12-10, recorded by the lead as a
  `human-approval` check on each); the relative formula mass templates use the 21 formula rows and the atom economy templates the 8 equations (2026-12-11). Ethanol is written C2H5OH;
  marking must accept C2H6O as the same formula (owner's note). A compound's name, formula or balanced equation is a
  fact that needs a source and the owner's approval (lead's ruling 2026-12-10).
- GCSE Biology tree (S8, 2026-12-08): `content/topic-trees/gcse-biology-aqa.json`, subject
  `gcse-biology` (AQA 8461, both tiers, one tree): 7 topics, 144 leaves, 21 Higher only, 1 part
  Higher, 36 separate-only, 1 Combined-only; all 144 DfE quotes exact. Draft; tier flags
  provisional. The DfE combined document has one biology maths bullet (percentiles, under
  Ecosystems) with no twin under Ecosystems in the single-science document. Since 2026-12-09 it
  is leaf `gcse-biology-6-6-7`, marked `combined_only` and quoted from the combined document
  (page 15), which the tree names as `combined_specification`; the separate Biology view does
  not show it.
  Across the three trees: 427 leaves, 67 Higher only, 7 part Higher, 115 separate-only.
- GCSE Physics equations (S8, 2026-12-08): `content/standard-results/gcse-physics.json` holds the
  28 equations of DfE Appendix 1 as quote-route standard results (19 recalled, 9 selected from a
  list); all 28 DfE quotes exact; statements restate the DfE line and add nothing. Four are
  Higher only by the DfE's underlining (momentum, force on a conductor, transformer turns ratio,
  pressure due to a column of liquid); five are not in the combined-science appendix (moment,
  pressure, transformer turns ratio, gas pressure x volume, liquid column pressure). The two-run
  "quote states the result" check passed for all 28 (2026-12-08, about $0.09). The owner then
  asked for "Weight" and "gravitational field strength (g)" in three statements (gravity force,
  gravitational potential energy, liquid column pressure); each was re-checked against its
  unchanged DfE quote and passed both runs. The owner signed off all 28 on 2026-12-08 (recorded
  by the lead as a `human-approval` check on each); all 28 are verified.
- GCSE Physics Newton's laws (S8, 2026-12-23): the first and third laws are definition results
  (decision 0008), `gcse-physics-result-newton-first-law` and `-newton-third-law`, in the words the
  owner approved on 2026-12-23; the DfE document names the laws but does not state them. Every
  question on DfE-P3.2.1 or P3.2.4 relies on them. That approval is recorded as a `human-approval`
  check on each, so both are verified. Do not reword them without the owner.
- GCSE Physics light, colour and radiation (S8, 2026-12-29): 17 draft items in
  `content/items/gcse-physics/light/` on leaves `gcse-physics-5-3-1` (6), `-5-4-1` (4), `-5-5-1` (3) and
  `-5-5-2` (4, Higher only), all separate-only, reworked from pull request 1131.
  The owner approved all 17 and the four definition results they rest on, on 2026-12-29; the definitions stay
  drafts until the quote check has been run:
  `gcse-physics-result-reflection-and-refraction`, `gcse-physics-result-convex-and-concave-lenses`,
  `gcse-physics-result-colour-of-objects` and `gcse-physics-result-radiation-and-temperature`. The quote
  checker still has to be run on them.
- GCSE Physics scalars and vectors (S8, 2026-12-23): `gcse-physics-result-scalars-and-vectors` is a
  definition result (decision 0008) in the owner's exact words of 2026-12-23; the DfE document names
  the distinction but does not define it. The owner's sign-off is recorded as a `human-approval`
  check, so it is verified. Do not reword it without the owner.
- GCSE Physics waves in matter (S8, 2026-12-29): 13 draft items in `content/items/gcse-physics/waves/` on
  leaves `gcse-physics-4-1-1` (5), `-4-1-2` (4) and `-4-1-3` (4), all in Combined Science too, reworked from
  pull request 1131. They rest on two more definition results, `gcse-physics-result-wave-quantities` and `gcse-physics-result-transverse-and-longitudinal`.
  The owner approved all 13 and both definitions on 2026-12-29. The definitions stay drafts until the quote
  checker has been run on them.
- GCSE Physics stopping distance (S8, 2026-12-23): `gcse-physics-result-thinking-distance`,
  `-braking-distance` and `-stopping-distance` are verified definition results (decision 0008) in the
  owner's exact words. Thinking distance covers the whole reaction time, from seeing the hazard. Do
  not reword them without the owner.
- GCSE Physics deceleration (S8, 2026-12-15): `gcse-physics-result-deceleration` is a draft
  definition-route standard result: "When an object slows down, its acceleration in the direction
  it is moving is negative. Its deceleration is the size of that acceleration, written as a
  positive number: an acceleration of −4 m/s² is a deceleration of 4 m/s²." The DfE subject
  content names decelerations (page 37) but does not define the term, so the row rests on that
  bullet (quote check exact) and needed the owner's individual approval (decision 0008); the owner
  approved it as worded on 2026-12-15 (a `human-approval` check), so it is verified. The physics
  file is 29 results, all verified. Braking questions can now rely on it; marking of a negative
  deceleration follows the owner's ruling of 2026-12-15 (F53).
- GCSE Physics circuits and mains (S8, 2026-12-29): 13 draft items in
  `content/items/gcse-physics/circuits/` on leaves `gcse-physics-6-2-1` (5), `-6-3-1` (4) and `-6-3-2` (4),
  all in Combined Science too, reworked from pull request 1131. The owner approved all 13 and the
  three definition results behind them on 2026-12-29; the definitions stay drafts until the quote check has
  been run: `gcse-physics-result-series-and-parallel`,
  `gcse-physics-result-direct-and-alternating` and `gcse-physics-result-mains-wires`. The quote checker still
  has to be run on them.
- GCSE Physics braking questions (S8, 2026-12-15): a car that brakes to rest with uniform
  deceleration, from `services/maths/app/templates/gcse_physics_braking.py` on leaf
  `gcse-physics-3-4-4`, relying on `gcse-physics-result-uniform-acceleration` and
  `gcse-physics-result-deceleration`. 2 templates, 10 draft items (the owner approved all 10 on
  2026-12-15, a `human-approval` check on each; they stay draft until the rest of the verification
  pipeline runs), look-alike family
  `braking-to-rest`: the distance the car travels while braking (difficulty 3, two marks) and
  the initial velocity by an exact square root (4, three marks). Initial velocity 4 to 30 m/s,
  deceleration 1 to 8 m/s² given as a positive number, distance 4 to 200 m, whole numbers,
  nothing rounded; no zero or minus sign in a question; no answer is 2 or a number its question
  gives; answers within a template all differ; no question is another of the family run
  backwards (a later template refuses the number pairs earlier items use); a deceleration
  appears in at most two of a template's items. Owner ruling (2026-12-15, relayed by the
  lead): where a question asks for "the deceleration", 4 m/s² is right and −4 m/s² is also
  right, with the note "A deceleration is written as a positive number: 4 m/s², not −4 m/s².";
  a positive answer is required only where the question asks for the magnitude or size.
  Third template (after F53): find the deceleration (difficulty 3, two marks, 5 draft items;
  the owner approved all 5 on 2026-12-15, a `human-approval` check on each; they stay draft
  until the rest of the verification pipeline runs; the family is 3 templates, 15 items). The stored answer is positive and
  `answer.also_accept` lists its negative with that note; no question asks for a magnitude or
  size. `packages/core/src/s8-physics-marking.test.ts` pins it: 4 right with no note, −4
  right with the note, a negative distance wrong.
- GCSE Physics magnetism (S8, 2026-12-29): 12 draft items in `content/items/gcse-physics/magnetism/` on
  leaves `gcse-physics-7-1-1` (4), `-7-2-3` (4, Higher only) and `-7-3-2` (4, Higher only, separate-only),
  reworked from pull request 1131. The owner approved all 12 and the three definition results behind them
  on 2026-12-29; the definitions stay drafts until the quote check has been run: `gcse-physics-result-magnets`, `gcse-physics-result-motor-effect` and
  `gcse-physics-result-transformers`. The quote checker still has to be run on them.
- GCSE Physics slowing-down questions (S8, 2026-12-15): a car that slows from one velocity to
  another without stopping, from `services/maths/app/templates/gcse_physics_slowing.py` on
  leaf `gcse-physics-3-4-4`, relying on `gcse-physics-result-uniform-acceleration` and
  `gcse-physics-result-deceleration`. 3 templates, 15 draft items, look-alike family
  `slowing-down`: the distance (difficulty 3), the deceleration (3; stored positive, its
  negative also accepted with the note) and the final velocity by an exact square root (4,
  three marks). Initial velocity 6 to 30 m/s, final velocity 2 m/s or more and at least 2 m/s
  lower, deceleration 1 to 8 m/s², distance 4 to 200 m, whole numbers, nothing rounded. The
  braking rules apply, and (lead, 2026-12-15) no question uses an (initial velocity,
  deceleration) pair that a braking item uses. The owner approved all 15 on 2026-12-16 (a `human-approval` check on each);
  they stay draft until the rest of the verification pipeline runs.
- GCSE Physics pressure and particles (S8, 2026-12-29): 15 draft items in
  `content/items/gcse-physics/pressure-and-particles/` on DfE-P2.3.2 (3, separate-only), 2.3.3 (5, Higher
  and separate-only), 8.2.2 (4), 8.2.3 (3), reworked from pull request 1131. The owner approved all 15
  and the four definition results behind them on 2026-12-29; the definitions stay drafts until the quote
  check has been run:
  `gcse-physics-result-atmospheric-pressure`, `gcse-physics-result-liquid-pressure-and-floating`,
  `gcse-physics-result-heat-capacity-and-latent-heat`, `gcse-physics-result-gas-temperature-and-pressure`.
  The quote checker still has to be run on them.
- GCSE Physics speeding up, find the initial velocity (S8, 2026-12-16): a fourth way of asking
  in the family `speeding-up-three-ways` (the name is historical and kept so the fifteen
  approved items are untouched): 1 template, 5 draft items (the owner approved all 5 on
  2026-12-23, a `human-approval` check on each; they stay draft until the rest of the
  verification pipeline runs), exact square root, difficulty 4,
  three marks, relying on `gcse-physics-result-uniform-acceleration`
  (`INITIAL_TEMPLATES` in `gcse_physics_motion.py`). The newer rules apply to this template
  only, and it never repeats the numbers of an earlier item of the family or mirrors a
  slowing-down item. Two approved items of the family share their numbers (find-distance-03
  and find-final-velocity-03: 3 m/s, 7 m/s, 5 m/s², 4 m); they predate the rule and are left
  as approved.
- GCSE Physics atoms and radioactivity (S8, 2026-12-29): 14 draft items in
  `content/items/gcse-physics/atoms-and-radioactivity/` on DfE-P9.1.4 (4), 9.2.5 (4), 9.2.6 (3), 9.5.2 (3,
  Higher only), reworked from pull request 1131. The owner approved all 14 and the three definition
  results behind them on 2026-12-29; the definitions stay drafts until the quote check has been run:
  `gcse-physics-result-penetration-of-radiation`,
  `gcse-physics-result-contamination-and-irradiation`, `gcse-physics-result-half-life-and-activity`. The
  quote checker still has to be run on them.
- GCSE Physics weight questions (S8, seventh batch, 2026-12-15): weight = mass × gravitational
  field strength on leaf `gcse-physics-2-1-2`, asked three ways (3 templates, 15 draft items,
  look-alike family `weight-three-ways`), relying on `gcse-physics-result-gravity-force`. The
  question gives the field strength as a whole number of N/kg for "a planet's surface"; no real
  planet is named, because a planet's value would be a new fact needing its own source. The
  units checker knows `gravitational_field_strength` (N/kg, the same dimension as acceleration).
- GCSE Physics space (S8, 2026-12-29): 13 draft items in `content/items/gcse-physics/space/` on DfE-P10.1.2
  (4, Higher only), 10.1.3 (4), 10.2.1 (5), reworked from pull request 1131. The owner approved all 13
  and the three definition results behind them on 2026-12-29; the definitions stay drafts until the quote check has been run:
  `gcse-physics-result-circular-orbits`, `gcse-physics-result-life-of-a-stable-star`,
  `gcse-physics-result-red-shift-and-the-big-bang`. The quote checker still has to be run on them.
- GCSE Physics efficiency questions (S8, 2026-12-15): efficiency = output energy transfer ÷
  input energy transfer on leaf `gcse-physics-1-2-4`, asked three ways (3 templates, 15 draft
  items, family `efficiency-three-ways`), relying on `gcse-physics-result-efficiency`. The
  efficiency is a decimal from 0.1 to 0.9 with no unit (not a percentage): that answer has no
  unit and no units check, and the question ends "Give your answer as a decimal." Energies are
  whole joules; the input is a multiple of 10 J. The leaf declares its learning points, so the
  items use `gcse-physics-1-2-4-lp-core`.
- GCSE Physics power from current and resistance (S8, 2026-12-15): power = current² ×
  resistance, the second form of the DfE electrical power line, on leaf `gcse-physics-6-4-1`
  (both tiers), relying on `gcse-physics-result-electrical-power`. The squared-term template
  (`gcse_physics_squares.py`) takes `half=False` for y = b² × a (`WHOLE_SQUARES`,
  `WHOLE_TEMPLATES`, built last in the physics course). 3 templates, 15 draft items, one
  look-alike family `power-current-squared-three-ways`: find the power (difficulty 2), the
  resistance (3) or the current by an exact square root (4, three marks). Current 2 to 10 A,
  resistance 2 to 40 Ω, whole numbers only, power at most 4000 W, nothing rounded. The 30
  items with a half were not changed. Lead ruling (2026-12-15): no answer may equal a number
  given in its question (the current and the resistance are never the same number), and the
  answers within a template are all different (`Template.distinct_answers` in
  `services/maths/app/templates/core.py`: the generator skips a seed whose answer repeats an
  earlier item's; off by default, so no other template changes). The owner approved all 15 on 2026-12-15 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.
- GCSE Physics uniform-acceleration questions (S8, 2026-12-15): final velocity² − initial
  velocity² = 2 × acceleration × distance, from
  `services/maths/app/templates/gcse_physics_motion.py` on leaf `gcse-physics-3-4-4` (both
  tiers), relying on `gcse-physics-result-uniform-acceleration`. Two look-alike families of
  three templates each (6 templates, 30 draft items): a car that starts from rest
  (`speeding-up-from-rest-three-ways`, difficulty 2, 2, 3, up to 30 m/s) and a car already
  moving that speeds up by at least 2 m/s (`speeding-up-three-ways`, difficulty 3, 3, 4, 2 to
  10 m/s rising to at most 20 m/s). Each asks for the acceleration (1 to 5 m/s²), the distance
  (a whole number of metres, 4 to 200) or the final velocity (an exact square root, three
  marks). Whole numbers only, nothing rounded, and no answer is 2 (every hint shows the 2 of
  the equation). Braking and finding the initial velocity were added later, as their own
  templates (see the entries above).
- GCSE Physics forces and graphs (S8, 2026-12-29): 10 draft items in
  `content/items/gcse-physics/forces-and-graphs/` on DfE-P2.1.3 (5, Higher only), 3.4.3 (5, Higher only),
  reworked from pull request 1131.
  The owner approved all 10 and the two definition results behind them on 2026-12-29; the definitions stay
  drafts until the quote check has been run: `gcse-physics-result-free-body-diagrams`,
  `gcse-physics-result-area-under-a-velocity-time-graph`. The quote checker still has to be run on them.
- GCSE Physics static electricity and the grid (S8, 2026-12-29): 15 draft items in
  `content/items/gcse-physics/static-and-the-grid/` on DfE-P6.4.2 (3), 6.4.3 (4), 6.5.1 (4, separate Physics only),
  6.5.2 (4, separate Physics only). The owner approved all 15 and the four definition results behind them on
  2026-12-30; the definitions stay drafts until the quote check has been run:
  `gcse-physics-result-domestic-devices`, `gcse-physics-result-efficient-transmission`,
  `gcse-physics-result-static-electricity`, `gcse-physics-result-electric-fields`. The quote checker still
  has to be run on them.
- GCSE Physics magnetic fields and motors (S8, 2026-12-30): 15 draft items in
  `content/items/gcse-physics/magnetic-fields-and-motors/` on DfE-P7.1.2 (3), 7.1.3 (3), 7.2.1 (3), 7.2.2
  (3), 7.2.5 (3, Higher only). The owner approved all 15 and the five definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run: `gcse-physics-result-magnetic-fields`,
  `gcse-physics-result-compasses-and-the-earth`, `gcse-physics-result-field-around-a-wire`,
  `gcse-physics-result-solenoids`, `gcse-physics-result-electric-motors`. The quote checker still has to be
  run on them.
- GCSE Physics induction and sound devices (S8, 2026-12-30): 11 draft items in
  `content/items/gcse-physics/induction-and-sound-devices/` on DfE-P7.3.1 (7, Higher and separate Physics
  only), 7.4.1 (4, Higher and separate Physics only). The owner approved all 11 and the three definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run: `gcse-physics-result-induced-potential-difference`,
  `gcse-physics-result-alternators-and-dynamos`, `gcse-physics-result-microphones-and-loudspeakers`. The
  quote checker still has to be run on them.
- GCSE Physics density and changes of state (S8, 2026-12-30): 12 draft items in
  `content/items/gcse-physics/density-and-changes-of-state/` on DfE-P8.1.1 (4), 8.1.2 (4), 8.2.1 (4). The owner approved all 12 and the three definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run:
  `gcse-physics-result-density-and-states-of-matter`, `gcse-physics-result-changes-of-state`,
  `gcse-physics-result-heating-a-system`. The quote checker still has to be run on them.
- GCSE Physics compressing gases (S8, 2026-12-30): 9 draft items in
  `content/items/gcse-physics/compressing-gases/` on DfE-P8.3.1 (3, separate Physics only), 8.3.2 (3,
  separate Physics only), 8.3.3 (3, Higher and separate Physics only). The owner approved all 9 and the three definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run: `gcse-physics-result-compressing-gases`,
  `gcse-physics-result-gas-volume-and-pressure`, `gcse-physics-result-doing-work-on-a-gas`. The quote
  checker still has to be run on them.
- GCSE Physics models of the atom (S8, 2026-12-30): 14 draft items in
  `content/items/gcse-physics/models-of-the-atom/` on DfE-P9.1.1 (3), 9.1.2 (3), 9.1.3 (4), 9.1.5 (4). The owner approved all 14 and the three definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run:
  `gcse-physics-result-sizes-of-atoms`, `gcse-physics-result-atomic-models`,
  `gcse-physics-result-representing-isotopes`. The quote checker still has to be run on them.
- GCSE Physics radioactive decay (S8, 2026-12-30): 18 draft items in
  `content/items/gcse-physics/radioactive-decay/` on DfE-P9.2.1 (3), 9.2.2 (4), 9.2.3 (3), 9.5.1 (4), 9.2.4
  (4). The owner approved all 18 and the four definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run:
  `gcse-physics-result-electrons-and-radiation`, `gcse-physics-result-nuclear-emissions`,
  `gcse-physics-result-balancing-decay-equations`, `gcse-physics-result-half-life-and-randomness`. The quote
  checker still has to be run on them.
- GCSE Physics uses of radiation, fission and fusion (S8, 2026-12-30): 14 draft items in
  `content/items/gcse-physics/uses-of-radiation-fission-and-fusion/` on DfE-P9.3.1 (3), 9.3.2 (3), 9.4.1
  (4), 9.4.2 (4). The owner approved all 14 and the four definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run: `gcse-physics-result-half-life-and-hazard`, `gcse-physics-result-radiation-in-medicine`,
  `gcse-physics-result-nuclear-fission`, `gcse-physics-result-nuclear-fusion`. The quote checker still has
  to be run on them.
- GCSE Physics waves at boundaries (S8, 2026-12-30): 13 draft items in
  `content/items/gcse-physics/waves-at-boundaries/` on DfE-P4.2.1 (3, separate Physics only), 4.2.2 (3,
  Higher and separate Physics only), 4.2.3 (4, Higher and separate Physics only), 4.3.2 (3, separate Physics
  only). The owner approved all 13 and the four definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run:
  `gcse-physics-result-waves-at-boundaries`, `gcse-physics-result-sound-and-hearing`,
  `gcse-physics-result-waves-for-detection`, `gcse-physics-result-sound-changing-medium`. The quote checker
  still has to be run on them.
- GCSE Physics light and the spectrum (S8, 2026-12-30): 15 draft items in
  `content/items/gcse-physics/light-and-the-spectrum/` on DfE-P5.1.1 (3), 5.2.1 (3, Higher only), 5.2.3 (3),
  5.6.1 (3), 5.6.2 (3, separate Physics only). The owner approved all 15 and the four definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run: `gcse-physics-result-light-as-a-wave`,
  `gcse-physics-result-wavelength-and-materials`, `gcse-physics-result-radiation-from-atoms-and-nuclei`,
  `gcse-physics-result-drawing-ray-diagrams`. The quote checker still has to be run on them.
- GCSE Physics levers, vectors and motion graphs (S8, 2026-12-30): 13 draft items in
  `content/items/gcse-physics/levers-vectors-and-motion-graphs/` on DfE-P2.4.2 (4, separate Physics only),
  2.5.1 (4, Higher only), 3.4.2 (5). The owner approved all 13 and the three definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run: `gcse-physics-result-levers-and-gears`,
  `gcse-physics-result-vector-diagrams`, `gcse-physics-result-reading-motion-graphs`. The quote checker
  still has to be run on them.
- GCSE Physics circuits and the solar system (S8, 2026-12-30): 12 draft items in
  `content/items/gcse-physics/circuits-and-the-solar-system/` on DfE-P6.2.2 (4), 6.6.2 (4), 10.1.1 (4,
  separate Physics only). The owner approved all 12 and the three definition results behind them on 2026-12-30; the definitions stay drafts until the quote check has been run: `gcse-physics-result-series-circuits-and-components`,
  `gcse-physics-result-graphs-of-components`, `gcse-physics-result-the-solar-system`. The quote checker
  still has to be run on them.
- GCSE Physics squared-term questions (S8, 2026-12-15): equations of the form y = 0.5 × a × b²
  come from `services/maths/app/templates/gcse_physics_squares.py`, three templates per relation
  (find y, difficulty 2; find a, 3; find b by an exact square root, 4, three marks), one
  look-alike family per relation. The root is exact by construction (b is a parameter), only the
  positive root is asked for, nothing is rounded, and a relation whose result could need more
  than two decimal places is refused when declared. First relation: kinetic energy = 0.5 × mass ×
  speed² on leaf `gcse-physics-1-1-1` (3 templates, 15 draft items, family
  `kinetic-energy-three-ways`, mass 2 to 20 kg, speed 2 to 12 m/s), relying on
  `gcse-physics-result-kinetic-energy`. Second relation (2026-12-15): energy transferred in
  stretching = 0.5 × spring constant × extension² on the same leaf (3 templates, 15 draft items,
  family `elastic-energy-three-ways`, difficulty 3, 4 and 4: capped at 4), relying on
  `gcse-physics-result-elastic-energy`; extension 0.1 to 0.4 m, spring constant 40 to 400 N/m in
  forties, so the energy ends within one decimal place. A relation that could have one half as
  an answer is refused, because every hint shows the 0.5 of the equation.
- GCSE Physics equal-products questions (S8, 2026-12-23): DfE equations of the form a × b = c × d
  come from `services/maths/app/templates/gcse_physics_balances.py`: transformer power on
  the Higher learning point of leaf `gcse-physics-6-4-3` (Higher, separate and Combined: owner,
  2026-12-23; the DfE lists it for both courses), transformer turns on leaf `gcse-physics-7-5-1`
  (Higher, separate-only) and pressure × volume
  for a gas on leaf `gcse-physics-8-3-2` (separate-only, both tiers). Each of the four quantities
  is asked for in its own situation, 2 questions each: 12 templates, 24 draft items (the owner
  approved all 24 on 2026-12-23, a `human-approval` check on each; they stay draft until the rest
  of the verification pipeline runs), look-alike
  families `transformer-power-four-ways`, `transformer-turns-four-ways` and
  `gas-pressure-volume-four-ways`. A transformer power question always says the transformer is
  100% efficient; a gas question always says that no gas escapes and the temperature stays the
  same. A number of turns has the unit "turns", which may be left off. With these, all 28 DfE
  physics equations have questions, on 23 of the 123 physics leaves.
- GCSE Physics understanding questions (S8, from 2026-12-23) are written by hand, not from templates,
  one small set per tree section. Every learning point needs at least 3 of them, because the bank
  must have a similar question to follow a missed one. Each rests on an exact official quote; a
  topic without a source is left out and logged in `docs/sourcing/gcse-sciences-aqa.md`. At most
  half of a set is multiple choice.
  - Set 1a, energy stores: 9 draft items in `content/items/gcse-physics/energy/`, three each on
    leaves `gcse-physics-1-1-2`, `-1-1-4` and `-1-1-5` (the owner approved all 9 on 2026-12-23, a
    `human-approval` check on each; they stay draft until the rest of the verification pipeline
    runs). A purely multiple-choice question is worth 1 mark (owner, 2026-12-23).
  - Set 1b, energy transfers: 15 draft items in the same folder on leaves `gcse-physics-1-2-1` (3),
    `-1-2-2` (3), `-1-2-3` (6) and `-1-2-4` (3 Higher
    questions; calculating efficiency itself is for both tiers). The owner approved all 15 on
    2026-12-23, a `human-approval` check on each; they stay draft until the rest of the
    verification pipeline runs.
  - Set 2, energy resources and choosing equations: 13 draft items in
    `content/items/gcse-physics/energy-resources/` on leaves `gcse-physics-1-2-5` (3), `-1-2-6` (4),
    `-1-3-1` (3) and `-2-5-2` (3). The owner approved all 13 on 2026-12-23, a `human-approval`
    check on each; they stay draft until the rest of the verification pipeline runs.
  - Set 3, forces and Newton's laws: 15 draft items in `content/items/gcse-physics/forces/` on
    leaves `gcse-physics-2-1-1`, `-2-1-4`, `-3-2-1`, `-3-2-3` (Higher) and `-3-2-4`, three each.
    The owner approved all 15 on 2026-12-27, a `human-approval` check on each; they stay draft until
    the rest of the verification pipeline runs. With these, 38 of the 123 physics leaves have
    questions.
  - Set 4a, scalars, vectors and circular orbits: 6 draft items in
    `content/items/gcse-physics/motion/` on leaves `gcse-physics-3-1-1` (3) and `-3-1-3` (3, Higher).
    The owner approved all 6 on 2026-12-27, a `human-approval` check on each; they stay draft until
    the rest of the verification pipeline runs. With these, 40 of the 123 physics leaves have questions.
    On 2026-12-29 the owner asked for compass directions to be taken out of the two orbit questions
    (`-3-1-3-0102` and `-0103`): there is no north in space. 0102 now asks for up, down, left or
    right on its diagram. The owner approved the new wording and diagrams the same day.
  - Set 4b, describing motion: 12 draft items in `content/items/gcse-physics/motion/` on leaves
    `gcse-physics-3-1-2` (6), `-3-1-4` (3) and `-3-4-1` (3). The owner approved all 12 on
    2026-12-29, a `human-approval` check on each; they stay draft until the rest of the verification
    pipeline runs. With these, 43 of the 123 physics leaves have questions. Typical values used: free fall about
    9.8 m/s² (9.6 to 10 is marked right), walking about 1.3 m/s, cycling 4.5 to 6.7 m/s.
  - Set 5a, road safety: 12 draft items in `content/items/gcse-physics/road/` on leaves
    `gcse-physics-3-3-1` (3), `-3-3-2` (3) and `-3-3-3` (6, three on its Higher learning point).
    The owner approved all 12 on 2026-12-29, a `human-approval` check on each; they stay draft until
    the rest of the verification pipeline runs. With these and the sets reworked
    from pull request 1131, 76 of the 123 physics leaves have questions. Wet roads: stopping distances at least double, a rule the
    question itself states. Alcohol: slows reactions, nothing more is claimed.
    Estimating a force is only on the Higher learning point, as the DfE marks it. "Thinking
    distance" and "braking distance" are not used until their definitions are recorded as approved.
  - Set 5b, road estimates: 12 draft items in `content/items/gcse-physics/road/` on leaves
    `gcse-physics-3-4-5` to `-3-4-8`, three each, all separate-only.
    The owner approved all 12 on 2026-12-30, a `human-approval` check on each; they stay draft until
    the rest of the verification pipeline runs. With these and every other set so far, all 123 physics leaves have questions. Every value a question needs is given in
    it, so nothing typical has to be recalled.
- GCSE Chemistry questions written by hand (from 2026-12-29) rework the 55 chemistry drafts of pull
  request 1131 in small sets, under the same rules as the biology sets. A fact the DfE line does not
  state goes in as a draft row of the chemistry fact table for the owner to approve.
  `scripts/content/gcse-chemistry-set.mjs` holds the checks every chemistry set runs.
  - Set 1, atomic structure: 16 draft items in `content/items/gcse-chemistry/atomic-structure/` on
    leaves `gcse-chemistry-1-1-1` (3), `-1-1-3` (4), `-1-1-4` (3) and `-1-1-5` (6), with fact rows 31 to 42. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 2, the Periodic Table: 13 draft items in `content/items/gcse-chemistry/periodic-table/` on
    leaves `gcse-chemistry-1-2-2` (4) and `-1-2-6` (9), with fact rows 43 to 53. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 3, bonding: 18 draft items in `content/items/gcse-chemistry/bonding/` on leaves
    `gcse-chemistry-2-2-1` (3), `-2-2-2` (6) and `-2-2-5` (9), with fact rows 54 to 70. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 4, structures and states: 15 draft items in `content/items/gcse-chemistry/structures/` on
    leaves `gcse-chemistry-2-1-1`, `-2-1-2` (Higher), `-2-3-1`, `-2-3-3` and `-2-4-2` (separate Chemistry
    only), three each, with fact rows 71 to 86. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 5, acids and gases: 19 draft items in `content/items/gcse-chemistry/acids-and-gases/` on
    leaves `gcse-chemistry-3-2-1` (4), `-3-1-5`, `-3-3-2`, `-3-3-5`, `-3-3-7` (Higher) and `-3-4-1`
    (3 each), with fact rows 87 to 94. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 6, electrolysis and redox: 12 draft items in
    `content/items/gcse-chemistry/electrolysis-and-redox/` on leaves `gcse-chemistry-3-5-2`,
    `-3-5-4`, `-3-6-1` and `-3-6-2` (Higher), three each, with fact rows 95 to 99. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 7, energy changes: 12 draft items in `content/items/gcse-chemistry/energy-changes/` on leaves
    `gcse-chemistry-4-1-1`, `-4-1-3`, `-4-1-4` (Higher) and `-4-3-1` (separate Chemistry only), three
    each, with fact rows 100 to 104. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 8, rates and equilibrium: 12 draft items in
    `content/items/gcse-chemistry/rates-and-equilibrium/` on leaves `gcse-chemistry-5-1-4`, `-5-1-5`,
    `-5-1-8` and `-5-2-2`, three each, with fact rows 105 to 109. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 9, organic chemistry: 12 draft items in `content/items/gcse-chemistry/organic-chemistry/`
    on leaves `gcse-chemistry-4-2-1`, 3; `gcse-chemistry-6-1-1` (separate Chemistry only), 3;
    `gcse-chemistry-6-3-1` (separate Chemistry only), 3; `gcse-chemistry-6-3-3` (Higher, separate
    Chemistry only), 3, with fact rows 110 to 120. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 10, chemical analysis: 15 draft items in `content/items/gcse-chemistry/chemical-analysis/`
    on leaves `gcse-chemistry-7-1-3`, 3; `gcse-chemistry-7-1-4`, 3; `gcse-chemistry-7-1-5`, 3;
    `gcse-chemistry-7-1-7`, 3; `gcse-chemistry-7-2-2`, 3, with fact rows 121 to 132. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
  - Set 11, the atmosphere and water: 11 draft items in
    `content/items/gcse-chemistry/atmosphere-and-water/` on leaves `gcse-chemistry-9-2-1`, 3;
    `gcse-chemistry-9-3-1`, 5; `gcse-chemistry-9-4-1`, 3, with fact rows 133 to 143. The owner approved both on 2026-12-29; they stay draft until the model and quote checks run.
- GCSE Biology questions (lead, from 2026-12-27) are written by hand in small sets, some reworked from
  drafts made with another AI tool (pull request 1131, which is not merged: the owner decided on
  2026-12-27 to fix its science and French questions and leave out its other five subjects). They
  rest on owner-approved rows of the biology fact table, named in `relies_on_facts` and pinned; the
  DfE line is cited for the question only. A leaf that needs a held row waits. The physics rules
  apply: at least 3 questions for each learning point, at most half multiple choice, 1 mark each for
  those, and a mark scheme for any calculation worth more than 1 mark.
  - Set 1, cells and cell division: 12 draft items in `content/items/gcse-biology/cells/` on leaves
    `gcse-biology-1-1-1`, `-1-1-2`, `-1-2-1` and `-1-2-4`, three each. The owner
    approved all 12 on 2026-12-27, a `human-approval` check on each; they stay draft until the rest
    of the verification pipeline runs. All four leaves are in Combined Science too, so a Combined pupil gets the same items;
    no copies are kept under `gcse-combined-science`.
  - Set 2, cancer, meiosis, enzymes and respiration: 12 draft items in
    `content/items/gcse-biology/enzymes/` on leaves `gcse-biology-1-2-3`, `-1-2-6`, `-1-3-1` and
    `-1-3-3`, three each. The owner approved all 12 on 2026-12-27 with wording changes, a
    `human-approval` check on each; they stay draft until the rest of the verification pipeline runs. All four leaves are in Combined Science too.
  - Set 3, transport, exchange surfaces, the heart and blood: 12 draft items in
    `content/items/gcse-biology/transport/` on leaves `gcse-biology-2-1-1`, `-2-2-1`, `-2-3-1` and
    `-2-3-2`, three each. The owner approved all 12 on 2026-12-27 with changes, a `human-approval`
    check on each; they stay draft until the rest of the verification pipeline runs. All four leaves are in Combined Science too.
  - Set 4, plant transport, and substances moved into and out of organisms: 15 draft items in
    `content/items/gcse-biology/plants/` on leaves `gcse-biology-2-2-2` and `-2-4-1` to `-2-4-4`, three
    each. The owner approved all 15 on 2026-12-27 with changes, a `human-approval` check on each; they
    stay draft until the rest of the verification pipeline runs. All five leaves are in Combined Science too. The four draft
    transpiration rows (2-4-3-001, 2-4-4-003 to -005) are not used. Three points from the owner's review
    (sucrose, wider stomata, humidity) still need verified rows: see `docs/sourcing/gcse-sciences-aqa.md`.
  - Set 5, health, infection and the body's defences: 15 draft items in
    `content/items/gcse-biology/infection/` on leaves `gcse-biology-3-1-1`, `-3-1-2`, `-3-2-1`, `-3-2-3`
    and `-3-2-4`, three each. The owner approved all 15 on 2026-12-27 with changes, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs. All five leaves are in Combined Science
    too. Vaccines, medicines and named human infections wait: those rows are held (NHS terms).
  - Set 6, cell processes: 15 draft items in `content/items/gcse-biology/cell-processes/` on leaves
    `gcse-biology-1-1-3` (separate Biology only), `-1-2-2`, `-1-2-5`, `-1-3-2` and `-1-3-4`, three each,
    approved by the owner on 2026-12-27 with changes, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs. The last four leaves are in Combined Science too.
  - Set 7, defences: 18 draft items in `content/items/gcse-biology/defences/` on leaves
    `gcse-biology-3-1-3` (Combined Science too), `-3-2-7` and `-3-2-8` (separate Biology only), and
    `-3-2-5`, `-3-2-6` and `-3-2-9` (separate Biology, Higher only), three each, approved by the owner on 2026-12-28 with changes, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs.
  - Set 8, coordination: 12 draft items in `content/items/gcse-biology/coordination/` on leaves
    `gcse-biology-4-1-1` and `-4-1-2` (Combined Science too), and `-4-1-3` and `-4-1-4` (separate Biology
    only), three each, approved by the owner on 2026-12-29, a `human-approval` check on each; they stay
    draft until the rest of the verification pipeline runs.
  - Set 9, photosynthesis: 10 draft items in `content/items/gcse-biology/photosynthesis/` on leaves
    `gcse-biology-5-1-1` and `-5-1-2` (three each) and `-5-1-3` (four), all in Combined Science too,
    approved by the owner on 2026-12-29, a `human-approval` check on each; they stay draft until the rest of
    the verification pipeline runs.
  - Set 10, the brain and hormones: 15 draft items in `content/items/gcse-biology/brain-hormones/` on
    leaves `gcse-biology-4-1-5`, `-4-1-6`, `-4-1-7`, `-4-2-1` and `-4-2-2`, three each, approved by the
    owner on 2026-12-29, a `human-approval` check on each; they stay draft until the rest of the
    verification pipeline runs. The three brain leaves are separate Biology only; `-4-1-6`, `-4-1-7`
    and `-4-2-2` are Higher only.
  - Set 11, homeostasis and limiting factors: 6 draft items in
    `content/items/gcse-biology/homeostasis-limiting/` on leaves `gcse-biology-4-4-1` (both tiers) and
    `-5-1-4` (Higher only), three each, both in Combined Science too, approved by the
    owner on 2026-12-30, a `human-approval` check on each; they stay draft until the rest of the
    verification pipeline runs.
  - Calculations set: 12 draft items in `content/items/gcse-biology/calculations/` on leaves
    `gcse-biology-1-4-5`, `-2-5-1`, `-2-5-5` and `-5-2-5` (Higher only), three each, approved by the
    owner on 2026-12-29, a `human-approval` check on each; they stay draft until the rest of the
    verification pipeline runs. Two fact rows were added for it on 2026-12-29 (240, the inverse square law, from
    NASA; 241, percentiles, from the Treasury's Green Book). A set lists calculations that need no fact row in `noFact`.
  - `scripts/content/gcse-biology-set.mjs` holds the checks every biology set runs; a set's own test
    file gives its counts, right answers, sums and agreed wording, and whether it is approved.
- GCSE Physics questions reworked from pull request 1131 (from 2026-12-29; the owner decided to fix its
  science and French questions, and that pull request is not merged): small hand-written sets under the
  same rules as the other physics understanding sets.
  - Electromagnetic waves: 14 draft items in `content/items/gcse-physics/em-waves/` on leaves
    `gcse-physics-5-1-2` (4), `-5-1-3` (4), `-5-2-2` (3, Higher) and `-5-2-4` (3), all in Combined
    Science too. The owner approved all 14 on 2026-12-29. The quote checker still has to be run on them, and the
    uses of each group still need a source.
- GCSE French (S10, 2026-12-29): topic list `content/topic-trees/gcse-french-aqa.json` (4 units, 9
  topics) built from the DfE subject content, with AQA as a label only. Set 1, nouns and articles: 12 draft
  items in `content/items/gcse-french/nouns-articles.json`, reworked from 4 drafts in pull request 1131,
  approved by the owner on 2026-12-29; they stay draft until the rest of the verification pipeline runs. A missing accent is accepted in typed answers; a wrong article or
  ending is not. Record: `docs/sourcing/gcse-french.md`.
  - Set 2, adjectives: 12 draft items in `content/items/gcse-french/adjectives.json`, approved by
    the owner on 2026-12-29.
  - Set 3, pronouns and negatives: 12 draft items in `content/items/gcse-french/pronouns.json`, approved by
    the owner on 2026-12-29. “Y” and “en” are Higher only (provisional flag).
  - Set 4, present and future: 12 draft items in `content/items/gcse-french/present-future.json`, approved
    by the owner on 2026-12-29. “Venir de” is Higher only (provisional flag).
  - Set 5, past tenses: 12 draft items in `content/items/gcse-french/past.json`, approved by the
    owner on 2026-12-29. “Depuis” is Higher only (provisional flag).
  - Set 6, conditional, commands and passive: 12 draft items in `content/items/gcse-french/conditional.json`,
    and 3 on verbs that take “être” in `content/items/gcse-french/past-etre.json`, approved by the
    owner on 2026-12-29. “Let’s”, the passive and “avant de” are Higher only (provisional flags).
  - Set 7, vowel sounds: 12 draft items in `content/items/gcse-french/vowel-sounds.json`, approved by
    the owner on 2026-12-29. French sound questions have no audio: they compare words or ask for a spelling.
  - Set 8, consonant sounds, word families and cognates: 12 draft items in
    `content/items/gcse-french/consonant-sounds.json` and 6 in `content/items/gcse-french/word-families.json`,
    approved by the owner on 2026-12-29. “-ment” adverbs are tested for reading only, as the DfE document says.
    `scripts/content/gcse-french-set.mjs` holds the checks every French set runs.
- GCSE Physics three-factor questions (S8, 2026-12-15): equations of the form y = a × b × c come
  from `services/maths/app/templates/gcse_physics_products.py`, four templates per relation
  (find each quantity), whole numbers only, one look-alike family per relation. First relation:
  gravitational potential energy = mass × height × gravitational field strength on leaf
  `gcse-physics-1-1-1` (4 templates, 20 draft items, family `gpe-four-ways`), relying on
  `gcse-physics-result-gravitational-potential-energy`. The physics course builds both template
  lists: 113 templates, 529 draft items (with the squared-term, uniform-acceleration and equal-products lists below). Second relation (2026-12-15): change in thermal energy =
  mass × specific heat capacity × change in temperature on leaf `gcse-physics-8-4-2` (4
  templates, 20 draft items, family `heat-capacity-four-ways`), relying on
  `gcse-physics-result-specific-heat-capacity`; the specific heat capacity is a whole number of
  J/kg °C for an unnamed material, and the units checker knows `specific_heat_capacity`. One decimal place
  (2026-12-15, lead ruling): a three-factor relation may give up to two of its factors to one
  decimal place; values are exact fractions, the product always ends within two decimal places,
  nothing is rounded and no answer carries a tolerance; a relation that could need rounding is
  refused when declared; decimal relations are one difficulty step harder. Third relation
  (2026-12-15): force on a conductor = magnetic flux density × current × length on the
  Higher-only leaf `gcse-physics-7-2-4` (4 templates, 20 draft items, family
  `conductor-four-ways`), relying on `gcse-physics-result-force-on-conductor`; every question
  says the wire is at right angles to the field; realistic sizes using the decimals above (0.1
  to 0.9 T, 2 to 10 A, 0.1 to 0.9 m); the units checker knows `magnetic_flux_density` and the
  unit T. Fourth relation (2026-12-15): pressure due to a column of liquid = height ×
  density × gravitational field strength on leaf `gcse-physics-2-5-3` (Higher, separate-only;
  4 templates, 20 draft items, family `liquid-pressure-four-ways`), relying on
  `gcse-physics-result-liquid-column-pressure`; whole numbers (2 to 12 m, 800 to 1300 kg/m³, 2
  to 20 N/kg); no liquid and no planet is named.
- Physics questions that use g state its value in the question ("Use g = 10 N/kg"), never as a
  stored fact; the value is a template parameter so 9.8 can be a data change later (lead ruling
  2026-12-08; not built yet).
- GCSE Physics calculation items (S8, 2026-12-08; efficiency 2026-12-15): 315 draft template items in
  `content/items/gcse-physics/templated/` from 63 templates (`services/maths/app/templates/gcse_physics.py`,
  course `gcse-physics`, 5 per template): fourteen DfE equations of the form y = a × b or
  a = y ÷ b (force, momentum (Higher only), distance travelled, wave speed, work done, charge
  flow, potential difference, electrical power, energy transferred, power from work done,
  acceleration, density, pressure (separate-only), energy from charge flow, spring force, and potential difference and charge flow again with
  a current to one decimal place), each asked three ways (substitute, and
  rearrange for either factor). Exact values in SI units: whole numbers, or one decimal place held as exact fractions (no floats, no rounding; answers end within two decimal places, written with a leading digit and no trailing zero; decimal relations are one difficulty step harder). Each
  item cites its leaf's DfE bullet and the DfE Appendix 1 equation, names the equation's
  standard result in `relies_on` and its answer's quantity in `exact.quantity`; engine check,
  independent recheck, units check and quote check pass on all 255. Template items can now carry
  `relies_on` and `exact` (`core.make_item`). Preview: `docs/TEMPLATE_PREVIEW_PHYSICS.md`.
- AQA documents (lead ruling 2026-12-08, S8, `docs/research/aqa-terms-2026-12.md`): AQA's terms
  forbid download or storage beyond personal use and any AI-related use, so AQA documents are cited
  by location only, never quoted, and no tool fetches them: the content validator rejects a quoted
  AQA citation (by publisher or `aqa.org.uk` address) and `aqa.org.uk` is not among the quote
  checker's hosts. No content cited AQA when the rule was added.
- Specialist tools research (2026-11-25, not yet a decision): quick wins are self-hosted and free
  for paid use (KaTeX, MathLive, pint, ChemPy, RDKit, SmilesDrawer, textstat, on-device Web Speech,
  the DfE French required-words list under OGL, and public-domain set texts: all 6 AQA Shakespeare
  plays, all 7 19th-century novels and Animal Farm). Embedded third-party widgets (GeoGebra, Desmos,
  PhET) break the no-third-parties rule unless self-hosted and need commercial licences for a paid
  tier; Mathpix's terms are adults-only. Detail: `docs/research/specialist-tools-2026-11.md`.
- Question generation rules (decision 0010, owner 2026-11-26): batches made only of items from
  owner-approved templates (a `template-approval` check naming the template id and version) with
  their cross-check passed are sampled at 3%, at least 10; every other batch 10%, at least 30
  (`packages/core/src/review-sampling.ts`). Public-domain set texts count as official for
  quotations only, from one fixed edition per text; items from individually approved fact-table
  rows may be batch-sampled; board-neutral physics and chemistry calculations from DfE content
  may be built now; awrt rounding is settled; spreadsheet citations use "sheet, row, cell";
  readability (textstat) warns only, aiming at reading age 13 to 14 (GCSE), 15 to 16 (A-Level).
  Teaching notes (decided 2026-11-26): approved individually until 50 consecutive clean approvals, then batch-sampled (any correction resets the count); Oak lessons published after 1 September 2022 (OGL v3.0) may be adapted as a starting draft only, with Oak's attribution shown and no implied endorsement; earlier Oak lessons and third-party items never used; Oak is never a citation source. In-copyright quotes: with
  the owner's solicitor.
- Question generation research (QG, 2026-11-26; owner decisions in decision 0010, above): four guarantee tiers
  (computed, source-quoted, fact, judgement). Computable or source-quotable share is highest for
  A-Level Maths and Further Maths, A-Level Computer Science, physics, chemistry and French
  vocabulary; English Language, Drama and Film Studies are mostly judgement. The DfE GCSE science
  subject content (Open Government Licence) lists the physics equations (Appendix 1; Higher-tier
  ones shown only by underlining); DfE annex E (September 2025, spreadsheet) has 266 required
  French headwords with English meanings, not the full 1,200 to 1,700 word list, which each board
  publishes itself. Detail, proofs of concept and owner decisions:
  `docs/research/question-generation-2026-11.md`.
- Onboarding takes Years 9 to 13 (9–11 GCSE, 12–13 A-Level). Exams are worked out from the year:
  Year 11 and 13 sit them next summer (2027 in school year 2026/27), Year 10 and 12 a year later,
  Year 9 two years later.

- Interest subjects (F36, owner approved 2026-12-08; rules in `docs/PRODUCT_RULES.md`,
  "Interest subjects"; core, API and migration 0038 built; web built in W34):
  - Each enrolment is `study` (the default) or `interest`.
  - Only a parent sets or changes the kind. A pupil may add or remove interest subjects only,
    never study ones; today only parents add subjects. Parents are told of a pupil's change
    (activity log and the "new since last visit" notice). Study to interest clears both targets,
    after the parent confirms.
  - Boards and tiers still apply. A tiered GCSE on Not sure is treated as Foundation (F30).
  - An interest subject never counts in any grading. It has no target grades and no predicted
    grade, and grade boundaries never move its feedback level. On the stats pages it sits in a
    separate "For fun" group, with no grade columns and no weak spots. Effort figures (active
    minutes, accuracy, study time, answered) count the subjects taken for study now (a subject no longer taken counts nowhere), and interest practice is
    shown under For fun. Healthy habits (wellbeing) count all practice.
  - It earns XP, streaks, rewards and unlocks as normal.
  - It may be any subject on the onboarding list, whatever the school year.
  - Study subjects come first in the 5-a-day, flashcards, reminders and mixed lessons.
  - Web (W34): the pupil adds one from the "Add a subject for fun" card in Settings > My
    subjects (any subject at either level) and removes it there; the tag reads "Interest" (My
    subjects, the parent Subjects page, the map's Subject selection). The parent's Add a subject
    form has a Study or Interest choice (Study by default), and each subject a Study or interest
    control. The stats group is titled "For fun".

## Learning rules

- Feedback levels 1–4 (every question, every 5, end of topic, full paper), per topic.
  Up when the last-3-set average reaches last summer's boundary for the target grade; down below
  the boundary one grade under target. Implemented in `packages/core/src/feedback-level.ts`.
- Learn mode shows results live; Test mode only after submit, one attempt.
- Parent focus weights: light +10, medium +22, strong +38 percentage points; double XP on focus.
- Parent focus adds the points to the focus subject's share before normalising; a subject's base
  share follows how weak its topics are. Weak spots (below 60% mastery) come first; never more
  than 3 items in a row from one topic. Implemented in `packages/core/src/next-item.ts`.
- Look-alikes (F42): items sharing a learning point (every template's seeds share one) are
  look-alikes. Every picker (topic/unit/subject lessons, starting test, 5-a-day, recall) gives
  every kind once before any repeat (kinds just served last), then as few pairs side by side as
  that allows, first in the first ten and then overall, easier first where it can
  (`packages/core/src/look-alikes.ts`, proven against brute force). Some pairs cannot be avoided:
  N12 has 8 percentage-operator questions to 3 others, so its first ten hold 4 pairs. The key is the learning point
  because the template id is not stored in the database (content sync drops it).
- Tier filter (F30): a Foundation pupil is never served a Higher-only item on any path that picks
  one (topic, unit and subject lessons, command words, starting test, 5-a-day, warm-ups, recall,
  similar, easier and confidence questions, new Cards deck cards); a Higher-only topic stays locked on their map and
  out of their topic list. An item is Higher-only when its own `tier`, its learning point's
  `tier` or its topic (or a topic above it) `higher_only` says so, stored as `items.higher_only`
  at content sync. The pupil's tier is per subject (`enrolments.tier`: foundation, higher, none,
  not_sure; a parent can change it, a pupil only from Not sure). Not sure counts as Foundation
  until a tier is chosen (`NOT_SURE_SEES_HIGHER = false` in `packages/core/src/tier.ts`).
  Flashcards the pupil already holds from Higher-only items are hidden, not deleted, while their tier excludes them.
  Every content sync ends with a tier audit (F32, `auditTierFlags` in `content-sync.ts`) and fails,
  naming the items, if a Higher-only item is stored as for both tiers; running it on production
  after a content-column migration is on the release checklist (`docs/ENVIRONMENTS.md`).
- Skip days: earned by weekly goal (default 5 days with the daily goal met; daily goal default
  50 XP), max 2 in a row. Gift days: come with streak milestones (1, 2, 3, 5, 10 for 7, 30, 100,
  365, 1,000 days), added once when the reward is saved (`GET /v1/student/rewards`), only
  given away (arrive as a skip day for the friend), +20 XP for gifting. Implemented in
  `packages/core/src/streaks.ts` and `xp.ts`.
- Learning from mistakes (F5, 2026-11-25): a wrong Learn mode answer brings a similar question
  (same learning point: the item's `learning_point` tag or its topic; not seen for 7 days) 2 to 4
  questions later, else the same question at the end; one retry per point and 2 per lesson,
  skippable, no penalty, a confidence question (got right before) before each retry, a second
  miss steps down (easier question, "Learn it first" links), lessons end on a success.
  A right answer slower than 2x the expected time (item `expected_seconds`, else flashcard 15 s,
  multiple choice 20, numeric 40, short answer 45, worked maths 120) is shaky. Wrong or shaky
  points go on the review ladder (`review_points`, with misses and a flag: next day, 3 days, 7 days; each right answer on
  time climbs a rung, the 7-day one clears it, a slip restarts; missed on 3 visits it is parked a
  week and flagged "worth a look" for the parent dashboard). Lessons and the 5-a-day open with
  up to 2 warm-ups on due points. Retries count at half weight for mastery. Migration 0026.
- Worth a look together (K11, lead 2026-11-25): parent stats dashboard card listing the topics with
  F5-flagged points (one row per topic, a count, "Learn it first" where checked lessons exist),
  from `GET /v1/students/:id/worth-a-look`. Hidden when empty; never shown to the child. Learning
  point ids are internal, so parents see topic titles only.
- Stats motion (K5, owner 2026-11-26): stat tiles count up and bar charts / progress bars grow
  in once when first in view (700ms ease-out, stagger ≤60ms, all within 1s), and never again on
  that page (a period switch shows values at once; `EnterOnceScope`); none with reduced motion;
  print always shows final values; screen readers get final values only. Parent pages silent; My stats plays
  one soft `ringFill` settle sound when the counts finish. Helpers: `packages/core/src/count-up.ts`,
  `apps/web/src/features/stats/countUp.tsx`. Detail: `docs/PRODUCT_RULES.md`.
- XP per correct answer: flashcard 5, multiple choice 10, short answer or numeric 15, working 20,
  long answer 30; part marks earn part.
- Multiple choice options are shuffled each serve (F22; "None/All/Both/Neither of …" stay last);
  marking uses the option's original position, never where it was shown. A flashcard made from a
  multiple choice question shuffles its choices the same way (F22b).
- The 14 original rewards keep their ids and avatar items (the 100-day streak unlocks two: crown
  and Alien skin). They are now part of the five-year catalogue (see "Rewards progression").
- XP per correct answer: flashcard 5, multiple choice 10, short answer or numeric 15, worked maths
  20, extended answer 30; part marks earn part.
- Combo bonus (J4, `packages/core/src/xp.ts`): +5 XP per right answer from the 3rd in a row, added
  to that answer's `xpEarned`, so reward XP (levels, chapters) and the daily goal count it and the
  daily reward XP cap still applies. Learn mode: worked out on the server from the student's recent
  answers (`comboBefore`); a wrong or part-marked answer, a Test mode answer or a gap of more than 5
  minutes (`ACTIVE_GAP_MS`, the study-session rule) ends a combo. Starting test (Test mode): no
  combo while answering; at the first `finish` the bonus is added to the answers in order and
  returned as `bestCombo` and `comboBonusXp`. Attempt responses carry `combo` and `comboBonusXp`.
- 14 rewards unlock the 15 locked avatar items: one each, except the 100-day streak, which unlocks
  two (crown and Alien skin). `packages/core/src/rewards.ts`, `avatar.ts`.
- 14 rewards, each unlocking one avatar item: `packages/core/src/rewards.ts`.
- Only `verified` items reach students. Drafts are served only with `SERVE_DRAFT_CONTENT=true` in
  development or staging (never production; staging since the owner's decision of 2026-12-01 that
  the family tests there), marked by one slim line at the very bottom of
  lessons, the starting test and Cards ("Draft content: not checked yet. For testing only.",
  `DraftNote`; owner, UX-1, 2026-11-27, so screens look as they will at launch; it was a "DRAFT
  CONTENT" banner at the top); the dev and staging Workers have it on
  so the family can try the drafts on dev.revisionden.com and staging.revisionden.com; quarantined and
  retired items never. Implemented in `packages/core/src/learning.ts` and `apps/api`.
- Starting test per subject: about 5 minutes (300 s, up to 10 questions, one per topic first),
  Test mode; its answers set first mastery. When time runs out it takes no more answers at once,
  waits for an answer still being saved (saved or not), then asks for the results, so an answer
  given in time always counts (W32, `apps/web/src/features/learn/StartingTestPage.tsx`). Lessons
  are Learn mode at feedback level 1.
- Wrong lesson answers become flashcards. Flashcard buttons Again/Hard/Good/Easy = SM-2 quality
  1/3/4/5; each shows when the card comes back. Deck XP is per completed session, not per card: 20 XP for a
  session of 5+ cards (ends when the due queue is empty or at 20 cards), whatever the ratings; at
  most 2 rewarded sessions a day (two reward slots per UK day, unique in the database; a one-deck session only needs that deck done); self-ratings never change mastery (owner, 2026-11-25). Students can add their own cards (up to 300 characters a side); a card with an email, a UK mobile number or a family nickname is refused, as for feedback.
- XP is totalled per day in UK time; a streak day counts once, the first time the day reaches the
  daily goal. Command-word lessons are items tagged `command-word` (none verified yet).
- Worked maths answers are checked by the maths engine (`MATHS_ENGINE_URL`); long answers are not
  marked yet ("marked by AI soon"). Without the engine (F12), typed working is never picked for
  students, and one answered anyway is "unmarked": nothing saved, no XP, streak or mastery
  change, and the lesson says it was skipped. The same happens when the engine is set up but
  too slow (F43: 8-second cap on every call, `MATHS_ENGINE_TIMEOUT_MS`), unreachable, or replies
  with an error or an unreadable reply.
- A line of typed working the engine cannot read is never marked wrong (F27, owner 2026-12-01):
  the API returns `unreadable` with the line, nothing is saved (no score, XP, streak, mastery or
  helped flag), and the student retypes it with a "how to type it" note. The engine reads `√`
  as a square root and one `±` in an equation as two solutions.
- Answer forms in typed working (F33, lead 2026-12-01), judged on the final line as written, the
  same for live marking and content checks (`services/maths/app/working.py`): "factorised" means
  factorised fully over the integers (a number times factors, each with no common factor and not
  splitting further), so `3x(2x - 5)` is right and `x(6x - 15)` or `1*(6x^2 - 15x)` are not;
  "expanded" means no bracketed sum is left multiplied, raised to a power or divided, so
  `2(x - 1) + 1`, `-(x + 1) + 3` and `(x + 1)/2` are not expanded.
- Effort scores (e.g. CBI: Commitment, Behaviour and Inspiration, 1–4, 4 best) shape habits, never
  the predicted grade.

## Web app

- Learning screens: `/learn/subject/:id` (topics, mastery, weak spots), `/learn/subject/:id/start`
  (starting test), `/learn/subject/:id/practice`, `/learn/topic/:id`, `/learn/command-words`,
  `/cards` (flashcards: Due today, All decks, My cards; 3D flip card, reduced motion respected).
  F7: the card turns both ways by tap, Space or Enter without a new attempt; a new card never
  shows its answer while turning; "Explain" steps come only from verified content (worked steps,
  else inline mark scheme, then `back_formula` and conditions, then the answer, then the verified
  `explanation` as "Why: …"), hidden when there are none (`learning_point` is never used).
  F21: Explain is on the turned-over card face (bottom corner), so nothing below the card moves on
  reveal. F20: cards made from multiple choice questions show their options; tapping one answers
  and sets the rating (right Good, wrong Again); plain cards keep Show answer and self-rating. On
  2026-11-26, 89 of 287 marked items had none of these: 75 of 78 flashcards, 13 short answers and
  1 numeric (`gcse-maths-h-n7-0001`).
- Flashcard accessibility (F8b): the flip card has no aria-label; its accessible name is the visible face and the turn hint is in `aria-describedby`. Rating buttons are named by their visible text (for example "Good · 1 day"). `e2e/tests/cards.spec.ts` runs axe on both sides of a card at all three sizes (WCAG 2.5.3, Label in Name).
- Installable PWA. Main nav (UX-1, owner-approved UX report, 2026-11-27): **Home · Learn · Cards
  · Me** (Learn opens the map, `/map`), bottom bar on phones, side rail from 768px wide. Plan and
  Papers are out of the nav while they are coming soon (they return with the build flag
  `VITE_COMING_SOON_TABS=1`; `/plan` and `/papers` still open by address). Before UX-1 it was Map,
  Cards, Plan, Papers, Me, with Home only reachable by tapping Pip. Me shows the student's own avatar (a neutral person icon
  until it loads) and opens `/settings`, "settings and personalisation"; Get help and My progress
  (`/progress`) live there, and Me is marked current on `/settings` and `/progress` (and anything
  under them). Progress is no longer a nav tab (owner, 2026-11-26, W7). The Me page (W9) fits one
  phone screen: avatar, nickname and **Edit my avatar** (E's builder in a sheet; Save, or Cancel
  with a "Throw away your changes?" check; the nav avatar updates at once; the API only checks
  items are unlocked, no parent approval or rate limit), then Get help, My progress, My rewards,
  as button tiles with 2–3 word labels (J15a), and two sub-pages: Look and sound (`/settings/look-and-sound`: reading comfort, appearance,
  effect style, read aloud, sound) and **Subjects, family and feedback** (renamed from "More" in
  UX-1, 2026-11-27; `/settings/more`: subjects, reminders, device,
  parents, feedback, policies, about, what your parent can see). A parent on `/settings` gets a
  Parent home tile instead of the avatar header. Items share the bar and
  labels wrap, so they fit 320px with text at 200%. Welcome and lessons hide the nav to keep focus. Only a linked student
  device gets the student nav: elsewhere (signed out, or a parent) About, Policies, Feedback and
  the other app pages show a small header with the logo, Sign in, Policies and About.
- Changing screen (I7, `apps/web/src/layout/RouteChange.tsx` around every route): the new screen
  starts at the top and focus moves to its main heading (or the main area) for screen readers.
  Back and forward put the reader back where they were (waiting up to 5 seconds for a loading
  screen's content); a `#part` link scrolls to that part; a
  change of query on the same screen (a tab, a chosen child) keeps the scroll position. The first
  screen when the app opens is left to the browser.
- The web app loads nothing from third parties (no analytics, fonts or beacons): only its own
  origin and its API host. The deployed smoke test fails otherwise.
- The learning path is a topic map: one hexagon per topic, grouped by unit. States: mastered
  (gold, tick), in progress (violet, fill level shows mastery %), weak spot (orange, pulsing
  glow), locked (grey). Each unit ends in a challenge that unlocks at 80% unit mastery. The Cards
  tab shows how many flashcards are due.
- Home and Pip (J15b, owner direction 2026-11-26): `/home` is the student's first screen after
  signing in or unlocking (`/learn` and `DEFAULT_STUDENT_PAGE` go there). One screen: level ring,
  streak, goal rings (daily XP, 5-a-day, cards due), one big next-mission button (else "Pick a
  topic"), weak spots, the friends-league rank chip where friends are on, and this week's days
  studied with the reward gift. UX-1 (owner-approved UX report and lead's ruling, 2026-11-27):
  each goal says in words what it counts ("Daily goal: 30 of 50 XP" or "Daily goal smashed!",
  "0 of 2 questions today", "3 cards to review"); "Fix these" shows the two weakest topics as
  wrapping chips clamped to two lines (full name as their name and title), then "See all N" to the
  map, because three did not keep Home on one 390 × 844 screen with long real topic names; the
  "Friends league · Soon" pill is gone. Pip is a round "Home" button at the top left of every student screen and lesson; in
  a lesson or test he asks "Leave this lesson?" first. He acts about every 8 s, naps 21:00 to 07:00,
  stops after 60 s without input, keeps still in lessons and with reduced motion. In a lesson he reacts once to each marked answer (J14): a nod, a cheer from 3 right in a row or for today's goal, a gentle nod after help, an encouraging head tilt for a wrong answer; none with reduced motion (`features/juice/pip/reactions.ts`). Since J14b the lesson shows him in its own header row (with ×, progress and XP), his line is a speech bubble beside the student's framed avatar (which nods, hops or goes "hmm" with him), and the older second Pip is gone. Only a mounted `LessonPip` (the lesson header) tells the layout to leave out its own Pip row (J14c), so a lesson's loading, error, empty and finished screens keep the layout's Pip and Home button. The lesson screens are one list, `LESSON_PATHS` (`apps/web/src/layout/lessonRoutes.ts`), shared by the routes and the layout: topic lessons, the 5-a-day, practice, the starting test and command words (which counts as a lesson page, so it shows the avatar). In the lesson, words on the look's page ("+XP", the header XP count, the warm-up and come-back note, "Comeback!") use `--color-primary-edge` (a deeper main colour in light mode, the light accent in dark; "+XP" with no shadow), and words on an arena surface (a card painting `--arena-bg`) use `--arena-glow`, so they read in every look, light and dark (J16b, J16c; `e2e/tests/lesson.spec.ts`). Since J19 the header XP count sits on a solid `--color-surface` chip, because a look's page art (Garden Grow dark's glow) stays put while the lesson scrolls and read 3.52:1 behind it. He wears one item for the current subject
  and holds its prop in front of his ring (Pip v3, J15b-2: bigger head leaning out of the ring,
  shoulders only, no arm; Maths a calculator, English Literature a book; soft flag washes for
  French, German and Spanish), plus one of three gently-leaning looks that rotates by day (never
  tied to subject or student). "Leave this lesson?" is a true modal: the page behind is inert and
  focus stays in it. The student's avatar on the Me item sits in its own ring, head leaning out. The map's
  Today strip moved to Home: the map is now topics only. Code: `apps/web/src/features/home/`,
  `apps/web/src/features/juice/pip/`; e2e `e2e/tests/home.spec.ts`.
- Map layout (J15c, the winding map from the owner-approved all-themes mockup, revision 5; header
  slimmed in UX-2): one compact line, the subject and level on the top bar's subject chip
  ("Maths · Higher ▾", name "Maths · Higher, change subject") opening Your subjects; on the map it
  is the only subject control (the top bar shows the streak there instead), and the path starts in
  the top third of a 412 x 915 phone; then one unit at a time in a sideways pager (swipe, arrows, arrow keys, dots under the
  unit heading). Each unit's route is generated from
  a seed (subject + unit) and climbs from the first topic at the bottom to the unit challenge at
  the top, opening on the current topic (the next mission's topic, with a "You are here" tag).
  On a short phone where the unit's scroller runs on under the bottom nav (320 x 640), the
  current topic is centred in the part above the nav instead, so it is never behind the nav
  (W15, `placeInView`). With text at 200% on a 320px phone the map starts below the fold and
  the pupil scrolls down to it (lead ruling, 2026-11-26: vertical scrolling is fine; only
  sideways scrolling breaks WCAG reflow).
  Nodes are each style's own tiles (done, current, open %, weak, locked, challenge). For a
  Foundation student, Higher-only topics (`tier: 'higher'` on the map topic) sit on an optional
  side branch; topics sharing an `orderGroup` sit side by side (either order); bridges to other
  subjects are discovered by opening a linked topic and kept in memory only. These three need
  content data (D7/D8); without it nothing changes. The path breathes gently, still with reduced
  motion and under automation. A locked unit says "Questions for <unit> are on their way. It
  unlocks as soon as they're ready." Code: `apps/web/src/map/`, `apps/web/src/pages/MapPage.tsx`;
  e2e `e2e/tests/map.spec.ts` (route readability, 3:1 node contrast, and a done topic's mark 3:1
  on its node in every style, light and dark, standard and colour-blind: J22).
- Topic map data (F2, `GET /v1/student/map`): units are the top-level topics of the subject's tree,
  leaf topics in specification order. Locked = a lesson would find no question (UX-3,
  `lessonReadyItem`: servable, typed working only with the maths engine, never pilot steps alone);
  tapping it says "<topic> is coming soon"; an empty lesson offers "Try a topic that's ready" (the
  next mission). The 5-a-day and starting test pick items, so empty topics never appear. Mastered at 80%; weak
  spot = tried and below 60%; otherwise in progress (including not tried). Unit mastery averages
  its open topics. Next mission: weakest weak spot, else first topic not mastered (not the one
  practised last today, unless it is the only one left, PL3), else review the weakest mastered topic
  (5 minutes). A unit id opens its challenge lesson (all its topics).
  Implemented in `packages/core/src/map.ts`.
- Subjects with no questions yet (F8, RD-MBXKTC): the map defaults to the first enrolled subject
  with questions and answers `status: "coming_soon"` (plus `subjectId` and `subjects` with
  `hasContent` for the switcher) for one with none; 404 `no_subject` only with no subject at all
  or an unknown id. The web shows "Questions for <subject> are on their way." and a switcher,
  and no map while the subject is coming soon, even when its topic tree is already loaded (W35).
- Current subject (UX-1, 2026-11-27): a button beside Pip in the top bar on Home, Learn and Cards
  ("Maths ▾", named "Maths, change subject") opens the "Your subjects" sheet: tap one to switch,
  then **Maths: tests and practice** (PL1), which opens the subject's own page
  (`/learn/subject/:id`) once the subject has questions, then **Add or change subjects**, which
  opens the map's subject picker. On the subject's own page a topic with no mastery yet is marked
  **New**, never "Weak spot". The choice is kept on the
  device per student (`localStorage` `revisionden.subject.<studentId>`) and shared by Home and the
  map; a subject the student no longer takes falls back to the API default. Cards' deck is not
  split by subject, so switching there changes only what Home and Learn show. Picker and sheet
  order (lead's ruling): subjects the student has practised, most recent first (`/map` sends
  `lastPractisedAt` per subject, the time of the last answer, or null), then the others with
  questions in the order the family added them, then the coming-soon ones folded into one "N more
  subjects coming soon" line (a current coming-soon subject stays at the top). Pupils cannot add
  subjects (a parent's choice, `/parent/subjects/:studentId`), so the picker ends "Want a different
  subject? Ask a parent", linking to `/ask-a-parent`.
- Daily flashcard limit (F11, owner 2026-11-26): 20 review cards a day (`DAILY_CARD_LIMIT`),
  "10 more" on request (`EXTRA_CARDS`). Badge and "Due today" show today's remaining (0–20).
  Order: relearning, most overdue for its interval, then weak spots, then recent wrong answers.
  Own cards count; All decks is not limited. Held-back cards roll over with no penalty (SM-2
  uses the card's interval, not its lateness). Parent stats show no backlog (API has `backlog`).
  An all-decks session is complete when today's offered cards are done, including a "10 more"
  batch (F11b, `flashcard_sessions.extra_cards`, migration 0032).
  Each "10 more" tap starts exactly one new session (W18); an open session that is never
  finished takes no reward slot and does not change the extra count (slots are taken on finish).
- Bug reports (F16): with device details on, a report from a lesson or the Cards tab names the
  question or deck card on screen by its content id (never text, never a student's own card),
  and says how the screen looked (look, light or dark, pattern, pixel density, pinch zoom, text size
  against 16px). Never the reading tint, dyslexia-friendly font or colour-blind colours (L, notice 1.11).
- Bug reports (F18, owner 2026-11-27, "Parents auto, kids one tap"): a problem code shown in the
  last 15 minutes (`LAST_PROBLEM_KEEP_MS`, newest wins, cleared by parent sign-out; `<ErrorRef>`
  RD codes and passkey or phone codes) is its own item on the bug form: on for parents (Remove),
  off for students ("Include it" tick sends only `{ lastProblem }`). No automatic error report.
  Problem code (F18, owner choice 2026-11-27): the reference code of a problem the app showed in
  the last 15 minutes is its own item on the bug form, apart from device details: on by default
  for parents (removable), off by default for students (one tap "Include it"). Signing out forgets
  it. Privacy notice 1.13 (9.2a), young people's 1.10.
- Lesson reactions (F13, for J14, owner 2026-11-26): `LessonPlayer` calls
  `onAnswerReaction({ kind: 'right' | 'wrong' | 'helped' | 'goal', combo })` once per marked
  answer (never for an unmarked one). F decides when; J decides how Pip and the avatar react.
- Clues and help (F10, owner 2026-11-26): "Need a clue?" shows the verified hint (no penalty,
  no longer shown up front); then "Help me understand" steps through the verified worked
  solution. A right answer after help earns half XP (rounded down, owner), no combo, and is
  practised like a miss (mastery 0 on the map and dashboards, review ladder, flashcard). Learn mode only.
  `attempts.helped` (migration 0029).
- Powers (F9, owner 2026-11-26): shown as superscripts everywhere students see maths
  (`packages/core/src/powers.ts`, web `MathText`), with spoken words for screen readers; stored
  content keeps ^. A lone ^ stays ("Use ^ for powers"). Answer boxes have a "Shows as:"
  preview, and a Power key where it may be needed (owner, 2026-12-30): on every typed maths question, so it
  never hints that the answer has a power, and in other subjects only when the question or its unit has a
  power or asks for standard form (`needsPowerKey`). Computing subjects (id containing "comput") keep ^ as typed (owner).
  A tap on any power switches every power on screen between x² and x^2 (F9b, owner), remembered
  on the device; it never chooses an answer or turns a card.
- Mascot: Pip, an angular geometric fox (orange `#FF7A2F`). Brand violet `#6C47F5`; font Nunito,
  self-hosted (no Google Fonts request). Every text colour pair meets 4.5:1 contrast.
- Works offline for the app shell; API calls are never cached. Pages always come fresh from the
  server when online. The app checks `/version.json` on start, on return to the foreground and
  every 15 minutes and shows "A new version of RevisionDen is ready." with Refresh; an API reply
  that suggests the app is out of date makes it reload by itself once per new build.
- "Add RevisionDen to this device" (I6): a row in the topic map's Today strip (J12b,
  `apps/web/src/map/InstallRow.tsx`), a card with Pip on the parent home, and a button in Settings. Chrome, Edge and Android show the browser's own install prompt on tap;
  iPhone and iPad Safari open a sheet with Share → Add to Home Screen steps (`/install` shows the
  steps for the device in use); browsers that cannot install get no card. Hidden once installed
  and for 30 days after "Not now" (local storage `revisionden.installDismissed`). Implemented in
  `apps/web/src/pwa/InstallCard.tsx`.
- The web app calls the real API on dev and staging (parent session cookie, or the student
  device cookie). MSW mocks with made-up data are used only in local development and tests, and
  must use real API paths (`apps/api/routes.json`). Parents sign in from the welcome page
  (Better Auth) and land on "Who's revising?" (`/family`, `GET /v1/onboarding/family`), or on
  `/onboarding` if they have no children yet. Tapping a child there opens the parent's view
  (the parent home `/parent?student=<id>` with that child chosen), never student screens; each child is one row, with a badge only for "No device
  linked" or "N to check" (owner, 2026-12-29). Students use only their own linked device. Signed out, any screen shows the sign-in buttons
  and returns to the same page after sign-in. Sign out is on the welcome page and `/family`. The topic map and Cards badge wait for F2's
  `GET /v1/student/map` and `GET /v1/student/cards/due`.
- Every error with a reference code has a one-tap "Send error report" button: an anonymous report
  (code, screen and API path with ids masked, status, build, browser family, online, time) is
  stored in `error_reports` for 90 days and listed for the operator at `/admin/feedback` (Error
  reports), `GET /v1/admin/error-reports` and `scripts/error-reports.mjs`. Privacy notice 1.2.
- Every "Something went wrong" shows a reference code like `RD-7K2M9Q` (no I, L, O or U), also
  in the API logs with no personal data, so a family can report it. Implemented in
  `packages/core/src/error-ref.ts`, `apps/api/src/errors.ts`, `apps/web/src/api/client.ts`.
- Parent onboarding is at `/onboarding` (family list, add a child, school report, link a device,
  finish); the student scans the QR code to `/link` and sets up a passkey.
- Avatars are drawn as layered SVG from the avatar code (`apps/web/src/features/avatar`).
- Avatar builder layout (J9): the preview always stays in view. Under 600px of builder width
  (phones, the sheet) it is pinned on top and shrinks once the options scroll. At 600px or more
  it is a sticky column on the left. Arrow-key tabs; a gentle pop on each change, off with
  reduced motion. Switching tabs after scrolling brings the options back to just under the
  pinned preview (narrow) or level with the sticky column (wide), smoothly unless reduced motion is
  on (J9b). `apps/web/src/features/avatar/AvatarBuilder.tsx`, `avatar.css`.

## Operator console (AppDeck)

- The owner runs RevisionDen from AppDeck Admin through a signed operator bridge at `/operator/appdeck`
  (no database access for AppDeck). Spec and wire format: `docs/OPERATOR_CONSOLE.md`.
- Requests are signed with HMAC-SHA256 (tag `appdeck-revisionden-operator-v1`) using
  `APPDECK_OPERATOR_SHARED_SECRET` (32+ characters, one per environment); without it the bridge
  answers 503. Refused outside 5 minutes; request ids used once (kept 1 day; a retried change gets the
  first answer); 120 requests a minute per address. Implemented in
  `packages/core/src/operator-signature.ts` and `apps/api/src/operator/bridge.ts`.
- Roles from AppDeck: Agent (support) and Manager (also money and data), enforced by the API.
- AppDeck reads (O2): health, overview, family search by exact parent email or family id only
  (POST body, no browsing names), family detail (parents' emails, children as nickname + year
  group only, flags), tickets (a student's ticket text is never sent), error-report groups (and
  an exact lookup of one RD code, `error-reports?code=`),
  content reports, audit log. `apps/api/src/operator/reads.ts`; shapes in
  `packages/core/src/operator-schemas.ts`.
- AppDeck actions (O3, all Agent): internal family notes (≤2000, never shown to the family, in its
  export), ticket replies (≤5000, shown under the message in the sender's app without the
  operator's email), ticket status, confirm bug and duplicate (same L7 rules and rewards, shared
  `confirmFeedback` and `setFeedbackStatus` in `apps/api/src/feedback/routes.ts`).
- Data requests (O3b): an Agent logs an emailed export or deletion request (due one calendar
  month later, `dataRequestDueAt` in core); a Manager marks it handled. Handling a deletion runs
  `deleteFamilies` only for a one-parent family (two parents: 409 `needs_both_parents`, both
  confirm in the app). Records kept 2 years. Trial and free-place routes answer 503
  `payments_not_ready` until workstream $.
- Family tags (O6): Managers create, edit and retire tags (name ≤40, colour, description ≤200,
  effects: beta programme, early access, complimentary Premium, exclude from metrics); Agents add
  and remove them and list a tag's families (the only list view). Retired tags have no effects.
  Families see only the beta programme: a "Beta" badge on the parent home and "Leave the beta
  programme" (`/v1/family/programmes`). `effectsForFamily` gives other code a family's effects.
- Discount codes (O5): Managers create (6–16 letters and digits, any case, stored upper case;
  percent 1–100 or a fixed amount in pence; months or forever; optional last UK day and maximum
  uses) and disable them in AppDeck; Agents can see them. One active code per family; never with
  a free school meals place. Checkout (workstream $) applies them with `checkCodeForFamily`. A use stays counted after the
  family is deleted (the redemption keeps no family).
- Complaints (O4): a parent makes one at `/complaints` ("Make a complaint" on the parent home;
  3 a day per family; summary 3–500 characters with no email, phone or child nickname) or support
  logs an emailed one. Acknowledge by the end of the 2nd UK working day (weekends and England and
  Wales bank holidays skipped, list from gov.uk through 2028), aim to resolve within 14 days
  (`packages/core/src/complaints.ts`). Agents acknowledge, reply and resolve; Managers escalate.
  The family sees replies and the outcome (and, for personal data, that they can complain to the
  ICO; contact details await the owner's check), never staff names. Kept 12 months after
  resolved; deleted with the family; in the export. Deadlines are "we aim to" (decision 0006).
- Only parents complain. A student uses "Ask a parent to raise something" (Settings,
  `/ask-a-parent`): a topic (`COMPLAINT_REQUEST_TOPICS`) and an optional note (≤300, no email or
  phone), 3 a day; both parents see it on `/complaints` and can start a complaint pre-filled with
  the topic (not the note) or dismiss it. Never sent to AppDeck; deleted after 90 days.
- Escalation: a complaint not resolved within 5 working days of acknowledgement can be escalated
  by the parent ("Ask for a manager to review") or a Manager; AppDeck shows `escalationFrom` and
  overdue flags.
- Every operator read of a family and every action goes in `operator_audit_log`, kept 2 years
  (data retention policy 1.7); the scheduled clean-up deletes older entries.

## Content

- Content is JSON in `content/`, checked by `pnpm content:validate` (schemas in
  `content/schemas/`). Every item has `source_ref` and `checked_by`; every topic-tree leaf has a
  specification reference; trees are at most 3 levels deep. Detail: `docs/CONTENT_PLAN.md`.
- CI's content-validation job also runs `pnpm content:exact-check` on the whole bank (units,
  chemical equations, equation sheets), so an item whose exact check fails cannot reach `dev` (G16).
- No content string may hold a control character (U+0000 to U+001F except tab and newline):
  `pnpm content:validate` refuses them with the field path, because Postgres refuses `\u0000` in
  jsonb (22P05) and the content sync fails. Check records written by the pipeline
  (`withCheck` in `scripts/verify/record.mjs`) have them replaced by a space first.
- Every maths answer (numeric and worked maths items, and model solutions) is verified by the
  maths engine before content can merge.
- Every item, topic leaf, mark scheme and diagram carries official citations and a verification
  record (`docs/VERIFICATION.md`); verified content needs quotes and every pipeline check, and is
  immutable (edits create a new version). `pnpm content:validate --audit <id>` prints the audit trail.
- Diagrams are SVG drawn by code from verified data; no AI-generated or raster teaching images.
- Diagrams with questions (DG, 2026-12-29, `docs/DIAGRAMS.md`): a question's `diagram_ref` names a
  file in `content/diagrams/`, written by `pnpm content:diagrams` from
  `scripts/content/diagrams/sets/`. The drawing is a strict subset of SVG, 320 units wide and 80 to
  320 high, with class names instead of colours (`packages/core/src/diagram.ts`); `alt` is at most
  400 characters and is also read aloud. The app shows it under the prompt in every question and
  under the card on Cards. Validation refuses one that shows or says the answer. The blind answer
  and adversarial review do not see diagrams yet, so a question must be answerable without one, and
  A-Level Maths L1 and L2 still wait. GCSE Maths Higher has 29 (2026-12-29): 24 in Geometry (G3, G10,
  G15 to G20, G22, G23, G25), three in Algebra (A9, A15, A16) and two in Statistics (S3, S4), all
  drafts. GCSE Biology has seven, also drafts: osmosis, root hair cell, guard cells, antimicrobial
  discs, reflex arc, long sight and a variegated leaf. Leaf parts keep their real colours in every
  look (`d-green`, `d-white`).
- Every item carries `learning_point` (finer skill id; at least 3 live items per learning point,
  for similar-question retries); `scripts/content/learning-points.test.mjs` guards both across the
  whole bank (S4, lead ruling 2026-12-01). GCSE Maths Higher is complete as draft content: all 97
  1MA1 references and all 330 learning points have at least 3 items and `expected_seconds` (5 to 900; slower than twice it is shaky).
  Foundation (S4, lead ruling 2026-12-01): every learning point taught at Foundation has at least 3
  items a Foundation pupil can see and at least 2 of them at difficulty 1 or 2
  (`scripts/content/tiers.test.mjs`); 48 Foundation easy items were written for this.
- Hard-item floor (b) (S4, lead ruling 2026-12-01): every GCSE Maths topic with Higher-only content (a
  Higher-only learning point, or a DfE statement mixing bold and plain text: 37 topics) has at least
  2 live items at difficulty 4 or 5 (`scripts/content/tiers.test.mjs`). 71 items were written for
  this (`<topic>-02xx`): 61 at 4 and 10 that came out at 3 under the written rule. Blind ratings and
  the 12 recorded differences are in `docs/DIFFICULTY_REPITCH.md`. Six of them (surd and inequality
  answers, which the app compares as text) are held in their own draft PR until equivalence-aware
  marking exists, so 65 are live and a19, a22, a24 and n8 sit below the floor, listed as held in
  the test (lead ruling 2026-12-01).
- Every item needs an "Explain" walkthrough (F7, #156; lead ruling for S3-N2, 2026-11-26): an
  `explanation`, plus the working for a calculation (`steps` on worked_maths, otherwise written
  out in the explanation, as the schema allows `steps` only on worked_maths). Rule in
  `docs/CONTENT_RUN_1MA1.md`; validation does not enforce it yet.
- Pilot: GCSE Maths Higher, Pearson Edexcel 1MA1 (content references N1 to S6). Since 2026-11-27
  (decision 0013) every 1MA1 citation cites Pearson by location only (`1MA1 N7`, no quote) and
  quotes the DfE subject content DFE-00233-2013 (Open Government Licence), whose statements share
  the 1MA1 numbering; every entry passes the quote check against the DfE PDF (1,027 on dev before Geometry, plus 289 Geometry entries in #426). The About
  page's "Content credits" card (L17) shows the OGL v3.0 default attribution word for word ("Contains
  public sector information licensed under the Open Government Licence v3.0.", licence linked) and
  says exam board specifications are referred to by section number only and not copied. All pilot content is
  still `draft`. Pipeline run 2026-11-25 (S2, `docs/CONTENT_RUN_1MA1.md`): every step
  recorded; blind answer and adversarial review by Gemini (`gemini-2.5-pro`). All 11 items pass
  steps 1 to 6 and wait for the owner (G9 under decision 0008 and the A6 proof with individual
  approval; A18-0002 after it was compared by formula, #111). The topic tree's 2 near matches (A22,
  A25) were confirmed by the owner. Owner's review steps: `docs/REVIEW_GUIDE.md`.
- A-Level Computer Science (S5, 2026-11-27): board **OCR H446**, confirmed by the owner on
  2026-11-27 (most-used board; no OCR AI clause found). Subject `alevel-computer-science`; topic
- GCSE Maths tiers (S4, lead ruling 2026-12-01): one shared 1MA1 bank serves Higher and
  Foundation. The topic tree declares every learning point on its topic (`learning_points`, 331),
  with `tier: "higher"` on the 69 that are Higher only and `higher_only: true` on the 11 wholly
  Higher topics (A13, A15, A16, A20, R15, G8, G10, G22, G23, P9, S3; G8, G22 and A16 count as
  Higher because their only plain-type words are formula symbols). An item may narrow itself with
  its own `tier: "higher"` (49 items on 25 learning points, with the hard items of 2026-12-01). Every item on a Higher-only point, with
  its own tier, or in a topic whose DfE statement mixes bold and plain text (579 items) has a row in
  `scripts/content/tier-audit.json`: the skill it needs, the DfE text that covers it, whether that
  text is bold, and its tier, checked by a blind model pass that never saw our tag (539 agreed; 40
  settled by the DfE text, reason recorded). A learning point is Higher-only only if every item on
  it is; `scripts/content/tiers.test.mjs` makes the table the source of truth, so a new item in
  scope fails until it has a row;
  it can never widen its learning point. Everything else is for both tiers. Source of the split:
  the DfE subject content type key (DFE-00233-2013, gov.uk, OGL), "All students will be assessed
  on the content identified by the standard and the underlined type" and "Only the more highly
  attaining students will be assessed on the content identified by bold type". The validator
  checks every item's learning point is declared on its topic, and that an item on a topic that
  declares learning points has one. How a pupil picks a tier in the app
  is a separate product decision (not built). Foundation-only N16 point: limits of accuracy (3
  items, #539).
- Item `difficulty` 1 to 5 follows RevisionDen's own pitch guide (`docs/DIFFICULTY.md`), anchored by
  quotation to Ofqual's GCSE (9 to 1) mathematics grade descriptors for grades 2, 5 and 8 (gov.uk,
  OGL). It is not an official grade and is never shown to pupils or parents as a grade or a grade
  prediction. The 2 / 3 line is a step count (lead ruling 2026-12-01): 2 is a routine procedure of
  at most two steps, even with a recalled formula; 3 is three or more steps, a formula rearranged,
  or two units converted. Deciding a region, interval or case by reasoning (the sign of a
  quadratic, which root is valid, a maximum or a minimum) is a step and puts an item at 3 or above
  (lead ruling 2026-12-01). Rounding to an accuracy is a step. The 1 / 2 line is
  counted too: 1 is recall or exactly one step; 2 is two steps, or one step needing a recalled
  formula or one unit conversion. A tag that follows the rule stands even when another rater
  disagrees. A "recalled formula" is only one on the guide's closed list (compound
  measures, area/volume/perimeter, Pythagoras and trig, gradient, compound interest, quadratic
  formula, arc length and sector area, sine and cosine rules, ½ab sin C); basic topic facts are not formulas. 4 and 5 need a method choice or a chain of ideas. Worked examples are in
  the guide.
- What `difficulty` drives in the app (read from code on dev, 2026-12-01, S4): item order in
  lessons and the daily set (`apps/api` loads items ordered by difficulty, easiest first; a
  one-topic lesson serves the first N, and `selectNextItems` takes each topic's pool in that order,
  so a pupil is served a topic's easiest items first); the starting test (per topic, the item
  closest to difficulty 3, `pickStartingTest`); and mistakes (a similar question closest in
  difficulty, and after a second miss a step down to a lower difficulty on the same topic). It does
  not feed mastery or XP. The 2026-12-01 re-pitch (most items to 1 or 2) therefore changes what
  pupils see first in a lesson, not their scores.
- A-Level Computer Science (S5, 2026-11-27): board **OCR H446, provisional** until the owner
  confirms it (most-used board; no OCR AI clause found). Subject `alevel-computer-science`; topic
  tree `content/topic-trees/alevel-computer-science-ocr-h446.json` from specification version 3.0
  (April 2026), Components 01 and 02 only (the programming project is non-exam assessment): 111
  leaves, one per lettered point (1.1.1(a) to 2.3.1(f); 1.5.2 is one leaf). Every leaf is cited
  by location only (code and page, no quoted text; lead ruling 2026-12-01); 79 leaves also quote
  the DfE subject content line that covers their topic, 32 stay location only. Items cite their leaf
  by location and quote the DfE subject content for computer science. Draft. Sourcing record:
  `docs/sourcing/alevel-cs-ocr-h446.md`.
- A-Level Computer Science items, strand 4 (S5, 2026-12-01): 105 draft template items tracing
  OCR reference pseudocode (2.2.1 (a) to (d)) and Little Man Computer (1.2.4 (c)) programs, from
  `app/templates/alevel_cs_programs.py`. The program is in the item's `code` field;
  every question states what it depends on (BRP branches when the accumulator is zero or more, a
  parameter is local, arrays start at 0). Little Man Computer items cite by location only (no DfE
  line covers it). All 105 list `facts` and need individual human approval; the strand stays draft
  until the app shows `code` as a code block (W29).
- A-Level Computer Science items, strand 5a (S5, 2026-12-09): 35 draft template items on
  scheduling algorithms (1.2.1 (d)), from `app/templates/alevel_cs_scheduling.py` with the CS
  engine's scheduler `app/cs/scheduling.py`: first come first served, shortest job first (order,
  and finish time with staggered arrivals), shortest remaining time and round robin, all with
  whole-number answers. Every question states no switching time and its algorithm's conventions
  (round robin: all arrive at time 0 in the listed order, a process that still needs time joins
  the back of the queue, a finished process gives up the processor at once); no tie ever decides a
  schedule. They cite OCR by location and quote the DfE line "the need for and functions of systems
  software". All 35 list `facts` and need individual human approval.
- A-Level Computer Science items, strand 5b (S5, 2026-12-09): 35 draft template items on SQL
  (1.3.2 (d)), from `app/templates/alevel_cs_sql.py` with the CS engine's SQL runner
  `app/cs/sql.py` (Python's sqlite3, in memory, on tables built per question; an authorizer allows
  only reading, or deleting from the one named table). The query is in `code` as `sql` and the
  table is one prompt sentence (lead ruling 2026-12-09); tables hold stock items and towns, never
  people; list answers are in the order the rows are listed. They cite OCR by location and quote
  the DfE line on databases. All 35 list `facts` and need individual human approval. The app shows the
  query captioned "SQL query" (F41, W37).
- A-Level Computer Science items, strand 6a (S5, 2026-12-10): 35 draft template items on
  compression (1.3.1 (b)), from `app/templates/alevel_cs_compression.py` with the CS engine's
  `app/cs/compression.py`: run length encoding (encode, decode, bytes saved) and dictionary coding
  (encode, decode). Every question states its convention (a run is its length then its character,
  so XXX becomes 3X; one byte a character or count; dictionary numbers from 1). They cite OCR by
  location only: no DfE subject content line or annex topic covers compression. All 35 list
  `facts` and need individual human approval.
- A-Level CS compression forms (S5, 2026-12-15): 1.3.1 (b) has six families, adding
  `rle-wrong-pair` (the one wrong pair in a student's run length encoding), `rle-which-shorter`
  (multiple choice: which of three texts takes fewer bytes once encoded), `dict-build` (number a
  text's words in first-seen order, then encode) and `dict-saving` (bytes saved when letters take a
  byte each, spaces none, and each number a byte), each its own family (`cs-rle-wrong-pair`,
  `cs-rle-which-shorter`, `cs-dict-build`, `cs-dict-saving`), 28 draft items that list `facts`
  and need individual human approval.
- A-Level Computer Science items, strand 6b (S5, 2026-12-10): 35 draft template items on linked
  lists and hash tables (1.4.2 (c)), from `app/templates/alevel_cs_structures.py` with the CS
  engine's `app/cs/structures.py`: traverse a linked list, the pointer after an insert in order or
  a delete, where a key lands in a hash table and how many places a search examines. Every question
  states its conventions (a table of 8 places, null ends the list, alphabetical order, the
  lowest-numbered free place; key MOD 7 or 11 with linear probing that wraps). They cite OCR by
  location and quote the DfE line "the concept of data type, including primitive data types and
  complex data structures". All 35 list `facts` and need individual human approval. Look-alike
  families: `cs-linked-list` (the three list questions) and `cs-hash-table` (the two hash ones).
- A-Level CS linked list and hash table forms (S5, 2026-12-15): 1.4.2 (c) has six families,
  adding `list-wrong-pointer` (the one wrong pointer in an alphabetical list), `list-new-start`
  (the start pointer after a new first item is added), `hash-displaced` (how many keys linear
  probing moves away from key MOD size) and `hash-key-in-place` (which key a collision moved into
  a given place), each its own family (`cs-list-wrong-pointer`, `cs-list-new-start`,
  `cs-hash-displaced`, `cs-hash-key-in-place`), 28 draft items that list `facts` (one new: how
  inserting at the front changes the start pointer) and need individual human approval.
- A-Level CS Boolean rules forms (S5, 2026-12-15): 1.4.3 (c) has four families, adding
  `rule-apply` (which option distribution, association or De Morgan's laws turns an expression
  into; every option has the same length) and `rule-wrong-row` (with one letter given, the one
  pair of values for the other two that shows a misapplied rule is wrong), each its own family (`cs-rule-apply`,
  `cs-rule-wrong-row`), 14 draft items that list `facts` (no new fact) and need individual human
  approval. The owner approved all 14 on 2026-12-15 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.
- A-Level CS Karnaugh map forms (S5, 2026-12-15): 1.4.3 (b) has four families, adding
  `kmap-fewest-groups` (the fewest groups that cover every 1 in a three-letter map, some needing
  a group that wraps round the edges) and `kmap-group-term` (which product term a named valid
  group gives; the options are every NOT pattern of the same letters), each its own family
  (`cs-kmap-fewest-groups`, `cs-kmap-group-term`), 14 draft items that list `facts` (no new
  fact) and need individual human approval. The owner approved all 14 on 2026-12-15 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.
- A-Level CS program forms (S5, 2026-12-16): 2.2.1 (a) has four families, adding
  `loop-line-count` (how many times one line of a loop runs) and `branch-boundary` (the smallest
  or largest whole number typed in that makes an if ... elseif ... else program print a word),
  each its own family (`cs-loop-line-count`, `cs-branch-boundary`), 14 draft items that list
  `facts` (one new: what `input` and `int` do) and need individual human approval. The owner approved all 14 on 2026-12-29 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.
- A-Level CS flip-flop and adder forms (S5, 2026-12-15): 1.4.3 (e) has four families, adding
  `adder-chain-carries` (how many of four chained full adders give a carry out; answers 0 to 4
  spread evenly) and `flip-flop-timeline` (Q after each of four rising edges, with Q stated before
  the first edge and D given as a timeline holding a pulse between edges), each its own family
  (`cs-adder-chain-carries`, `cs-flip-flop-timeline`), 14 draft items that list `facts` (no new
  fact) and need individual human approval. The owner approved all 14 on 2026-12-16 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.
- A-Level Further Maths (S7, 2026-12-01): board **Pearson Edexcel 9FM0**, A-Level target boards
  (owner, 2026-11-27). Subject `alevel-further-maths`; topic tree
  `content/topic-trees/alevel-further-maths-edexcel-9fm0.json` holds the compulsory core only (the
  half the DfE prescribes, examined as Core Pure): 9 strands, 54 leaves, one per DfE content
  statement A1 to I9 (proof, complex numbers, matrices, further algebra and functions, further
  calculus, further vectors, polar coordinates, hyperbolic functions, differential equations).
  Every quote is from the DfE subject content DFE-00707-2014 (Open Government Licence); all 56
  pass the quote check exactly. No Pearson document is opened, quoted or processed; Pearson is to
  be cited by location only, which is still to do. All eight optional papers are in scope after Core
  Pure (owner, 2026-12-01) and are not in the tree yet. The maths engine cannot yet check complex numbers, matrices, vectors or
  hyperbolic functions. Draft. Sourcing record:
  `docs/sourcing/alevel-further-maths-edexcel-9fm0.md`.
- A-Level Further Maths items, complex numbers (S7, 2026-12-01): 132 draft items for B1 to B11 in
  `content/items/alevel-further-maths/complex-numbers/`, 31 learning points, at least 3 items
  each, all with a hint and an explanation. 100 are checked by the maths engine: 40 numeric (a
  real value) and 60 worked maths with a one-line answer in complex mode (a complex number or a
  root set, with its form checked where asked). 32 stay multiple choice because the engine cannot
  check them (loci, reading a diagram, "in terms of" identities, statements) and are reviewed
  individually; they are listed in the sourcing record. No short-answer items. All 215 quotes
  exact. Blind answer (OpenAI only, Gemini capped): 120 agreed, 12 did not and each keyed answer
  was recomputed; 3 of the passes were withdrawn on 2026-12-11 (below), so 117 are on record. Adversarial review is on record for all 132: 81 pass, 51 fail (the 68 items
  that changed were reviewed once more on 2026-12-01: 36 pass, 32 fail). The failures ask for a
  quoted source for a standard fact in a hint or explanation; none reports a wrong answer. Fact
  check not run.
- A-Level Further Maths items, matrices (S7, 2026-12-01): 85 draft items for C1 to C8 in
  `content/items/alevel-further-maths/matrices/`, 21 learning points, at least 3 items each, all
  with a hint and an explanation. 79 are worked out by the maths engine: 11 worked maths whose
  answer is a matrix typed by rows (matrix mode), 27 numeric (a determinant or one entry worked
  out in matrix mode, or plain arithmetic), and 41 multiple choice whose options carry engine
  claims (the engine proves the key and disproves every other option). 6 multiple-choice items
  ask what a fact means (what a negative determinant tells you, what "singular" means, det M and
  how planes meet); the engine cannot derive those, and they are listed in the sourcing record
  for individual review. All 115 quotes exact. Blind answer (OpenAI only): 77 agree, 8 do not and
  each keyed answer is engine-worked and was recomputed. Adversarial review (run once, 2026-12-01):
  52 pass, 33 fail, mostly a quoted source wanted for a standard fact; 7 of the 33 were changed in
  answer (a fuller DfE quote on the four 3D items, three rewordings) and wait for one more review.
  Fact check not run. The blind-answer step compares a matrix answer with the maths engine and fails closed if
  it cannot be read.
- A-Level Further Maths items, roots of polynomials (S7, 2026-12-01): 28 draft items for D1 and D2
  in `content/items/alevel-further-maths/roots-of-polynomials/`, 6 learning points, at least 3
  items each, all with a hint and an explanation. All 28 are worked out by the maths engine in
  roots mode (from the coefficients, without solving the equation): 15 numeric and 13 worked maths
  (4 answers in letters, 9 equations, each accepted as any non-zero multiple). No multiple choice.
  All 28 quotes exact. Every key was also recomputed from the numerical roots. Blind answer (OpenAI
  only): 20 agreed, 8 did not (model arithmetic slips, listed in the sourcing record); 2 of the
  passes were withdrawn on 2026-12-11, so 18 are on record. The blind-answer instruction's notation
  examples had been the keyed answer of five items (B1-0002, B5-0010, B9-0001, D1-0016, D1-0018):
  the examples were replaced, a test now forbids an example that is any item's key, and those five
  wait for one blind run each, which needs a recorded owner approval. Adversarial
  review and fact check not run. D3 to D6 (series) are not written. The blind-answer step compares
  a roots-mode answer with the maths engine and fails closed if it cannot be read.
- A-Level Further Maths standard results (S7, lead ruling 2026-12-11): **no Further Maths item
  leaves draft until every standard result it rests on is verified.** 67 results for strands B
  to I are declared once in `content/standard-results/alevel-further-maths.json`, and each of
  the 553 draft items names the ones it uses in `relies_on` (the map from learning point to
  results is `scripts/content/further-maths-relies.json`; a test fails on any item that differs
  from it). Routes: 20 engine (proved by the maths engine), 1 quote, 18 definition, 28
  fact-check. None is verified: the list has not been signed off by the owner, and the quote and
  fact-check routes need model checks that have not been run (no model-paid run without a
  recorded owner approval).
- A-Level Further Maths items, typed second order and coupled solutions (S7, 2026-12-15): 19 more
  draft items in the same folder (I4-0009 to I4-0015, I5-0008 to I5-0010, I7-0010 to I7-0012,
  I8-0008 to I8-0010, I9-0008 to I9-0010), so strand I has 84 items and 22 learning points. Each
  asks for a general or particular solution typed as an expression and is checked by the
  engine's `second_order_equation` or `coupled_equations` check, which puts the answer into the
  equation; no value is typed in for it. Each key was also checked with a computer algebra
  system, and the engine refuses each key plus 1. No blind answer, adversarial review or fact
  check was run.
- A-Level Further Maths items, differential equations (S7, 2026-12-11): 65 draft items for I1 to
  I9 in `content/items/alevel-further-maths/differential-equations/`, 19 learning points, each
  item with a hint and an explanation. The 20 first order items are checked by the maths engine
  substituting the answer into the equation. The second order topics are only partly
  engine-checked (they were written before the engine's second order and coupled checks, and
  none asks for a typed solution): 4 auxiliary equations are solved by the
  engine, 20 numeric answers are arithmetic it evaluates, and 21 multiple-choice items are
  listed for individual review. Every key was checked with a computer algebra system when
  written. No blind answer, adversarial review or fact check was run. Detail:
  `docs/sourcing/alevel-further-maths-edexcel-9fm0.md`.
- A-Level Further Maths items, further calculus (S7, 2026-12-11): 52 draft items for E1 to E6 in
  `content/items/alevel-further-maths/further-calculus/`, 13 learning points, each item with a
  hint and an explanation. For all 52 the maths engine differentiates or integrates the function
  in the question itself (improper integrals, volumes of revolution, mean values, partial
  fractions with a quadratic factor, inverse trigonometric derivatives, trigonometric
  substitution). The 8 improper integrals moved to the engine's own integral on 2026-12-15, once
  it could take an infinite limit or a limit where the function has no value; before that it
  only evaluated a limiting value written for it. Every key was also checked numerically
  by a second method. No blind answer, adversarial review or fact check was run (no model-paid
  run without a recorded owner approval). Detail:
  `docs/sourcing/alevel-further-maths-edexcel-9fm0.md`.
- A-Level Further Maths items, further vectors (S7, 2026-12-11): 71 draft items for F1 to F5 in
  `content/items/alevel-further-maths/vectors/`, 16 learning points, each item with a hint and an
  explanation. All 71 are worked out by the maths engine: 23 numbers in matrix mode (a vector is
  a column matrix), 30 numbers from an expression built from the question's own numbers (angles,
  distances) and 18 multiple-choice items whose key the engine proves and whose other options it
  disproves. Every key was also worked out with exact fractions when the item was written. No
  blind answer, adversarial review or fact check was run (no model-paid run without a recorded
  owner approval). The engine cannot check an equation of a line or plane typed as an answer, so
  those questions ask for a number or are multiple choice. Detail:
  `docs/sourcing/alevel-further-maths-edexcel-9fm0.md`.
- A-Level Further Maths items, polar coordinates (S7, 2026-12-11): 40 draft items for G1 to G3
  in `content/items/alevel-further-maths/polar-coordinates/`, 9 learning points, each item with a
  hint and an explanation. 32 are worked out by the maths engine (conversions, values of r, and
  11 areas that the engine integrates itself from half of r squared); 8 multiple-choice items
  (converting an equation, recognising a curve) are listed for individual review. There is no
  sketching item: the app cannot draw or mark a sketch. No blind answer, adversarial review or
  fact check was run (no model-paid run without a recorded owner approval). Detail:
  `docs/sourcing/alevel-further-maths-edexcel-9fm0.md`.
- A-Level Further Maths items, hyperbolic functions (S7, 2026-12-11): 80 draft items for H1 to H5
  in `content/items/alevel-further-maths/hyperbolic-functions/`, 18 learning points, each item
  with a hint and an explanation. 67 are worked out by the maths engine (equations, derivatives,
  stationary points, integrals and numbers; real answers, no mode); 13 multiple-choice items
  (domains, ranges, graphs and the logarithmic forms in a letter) are listed for individual
  review. The first 74 were written before the engine read the arcosh form of an integral; once
  S6's #840 was on `dev`, 6 were added (three arcosh integrals on a stated domain, three
  stationary points). No blind answer, adversarial review or fact check was run: no model-paid
  run is made without a recorded owner approval and a ledger (lead, 2026-12-11). Detail:
  `docs/sourcing/alevel-further-maths-edexcel-9fm0.md`.
- A-Level Maths (S6, 2026-12-01): board **Pearson Edexcel 9MA0**, from the A-Level target boards
  (owner, 2026-11-27). Subject `alevel-maths`; topic tree
  `content/topic-trees/alevel-maths-edexcel-9ma0.json`: Pure (61 leaves), Statistics (14) and
  Mechanics (13), 88 leaves, one per content reference (A1 to S1) of the DfE "Mathematics AS and A
  level content" (April 2016, DFE-00706-2014, Open Government Licence). Every leaf has a verbatim
  DfE quote; all 88 pass the quote check exactly. Draft. Items so far (875 in all), all Pure but the 162 Mechanics items and the 120 Statistics items at the end:
  algebra and functions (B1 to B11), 120 draft items in
  `content/items/alevel-maths/pure/algebra-functions/`, 40 learning points with 3 items each;
  coordinate geometry (C1 to C4), 67 draft items in
  `content/items/alevel-maths/pure/coordinate-geometry/`, 21 learning points with at least 3 items
  each; differentiation (G1 to G6), 69 draft items in
  `content/items/alevel-maths/pure/differentiation/`, 23 learning points with 3 items each;
  exponentials and logarithms (F1 to F7), 64 draft items in
  `content/items/alevel-maths/pure/exponentials-logarithms/`, 21 learning points with at least 3
  items each; integration (H1 to H8), 54 draft items in
  `content/items/alevel-maths/pure/integration/`, 18 learning points with 3 items each; numerical
  methods (I1 to I4), 37 draft items in `content/items/alevel-maths/pure/numerical-methods/`, 11
  learning points with at least 3 items each (the owner approved all 37 on 2026-12-15, a
  `human-approval` check on each; they stay draft until the rest of the verification pipeline
  runs); sequences
  and series (D1 to D6), 61 draft items in `content/items/alevel-maths/pure/sequences-series/`, 20
  learning points with at least 3 items each; trigonometry (E1 to E9), 73 draft items in
  `content/items/alevel-maths/pure/trigonometry/`, 24 learning points with at least 3 items each;
  vectors (J1 to J5), 48 draft items in `content/items/alevel-maths/pure/vectors/`, 15 learning
  points with at least 3 items each (the owner approved all 48 on 2026-12-15, a `human-approval`
  check on each; they stay draft until the rest of the verification pipeline runs; 37 numeric
  answers worked out by the engine in matrix mode
  from the question's own vectors, 10 multiple choice items whose key the engine proves and whose
  other options it proves false, 1 multiple choice item checked by the writer only; questions may
  be written in i, j, k, but the engine reads an answer as a number or a column vector, so they ask
  for a component, a magnitude, an angle or a choice; no blind answer, adversarial review or
  fact-check has been run, as no spend is approved);
  and, in Mechanics, the language of kinematics (Q1), 9 draft items in
  `content/items/alevel-maths/mechanics/kinematics/q1.json`, 3 learning points with 3 items each (the owner approved all 9 on 2026-12-16, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs; 6
  numeric answers worked out by the engine from the question's own numbers, 2 multiple choice items
  whose numbers the engine proves, and 1 multiple choice item on the meaning of the words checked by
  the writer only; every signed answer has a stated positive direction or positions on the x-axis;
  no item shares its numbers with a GCSE Physics motion item; no model check has been run);
  and kinematics graphs (Q2), 12 draft items in
  `content/items/alevel-maths/mechanics/kinematics/q2.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-16, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs; graphs described by vertices; no drawn graph yet: each question lists the points its straight
  lines join, as whole numbers or to one decimal place, so a later renderer can draw them as given;
  10 numeric answers worked out by the engine from those coordinates and 2 multiple choice items
  whose numbers the engine proves, none checked by the writer only; no item shares its graph with
  another or its numbers with a GCSE Physics motion item; no model check has been run);
  and constant acceleration formulae (Q3), 12 draft items in
  `content/items/alevel-maths/mechanics/kinematics/q3.json`, 4 learning points with 3 items each (the owner approved all 12 on 2026-12-16 after four edits they asked for, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs; 8
  numeric answers and 1 pair of times worked out by the engine from the question's own numbers, and
  3 multiple choice items on deriving the formulae whose algebra the engine proves; g = 9.8 m/s² is
  stated wherever it is used and those answers are to 2 significant figures; a question asks for an
  acceleration under a stated direction, where the sign is required, never for "the deceleration";
  the app shows a pair of times without units, so the working states them; no item shares its
  numbers with a GCSE Physics motion item; no model check has been run);
  and calculus in kinematics (Q4), 12 draft items in
  `content/items/alevel-maths/mechanics/kinematics/q4.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-16 after two edits they asked for, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs; every answer worked out by the engine with its own calculus on the question's function of t: 3
  derivatives at a time, 4 definite integrals, 2 expressions found by integrating from a starting
  condition and 3 sets of times; no multiple choice; total distance over a turn is not asked: the
  engine cannot integrate |v|, so those items ask for a displacement and give the distance only in
  the working; no item shares its numbers with a GCSE Physics motion item; no model check has been
  run);
  and projectiles (Q5), 12 draft items in
  `content/items/alevel-maths/mechanics/kinematics/q5.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-17 after one edit they asked for, a `human-approval` check on each; they stay draft until the rest of the verification pipeline runs; every answer is the value of an expression of the question's own numbers, worked out by the
  engine and rounded by it to 2 significant figures, which is what g = 9.8 m/s² supports; 4 of them
  in matrix mode from an i, j velocity; angles in degrees are converted inside the verify
  expression, as the engine has no degrees mode for value checks; one item has a quadratic with a
  root to reject, where the engine checks the value of the root kept and the working says why the
  other is rejected; no multiple choice; no item shares its numbers with a GCSE Physics motion
  item; no model check has been run);
  and forces and Newton's first law (R1), 9 draft items in
  `content/items/alevel-maths/mechanics/forces/r1.json`, 3 learning points with 3 items each (the
  owner approved all 9 on 2026-12-17 with one presentation note they asked for, a `human-approval`
  check on each; they stay draft until the rest of the verification pipeline runs; 7
  numeric answers worked out by the engine from the question's own forces, one of them in matrix
  mode from forces in i and j; 2 multiple choice items on what the first law says about the motion,
  whose keys are the writer's alone because the engine cannot prove a statement in words; a test
  caps such keys at 2 on this leaf; every signed answer has a stated positive direction; where a
  question names its unknown with the unit already given (F N, b in (ai + bj) N) the answer is the
  plain number and "F = 480" is accepted; no item shares its numbers with a GCSE Physics forces
  item or a vectors-strand forces item; no model check has been run);
  and Newton's second law (R2), 12 draft items in
  `content/items/alevel-maths/mechanics/forces/r2.json`, 4 learning points with 3 items each (the
  owner approved all 12 as written on 2026-12-17, a `human-approval` check on each; they stay draft
  until the rest of the verification pipeline runs; every answer is the value of an expression of the question's own numbers, worked out by the engine and
  exact; 3 in matrix mode from forces or an acceleration in i and j; every item combines more than
  one force or goes on to a second step, which a test holds; no weight and no g, which belong to
  R3; a slowing body is asked for its acceleration under a stated positive direction or for the
  magnitude of its deceleration; no multiple choice; no item shares its numbers with a GCSE Physics
  forces item or an earlier A-Level one; no model check has been run);
  and weight and motion under gravity (R3), 12 draft items in
  `content/items/alevel-maths/mechanics/forces/r3.json`, 4 learning points with 3 items each (the
  owner approved all 12 as written on 2026-12-17, a `human-approval` check on each; they stay draft
  until the rest of the verification pipeline runs; every answer is the value of an expression of the question's own numbers, worked out and rounded by the
  engine; every item states the g it uses, 9.8 or 9.81 m/s², and asks for the figures that value
  supports, 2 or 3, which a test holds; g = 10 is not used; every item converts a unit, combines
  the weight with another force or goes on a step, so none is W = mg alone; a signed answer has
  upwards stated as positive; no multiple choice; no item shares its numbers with a GCSE Physics
  weight item or an earlier A-Level mechanics one; no model check has been run);
  and friction (R6), 12 draft items in `content/items/alevel-maths/mechanics/forces/r6.json`, 3
  learning points with 4 items each (the owner approved all 12 as written on 2026-12-22, a
  `human-approval` check on each; they stay draft until the rest of the verification pipeline runs;
  every answer is the value of an expression of the question's
  own numbers, worked out and rounded by the engine to the figures its stated g supports; every
  item is on a rough surface and says whether the body is sliding or on the point of sliding, and a
  body said to slide down a slope has tan θ more than μ, all of which a test holds; two items ask
  for μ and declare it; no multiple choice; smooth inclined planes are not in this leaf: they are
  under R2's second file (lead ruling 2026-12-22); no item shares its numbers with a GCSE
  Physics forces item or an earlier A-Level one; no model check has been run);
  and moments (S1), 12 draft items in `content/items/alevel-maths/mechanics/moments/s1.json`, 4
  learning points with 3 items each (the owner approved all 12 on 2026-12-22, with the second
  sentence of `s1-0104` in the owner's own wording, a `human-approval` check on each; they stay draft
  until the rest of the verification pipeline runs; every answer is the value of an expression of the question's
  own numbers, worked out by the engine; simple static settings only, which a test holds:
  horizontal light or uniform rods with vertical forces, no ladder, friction, angled force or
  unknown centre of mass; g is stated only where a weight comes from a mass, with the figures to
  match; a signed moment states anticlockwise as positive; every tilting item says the body is on
  the point of tilting about a named support; no multiple choice; no item shares its numbers with
  a GCSE Physics moments item or an earlier A-Level mechanics one; no model check has been run);
  and resultant forces and motion in a plane (R5), 12 draft items in
  `content/items/alevel-maths/mechanics/forces/r5.json`, 4 learning points with 3 items each (the
  owner approved all 12 as written on 2026-12-22, a `human-approval` check on each; they stay draft
  until the rest of the verification pipeline runs; every answer is the value of an expression of the question's own numbers, worked out by the engine: 9
  rounded to 3 significant figures and 3 exact; angles in degrees are converted inside the check;
  every question that asks for a direction says how the angle is measured, which a test holds; one
  item names its unknown, p, and declares it; forces are in more than one direction in every item;
  no g, slope or friction: the smooth inclined plane is left to R6 by the lead's ruling of
  2026-12-22; no multiple choice; no item shares its numbers with a GCSE Physics forces item or an
  earlier A-Level one; no model check has been run);
  and, the first Statistics leaf, populations, samples and sampling techniques (K1), 12 draft items
  in `content/items/alevel-maths/statistics/sampling/k1.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-22, with the prompt of `k1-0104` and one sentence of
  `k1-0111` in the owner's own wording, a `human-approval` check on each; they stay draft until the
  rest of the verification pipeline runs; 9 numeric answers worked out by the engine as the value of an expression of the question's own
  numbers, all exact: the engine has no statistics check, so it proves the arithmetic only; 3
  multiple choice keys are the writer's alone, capped at 3 by a test; only simple random sampling
  and opportunity sampling are named, as those are the two the DfE document names, and other
  methods are described in plain words (lead ruling 2026-12-22); each item cites the one of the
  four K1 statements it rests on; nothing from the large data set, a Pearson resource; no model
  check has been run);
  and Newton's third law, equilibrium and connected particles (R4), 12 draft items in
  `content/items/alevel-maths/mechanics/forces/r4.json`, 4 learning points with 3 items each (the
  owner approved all 12 on 2026-12-22, with one sentence each of `r4-0103` and `r4-0112` and the last
  step of `r4-0108`'s working in the owner's approved wording, a `human-approval` check on each; they
  stay draft until the rest of the verification pipeline runs; 11
  numeric answers worked out by the engine from the question's own numbers, to 2 significant
  figures wherever g = 9.8 m/s² is used; 1 multiple choice item on which two forces form a third
  law pair, whose key is the writer's alone because the engine cannot prove a statement in words,
  with a test capping such keys at 1 on this leaf; every surface and pulley is smooth and motion is
  along a line, as friction belongs to R6 and motion in a plane to R5; one equilibrium item
  resolves a force at an angle; a pulley answer is one expression that collapses the two equations
  of motion, which the working shows; no item shares its numbers with an earlier forces item; no
  model check has been run);
  and mutually exclusive and independent events (M1), 12 draft items in
  `content/items/alevel-maths/statistics/probability/m1.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-22, with the independence sentence of `m1-0112` in the
  owner's own wording, a `human-approval` check on each; they stay draft until the rest of the
  verification pipeline runs; every answer is the value of an expression of the question's own numbers, worked out by the
  engine and exact, 10 decimals and 2 fractions in simplest form; every question says in words that
  its events are mutually exclusive or independent, which a test holds; no conditional
  probability, tree or Venn diagram or two-way table, which belong to M2; the DfE statement linking
  to distributions is left for N1 and N2; no multiple choice; no model check has been run);
  and averages, spread and standard deviation (L3), 12 draft items in
  `content/items/alevel-maths/statistics/data/l3.json`, 4 learning points with 3 items each (the
  owner approved all 12 on 2026-12-22, with the end of `l3-0110`'s working in the owner's own
  wording, a `human-approval` check on each; they stay draft until the rest of the verification
  pipeline runs; every answer is the value of an expression of the question's own numbers, worked out by the engine, 6
  exact and 6 rounded to 3 significant figures; every item that asks for a variance or a standard
  deviation states its formula in the question and divides by n, because the DfE document does not
  say which divisor to use and no board document is read (lead ruling 2026-12-22), which a test
  holds; coding is left out; no multiple choice; no model check has been run). Statistics leaves
  L1 (diagrams for single-variable data) and L2 (scatter diagrams and correlation) wait on diagram
  support and have no items (lead ruling 2026-12-22);
  and conditional probability (M2), 12 draft items in
  `content/items/alevel-maths/statistics/probability/m2.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-22, with the prompt of `m2-0106` and the prompt, working
  and hint of `m2-0109` in the owner's approved wording, a `human-approval` check on each; they
  stay draft until the rest of the verification pipeline runs; every answer is the value of an expression of the question's own numbers, worked out by the
  engine and exact; every probability and count is given in words, the condition is said in words,
  and no question shows a diagram or a table, which a test holds: a tree or Venn diagram is the
  pupil's method, so this leaf does not wait on diagram support (lead ruling 2026-12-22); three
  items reverse the condition; no multiple choice; no model check has been run);
  and outliers and cleaning data (L4), 12 draft items in
  `content/items/alevel-maths/statistics/data/l4.json`, 4 learning points with 3 items each (the
  owner approved all 12 as written on 2026-12-22, a `human-approval` check on each; they stay draft
  until the rest of the verification pipeline runs; 9
  numeric answers worked out by the engine, all exact; every numeric outlier question states the
  rule it uses, 1.5 × the interquartile range beyond a quartile or 2 standard deviations from the
  mean, because the DfE document gives no rule and no board document is read (lead ruling
  2026-12-22), which a test holds; 3 multiple choice keys on whether to keep, correct or remove a
  value are the writer's alone, capped at 3 by a test; the L4 statement on data presentation
  techniques has no item and waits on diagram support; no model check has been run);
  and discrete distributions and the binomial distribution (N1), 12 draft items in
  `content/items/alevel-maths/statistics/distributions/n1.json`, 4 learning points with 3 items
  each (the owner approved all 12 on 2026-12-22, with the workings of Q10 to Q12 in the owner's
  approved wording, a `human-approval` check on each; they stay draft until the rest of the
  verification pipeline runs; every answer is the value of an expression of the question's own numbers, worked out by
  the engine and exact; every binomial item has n at most 6, which a test holds, so nothing is
  rounded and no calculator distribution function is needed; the engine's value check has no nCr,
  so each binomial coefficient is written into the check as a product by the writer and listed in
  the sourcing record for hand-checking (lead ruling 2026-12-22); no item uses the mean or
  variance of a random variable, which the DfE wording excludes and a test holds; no multiple
  choice; no model check has been run);
  and choosing a distribution (N3), 12 draft items in
  `content/items/alevel-maths/statistics/distributions/n3.json`, 4 learning points with 3 items
  each (the owner approved all 12 on 2026-12-22, with Q3, the workings of Q4 to Q6, Q10's option C
  and working, and Q12 in the owner's approved wording, a `human-approval` check on each; they stay
  draft until the rest of the verification pipeline runs; 7 numeric answers worked out by the engine and exact: reading n and p off a context, and
  where a Normal model allows impossible values, using the rule "almost all values lie within 3
  standard deviations of the mean", which each such question states; 5 multiple choice keys on
  which model fits and which binomial condition fails are the writer's alone, a cap of 5 on this
  leaf only (lead ruling 2026-12-22), with exactly one condition failing in each; no item asks for
  a Normal probability; no model check has been run). Statistics leaves N2 (the Normal
  distribution) and O3 (hypothesis tests for a Normal mean) wait on a Normal probability check in
  the maths engine and have no items (lead ruling 2026-12-22);
  and the language of hypothesis testing (O1), 12 draft items in
  `content/items/alevel-maths/statistics/hypothesis-testing/o1.json`, 4 learning points with 3
  items each (the owner approved all 12 on 2026-12-22, with Q1's and Q8's prompts, hints and
  workings in the owner's approved wording, a `human-approval` check on each; they stay draft until
  the rest of the verification pipeline runs; 9 numeric answers worked out by the engine and exact: binomial p-values and the
  probabilities of critical and acceptance regions with p = 1/2 or n at most 6, each binomial
  coefficient written into the check by the writer, and comparisons of a given correlation
  coefficient with a given critical value or p-value; every question states the significance level
  and whether the test is 1-tail or 2-tail, which a test holds; no correlation coefficient is
  calculated and no Normal test is used; 3 multiple choice keys on hypotheses and conclusions are
  the writer's alone, capped at 3 by a test, with every keyed conclusion worded as evidence and
  never proof; no model check has been run);
  and hypothesis tests for a binomial proportion (O2), 12 draft items in
  `content/items/alevel-maths/statistics/hypothesis-testing/o2.json`, 4 learning points with 3
  items each (the owner approved all 12 on 2026-12-22, with Q7's working and Q9's prompt in the
  owner's approved wording, a `human-approval` check on each; they stay draft until the rest of the
  verification pipeline runs; 9 numeric answers worked out by the engine and exact: p-values, the probabilities of
  critical regions and the probability of incorrectly rejecting the null hypothesis, with p = 1/2
  or n at most 6, each binomial coefficient written into the check by the writer; every question
  states the significance level and whether the test is 1-tail or 2-tail, and every numeric
  question states both hypotheses and the binomial model, which a test holds; the 2-tail p-value
  item says in the question that one tail is compared with half the significance level, because
  the DfE document gives no convention; no Normal test is used; 3 multiple choice keys on
  conclusions and the meaning of the significance level are the writer's alone, capped at 3 by a
  test, with every keyed conclusion worded as evidence and never proof; no model check has been
  run);
  and quantities and units (P1), 12 draft items in
  `content/items/alevel-maths/mechanics/quantities/p1.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-22, with the abbreviation SI outside the citations and Q9's
  working in the owner's approved wording, a `human-approval` check on each; they stay draft until
  the rest of the verification pipeline runs; 9 numeric answers worked out by the engine: conversions into metres, seconds and kilograms,
  speeds in m/s, an acceleration in m/s², a force, a weight and a mass, with the conversion
  factors written into the check by the writer; metric and S.I. units only; every numeric
  question names the unit it wants and declares it, and the two weight items state g = 9.8 m/s²,
  which a test holds; the unit of a moment is left to S1 because the DfE wording that names it is
  not an exact match; 3 multiple choice keys on naming quantities and units are the writer's
  alone, capped at 3 by a test; no model check has been run);
  and forces that need resolving (R2, second file), 12 more draft items in
  `content/items/alevel-maths/mechanics/forces/r2-resolving.json` (ids r2-0113 to r2-0124; the
  first file `r2.json` is unchanged), 4 learning points with 3 items each (the owner approved all
  12 on 2026-12-22, with Q11's hint and working in the owner's approved wording, a `human-approval`
  check on each; they stay draft until the rest of the verification pipeline runs; smooth inclined planes
  and a force at an angle on a smooth floor; every answer worked out by the engine with the angle
  in degrees; every question states that the surface is smooth, the angle, the forces that act
  and a direction or magnitude, and states g where it is used, 9.8 m/s² for 2 significant figures
  and 9.81 m/s² for 3, which a test holds; no multiple choice; no model check has been run);
  and modelling with probability (M3), 12 draft items in
  `content/items/alevel-maths/statistics/probability/m3.json`, 4 learning points with 3 items each
  (the owner approved all 12 on 2026-12-22, with Q1's prompt, hint and working, Q7's working, Q9's
  prompt, hint and working, Q11's working, and the expected-number flashcard fact and its question
  in the owner's approved wording, a `human-approval` check on each; they stay draft until the rest
  of the verification pipeline runs; 9 numeric answers worked out by the engine and exact: what a stated model predicts, the same
  probability under a more realistic assumption, and the difference between the two, so the effect
  of an assumption is a number; every question names its model and what it assumes, which a test
  holds; the engine proves each model's arithmetic, not that an assumption is realistic; a
  predicted count is n × p in plain words and no item uses "expected value" or the mean of a
  random variable (lead ruling 2026-12-22), though two items ask for the "expected number" in
  the owner's wording of 2026-12-22; 3 multiple choice keys on critiquing an assumption are
  the writer's alone, capped at 3 by a test; no model check has been run).
  Every item has a hint and an explanation, and every numeric or worked answer is worked out or
  checked by the maths engine from the question itself (none is author-checked). Of the 132 multiple choice items, 115 have no engine check of the option; the engine proves the
  key of the other 17 (10 vectors items, 2 on the language of kinematics, 2 on kinematics graphs and 3 on deriving the constant acceleration formulae). 611 items list
  `facts` and the fact-check stage has not been run. None can be served: they stay draft until the
  remaining pipeline checks have run and the owner has signed them off. Live marking is no longer
  what holds them: since F47 and F48 (2026-12-15) the app sends the engine's options for A-Level
  items (`packages/core/src/live-expected.ts`); a typed line or plane equation is still left
  unmarked. The 64 exponentials and logarithms items and the 37 numerical methods items (2026-12-15) have had no blind answer,
  adversarial review or fact-check: no spend is approved for them (lead ruling 2026-12-15), so they
  stay draft until those run under a budget the owner approves. Seven of them (an equation answered
  to 3 significant figures) are checked as the value of the writer's rearranged expression; the
  engine's `solve` check confirmed each rearrangement when the items were built, and that check is
  not stored in the item. Named unknowns (2026-12-22): a number item that asks for "the value of"
  a single letter or a derivative (k, t, dy/dx, d^2y/dx^2) declares it as `answer.subject`, so an
  answer typed "k = 4" or "dy/dx = 3" is marked right; a test holds this for the whole subject
  (26 older items gained the field, marking data only, no wording changed). Rule for this subject: no Pearson document is fetched, stored, quoted or
  machine-read (Pearson reserves text and data mining and AI rights,
  `docs/research/pearson-terms-2026-11.md`); quotes come from the DfE document only, and `spec_ref`
  holds the DfE reference. Pearson location-only citations are a follow-up. Sourcing record:
  `docs/sourcing/alevel-maths-edexcel-9ma0.md`.
- Citation `supports` names only what the quote itself backs. A specification quote backs the
  question being in scope (`question`, `topic`); maths answers are backed by the maths engine,
  not by a citation. Sourcing record: `docs/sourcing/gcse-maths-1ma1-pilot.md`.
- A-Level verify methods (S6, 2026-12-01): the maths engine works these out from the function in
  the question, so a writer never supplies the derivative or integral an answer is checked
  against: `derivative` (any order; expression, or value at a point), `integral` (indefinite up to
  a constant, with a constant of integration required; definite as a value), `compose`,
  `inverse` (a domain point picks the branch), `partial_fractions` (equal and in that form),
  `derivative_roots` (stationary points), `tangent` (tangent or normal line), `implicit_derivative`,
  `parametric_derivative` and `differential_equation` (a solution of dy/dx = f(x, y), through a
  point or with one arbitrary constant that can give every solution: x^2 + c^2 and e^(x + c)
  are refused, c e^x passes). Second order and coupled equations (S6, 2026-12-15,
  `services/maths/app/differential.py`): `second_order_equation` checks a solution of
  a y'' + b y' + c y = f(x) with number coefficients, and `coupled_equations` checks one of a pair
  x' = a x + b y + f, y' = c x + d y + g. A particular solution needs two conditions that fix
  exactly one solution (else the check is refused); a general solution needs exactly two
  arbitrary constants that can give every solution, written as A u + B v + p or as amplitude and
  phase (R sin(wt + k)); A^2 or e^A in place of a constant is not passed. Not decided, so
  refused: a letter in a coefficient, a right-hand side not defined for every x, and (a limit
  of the reader) a root inside an exponent such as e^(x sqrt(2)). The letter e is Euler's number in them. Model solution
  `steps` are refused with all but `derivative_roots`. Opt-in, off by default: `real: true` on
  `solve` (real roots only) and `euler: true` on `solve` and numeric expressions. Not built:
  two letters written together ("xh"). Rule: no author-checked maths items; if the engine cannot
  check an answer, the engine is extended first. An indefinite integral must be defined wherever
  the function is, or the item states the `domain` it is meant on (ln x + c for 1/x needs
  `domain: ["0", null]`). Nothing passes on sampled values alone: root sets, branches (corners
  and cusps end one) and inverses are proved or the check is an error. `expanded` follows the
  live-marking rule (F33: no bracketed sum is left as written, so 2(x - 1) + 1 is not expanded). An answer with a point
  removed (2x^2/x for 2x) is not the answer. `/check-working` takes `expected.euler` and
  `expected.real` so live marking can read an A-Level item the way content checking did; since
  F47 (2026-12-15) the app sends them, and `verify.mode`, from core `liveExpectedAnswer` (shared
  with content checking's `liveAnswerChecks`). F48: a `partial_fractions` item is sent
  `form: "partial_fractions"` with the question's fraction (and `variable` when not x), so the
  unsplit fraction is not accepted live (engine side S6 #910). Complete, or not claimed (lead ruling, 2026-12-08): the engine says
  "these are all the roots" (`trig_solve`, `derivative_roots`) only where that is proved
  (polynomials, a polynomial in one wave, and what identities reduce to those); otherwise it
  returns the outcome `completeness_not_proved`, never a pass. Such items are not supported yet:
  they fail content validation, and no approval route exists (if one is ever needed it will be a
  named check in the verification record, owned by S5's reviewer tools; lead decision,
  2026-12-08). Details: `docs/VERIFICATION.md`.
- Partial fractions with a quadratic factor (S6, 2026-12-11, `services/maths/app/partial_fractions.py`).
  A term may be a linear numerator (Ax + B) over a power of one quadratic factor that does not
  factorise: number coefficients and a negative discriminant (`x^2 + 1`, `x^2 + 2x + 5`). `x^2 - 2`
  factorises with surds, so `1/(x^2 - 2)` is not a partial fraction; nor is anything over a cubic
  or higher factor, or over a quadratic with a letter in it (not decided).
- A-Level coordinate geometry methods (S6, 2026-12-01): `line` (through a point with a gradient,
  a second point, or parallel or perpendicular to another line; or a perpendicular bisector),
  `circle` (centre and radius, a diameter, three points, or an equation the engine completes the
  square on), `circle_tangent`, `intersection` (where two curves meet) and `cartesian` (the
  engine eliminates the parameter). An answer is an equation in any form and passes only when it
  is the same line or curve; a zero multiple or an extra factor fails. A parametrisation that
  traces only part of its curve (x = t², y = t⁴ is y = x² for x ≥ 0 only) must state the part,
  and the engine checks it; where it cannot decide (half a circle, a circle traced twice) the
  check is an error, never a pass. Three limits (review, 2026-12-09): a bare parameter beside
  trigonometry (x = t, y = sin t) is an error; an equation with a letter in a denominator, root
  or function as written (y = x²/x) is an error for `intersection`, `line` and `circle`; and a
  `cartesian` answer that as written is defined for only part of the curve (y = sqrt(x)^4 for
  y = x²) fails. Every constant part of anything it reads is real as written (review,
  2026-12-10): (x - sqrt(-1))² + y² = 1 is an error, not a circle of radius 1. In a
  `cartesian` check an angle must be kt for a whole number k (plus at most a rational multiple
  of pi), and trigonometry that would expand to a degree above 50 (cos(26t), cos(4t)^50) is
  refused before it is expanded. Any equation or expression it reads of more than 500 terms or degree above 50
  when multiplied out, counted from how it is written (((x + y)^50)^50 is degree 2500), is an
  error before anything is expanded (2026-12-10). In `services/maths/app/coordinate.py`.
- A-Level sequences and series methods (S6, 2026-12-01): `binomial` (the engine expands
  (a + bx)^n: the full expansion, the first terms, one coefficient, the range of validity |x| < k
  for a power that is not a positive whole number, or an approximation, which is refused outside
  that range), `choose` (nCr and n!), `sequence` (a term or the period of a formula or a
  recurrence, in exact fractions; increasing, decreasing, periodic or neither as a fact proof),
  `series_sum` (sigma notation added term by term; to infinity only for a geometric term with
  ratio between -1 and 1), `arithmetic` and `geometric` (from first term and difference or
  ratio, or from two terms; term, sum, number of terms, the first term to pass a value, and sum
  to infinity only when the ratio is between -1 and 1). Limits: 20 terms of an expansion, 1,000
  steps of a recurrence, 10,000 terms of a sum. As written (self-review, 2026-12-09): a binomial
  expression must have the form (a + bx)^n as written, a binomial answer must be defined
  wherever the expansion is used (8x^4/x is not 8x^3), and a formula answer in n must be defined
  at every term. "Every term" means every whole number the formula is used at, not every real
  number (review, 2026-12-10): (4n - 1)(2n - 3)/(2n - 3) and 2(-3)^(n - 1) are accepted, and a
  formula with no value at some term (0/(n - 200)) is refused for an nth-term or sum-formula
  answer, for a period or a periodic, increasing or decreasing claim, and for the term of a sum
  to infinity. Undecided is an error. A numeric answer is real in every part as written, like
  the givens: 120 + sqrt(-1) - sqrt(-1) is an error, not 120. A binomial's bracket and power
  are taken from the form as written, so (1 + x)^1 is read as a power, and a constant in it that
  is not real is an error even when it cancels. The written power has no letter in it, and a
  power of a power is only combined when the outer power is whole (sqrt((x - 1)^2) is refused,
  1/(1 - 3x)^2 is read; 1/sqrt(1 + x) is read because its bracket is positive near 0). Own
  review, 2026-12-10: a field that holds a number has no letter in it as written (x/x is not 1,
  35 + 0/x is not 35) and a formula, given or answer, only its own letter; 0 to a power that is not
  positive and a fractional power of a negative number count as not defined at a term; a
  binomial expansion answer must be written expanded (the live-marking rule); `neither` is
  judged from `from_term`; arithmetic formulas are compared at the terms, as geometric ones
  are. Not yet closed, in shared code: a modulus hides a part that is not real
  (|sqrt(-4)| reads as 2), and an answer compared with rounding or a tolerance is not checked
  as written. In `services/maths/app/sequences.py`.
- A-Level trigonometry methods, part A (S6, 2026-12-01): `triangle` (three of the sides and
  angles, at least one side: the engine picks the sine rule, the cosine rule or (1/2)ab sin C;
  impossible triangles are errors and the ambiguous case must say acute or obtuse), `sector`
  (two of radius, angle, arc length and area give the rest, plus perimeter and segment area) and
  `trig_graph` (period, amplitude, greatest and least value of a + b sin(cx + d), or cos or
  tan; it must be one plain wave as written, so 3 + 2sin(x)\*x/x is an error). Every angle
  states its unit, degrees or radians. An answer is real in every part as written, like the
  givens (review, 2026-12-10): 6 + sqrt(-1) - sqrt(-1) is an error, not 6, and so is a graph's
  function with such a part. A field that holds a number has no letter in it as written (3x/x
  is not 3). In
  `services/maths/app/trigonometry.py`.
  There was no earlier GCSE triangle or sector code in the engine, so this is the one
  implementation.
- A-Level trigonometry methods, part B (S6, 2026-12-01): `trig_solve` (exactly the solutions of
  an equation in an interval, in degrees or radians; each must satisfy the equation as written;
  the set passes only when it is proved complete (see "Complete, or not claimed" above); a
  numeric scan of 3,600 steps can only show a set is wrong;
  ends are closed unless the item says otherwise; a rounded solution within rounding of an end
  needs the item to say), `harmonic_form` (a cos x + b sin x as R cos(x - α) and the three
  related forms, with α between 0 and a right angle) and `small_angle` (sin kx and tan kx become
  kx, cos kx becomes 1 - (kx)²/2). As written (self-review, 2026-12-09): a harmonic expression
  must have its form as written (3cos x + 4sin x + 0/x is an error), each small angle must be a
  multiple of the letter as written, and a small-angle answer must be defined wherever the
  expression is within 0.1 of zero (2x³/x is not 2x²).
- Numerical methods in the maths engine (S6, 2026-12-15, `services/maths/app/numerical.py`): two
  numeric check kinds. `trapezium` gives the trapezium rule estimate from a function, its limits and
  1 to 100 equal strips, or from 2 to 101 ordinates and the strip width; the function as written
  must be defined and real on the whole interval. `newton_raphson` gives the value after 1 to 10
  steps of x - f(x)/f'(x) from a start, with nothing carried as an approximation (lead ruling
  2026-12-15). A step between fractions is exact arithmetic. Since 2026-12-15 any other step (cos 1,
  e^0.5, a surd) is followed too: the point stays the exact expression it is, and only the one
  rounding rule turns the last point into figures, so e^x - 3x and cos x - x can be checked. Such a
  value is compared only to `decimal_places` or `significant_figures` (a tolerance or no rounding
  is an error). Away from fractions the function must be smooth (not |x|) with a domain made of
  stretches (not tan x). A zero gradient, a gradient or a domain edge that cannot be told from the
  point, a step outside the domain (the last one included), a fraction of more than 2,000 digits
  or a point of more than 300 operations (about three steps of a short function; sized so a check fits live marking's 5 seconds) is an error. Both hand an
  exact value to the one rounding rule, which is exact, so a value is rounded however large it is
  and however close to a rounding boundary (since 2026-12-15; before the rounding was exact these
  two cases were refused); an approximation is never rounded or compared. Bounds: a function of
  at most 200 operations and degree 50 as written, no point or value above 10^100. Iteration uses
  `sequence` (`first`, `next`) and a change of sign the fact kind `sign_change`.
  `docs/VERIFICATION.md`, "Numerical methods".
- Maths templates (T1, `docs/TEMPLATES.md`): items can be generated by the maths engine from a
  template (`services/maths/app/templates/`), recorded as `template: {id, version, seed}`. The
  same seed always remakes the same item; every instance is cross-checked (content checks plus
  an independent recheck of the question text) and the build fails on any disagreement. Built
  with `pnpm content:templates` into `content/items/gcse-maths-higher/templated/` (never edited by
  hand; pytest checks they match a fresh generation; a clean `pnpm content:templates` leaves no diff, because the build writes compact JSON that prettier lays out as the content tools do, and test:scripts checks every template file is in that layout and pytest that the GCSE maths preview is current, from 2026-12-10). A rebuild keeps unchanged items' review
  records. They are ordinary `draft` items in the same pipeline and review queue. Template
  citations reuse quotes already used in the same topic. Pilot (2026-11-26): 5 templates (A4,
  A17, A19, N12, N9), 5 items each; T1c added A18, A25, N10, N5 and A7 (50 items in all). Fresh numbers per student at run time is not built yet.

## Maths engine

- `services/maths`: SymPy, no AI. `POST /check-working` returns the 0-based index of the first
  line of working that does not follow from the previous line, and whether the final answer is
  correct. Input is limited to safe maths (single letters, a few functions, 200 characters).
- Deployed maths engine (Cloud Run, `deploy-maths.yml`): 512 MiB, 1 CPU, 0 to 2 instances, and a
  30-second request timeout (`--timeout 30s`, G21; Cloud Run's default is 300 s): the caller gets
  HTTP 504 at 30 s. The check itself does not run that long: the engine's own budget (next
  line) stops it at 5 seconds. Only live marking calls it over HTTP; content checks
  run the engine locally (`createPythonChecker`).
- Not a number anywhere (S6, 2026-12-09): the engine's one reader looks at every written part
  of an expression, so one that divides by zero inside ((1/0)^-1, x/(1/0), 1/log(0), which
  SymPy would otherwise read as 0) is not a number, equals nothing and is marked wrong. It is
  not an unreadable line. In `services/maths/app/equivalence.py` (`parse`).
- Powers of powers (S6, 2026-12-10): the reader's limit of 50 on an exponent applies to the
  product of the exponents of a power of a power: (x^10)^10 is refused as x^100 is, and
  ((((3^50)^50)^50)^50)^50 is refused at once (it used not to finish being read). An exponent
  counts as the number it works out to (x - x + 50 is 50) and is checked before its power is
  worked out. A root counts as 1 (sqrt(x)^4 is 4); a written 0, 1 or -1 to any power is exempt.
  One pass over the written tree, in `services/maths/app/equivalence.py`
  (`_hidden_non_number`). The same pass keeps one more limit: no number of more than 4300 digits
  is built while reading, as a whole number or as the top or bottom of a fraction (a power, product, sum and e^(...) are sized from their parts before
  they are built, and what any other function returns is measured), so exp(50 ln(...)) towers
  and exp(10^9) are refused as "too large to read". And a number written as functions inside
  functions is refused past two deep (`MAX_NESTED = 2`: sin(arccos(3/5)) is read, sin(cos(tan(1)))
  is not), before the outer one is worked out: each layer roughly trebles SymPy's work, and
  eight deep took 6 to 18 seconds within 200 characters. Round a letter depth is not limited
  (sin(cos(tan(x))) is read). No string in the question bank nests past one. This removes the
  growth, it is not a bound on time: the engine's budget is.
- A number is a number as written, in every A-Level method (S6, 2026-12-10): an answer that
  reads as a number, and every number a method is given (a point, a limit, a gradient, a centre,
  a radius), has no letter in it (2x/x is not 2, 3 + 0/k is not 3) and is real in every part
  (3 + sqrt(-1) - sqrt(-1) is not 3). One rule, `number_as_written` in
  `services/maths/app/calculus.py`, applied by `content_check` to every accepted answer and in
  the shared rounding path (`decimal_places`, `significant_figures`, `tolerance`), which used to
  skip each method's own checks. The reader's as-written tree (`parse(text, evaluate=False)`)
  has nothing worked out in it, not even inside a modulus (|sqrt(-4)| is not already 2). And a
  power is defined where the point-by-point rule gives it a value: x^(1/3) for x >= 0 only, 0^x
  for x >= 0 only (`piece_domain`); for a periodic base, sin(x)^(1/3), in every period of the
  interval asked about, and undecided over all the reals. These are content checks (item answers); live marking of
  typed working (`/check-working`) reads through the same `parse`.
- The maths engine's budget (S6, 2026-12-10): every piece of engine work runs in a separate
  worker process and is killed if it goes over its budget (`services/maths/app/budget.py`).
  Live requests: 5 seconds and 256 MB each; over budget is HTTP 413 with `too_large: true`, which
  the API treats as not marked (never right, never wrong). Content checks
  (`python -m app.content_check`): 20 seconds and 256 MB each; over budget is
  `outcome: "over_budget"`, the item fails and the rest of the batch still runs. The memory figure
  is an allowance above the loaded engine. Waiting for the worker counts against the time: a
  live request still waiting when its 5 seconds are up is HTTP 503 with `busy: true` (also not
  marked). An answer worked out after a MemoryError is never used, even if the work caught it. `MATHS_BUDGET_SECONDS` and `MATHS_BUDGET_MEMORY_MB`
  override the numbers. One worker per service instance (one CPU, 512 MB).
- `/check-working` expected answers (S6, 2026-12-08): `expected` holds exactly one of three
  kinds. `solutions` (a list; the last line must give exactly these values), `expression` (with
  optional `form` and `subject`), or `equation`: an answer that is itself an equation (a line, a
  circle), right in any form. With `equation`, **only the final line is marked** and the lines
  before it are not judged: `first_wrong_line` is always null and `final_answer_correct` says
  whether the last line is the same relation (a non-zero constant multiple, with the same
  restrictions as written: y = 1/x is not xy = 1). An unreadable line is still reported. Two
  options say how the item reads what is typed, both false by default: `euler` (e is Euler's
  number; applies to all three kinds) and `real` (letters are real numbers; not used by
  `equation`). `constants` (two capital letters) lets the final line of a general solution use its
  two arbitrary constants either way round; a new letter or a changed sign is still wrong. The same rule is the engine's `equation` check kind for content. An equation of
  more than 500 terms, or of degree above 50, when multiplied out, counted from how it is written
  before anything is expanded, is refused (marked not correct in live marking). `docs/VERIFICATION.md`, "The same
  equation".
- `/check-working` partial fractions and named matrices (S6, 2026-12-15, #910):
  `expected.form: "partial_fractions"` with `expected.expression` (the fraction) and an optional
  `expected.variable` (one letter, default x; refused with any other form). The final line is
  marked by the same `partial_fractions` content check (equal to the fraction and written as
  partial fractions), so the fraction typed back unsplit is not correct. `expected.where` (named
  matrices, at most 10) is read only with `mode: "matrix"`. The app sends the partial fractions form (and the
  variable when it is not x) for items with `verify.method: "partial_fractions"`, since F48
  (#926, `packages/core/src/live-expected.ts`, `apps/api/src/learning/items.ts`). It does not
  send `where` yet: live marking sends the item's answer, which holds no names.
  `services/maths/README.md`.
- Modulus (S7, 2026-12-01): the engine reads `abs(...)` and bars (`|2x - 1|`) as the modulus of a
  real expression. Bars pair left to right; bars inside bars are refused (use `abs(...)` for the
  inner one). Modulus equations are solved over the real numbers. Letters are not assumed real,
  so `|x|^2` is not treated as `x^2`. `services/maths/README.md`.
- Matrices (S7, 2026-12-01): opt-in per item with `verify.mode: "matrix"`. Matrices are written
  by rows (`[[1, 2], [3, 4]]`); the engine checks sums, scalar multiples, products, whole-number
  powers, inverses, transposes, determinants and single entries, and refuses sizes that do not
  fit or a singular inverse. Lines of working and a typed matrix answer are checked through
  `/check-working` with `mode: "matrix"`. Up to 6 by 6. The app has no matrix display or entry
  box yet, so matrix items stay draft.
- Vectors in matrix mode (S6, 2026-12-11, in S7's `services/maths/app/matrices.py` by the lead's
  ruling of that date; `services/maths/app/vectors.py`). The engine has `norm(v)` (magnitude of a
  vector of numbers), `abs`, and every function the ordinary reader knows (`sqrt`, `arccos`, ...:
  one list of names) of a number with no letter, in matrix expressions;
  `matrix_value` and content checking's working check take `where` (named matrices, at most
  10; the answer is read without them; since 2026-12-15 the HTTP route `/check-working` takes it
  too, only with `mode: "matrix"`, else 422); and two check kinds for a typed answer, `line_equation`
  (any point on the line, any multiple of the direction but zero) and `plane_equation` (the
  expected equation in x, y and z times any number but zero). F47 (2026-12-15) lets items use
  them: `verify.where` with `mode: "matrix"` (numeric, worked expression) and the methods
  `line_equation` and `plane_equation` (schema and `scripts/content/validate.mjs`). Live marking
  leaves a typed line or plane unmarked (no route yet). A Cartesian line and a plane in vector form are not checked.
- Roots of polynomial equations (S7, 2026-12-01): opt-in per item with `verify.mode: "roots"`.
  `roots(p, x, expression)` gives a symmetric expression in the roots (alpha, beta, gamma, delta)
  of a quadratic, cubic or quartic from its coefficients, never by solving; an expression that
  changes when the roots are renamed is refused. `transformed(p, x, m x + c, w)` gives the
  polynomial whose roots are a linear change of the roots. When the item asks for an equation
  (`transformed(...) = 0`) the answer is accepted as any non-zero multiple, arranged any way; an
  expression is never accepted for an equation or the other way round. Lines of working go through
  `/check-working` with `mode: "roots"`. `services/maths/README.md`.
- Matrix multiple choice worked out by the engine (S7, lead ruling 2026-12-01): a multiple-choice
  item counts as engine-checked only when the engine derives its answer. It carries claims for
  each option (`verify.mode: "matrix"`, `verify.options`); the `matrix_choice` check passes only
  if every claim of the keyed option is proved and every other option has a claim proved false.
  The engine works out standard transformation matrices itself (rotation, reflection in a line
  through the origin, enlargement, stretch, shear, 3D rotation about an axis, reflection in a
  coordinate plane), and decides defined or not, parallel vectors (invariant lines) and whether
  equations are consistent. Typed matrix entry in the app is later work, so matrix-valued answers
  stay multiple choice for now. `services/maths/README.md`, `docs/VERIFICATION.md`.
- Complex mode (S7, 2026-12-01): opt-in per item with `verify.mode: "complex"`. `verify.mode` is
  the one switch for an engine mode; `verify.domain` means a set of values only (the interval an
  inverse or an integral is meant on), and a mode written there is refused (lead, 2026-12-01). Only then is `i`
  the imaginary unit; everywhere else it stays an ordinary letter (tested). Checks: a + bi
  equivalence, modulus, principal argument (-π < θ ≤ π), real and imaginary parts, conjugate,
  complex roots compared as a set, and the answer's form (`verify.form`: cartesian,
  modulus_argument, exponential). Used by content validation only: live marking of a typed
  complex answer and the blind-answer comparison are not wired up yet, so complex items stay
  draft. Lines of working are checked in complex mode too (S7 E2b): `/check-working` takes
  `mode: "complex"` and a complex `form`, and replies with `final_answer_form_ok` (`false` =
  right value, wrong form) when a form was asked. Authoring rule (F, 2026-12-01): a real-valued
  answer stays numeric; a complex answer or root set is worked_maths with a one-line answer.
  Complex mode uses the engine's one reader and one exact equality rule: no value is equal
  because it is close. A root set is checked without a solver: the equation must be a polynomial
  in the unknown, the number of roots is counted from that polynomial, each answer is proved to be
  a root and the answers are proved distinct; an equation that is not a polynomial (`exp(z) = 1`)
  is refused. Lines of working compare root sets the same way.
- sec, cosec and cot (S7, 2026-12-01, for A-Level Maths): the engine reads `sec(x)`, `cosec(x)`
  and `cot(x)` (those spellings, with brackets) by rewriting them to `1/cos(x)`, `1/sin(x)` and
  `cos(x)/sin(x)` before anything else, so they can never be treated differently from the
  reciprocal written out and are undefined where it is. `sech(x)`, `cosech(x)` and `coth(x)` are
  read the same way (`1/cosh(x)`, `1/sinh(x)`, `cosh(x)/sinh(x)`), from the same table (S7,
  2026-12-01, for Further Maths strand H). `services/maths/README.md`.
- Hyperbolic and inverse functions (S7, 2026-12-01): the engine reads `sinh cosh tanh`,
  `arsinh arcosh artanh` and `arcsin arccos arctan` (those spellings only). It does not recognise
  the logarithmic form of an inverse hyperbolic function in a letter, only at numbers.
- Hyperbolic functions in the calculus checks (S6, 2026-12-11, `services/maths/app/calculus.py`
  `same_on`, `_exponential_roots`; `equivalence.is_zero`). A derivative or an integral is compared
  where the function is defined (and inside the item's `domain`), so `1/sqrt(x^2 - 1)` is the
  derivative of `arcosh(x)` and `arcosh(x/4) + c` integrates `1/sqrt(x^2 - 16)` on `["4", null]`;
  without a domain that covers only x > 4 the integral is still refused, because arcosh(x/4)
  does not exist for x < -4; the refusal asks for the domain ("state the domain the integral is
  meant on"), in the same words as for `ln(x) + c` against `1/x` (S6, 2026-12-11). A number with cosh or sinh under a root (`sqrt(cosh(2)^2 - 1)`) is
  proved equal to its plain form, so a definite integral may have a limit such as `3*cosh(2)`.
  `derivative_roots` proves the full set of roots of a polynomial in one e^(rx + s) (which covers
  sinh and cosh of one angle), up to degree 12, with or without an interval.
- Improper integrals (S6, 2026-12-11, `calculus._improper_value`). The `integral` check takes
  `infinity` or `-infinity` (those words only) as a limit, and a function with no value at a
  limit (`1/sqrt(x)` from 0 to 1). It is accepted only when the function is defined everywhere
  strictly between the limits, an antiderivative has a finite limit at each end, that
  antiderivative is proved valid on the whole stretch (its derivative is exactly the function, it
  is defined all the way between the limits, and it has no floor, sign or piecewise part that
  could hide a jump), and a numeric integral does not disagree. SymPy's own definite integral is
  not asked: for some of these it does not finish. An integral
  that does not converge (`1/x` from 1 to infinity), or has a gap between its limits (`1/x^2`
  from -1 to 1), is refused. `infinity` is not an answer and not a number anywhere else.
- The engine reads everyday notation before parsing (T2, `services/maths/app/notation.py`, same
  rules as `packages/core/src/answer-normalise.ts`): × · ⋅ and x between numbers are times,
  superscripts are powers, the unicode minus and dashes are minus, and thousands separators are
  dropped only between groups of exactly three digits. Answer forms (`app/forms.py`):
  `fraction`, `simplest_fraction`, `improper_fraction` (lowest terms, never a mixed number;
  the engine reads no mixed numbers), `standard_form`, `index_form` (one shared `answer.form`
  enum with S2e), checked on how the answer is
  written as well as its value (lead ruling 2026-11-26: an unsimplified fraction is wrong when
  simplest form is asked for; ordinary form is wrong when standard form is asked for).
- Lines of working are read exactly: decimals become fractions (`1.6` is 16/10), so steps with
  decimals are compared without floating-point rounding (T1, 2026-11-26).
  Since S7, 2026-12-01 this holds on every engine path (content checks of equivalence, solutions,
  identities and formulas too): `parse` in `services/maths/app/equivalence.py` is the one way in
  and always reads a decimal as its exact fraction, so `0.1 + 0.2` equals `0.3` and no comparison
  is made in floating point. Before that, those content checks read decimals as floating point
  and could refuse a correct decimal key; live marking was not affected (it already read
  exactly). Rounding is unchanged: the exact value, half up.
- Rounding is exact (S6, 2026-12-15, `content_check._rounded` in `services/maths`, the one rounding
  rule for `value`, every A-Level method, `complex_value`, `matrix_value`, `roots_value` and
  `trig_solve`). Before, the value was read to 50 significant figures and then rounded, so a value
  off a rounding boundary by less than that (1/2 - 10^-80 to 0 places) was rounded the wrong way,
  and an answer of more than 28 figures could not be compared. Now a fraction is rounded in whole
  number arithmetic; any other value (a surd, a logarithm, pi) is worked out to figures SymPy
  confirms are right, and to more of them (up to 2,000) until what is unknown is smaller than its
  distance from a boundary; a value exactly on a boundary without looking it is simplified first, when it is small (at most 60 operations; simplifying a large one can take minutes, so it is refused);
  one that still cannot be decided, or cannot be worked out (a hidden zero), is an error.
  Significant figures find the first figure exactly. The answer is read to every digit it has, with
  no fixed precision (an answer that is not a terminating decimal, 1/3, is never a rounded value); a
  number of more than 4,300 digits cannot be written out and is an error. Half still rounds away
  from zero. A `tolerance` is not rounding and is unchanged. Live marking of a number compares what
  is typed with the stored answer and does not round, so it is not affected.
- Answer format (S3-A rulings, rules in `packages/core/src/answer-format.ts`): an answer may declare
  `answer.subject` (`t`, `f^-1(x)`), so "t = RHS" counts as RHS in marking, the engine and the
  blind check. A number answer whose question names a letter that is not the answer may instead
  give `answer.no_subject` (a reason); S4 items must give one or the other. Rounded numeric answers set `decimal_places` or `significant_figures` (not
  `tolerance`): only the value rounded half up and written to that accuracy is right (28.274 and
  28.270 are wrong for 2 dp). Validation requires the field whenever the question asks for
  the answer itself to be rounded ("give your answer correct to…", "round … to…"), not for
  accuracy words about the working or a given measurement ("by rounding each number to 1
  significant figure, estimate…").
- Numeric answers accept a UK thousands separator: a space (also thin or non-breaking) or a comma
  between groups of exactly three digits (`38 700`, `38,700`); `3 87` is wrong, not 387 (S2, rule
  in PRODUCT_RULES "Learning loop").
- Numeric answers accept the unicode minus, mixed numbers (`1 1/3` = 4/3) and the item's own unit
  typed with the number (`15 m`, `£9600`, `100p`, `28.3 cm²`, or with a plain digit for the power,
  `28.3 cm2`, F58); a different unit or power is wrong (S2,
  rule in PRODUCT_RULES "Learning loop").
- A £ unit shows in front of the answer box and of the right answer shown; every other unit shows after it (2026-12-30).
- `docs/question-review/<subject>.md` lists every question for reviewers: a dated snapshot written
  from `content/items/`, which stays the source of truth (2026-12-30).
- The GCSE Maths Higher review of 2026-12-30 (all 1,310 questions) was done by Gemini in its app, not
  by a person (owner). Its corrections were checked one by one before they were applied. It is not
  human approval, and it is not recorded as a blind answer or adversarial review either: Gemini was
  shown the answers. Every one of those questions still needs sign-off under `docs/VERIFICATION.md`.
- Blind-answer and adversarial-review checks may be run by hand in a chat app and count as the official
  checks, for the 164 GCSE Maths Higher questions with new explanations or changed wording (owner
  ruling 2026-12-30; rules in `docs/VERIFICATION.md`, tool `<app>:app-by-hand`). The blind answers for the 31
  changed questions were given by Copilot on "Auto", which showed no model: 30 pass and
  `gcse-maths-h-g25-0201` failed.
  The two adversarial reviews of all 164 were given the same way on 2026-12-30: 159 passed both and five
  were "reviewer unstable" (one of two runs passed). P5 0103 keeps that result, so a person decides. G25
  0110 and 0112, P9 0113 and A20 0107 were then reworded, with G25 0111 to match, and checked again: four
  pass the blind answer and both reviews. A20 0107 passes the blind answer but is "reviewer unstable"
  again (one review says its quoted source does not cover working out f(2)), so a person decides.
  N11 0006 and G25 0201 were reworded before their reviews: both pass
  them, but G25 0201 fails its new blind answer (the reply said 2, its working said -2).
  The owner approved A20 0107, P5 0103 (keeping "a dice") and G25 0201 individually on 2026-12-30, after
  seeing each in full; their failed AI checks stay on record and all three stay drafts.
- GCSE Maths Higher questions that pass every automatic step, with the two-run review (2026-12-30): 168 of
  1,310, all still draft. 15 of them gained only their missing `quote-check` or `schema` record that day.
  A15 0104 failed its fact-check, so it is one of the 168 but always needs a person's own approval.
  G6 0107, G19 0103 and R12 0108 lack only a `fact-check`, which needs two more AI providers (paid).
- GCSE Maths Higher tests conditional probability in words, tables, Venn diagrams and trees only: the
  `P(A | B)` notation is A-Level (2026-12-30).
- Bearings (owner ruling 2026-12-29): a numeric item whose answer is a bearing sets
  `answer.bearing: true` (GCSE Maths Higher G15 0101 to 0103). Under 100° the question asks for a
  three-figure bearing, the answer is shown as 035°, and a typed 35 is right with a note in Learn
  mode. The validator holds this (`bearingErrors`).
- Numeric items whose question asks for an answer form set `answer.form`: `fraction` (no decimals,
  so 0.375 is wrong for 3/8), `simplest_fraction` (69/99 wrong for 23/33), `improper_fraction`
  (lowest terms, never a mixed number; no form takes a mixed number), `standard_form` or
  `index_form` (2³ × 3² × 5, not 360); validation requires it (S2; the maths engine reads the same
  field for worked maths, T2; rule in PRODUCT_RULES "Learning loop"). Area and volume units may be
  typed in words (8 square metres, cm³, cubic centimetres).
- Numeric answers read standard form (`6.4 × 10^8`, `6.4x10⁸`, `6.4e8`) by value; a standard form
  answer key needs proper standard form back (1 ≤ a < 10), and the validator sends the engine the
  plain value (S2, rule in PRODUCT_RULES "Learning loop").
- A decimal typed without its leading zero counts (Joel, 2026-12-29): `.45` is `0.45` in numeric
  and short answers and in worked maths; rounding and form rules still apply.
- One full stop at the end of a typed short or numeric answer is ignored when marking (F59,
  `packages/core/src/learning.ts`).
- Typed short answers (F6, `packages/core/src/answer-normalise.ts`; rules in PRODUCT_RULES
  "Learning loop"): spaces, case, minus signs, multiply and divide signs, superscripts, ≤/≥ and √
  are normalised, so content lists one written form. `answer.any_order: true` also accepts
  reordered lists (each item as written: `HT` is not `TH` in a list, F23) and, for a single
  answer, commuted products and sums and swapped equation sides (never coordinates or
  inequalities); outer set braces `{…}` are optional (F23); `answer.units` lists optional units,
  accepted in any spelling numeric answers accept (F25: `unitSpellings`, now with °/degrees,
  ml/mL/millilitres, mg, %, days, N/m², m/s², kg/m³, g/cm³, l/min, km/min; F46 adds the GCSE
  physics units °C, J/kg °C, J, kJ, kJ/kg, N, N/kg, N/m, N m, W, Pa, Hz, A, V, C, Ω and kg m/s; F49 adds T (tesla, teslas; lower-case t is not accepted); TWh is also terawatt-hours or terawatt hours; m/s is also m/sec and metre(s) or meter(s) per second; km/s is also km/sec, km per second and kilometre(s) or kilometer(s) per second; a count of `forces` may end in force, contact forces or vertical forces; µm is also μm, um, micrometre(s) and micron(s); a magnification (unit `times`) may be typed `×600`, `x600`, `600x` or `600 times`, and `times` may be followed by as big, bigger, as large, larger, as great or greater; `chromosomes` may end a count of them; `fatty acid molecules` may be typed as fatty acids or molecules; `hydrogen ions` may be typed as ions or H+; kJ/mol is also kJ per mole and kJ mol⁻¹; `ng/cm³` may be typed as ng or nanograms; mol is also mole(s), and mol/dm³ is also mol per dm³, mol dm⁻³ and moles per cubic decimetre; a surface area to volume ratio (unit `cm²/cm³`) may be typed as cm², cm⁻¹ or a ratio to 1 (`3 : 1`); cm³ per hour is also cm³/h and cm³/hour; F51: a numeric answer from 0 to 1 with no unit and no form may be typed as a percentage of equal value (`80%` for 0.8, judged as 0.80; plain `80` stays wrong; core `percentAsDecimal`); signed answers (lead ruling 2026-12-15): the wording carries the sign and marking is strict (a braking question asks for "the deceleration", stored positive; where direction matters the stored answer is negative and the size alone is wrong; no global either-sign rule); F53 (owner ruling 2026-12-15): a numeric item may set `answer.also_accept` (up to 3 entries of value and note; the validator allows only the exact negative of the stored value, not 0), and a typed answer matching one scores as right in Learn and Test mode, with the note shown and read aloud in Learn mode only (a braking item may accept −4 for a deceleration of 4 this way);
  symbols case-sensitive, bare C is coulombs, never °C). `answer.kind: "hex"`
  (F24, opt-in) ignores case, `0x` and leading zeros. A multiply sign before a sign is kept
  (`3n × -2` is not `3n - 2`). The maths engine accepts a solved value in other letters (`x = 2a`,
  and `a = x` either way round). Repeated alternatives on a final line count once, and a line
  with more than 64 ways to read it (`MAX_READINGS` in `services/maths/app/working.py`) is
  marked wrong, so a long run of `a = x` cannot tie up the engine (#151).

- A-Level Computer Science items (S5, strand 1, 2026-11-27): 119 draft template items for data
  representation (1.4.1 (b) to (i)), 7 per template, in
  `content/items/alevel-computer-science/templated/`; built by `build.py --course alevel-cs`.
  Binary answers keep every bit (the app ignores spaces and case in answers with digits);
  denary answers are `numeric` items, marked by value (1.1250 is 1.125), with a place-value sum
  the maths engine re-evaluates; hexadecimal answers also accept a `0x` prefix or a leading 0.
  Items whose hint or explanation states a rule the specification does not (two's complement
  place values, normalisation, shift and mask rules, hexadecimal digit values) list `facts` and
  need individual human approval (decision 0009); 98 of the 119.
- A-Level Computer Science items, strand 2 (S5, 2026-11-27): 63 draft template items for Boolean
  algebra (1.4.3 (a) to (e)) from `app/templates/alevel_cs_boolean.py`. A Boolean expression is
  never marked as free text: a question asks for a column of bits, one bit, a count, or one of four
  options (`multiple_choice`) of which exactly one is equivalent. Truth tables list rows in
  counting order, top row first; Karnaugh maps use the order 00, 01, 11, 10 for rows and columns,
  and the question says so; a Karnaugh map question asks for the simplest sum of products. All 63 list `facts` and need individual human approval. Each cites its leaf by location and quotes the DfE line "Boolean algebra".
- A-Level Computer Science items, strand 3 (S5, 2026-12-01): 63 draft template items for algorithm
  tracing (2.3.1 (e) and (f)) from `app/templates/alevel_cs_tracing.py`. Each question states the
  procedure it depends on; list answers are written with commas. Citations: OCR by location only,
  plus the quoted DfE subject content line "following and writing algorithms" (lead ruling
  2026-12-01: no quoted OCR text). All 63 list `facts` and need individual human approval.
- Programs in questions (W29, 2026-12-01): an item (and a card made from it) may carry `code`, a
  program to trace: plain text, real newlines, spaces for indentation (no tabs), at most 30 lines
  of 60 characters, no trailing blank line (`packages/core/src/program.ts`, `PROGRAM_LIMITS`;
  the content schema is S5's), with `codeLanguage` `pseudocode`, `lmc` or `sql` (content
  `code_language`, required with code; `sql` added in F41 for S5's SQL questions, #729; content
  sync drops any other language). The app shows it under the prompt as a numbered
  monospace code block that scrolls inside itself, captioned "Program (OCR pseudocode)",
  "Little Man Computer program" or "SQL query" (`apps/web/src/components/ProgramBlock.tsx`, arena colour
  tokens); read aloud says the caption and line count, then reads it line by line in words (no
  indentation for Little Man Computer, whose label column is padding, or for SQL, whose clause
  layout is only formatting; in SQL `*` is read "star" and `%` "wildcard", W37).
- Computer Science engine (S5, 2026-11-27): `services/maths/app/cs/` (`bases`, `floating`,
  `logic`), no AI. Binary answers must show every bit (spaces ignored); hexadecimal is read by
  value. Floating point is a two's complement mantissa and exponent with the binary point after
  the mantissa's first bit; normalised means the first two mantissa bits differ. That
  convention is not stated in the H446 specification, so every floating point question must say
  it in its own text. Boolean answers are read in OCR's notation and every alternative appendix
  5d accepts; a "simplify" answer must be equivalent and have no more letters than the shortest
  sum of products. Binding, tightest first: NOT, AND, XOR, OR, ≡ (our choice; questions bracket
  anything else). Pseudocode interpreter (`app/cs/pseudocode.py`): OCR exam reference
  pseudocode without files or classes; output, final variables and a trace for trace tables
  (rows `{line, name, value, cell}` and `{line, output}`; a byRef write names the caller's cell).
  Where appendix 5d is silent it chooses: `/` gives a whole number when exact, `DIV`/`MOD` round
  down, booleans print `true`/`false`, `NOT a==b` is `NOT (a==b)`, `-2^2` is -4; items must not
  depend on these. Tracers (`app/cs/tracers.py`): sorts, searches, stacks, queues, binary
  search trees, Dijkstra and A*, with chosen conventions (bubble sort stops after a pass with
  no swaps; quick sort pivots on the first item; merge sort splits at `len // 2`; binary search
  `mid = (low + high) DIV 2`; ties alphabetical) that questions state when they matter; A*
  accepts only a consistent heuristic with h(goal) = 0 and refuses any other. LMC
  (`app/cs/lmc.py`): OCR mnemonics and accepted alternatives; BRP branches on zero or more; a
  value outside -999 to 999 is an error. Not yet wired into `pnpm content:validate`.

- CS fact proofs (S5, 2026-11-27, decision 0009 (b)): a fact's `engine` may be `cs_arithmetic`,
  `cs_base`, `cs_signed` or `cs_logic_equivalence` (`services/maths/app/cs/facts.py`). Like the
  maths proofs, each passes a fact only together with a third provider's blind statement.

## Reminders

- Web push per device, turned on by the student from Settings (the permission prompt appears
  only after a tap). iPhone and iPad need the app on the Home Screen first.
- Two kinds: a planned-session reminder (from 16:30 on a day with a planned session) and a
  streak reminder (from 19:00 when the streak is 1+ days). Neither is sent once the student has
  practised that day; each kind at most once a day; at most 2 reminders a day (fixed).
- Quiet hours by default: 21:00–07:30 every night and 08:30–15:30 on weekdays (school hours).
  The parent can change all these times, the time zone (default Europe/London) and switch each
  kind or all reminders off. Implemented in `apps/api/src/notifications/schedule.ts`.
- Pushes carry no text; the service worker fetches it from the API (generic text if locked).
  The reminder cron runs every 30 minutes from 06:30 to 20:30 UTC in production only, and does nothing (and does not open the database) until the VAPID keys are set.
- A reminder goes at the first check at or after its set time (up to 30 minutes late). If no
  later check that day falls outside quiet hours (for example 20:45 when quiet hours start at
  21:00), it is sent at the day's last check outside quiet hours instead, so no reminder time is
  ever skipped (`apps/api/src/notifications/ticks.ts`, `dueReminders` in `schedule.ts`).
- Parent devices (H2): the parent turns on "Reward news" on the parent home (`/parent`), saved
  in `parent_push_subscriptions`. One push per parent-set reward when its target is met and it is
  not given (`parent_rewards.reached_notified_at`). It does not count towards the child's 2 a
  day; it respects the child's nightly quiet hours and time zone but not the school-hours window
  or the child's reminder switch. Text "<nickname> reached a reward target: <title>" from
  `GET /v1/parent/notifications/latest` (last 24 hours). The service worker knows a device is a
  parent device from the `/push-audience` entry it is given when push is turned on. Code:
  `apps/api/src/notifications/parent-rewards.ts`.

## AI

- Every AI-marked result says: "Marked by AI. This is a guide to help you improve, not your
  teacher's mark." AI never rewrites a student's work.
- Quick feedback: Claude Haiku 5.5. Long answers and homework: Claude Opus 5.5. Maths: no AI.
- Question banks are written in subscription working sessions; live AI is capped per child.
- AI spend cap: US$2.50 per child per calendar month (UTC) by default (`AI_MONTHLY_CAP_USD`),
  checked before every call; every billed attempt counts. Up to 3 attempts per call. Families
  never see money for AI (K9, owner 2026-11-25): the parent dashboard shows an "AI marking
  allowance" as a percentage used and "Resets on 1 <next month>" (used up at 100%). No money in
  any family-facing API response or the family export (`allowanceUsedPercent` instead); the
  used-up message is "You've used this month's AI marking allowance. It resets on 1 <month>.".
  Policies: ai-and-marking 1.1, acceptable-use 1.2. The cost figures stay operator-only.
- Short answers: rules first (accepted answers and official mark-point wording, not when the
  answer contains a negation), then Claude Haiku 5.5 only for the remaining mark points, citing
  each point and quoting the student's words. Unsure → "Check with your teacher", never a guess.
- Requests with the student's nickname, ids, avatar code, year group, an email or a phone number
  are refused before sending. Gateway logs keep no prompt or answer.
- Implemented in `apps/api/src/ai/`.

## Versions and releases

- Format `xx.xx.xxx`; started `00.01.000`; every push to `main` bumps the patch automatically.

## Hosting

- Domain `revisionden.com` is registered with Cloudflare (2026-11-24). Hosts (decision 0005,
  2026-11-25): `revisionden.com` is the public sales site (`www.` redirects to it, staging copy on
  `www-staging.`); `app.revisionden.com` and `api.revisionden.com` are the production app and API;
  `staging.` and `api-staging.` (staging), `dev.` and `api-dev.` (development).
- Public site (`apps/www`, workstream M): static pages with no client scripts and no third-party
  requests (self-hosted fonts, strict content security policy). Workers `revisionden-www` and
  `revisionden-www-staging`. Its policies and design tokens are read from `docs/legal` and the web
  app at build time. "Sign in" and "Start free" go to `app.revisionden.com` (staging: `staging.`).
  Until `WWW_LAUNCHED=true` it says the app is in private testing. Pages: home, how it works,
  pricing (planned prices parsed from `docs/PRICING.md`, "Premium, coming soon", nothing charged),
  for young people, help and contact, about (operator name from `VITE_OPERATOR_NAME`) and every
  policy at `/policies/<name>`, with "Draft: not yet in force, being reviewed before launch." while
  `VITE_POLICY_EFFECTIVE_DATE` is unset.
  Images: an Open Graph card (`og.png`, 1200×630, used by every page's `og:image`) and an Apple
  touch icon (180×180), drawn from Pip's shapes and the arena colours. They are committed in
  `apps/www/public` and remade by hand with `node apps/www/scripts/make-images.mjs` after an art
  change; original art only, no stock photos or AI-generated images.
  Links use the app's J7 styles (buttons, tiles, chips, bold inline links), never plain underlined
  text (owner, 2026-11-25). Light or dark follows the device only (no switch), with the app's dark
  theme colours. Behind every page sits the app's doodle tile (`apps/web/src/design/doodle-scatter.svg`,
  read at build time and served as `/doodle-scatter.svg`, 1080px, 7% ink), always on with no switch,
  hidden for high contrast and forced colours.
- Production passkeys use the RP ID `revisionden.com`; OAuth callbacks are on the API host, so the
  move to `app.` needed no change in Google or Microsoft. Dev and staging passkeys use their own
  hosts (`dev.revisionden.com`, `staging.revisionden.com`), so they work only there.
- Live since 2026-11-25 (workstream G): API Workers on all three API hosts; web app on `dev.` and
  `staging.`. The production web app waits for the operator details (its build fails without them).
- Workers: `revisionden-api-dev`, `revisionden-api-staging`, `revisionden-api` (API) and
  `revisionden-web-dev`, `revisionden-web-staging`, `revisionden-web` (web, static assets only).
- Database: Neon project `revisionden` in London (`aws-eu-west-2`), Postgres 17, database
  `revisionden`; branch `main` is production, `staging` and `dev` branch off it.
- Uploads: R2 buckets `revisionden-uploads-<dev|staging|production>` in the EU jurisdiction, each
  with a rule deleting objects (and unfinished uploads) after 24 hours.
- AI Gateway `revisionden`: authenticated (Cloudflare requires it for new gateways, so the API
  needs `AI_GATEWAY_TOKEN`), logging on but the API sends `cf-aig-collect-log-payload: false` so
  prompts and answers are never stored, cache off, 120 requests a minute.
- CI checks on pull requests: `ci.yml` (lint, typecheck, unit tests, Python, content) on PRs into
  `dev`, `staging` and `main`; `e2e.yml` runs the full Playwright + axe suite (phone, tablet,
  desktop) on PRs into the same three branches (G10), from one shared build in four shards. Its
  summary check "End-to-end result" is the one to require in branch protection.
- Every workflow job has a `timeout-minutes` of about twice its usual run (G19): the TypeScript
  test job 30 (usually 13-17), the maths engine (Python) tests 30 (usually 12-15, G23), the
  Playwright shards and tier 1 contrast 15, tier 2 contrast 45, deploys 15 (maths 30), small jobs
  5-10. Jobs that call a reusable workflow inherit the called jobs' limits.
  `scripts/workflow-timeouts.test.mjs` fails if a job has none; it reads `.yml` and `.yaml` files,
  any job id (capitals, underscores) and trailing comments, and fails if a workflow has no jobs
  block it can read (G22).
- CI runs the maths engine tests in parallel with pytest-xdist (`-n auto`, one worker per core):
  about 8-9 minutes on CI instead of 12-17 for about 8,500 tests (about 6 instead of 14 locally).
  Tests that time themselves (they read the clock, wait with a `timeout=` or set a time budget;
  about 125 including both budget files) run alone afterwards and add to the same coverage report
  (`--cov-append`), which keeps the 90% gate (G23). `scripts/maths-timed-tests.py` lists them
  from the test source, so a new one is picked up without a list to maintain. Under parallel load
  an 8-second check failed its 30-second limit on #871.
- Deploys: GitHub Actions. Push to `dev` deploys dev, push to `staging` deploys staging, and
  production deploys after the release bump on `main`. Each deploy migrates the database first,
  then (dev and staging only) loads `content/` with `content:sync`, then the API, then the web
  app, then checks `/health` shows the new version. Production content is not synced by deploys.
  `content:sync` upserts items in batches sized from the column count so each statement stays
  under Postgres's 65,535-parameter limit (F54; one statement for the whole bank failed every dev
  deploy from 2026-12-16 at 4,096 items).
  The maths engine image's base is `mirror.gcr.io/library/python:3.13-slim`, pinned by digest
  (F55; Docker Hub refused anonymous pulls from CI runners from 2026-12-16).
  A staging deploy first runs the painted contrast sweep (`contrast-painted.yml`) on that commit;
  the app deploy only starts if it passes (G11). The public website deploy is not gated.
- Workstreams page (G14, G14b): each workstream's row lives in `docs/workstreams/<ID>.md`
  (`section:`, `order:`, the row); `docs/WORKSTREAMS.md` is generated from those files and
  `docs/workstreams/_page.md` by `pnpm workstreams:build`, which the merge train runs. PRs edit only
  their row file; the **Workstreams page** check fails a PR into `dev` that edits the generated page,
  and fails a `train/...` PR whose page differs from the build. `pnpm workstreams:check` (CI) fails
  on a duplicate id. The page is not union-merged.
- Changelog (G13): each pull request adds a fragment, `changes/unreleased/<branch>.md`, with
  `### What's new` / `Added` / `Changed` / `Fixed` bullets, instead of editing `CHANGELOG.md`. The
  release workflow on `main` folds them under `## [Unreleased]` (`pnpm changelog:assemble`) and
  deletes them before dating the section; deploys fold them into the build's copy so the About
  page shows unreleased What's new lines. The **Changelog fragment** check fails a PR into `dev`
  without a newly added one (editing or deleting another fragment does not count), unless it is
  labelled `no-changelog`, is a merge train (head branch `train/...`) or only touches tests or CI.
- `GET /health` always answers with the version: `ok` (200) when configured, `misconfigured`
  (503) while a required secret is missing. Dev and staging deploys accept `misconfigured`;
  production does not.
- The app shows its version in a small footer on every page (links to About). Outside the live app the footer also names the environment and the short commit, e.g. "(Development, ef86a9a)", so testers can tell builds apart; the live app never shows the commit.

## Verification (no mistakes on the education side)

- Every item, topic leaf, mark scheme and diagram has at least one citation (official where one
  exists), stored with the content and not shown in the app. Full protocol: `docs/VERIFICATION.md`.
- Release needs: quote found in source, blind answer by a second provider, adversarial review,
  exact checks, schema validation, and human approval (or a zero-defect 10% batch sample).
- Recording checks (S4, lead ruling 2026-12-10): `content:quote-check` and `content:exact-check`
  `--write` over the whole folder needs `--all` (otherwise it writes nothing and prints how many
  files it would rewrite); `--only <id>` writes one entry. A rerun replaces a check in place and
  gives it a fresh `at` (kept on purpose: the failed-batch recheck, `recheckedSince`, reads it),
  so a second run changes nothing else. `docs/VERIFICATION.md` section 9.
- Adversarial review and location-only citations (S5, agreed with S4, lead ruling 2026-12-01): a
  source cited by location only (Pearson, decision 0013; OCR) is shown as "cited by location only,
  by policy"; its missing text is never grounds for `outside_specification` or `unsupported_claim`,
  and it never supports a factual claim: only quoted sources, declared facts and definitions, and
  what the engine established do. For a CS template item whose `revisionden-cs-engine` check
  passed, the reviewer sees that check's own record of what the recheck established, word for word,
  and a claim it covers is not `unsupported_claim`. Each template writes that record, and maths
  engine tests tie every statement in it to the check that backs it. `docs/VERIFICATION.md`.
- Programs in items (lead ruling 2026-12-01): an optional `code` field (with `code_language`:
  `pseudocode`, `lmc` or `sql`; `sql` added by lead ruling 2026-12-09 for SQL questions, whose
  table is one prompt sentence) holds a program shown under the prompt as a code block: plain text,
  spaces not tabs, at most 30 lines of at most 60 characters, no trailing newline, template items
  only, and the prompt has no line break. Schema and validator: S5; display: W (W29). The app handles `sql`: `packages/core`
  `ProgramLanguageSchema` and `programTitle` ("SQL query"), which the API's content sync and the
  flashcards route use (F41), and read aloud (W37).
  Since 2026-12-30 a hand-written item may carry `code` too, if it has a passing `maths-engine`
  check by `revisionden-cs-engine` (the program was run).
- Look-alike families (lead request 2026-12-10, owner bug: near-identical A-Level CS questions back
  to back): an item may carry `look_alike`, an optional kebab-case family name (at most 40
  characters). Items in one family read alike although they sit on different learning points, so
  the app should spread them as if they were one learning point (reader: F44). Templates set it
  and their items carry it; a change to it keeps the item's review record (`SERVING_KEYS` in
  `services/maths/app/templates/build.py`). CS families: `cs-trace-print` (10 program-print
  templates in 2.2.1), `cs-scheduling` (5), `cs-floating-point` (4), `cs-sql-product` (5),
  `cs-karnaugh` (2), `cs-bubble-sort` (2), `cs-lmc` (3), `cs-rle` (3), `cs-dict-coding` (2), in
  `alevel_cs.LOOK_ALIKE`, which merges each topic module's own `LOOK_ALIKE` (grouped by topic,
  S5 2026-12-11) with `alevel_cs.OWN_LOOK_ALIKE`; a test fails
  if two templates on different learning points open with the same six words without sharing one.
- A-Level CS second kinds (S5, 2026-12-10, lead plan): the five topics that had one kind of
  question now have two: `hexadecimal-addition` (1.4.1 (e)), `floating-point-subtraction` (1.4.1
  (h)), `define-a-problem-count` (1.4.3 (a)), `gate-circuit-output` (1.4.3 (d)) and
  `global-final-value` (2.2.1 (c)), 35 draft items, each with its own opening. Families:
  subtraction joins `cs-floating-point` (same set-up and answer, so it feels the same: lead
  2026-12-10); `global-final-value` has its own, `cs-scope-final-value`. Existing stems are not reworded. Reversed forms, each its own family
  (owner 2026-12-10: no identically feeling question twice): `hexadecimal-missing-addend`,
  `boolean-which-row`, `gate-find-input` and `scope-start-value` (28 more draft items). All declare
  facts and need individual approval. Owner decision 2026-12-10: 1.4.1 (e), 1.4.1 (h), 2.2.1 (c)
  and 1.3.4 (c) get shorter lessons (their distinct forms); the other CS topics target 10 families.
  Proposed lengths (S5 ceilings, lead 2026-12-10, going to the owner): 1.4.1 (e) 6 families, 1.4.1
  (h) 4, 2.2.1 (c) 6, 1.3.4 (c) 5 (PageRank waits on a citable source for its formula).
- A-Level CS binary forms (S5, 2026-12-15): 1.4.1 (b) has five families, adding
  `binary-largest` (multiple choice: which of four 8-bit numbers is largest; the top two share
  their left-hand four bits), `binary-leftmost-one` (what the leftmost 1 is worth) and
  `bits-needed` (how many bits a denary number needs), each its own family (`cs-bin-largest`,
  `cs-bin-leftmost-one`, `cs-bits-needed`), 21 draft items with no facts.
- A-Level CS further binary forms (S5, 2026-12-15): 1.4.1 (b) has seven families, adding
  `binary-count-ones` (how many 1s a number has in 8-bit binary) and `binary-next` (the 8-bit
  number straight after one ending in at least two 1s), each its own family (`cs-bin-count-ones`,
  `cs-bin-next`), 14 draft items with no facts. The owner approved all 14 on 2026-12-15 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.
- A-Level CS binary arithmetic forms (S5, 2026-12-15): 1.4.1 (d) has four families, adding
  `binary-missing-addend` (which 8-bit number completes an unsigned addition; some column always
  carries) and `binary-carries` (how many columns carry when two numbers are added), each its own
  family (`cs-bin-missing-addend`, `cs-bin-carries`), 14 draft items with no facts. The owner
  approved all 14 on 2026-12-15 (a `human-approval` check on each); they stay draft until the rest
  of the verification pipeline runs.
- A-Level CS further binary arithmetic forms (S5, 2026-12-15): 1.4.1 (d) has six families, adding
  `twos-missing-subtrahend` (which 8-bit two's complement number X minus it gives R; declares
  `TWOS_NEGATE`) and `binary-borrows` (how many columns borrow in an unsigned subtraction; no
  facts), each its own family (`cs-twos-missing-subtrahend`, `cs-bin-borrows`); 14 draft items.
  The 14 owner-approved 1.4.1 (d) items (2026-12-15) are unchanged. The engine gains
  `bases.subtract_unsigned`.
- A-Level CS hexadecimal forms (S5, 2026-12-10): 1.4.1 (e) has six families, adding
  `hexadecimal-largest` (multiple choice: which of four numbers is largest; the top two share a
  first digit), `hexadecimal-digit-value` (what one digit is worth, never a 0 or 1) and
  `hexadecimal-digits-needed` (how many hexadecimal digits a denary number needs, never the same
  as its denary digit count), each its own family (`cs-hex-largest`, `cs-hex-digit-value`,
  `cs-hex-digits-needed`), 21 draft items with facts that need individual approval.
- A-Level CS shift and mask forms (S5, 2026-12-15): 1.4.1 (i) has four families, adding
  `mask-which-op` (multiple choice: which of AND, OR or XOR turns a number into the result; the
  three results always differ) and `shift-before` (what an 8-bit register held before a logical
  shift whose shifted-out bits were 0s), each its own family (`cs-mask-which-op`,
  `cs-shift-before`), 14 draft items. The owner approved all 14 as worded on 2026-12-15
  (a `human-approval` check on each, recorded by the lead); they stay draft until the rest of the
  verification pipeline (quote, blind-answer, adversarial and fact checks) has run.
- A-Level CS further shift and mask forms (S5, 2026-12-15): 1.4.1 (i) has six families, adding
  `mask-design` (the AND, OR or XOR mask that clears, sets or flips named bits; `MASK_RULES`) and
  `shift-which-way` (which way and how far a logical shift of 1 to 3 places moved a number;
  `SHIFT_FILL`), each its own family (`cs-mask-design`, `cs-shift-which-way`); 14 draft items
  needing individual approval. The 14 owner-approved 1.4.1 (i) items are unchanged.
- A-Level CS floating point representation forms (S5, 2026-12-11): 1.4.1 (g) has five families,
  adding `fp-which-normalised` (multiple choice), `fp-largest-value` (formats of 5 to 8 mantissa
  bits and 3 to 5 exponent bits), `fp-compare` and `fp-precision-gap`, each its own family
  (`cs-fp-which-normalised`, `cs-fp-largest`, `cs-fp-compare`, `cs-fp-gap`); 28 draft items
  needing individual approval. S5's estimate (lead asked 2026-12-11) was about 6 honest families;
  superseded 2026-12-15: the lead confirmed (g) targets 10, and it now has seven (next entry).
- A-Level CS further floating point representation forms (S5, 2026-12-15): 1.4.1 (g) has seven
  families, adding `fp-missing-exponent` (the exponent that makes a mantissa worth a stated value)
  and `fp-same-value` (multiple choice: which pair is worth the same as a normalised number),
  each its own family (`cs-fp-missing-exponent`, `cs-fp-same-value`); 14 draft items needing
  individual approval. The owner approved all 14 on 2026-12-15 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.

- A-Level CS scheduling forms (S5, 2026-12-11): 1.2.1 (d) has six families, adding
  `sched-waiting`, `sched-which-algorithm`, `sched-sjf-saving`, `rr-switches` and
  `srt-running-at`, each its own family (`cs-sched-waiting`, `cs-sched-which`,
  `cs-sched-saving`, `cs-sched-switches`, `cs-sched-running-at`); 35 draft items needing
  individual approval. A process's waiting time is its finish less its arrival less its need.

- A-Level CS reversed SQL forms (S5, 2026-12-11): 1.3.2 (d) has three families, adding
  `sql-which-condition` (pick the condition that gives the stated items, a letter) and
  `sql-join-town` (the town a join's WHERE clause names), each its own family
  (`cs-sql-which-condition`, `cs-sql-join-town`); 14 draft items needing individual approval.
  More SQL forms would need statements the items do not yet use (INSERT, UPDATE, ORDER BY,
  aggregates), and OCR is cited by location only, so S5 asked the lead whether they are in scope.

- A-Level CS Little Man Computer forms (S5, 2026-12-11): 1.2.4 (c) has four families, adding
  `lmc-machine-code`, `lmc-mailbox-after` and `lmc-missing-input`, each its own family
  (`cs-lmc-machine-code`, `cs-lmc-memory`, `cs-lmc-missing-input`); 21 draft items needing
  individual approval. LMC machine code: ADD 1xx, SUB 2xx, STA 3xx, LDA 5xx, BRA 6xx, BRZ 7xx,
  BRP 8xx, INP 901, OUT 902, HLT 000 (`LMC_CODES_FACT`, the engine's `app/cs/lmc.py`).

- A-Level CS recursion forms (S5, 2026-12-11): 2.2.1 (b) has three families, adding
  `recursion-call-count` and `recursion-missing-base`, each its own family (`cs-recursion-calls`,
  `cs-recursion-missing-base`); 14 draft items needing individual approval.
- A-Level CS further recursion forms (S5, 2026-12-15): 2.2.1 (b) has six families, adding
  `recursion-never-stops` (which of three calls never reaches its base case),
  `recursion-waiting-calls` (the calls still waiting when the base case starts) and
  `recursion-unwind` (the print order when each call prints after its recursive call), each its
  own family (`cs-recursion-never-stops`, `cs-recursion-waiting`, `cs-recursion-unwind`); 21 draft
  items needing individual approval, two declaring the new `CALL_FACT`.

- A-Level CS parameter and function forms (S5, 2026-12-11): 2.2.1 (d) has three families, adding
  `byref-which-param` and `function-missing-arg`, each its own family (`cs-byref-which`,
  `cs-function-missing-arg`); 14 draft items needing individual approval.
- A-Level CS further parameter and function forms (S5, 2026-12-15): 2.2.1 (d) has six families,
  adding `byref-swapped-calls` (a byRef procedure called with its arguments swapped),
  `function-nested-call` (one function's result passed into another) and `function-true-count`
  (how many times a MOD test function returns true in a loop), each its own family
  (`cs-byref-swapped`, `cs-function-nested`, `cs-function-true-count`); 21 draft items needing
  individual approval.
- A-Level CS scope forms (S5, 2026-12-11): 2.2.1 (c) has six families, adding `scope-local-names`
  (which variables are local to a procedure), `scope-error-variable` (which variable stops a
  program because it is out of scope) and `scope-which-changes` (which of three procedures changes
  a global), each its own family (`cs-scope-local-names`, `cs-scope-error-variable`,
  `cs-scope-which-changes`); 21 draft items, each declaring `LOCAL_FACT`, needing individual
  approval.

- A-Level CS floating point forms (S5, 2026-12-11): 1.4.1 (h) has four families, adding
  `fp-align-shift` (which mantissa moves right before adding, and how far), `fp-precision-loss`
  (how much is lost when a positive sum is stored with extra mantissa bits cut off: the engine's
  `floating.encode_truncated`) and `fp-sum-denary` (A + B in denary, the weakest form), each its
  own family (`cs-fp-align`, `cs-fp-precision`, `cs-fp-denary`); 21 draft items, needing
  individual approval.
- No AI-generated images for teaching; diagrams are code-drawn from verified data.
- Reports quarantine an item immediately; `pnpm content:audit` reports the evidence for any item.
- Essay and homework marking: two independent AI markings citing mark-scheme criteria; a gap of
  more than one level (one mark for mark-point schemes), uncertainty or a marking that does not
  cite the scheme is shown as "check with your teacher", never guessed. When they agree, the
  lower of the two marks is given. Implemented in `packages/core/src/double-marking.ts`.
- Quote check: sources are fetched only from official hosts (AQA, Eduqas, WJEC, gov.uk, and
  www.legislation.gov.uk for unit definitions only; never Pearson or OCR, and `location` citations are
  skipped, decision 0013) and cached outside git with their
  SHA-256. "page N" may be the PDF page or the printed page; a specification code must be the
  nearest code before the quote; a legislation location names its Part ("Schedule 1, Part III"),
  which must be the nearest Part heading (a heading element on the page, not a "See Part III"
  cross-reference in the text) anywhere before the quote; a web page with no codes names the
  nearest heading above the quote (`under the heading "Skills"`). Unconfirmable = fail.
- UK legislation (citation `source_type` `legislation`, lead's ruling 2026-11-27) may back unit
  definitions only, for example the Weights and Measures Act 1985, Schedule 1 ("Millilitre =
  1/1000 litre."). It defines length, area, volume, capacity and mass, not time, so items resting
  on hours and minutes keep decision-0008 approval.
  Only an exact match (after normalising) passes; a near match (letters only, or words with
  small insertions or reordering, with a confidence) is flagged for a reviewer to confirm.
  Pilot (2026-11-24): 110 of 110 citations found, 108 exact and 2 near.
- Item type names are the same everywhere (content, database, API, app): multiple_choice,
  short_answer, numeric, worked_maths, flashcard, extended_answer. Item JSON in the `items`
  table: `body` is what the student sees (prompt, marks, options, unit, hint, front, back);
  `answer` is server-only (`key` = the content answer, `verify`, `explanation`, `steps`,
  `markScheme`). Defined in `apps/api/src/learning/content-sync.ts`.
- Hints (`hint`, shown by the "Need a clue?" button) nudge toward the method and never contain the
  item's final answer: `pnpm content:validate` refuses one that does (text, option or flashcard back,
  or a number equal to a numeric answer within 0.5% that the question does not show, in any
  written form, including standard form with `^` or superscript powers). Rule in
  `scripts/content/hint-check.mjs`, described in `docs/VERIFICATION.md` ("Hints").
- Extended answers: blind marking replaces the blind answer (three exemplars, top, middle and low,
  marked by a second provider without the intended levels; all three must match exactly), and
  every one needs individual human approval; review batches always include them.
- Fact-check stage 4b (decision 0009): items listing `facts` need, per fact, an official citation
  or a maths engine proof plus a matching blind statement by a third provider (OpenAI, judged by
  Gemini). Failing facts keep `needs_human_approval`. `pnpm content:model-check --fact-check openai`.
  Engine fact proofs: `identity`, `transformation`, `implication`, `sign_change`, `parallel`,
  `trig_value`, `graph_measure` (`services/maths/app/facts.py`). The judge compares meaning, not
  wording; `pnpm evals fact-judge` must refuse every different-fact pair.
- Items that rely on fact rows (S4, lead 2026-12-11): `relies_on_facts` (fact-row ids) with
  `verification.relies_on_fact_hashes` (row id to SHA-256 of the statement, as `statement_sha256`).
  The validator refuses an unknown or held row (even on a draft item), a hash for an unlisted row
  and a stale hash (reworded row); a verified item needs every row verified (owner-approved, not
  held) and pinned. The reviewer sees each verified, unheld row as a numbered declared fact
  ("fact row <id>; approved by the owner"), and a two-run review pass writes
  `relies_on_fact_hashes` for the shown rows only. `docs/VERIFICATION.md` section 3.
- Shared standard results (S4, lead ruling 2026-12-01): a rule declared once in
  `content/standard-results/<subject>.json` (one schema for all subjects) with `id`
  (`<subject>-result-<name>`), `statement`, `ask`, `route` (`quote` from DfE or gov.uk only,
  `engine`, `fact-check` or `definition`, which needs `needs_human_approval`) and `verification`.
  Items name results in `relies_on`. A result counts as verified only with every check its route needs plus the owner's one-batch sign-off (`human-approval`) of the list in `docs/STANDARD_RESULTS_SIGNOFF.md`; a quote also needs a two-run `quote-states-result` pass (`pnpm content:results`), an engine proof replaces that; a verified item may only rely on verified results and stores each statement's SHA-256 in
  `verification.relies_on_hashes` (a changed statement makes it stale). The reviewer shows each
  verified relied-on result after the item's own declared facts ("N. <statement> (standard result
  <id>; route: <route>)"), so a claim it states resolves through the declared_fact pointer;
  unverified or missing results are not shown, and the model-check CLI writes hashes, for shown results only, on a
  two-run review pass (S5). First file: `content/standard-results/gcse-maths.json`, four draft quote-route results (circle circumference, circle area, Pythagoras, isosceles base angles), relied on by 28 GCSE Higher items; five results now: circle area, circumference (quoted formula only) and isosceles base angles passed the two-run quote check, Pythagoras is proved by the engine (route engine, `engine` field), and `gcse-maths-result-circle-radius-diameter` is a definition; the owner signed off all five on 2026-12-01 (`human-approval`, tool `human:owner`), so all five are verified; quote-check runs on result quotes. More are added by strand.
  Seventeen results now (2026-12-08): the five above, verified, plus twelve shared basics added after the
  review pilot (trig ratios by quote; two index laws and two bracket expansions by engine identity; seven
  definitions: gf(x), column-vector directions, triangle side labels, bearings, full turn and pie charts,
  regular polygons, the cube), signed off by the owner on 2026-12-08 and verified; 127 items name them in `relies_on` (template items not yet). Twenty from 2026-12-09: three engine-route basics for the third pilot's gaps (co-interior angles add up to 180°; the exterior angles of a convex polygon add up to 360°; an exterior angle of a triangle equals the sum of the two opposite interior angles). All cite DfE G3 page 9, are quote-checked and engine-proved, were signed off by the owner as worded on 2026-12-09 and are verified, and are relied on by g3-0105, g3-0112 and g6-0107.
  A-Level Maths has its own file, `content/standard-results/alevel-maths.json` (S6, 2026-12-08): 22
  trigonometry results, 20 by engine proof and 2 definitions; the owner signed off all 22 as worded
  on 2026-12-08 (`human-approval`, tool `human:owner`, recorded 2026-12-15), so all 22 are verified;
  51 trigonometry items rely on them. No paid check was run for them.
- Maths flashcards with `back_formula` are blind-answered by formula: the maths engine compares
  the formula (any equivalent form) and every listed condition (e.g. `a ≠ 0`) must be stated.
- Blind answer: an exact numeric answer (a surd such as `2 + sqrt(3)`) is compared as written,
  after dropping the item's own unit in any spelling ("cm", "centimetres"); another unit or word
  never matches (n8-0203).
- Blind answer must come from a different provider from the writer (Claude by default) and be
  highly confident; any adversarial-review problem it counts fails the item. The verdict comes
  from structured fields (lead ruling 2026-12-01): an `unsupported_claim` whose `backed_by` and
  `backed_ref` point at something the item really has (a declared fact by number, a declared
  definition, a passing engine record, or a quoted, not location-only, source by number) is not
  counted; an unresolved pointer counts as unbacked. A `computation` step (only arithmetic,
  substitution or rearranging with the item's own numbers) is exempt only when it names no rule,
  definition or convention; standard rules are declared as facts on the item. Lead ruling
  2026-12-08 (#625): an `unsupported_claim` also gives `content` (`fact`, `computation` or
  `strategy`) and `fact`; a bare computation (content `computation`, empty rule) is never counted,
  a strategy or mnemonic that encodes no fact is not counted, and a strategy's encoded fact needs
  a resolving backing (normally a relied-on standard result); a missing or unknown content counts
  as a fact. A bare computation or strategy names no rule and no fact, and a strategy is only
  possible in the hint or explanation. A backing resolves only when the reviewer's
  `backing_quote` (at least three words, compared with the quote checker's normaliser, whole words and whole numbers only) is really in it, and a
  strategy's fact only through a verified relied-on standard result (lead, 2026-12-08). Remaining
  limit: the words are proved present, not proved to mean the claim. A claim-scope switch exists
  (`--claim-scope answer-path`, owner approved 2026-12-08 via the lead; default strict): it asks
  for a quote only on the answer path and checks hint and explanation facts for truth, unquoted; a
  wrong option is not a claim the item makes, so a sourcing flag on one is not counted in that mode
  (lead, 2026-12-09, #745), though a wrong option that is right or false still counts. A review
  with no counted problems passes at any stated confidence (recorded in the notes). The review
  runs twice (lead ruling 2026-12-01, variance study: one run flipped 10 of 40 verdicts): it passes
  only if both separate runs pass; runs that disagree fail as "reviewer unstable — individual
  review"; both runs' notes and response ids are kept; no call pins temperature or seed. A
  two-run pass's notes start with "2 of 2 runs passed." (`TWO_RUN_PASS`), read by
  `isTwoRunReviewPass` in `scripts/verify/record.mjs`; the validator requires it on verified items.
  `--single-run` is exploration only and is never recorded. Single-run passes from before stay
  valid on drafts but are checked again under the two-run rule before an item is verified. The
  two-run pilot on the 40-item control sample (S4, 2026-12-08): 17 pass, 16 fail, 7 unstable;
  about $0.0105 an item (gpt-5.4, about 2,950 input and 210 output tokens an item); 22 of 23 non-passes
  are `unsupported_claim` on basic facts in hints and explanations (`docs/VERIFICATION.md`). A second pilot after the twelve shared basics and S5's fix (#629): 16 pass, 15 fail, 9 unstable; the reviewer moved to
  the next unbacked claim, so more results alone do not shorten the queue. A third pilot under `--claim-scope answer-path` and the US$0.50 cap (2026-12-09) stopped after 28 items (the output limit's worst case no longer fitted): 25 pass, 2 fail, 1 unstable on those 28 (pilot 2: 9, 11, 8), $0.334 on the ledger; one failure is a reviewer false alarm (rhombus symmetry), the others are question-part sourcing gaps. The lead ran 10 of the remaining 12 (pilot 3b, $0.20 cap, 1,000-token limit, stopped by the cap): 8 pass, 1 fail, 1 unstable. All 38 run: 33 pass, 3 fail, 2 unstable (pilot 2 on the same 38: 14, 15, 9), $0.458 in total. A wrong option (distractor) flagged as an unsupported claim is a false alarm. Real
  models never run in tests or CI. The blind prompt asks for plain calculator notation, never LaTeX; LaTeX in an
  answer is read into plain notation (`scripts/verify/plain-notation.mjs`, every converted group
  bracketed, joins written as `*`) and then compared only by the maths engine, never as text;
  LaTeX it cannot read, or on an item the engine cannot compare, goes to a person (fails closed,
  S4, lead ruling on #510).
- Exact checks: units, chemical equation balancing and equation-sheet lookups, for facts named
  in an item's `exact` block; equation sheets live in `content/equation-sheets/`.
- Review queue at `/review` for parent accounts given a reviewer role (subject-specialist,
  content-lead, parent-reviewer) in `reviewer_roles`; decisions store the role only. Batch
  samples: 10% of the batch, at least 30, plus every item needing approval; seed recorded; one
  confirmed error fails the batch and re-checks the batch, writer prompt and source.
- A content lead creates a batch on `/review` with "Create batch from draft items": every draft
  whose synced snapshot (`items.review_snapshot`, full content record plus mark scheme) has all
  automated checks passed and is not already in an open or passed batch (an item whose fact-check
  failed goes in for individual review). Items from a failed batch wait until the recheck is done and
  steps 3 to 5 have re-run since the failure. The batch page shows
  hint, mark scheme, exemplars and checks.
- Report a problem stores only item, version and a reason (no free text) and hides the item at
  once (status `quarantined` in `items`, kept through content syncs; restored on "no error";
  lifted after a confirmed error only when a newer version is synced). A confirmed error queues a score recalculation job and re-checks the item.
  Limits (F34, lead 2026-12-01): one report per family per item version (unique index; a repeat
  answers 200 with the first report), and `DAILY_HIDING_REPORTS` = 20 reports per family per UTC day hide an item
  for everyone (claimed with one atomic upsert on `report_allowances`, so a burst can't pass it); past that the report is recorded (triage still sees it)
  but hides the item only for that family (`hides_globally` false, so it never keeps the item
  hidden for everyone when another family's report is cleared), through `pickableFor` (open reports of this version or
  later, so a newer item version lifts it). A report of a content id not in the database is
  refused (404). When two of a family's reports of the same item race, every hide for everyone
  stays backed by an open, counted report: a family-only winner takes over the loser's hide
  (slot kept), otherwise the loser's slot is refunded, and a loser whose hide landed after the
  winner was decided "no error" releases the item again (F35). The
  parent-portal PDF export of the audit report is not built yet.

## Study plan

- Sessions drag between days and open an editable detail panel. Edits can become per-student rules
  ("Always do Maths on Wednesdays") that the planner applies every week; rules can be toggled or
  removed; conflicts are reported, not silently broken. Detail: `docs/PRODUCT_RULES.md`.

## Build environments

- Content and verification sessions run in the `revisionden` cloud environment, which can reach
  the exam board sites (Pearson, AQA, OCR, WJEC/Eduqas) and gov.uk. Other sessions use the default
  environment, which cannot.
- The `revisionden` environment can also reach the three Neon database hosts and the six
  revisionden.com hosts (added for workstream G, to run migrations and check the live sites).

## Play changes (PL, owner decision 2026-12-30)

Rules in full: `docs/PRODUCT_RULES.md`, `docs/GAME_FEEL.md` and `docs/REWARDS.md`.

- **Subject mastery badges** (50%, 75%, Subject master) count every topic of the student's course,
  tried or not. Left out: Higher-only topics for a Foundation pupil (`topics.higher_only`, set from the
  topic tree by content sync, migration 0042) and separate-only ones for a Combined pupil. A topic
  mastered on a tier or course since left still counts as mastered, never towards the percentage.
  Badges given under the old rule are kept. (PL2)
- **Home wording:** a streak of 0 is not shown, unseen cards are "new cards", "Fix these" waits
  until a topic is tried, and the mission says Start or Continue. The next mission moves on from the
  topic practised last today until tomorrow, unless it is a weak spot or the only one left. A
  5-a-day made after a lesson leaves out questions answered that day, so it can be shorter than 5.
  (PL3)
- **Lesson fit:** a lesson has one progress bar (the daily goal shows at the end). Check and
  Continue stay at the bottom of a lesson or starting test; on Cards, Show answer and the ratings
  stay above the nav. (PL4)
- **No subjects:** adding a child in the app asks for at least one subject (the API still accepts
  none); such a student sees "Pick your first subject" on Home and the map. Reward reasons are in
  plain English. (PL5)
- **Lesson complete** says when the lesson reached a level, mastered a topic or unlocked a look.
  Next mission and Done for today are equal in size. Learn mode answers carry optional `level` and
  `topic`. (PL6)
- **First run:** avatar, privacy notice (short version first), one real question with Pip, then
  Home; it can be skipped. Until three topics are tried Home offers the starting test as "Show Pip
  what you know". **Welcome back:** after 7 days without an answer Home offers an easy
  three-question start, with no mention of time away or a lost streak. All three are on that topic,
  and a wrong answer adds none. (PL7)
- **Match-ups:** an ordinary one-topic lesson opens with three of its own questions to match to
  their answers, when a fair three exists. Marked as usual for usual XP, but at half weight for
  mastery. Not in unit challenges, subject lessons, the 5-a-day, tests or the welcome-back mission.
  Read aloud covers its questions, answers and feedback. (PL8)
- **Looks:** the first right answer unlocks Sticker Book and Pop Burst, and the student picks there
  and then. Any locked look can be previewed from Settings. (PL9)
- **Wearing rewards:** every catalogue item is drawn. The Rewards page is a shelf to put things on
  from, and the prize box has "Wear it now". What is worn is kept on the device only
  (`revisionden.worn.<student id>`). My stats opens with one thing that got better. (PL10)
- **Lesson shape:** prizes are named when won and opened together at the end of the lesson, or on
  the next page after leaving early (replaces F4). The last question is marked "Final question". Pip
  has about 60 lines (`juice/pip/lines.ts`). (PL11)
- **Big monitors:** from 1600 px Home shows the map beside the mission, and a lesson has Pip at the
  left of the question and the avatar and combo at the right. From 2200 px everything is about a
  third larger. (PL12)
- **Waiting and errors:** the one Pip on the page holds a pose while it loads, breaks or has no
  connection. Parent pages keep the plain words. (PL13)
- **Map journey:** a place stands beside every third stop, an outline until that stop is mastered.
  An untried topic shows an unlit lantern instead of 0%. The challenge says "opens at 80%". (PL14)
- **Something kind to say:** the parent dashboard offers one line about the weak spot, else the
  subject, that rose most in 4 weeks; no card when nothing rose. The student's Settings list says
  so. (PL15)
- **Pip's den** (`/den`, from My rewards): each topic ever mastered brings one thing, in a fixed
  order (12 pieces of furniture, then books). Mastered means by the usual rule: helped answers count
  as wrong, retries and matched answers at half weight. Nothing is lost and it gives no XP. `GET
/v1/student/rewards/den`; no new data stored. (PL16)

- **Puzzles to choose** (`/puzzles`, "Play a puzzle" on Home): up to 12 match-ups from the student's
  own subjects, one marked Today's pick. No clock. A puzzle with all three right today rests until
  tomorrow: its page says so, and the API marks its answers but saves nothing. Otherwise marked as
  in a lesson, and closed at the daily study limit. `GET /v1/student/puzzles`
  and `/:topicId`; no new data stored. (PL17)
- **Family picture:** one weekly picture the children of a family fill in together. Off until a
  parent turns it on in Parent home, and only with two or more children. Six practice days in a week
  finish it, one a day per child. It changes overnight, never shows who did what, and gives no XP.
  `GET` and `PUT /v1/family/quest`, `GET /v1/student/quest`; stored: `families.quest_on`,
  `quest_since` (migration 0043). Privacy notice 1.15, young people's 1.12. (PL18)

## Rewards progression

- Rewards span five years (Year 9 to Year 13): levels 1–100 plus prestige, a themed track per school
  year, long milestones (streaks up to 1,000 days, questions up to 25,000, Subject master), item
  collections, and new seasonal items each term; about 650 unlocks in total. Rewards follow learning,
  never screen time; no loot boxes; everything carries over to A-Level; parents can add real-world
  rewards. Detail: `docs/REWARDS.md`.
- Built (workstream R): 369 catalogue rewards as data in `packages/core/src/catalogue/` (99 level,
  5 prestige, 150 chapter, 55 milestone, 12 collection bonuses, 48 seasonal for 2026/27). Rarity
  shares 52.6 / 30.6 / 14.6 / 2.7% (common / rare / epic / legendary), checked within 6 points.
- Level curve: XP from level L to L + 1 is min(750, 300 + 50 × (L − 1)); level 20 at 12,000 XP,
  level 100 at 72,000 XP; a prestige star every 7,500 XP after that, up to 5. Assumes 60 XP a
  practice day and 250 practice days a school year (`packages/core/src/levels.ts`).
- Reward XP: answer XP and completed flashcard-session XP count; nothing from 22:00 to 05:59 UK time; at most 300 XP a UK day
  (`packages/core/src/reward-xp.ts`). Flashcards alone give at most 40 XP a day (about 10,000 a
  year), slower than the curve's 15,000, so pacing holds. Sessions: `flashcard_sessions` table.
- Year chapters: 30 steps each (a step every 400 chapter XP, 12,000 fills a chapter); spill-over
  into earlier unfinished chapters for mid-way joiners; Year 11 and 13 finales on the last exam;
  Year 12+ count as GCSE finished (`packages/core/src/chapters.ts`).
- Seasonal drops: six back-to-back windows a school year, 8 items each, re-released the same
  window a year later; challenges count right answers or goal days inside the window.
- A topic counts as mastered at 80% for milestones (`packages/core/src/reward-stats.ts`).
- Parent-set rewards (`parent_rewards` table): title up to 60 characters, optional note up to 200,
  target = a catalogue reward, a stat reaching a number, or a UK date. Editable and deletable until
  the parent marks it given; then kept as history (409). Shown to the student with a "From home"
  badge and a celebration when the target is met. Routes in `apps/api/src/routes/rewards.ts`;
  screens `/rewards` (student, linked from Settings) and `/family/:id/rewards` (parent, linked from
  the parent home `/parent`).
- Newly earned rewards are saved (and announced as "New!") by `rewardsView`, used by the student's
  `GET /v1/student/rewards` and the parent's full `GET /v1/students/:id/rewards`. The parent's
  `GET /v1/students/:id/parent-rewards` and the stats pages use the read-only `rewardsProgress`.
- Hidden tracks and secrets (R7): Bug Hunter steps at 1, 2, 3, 5, 8, 12, 20 confirmed bugs
  (`confirmedBugs` from L's `confirmedBugCount`; L's bug reward XP counts for levels, not
  chapters); 24 secret achievements shown as
  "???" until earned, with hints on 9; stats in `packages/core/src/secret-stats.ts`. New reward
  item kind `effect` (glitch); new avatar item magnifier (held item, appended).
  They are also saved, once each, by an answer (`POST /v1/student/learn/attempts`) and a finished
  flashcard session (`.../sessions/:id/finish`): both return `newlyEarned` (`saveNewRewards`), and
  the lesson, Cards screen and starting-test results show "New reward: …" with the reward sound
  (F4, 2026-11-25). The starting test keeps quiet until its results screen.
- New avatar items: chapter finale tops (chapter hoodie, bomber jacket, GCSE finisher jacket,
  sixth-form coat, A-Level finisher jacket), rooftop scene, and the Frost Fest drop (bobble hat,
  paper lantern, frosty night scene). Always appended to a layer so saved avatar codes still work.

## Statistics dashboards

- Student "My stats" (`/progress`, from "My progress" on the Me page) and a parent stats dashboard, both read-only, built
  from data already held. Periods: week (Mon–Sun), term, school year; family time zone.
- Active study time: time between answers; a gap over 5 minutes ends the session and is not
  counted; time past the daily cap is not counted. Accuracy: correct ÷ marked answers (part marks
  as fractions; unmarked left out). Subject mastery: average of its topic mastery scores.
- Student view never uses red or "worse" wording; drops are shown to the parent. Empty panels say
  "Not set up yet", never zeros. PDF export is made in the browser with nicknames only.
- Terms until real dates are entered: autumn 1 Sep–31 Dec, spring 1 Jan–31 Mar, summer
  1 Apr–31 Aug; the school year is 1 Sep–31 Aug. Goal lines: 50 XP a day (Week), 250 XP a week
  (Term). Time past the student's daily limit is not counted; healthy habits count days at the limit.
- Subject mastery averages practised topics; change is replayed from marked answers (period start
  for the student, 4 weeks for the parent). Healthy habits are for this week; quiet hours are the
  reminder quiet hours. A rest day is a finished day with no study at all: answers and flashcard
  reviews both count as study.
- Level bar and parent-set rewards come from the rewards progression (same numbers as the Rewards
  page), read with the read-only `rewardsProgress`: it counts earned-but-unseen rewards and saves
  nothing, so the stats pages and the parent's parent-rewards view never use up the student's
  "New!" rewards (the student's Rewards page, answers and flashcard sessions save and announce them). School report effort scores come from the latest saved report with any ("School reports" below). Plan and predicted grade panels show "Not set up yet"
  (adapters in `apps/api/src/stats/adapters.ts`) until those features land; predicted grades wait
  for verified grade boundaries.
- Target grades (K8, owner decision 2026-11-25): two per subject, both goals to reach for. The
  parent's target is set or cleared by either parent on the parent stats dashboard (latest wins,
  logged as important); the child's own target is set or cleared by the child on My stats (not
  logged). Each side sees both, with encouraging wording and no red when they differ. Only grades
  on a cited scale: GCSE Maths Edexcel 1MA1 (higher 9–3 and U, foundation 5–1 and U, 9–1 and U
  with no tier chosen); every other subject and board says "not available yet". Scales are cited
  from Ofqual on gov.uk (Open Government Licence), never from exam board text (owner ruling, Q8,
  2026-12-01). Changing the
  board or tier (parent or child, E3) clears either target that is not on the new scale.
  `enrolments.parent_target_grade` and `student_target_grade` (migration 0017). Detail:
  `docs/PRODUCT_RULES.md` (Statistics dashboards, Target grades).
- Parent stats dashboard rewards (K10, owner 2026-11-25): all parent-set rewards with progress
  bars, and add, edit and remove (with a confirm step) on the dashboard, through R's editor
  (`ParentRewardForm`) and routes; empty state "No rewards yet" and "Add a reward".
- Routes: `/progress` (My stats), `/parent/stats` (parent); API `GET /v1/student/stats`,
  `GET /v1/students/:id/stats`, `GET /v1/students/:id/dashboard`. Implemented in
  `packages/core/src/stats.ts`, `apps/api/src/stats/`, `apps/web/src/features/stats/`.
  Detail: `docs/PRODUCT_RULES.md` (statistics dashboards). Workstream K.

## Parent-set rewards

- Title (60 characters), optional note (200), target from any catalogue target type or a custom
  date; "from home" badge for the student; celebration and parent notification when met (H2,
  once per reward, see Reminders); parent marks "given" (locked after that); no student free
  text. Workstream R5. Detail: `docs/REWARDS.md`.

## School reports

- Built 2026-12-30 (SR1; owner agreed that Anthropic's Claude may read report photos with names
  covered). Parent home → School report, `/parent/school-report/:studentId`: photo, screenshot,
  one page of a PDF (turned into a picture on the device by pdf.js; the PDF is never sent), or typed
  in. PNG, JPG, WebP, GIF, BMP and AVIF open everywhere; HEIC and TIFF only where the browser can. The parent covers names, the school and comments and ticks that they did.
- Read by Claude Haiku 5.5 (`school_report_reading`), within the child's monthly AI cap. The photo is
  never stored; nothing is saved until the parent has checked it and pressed Save. Reading accuracy
  on real reports has not been measured; on made-up ones (2026-12-30, Haiku, not through the app's own
  AI link) every grade read was right and a badly blurred photo came back empty, not guessed.
- Saved: date, effort scale, and up to 30 rows of subject, grade now, target and effort. Parents only;
  never used for predicted or target grades. Kept until removed or the child is deleted.
- Rules: `docs/PRODUCT_RULES.md` (School reports). Code: `apps/api/src/school-reports`,
  `apps/web/src/features/school-report`, `packages/core/src/school-report.ts`.
- Report reading is listed as Premium in `docs/PRICING.md`; no Premium limits exist in the app yet.

## Parent home

- `/parent` (workstream P; simplified 2026-12-29, owner request): one child at a time, chosen with
  a button per child (a number on it = things to check). That child's tiles (Stats dashboard,
  Rewards you set, Reminder times, Subjects, School report, Friends), things to check and linked devices; then one
  Family card (Children, Family feedback, Your data, App settings, Policies, Complaints, Get help),
  the family picture switch (PL18, with two or more children), Parents, Family activity and Reward news. Linked devices, Parents and Family activity are folded
  until opened, or until one needs the parent. Rules: `docs/PRODUCT_RULES.md` (Parent home).
- Nothing is shown twice (owner, 2026-12-29): the chosen child's name only in the switcher; Pip
  once per student screen, as the Home button (the map's current topic has a pin instead).
- Tapping a child on `/family` (where a parent lands after
  signing in) opens `/parent?student=<id>` with that child chosen; also linked from
  Settings. No focus-suggestions page exists yet, so it has no card.

## Policies, About and feedback

- Policies live in `docs/legal/` (index `docs/LEGAL.md`): plain English first, then the full legal
  text, then changes. All eleven written as 1.0 drafts; drafts until reviewed by a UK solicitor.
  Shown at `/legal/<name>`, signed out, printable. Operator name, email and address are
  build-time placeholders, never in the repository.
- About page: version, environment, build date, commit, "What's new" (the `### What's new`
  lines in `CHANGELOG.md`; the newest five, then "Show all"), policy links, open-source licences, and "Need help? Email
  help@revisionden.com".
- What's new for you (W10, owner approved 2026-12-15; rules in `docs/PRODUCT_RULES.md`): a
  student page at `/settings/whats-new` (tile "What's new" on Me). New challenges: study-subject
  topics (not interest subjects) with questions verified since the student last opened it, or
  since they joined; at most 10, newest first, each with "Try it". App updates: the newest five
  What's new lines; About keeps the full list. A dot on the Me nav button shows when either has
  something unseen (released updates compare by day); opening the page clears it. Data: migration
  0041 adds `items.servable_since` (content sync sets it when an item becomes verified, keeps it
  while verified, clears it otherwise; rows verified before W10 backfilled to 2000-01-01) and
  `students.whats_new_seen_at` (the only thing stored per student). API:
  `GET /v1/student/whats-new`, `POST /v1/student/whats-new/seen`.
- Contacts: help and support `help@revisionden.com` (`VITE_SUPPORT_EMAIL`, that default when
  unset; on About, the feedback form, the accessibility statement and community rules); privacy,
  data rights and security `privacy@revisionden.com` (`VITE_CONTACT_EMAIL`). Both forward to the
  product owner (Cloudflare Email Routing).
- AP3 is a draft-only A4 alternative for a single weak topic with selectable 0105, 0107
  and 0106 and a separate practice item. It uses signed multiplication grids to teach
  factorising. The three examples and all moves stay outside marking, and the examples never
  return as help after a miss in any topic. Each puzzle hint is the source item's own hint. W8 remains the
  fallback.
- Interactive lesson pilot (owner, 2026-11-26; built W8): area model for factorising x² + bx + c
  (A4), b and c positive only; shown first in the A4 lesson when A4 mastery is below 60 (not at
  60, not with no history, not in unit or subject lessons); explore, 2 guided, 1 typed, then the
  normal A4 questions; item type `area_model`; draft until verified, so dev and staging only for now. The
  picture always keeps b strips and c unit squares (a wrong pair shows gaps or spares), and pilot
  steps are never warm-ups or retries (W8b).
- Interactive-first lessons, design approved by the owner (2026-12-15;
  `docs/design/j18/`, PR #919). A topic opens with 2 or 3 hands-on puzzle steps, then the normal
  questions; there is no Games tab (since PL17 there is a page
  of puzzles to choose, opened from Home). AP1 adds the draft Linear equations (A17) balance
  lesson under the same weak-spot rule. Three local puzzles and a bag reveal precede normal
  marking from 0105. The pilot needs all three steps and a selectable 0105. It adds no XP. The scene is drawn from the active look's tokens and drawing style in every look, light and
  dark. In Rainbow Parade the rainbow is only on the ground stripe and in sparkles, not on every
  prop (owner's note). Puzzle moves are never stored.
- AP11 adds draft move-card puzzles (the balance's written form) for A21 (0112, 0101, 0103:
  build the equation from the words, then solve) and A5 (0109, 0110, 0102: make x the subject).
  Same weak-spot and draft rules; A21 also needs the maths engine (two sources are typed
  working). Every line on the way is one the item writes; moves are described plainly.
- AP6 adds draft number-line starts for N16 (bounds: 0007, 0008, 0009) and N15 (error
  intervals: 0004, 0006, 0005), same rules as AP2. Error intervals use two labelled end sliders
  and a ≤ or < choice for each end.
- AP5 adds a reusable line-plotter puzzle (a point on a −5 to 5 grid; drag, tap, buttons or
  arrow keys), first for GCSE Maths Higher A8 (coordinates), draft serving only (sources 0101,
  0106 and 0103 are drafts), same one-topic weak-spot rule. Text comes from the items or is
  interface text that states no maths, enforced by tests. While drafts are served, no
  puzzle's item (the sources of every puzzle, balance steps and area-model pilot steps) is picked
  as a marked question anywhere: see "Puzzle items are never marked questions" below.
- AP9 adds straight lines to the line plotter, draft serving only: A9 0104, 0109 and 0111 and
  A10 0101, 0103 and 0110. The pupil places one or two points and the line through them is drawn;
  any two different points on the item's line are right. A10 checks each point in the item's own
  equation as it moves.
- AP10 adds a curve reader for A12, draft serving only: 0109 (y = x³ at x = −2), 0104 (which of
  four graphs passes through (0, 1)) and 0106 (y = sin x at 270°). The y value is never printed
  before a correct Check; a screen reader hears the gridline count instead.
- AP12 adds a place-value slider for N2, draft serving only: 0013 (0.3 × 0.2), 0009 (3.7 × 0.64)
  and 0010 (0.23 × 4.5). The point is fixed after the ones and the product's digits slide right
  through seven columns. A18 and N2 0008 are not in it.
- AP17 adds a frequency tree for P9 (conditional probability), draft serving only, from three
  items (0101, 0116, 0117). The pupil fills six boxes under the given whole group (Fewer, More or a
  slider; live sums), then taps every box of people who could be chosen (any picks covering
  exactly that group are right), then writes the probability as a fraction and simplifies it. The
  star and the item's explanation come only after the simplest form (owner, 29 December). Step 2
  never names the group to tap, because finding it is the skill.
- Puzzle items are never marked questions (AP-sources, after AP15): while drafts are served, one
  shared list (core `puzzleSources()`, built from every puzzle's data) plus balance steps and
  area-model pilot steps is left out of every path that picks a marked question: topic, unit and
  subject lessons, the starting test, command words, warm-ups, help after a miss, recall, new
  5-a-day sets and What's new; the map counts the same way, so a topic with only puzzle items is
  locked. Exceptions: flashcards keep theirs (a pupil may already be learning the card); a 5-a-day
  set already made keeps what it was given; an answer to a question already given is still
  accepted. Drafts off (production) is unchanged. A lesson left short serves what is left, and
  look-alikes are spread after the puzzle items are taken out. 23 puzzle sources are
  flashcards: they stay in the deck but no longer appear in lessons or new 5-a-day sets while
  drafts are on. With drafts on, these puzzle topics' lessons drop below 10 questions when their
  puzzle is not shown (more questions wanted): with a maths engine, A5, A8, A10, N1, N11, N15,
  N16, P2, P3, R4 (6 to 9 left); without one, also A21, A22, N2 and R5, and N11 drops to 5.
  Separately and older: A17 and A4 are short without a maths engine (2 and 7 questions), because
  most of their questions are typed working. All three questions on
  `gcse-maths-h-g3-lp-angle-facts` (G3 0101, 0102, 0103) are puzzle sources, so a point already due
  there gets no warm-up while drafts are on (a new question for it is on the content list).
- AP18 starter puzzles (built, switched off by `STARTER_PUZZLES`; the owner has not decided the
  rule): the first questions of each subject's first open topic are answered with a puzzle, still
  marked by the API with the usual XP, and with "Answer the usual way" always there. 24 of 27
  starters are playable (3 are N1's existing number-line puzzles); two in Biology and one in
  Chemistry are single recall or inference and stay ordinary. List: `docs/design/j18/ap18/`.
- AP15 serves P2 expected outcomes (0101, 0103, 0104) on the bar model, draft serving only: the
  trials split into the item's equally likely parts, titled "What to expect"; its picks read "1
  part: 20" and so on. On every share bar a share worth the asked share's value is right (either
  coin share), the tapped share is the one marked, and which parts belong to which share shows only
  after the split passes Check. A fair split with parts that are not whole is not a miss.
- AP16 adds outcome grids for P7 (0101, 0105, 0106), draft serving only, same one-topic weak-spot
  rule: the pupil marks every outcome the question asks for. Pip only counts marks before Check.
- AP14 adds transformations for G7 (0101, 0104, 0108) and G8 (0101, 0103, 0105) to the line
  plotter's point puzzle, draft serving only: the pupil moves the point from a labelled Start mark
  to its image; the centre and a named mirror line (y = x) are drawn. Only the final position is
  judged; a middle position the item's explanation names is told only where it is.
- AP13 adds an angle turner for G3, draft serving only: 0101 (on a straight line), 0103
  (vertically opposite) and 0102 (around a point), drawn to scale; the pupil turns an arm in whole
  degrees with no snapping. G15 and G3's parallel-line items are not in it.
- Every drag puzzle (grid points, curve reader, place value, angle turner, balance scales) takes
  one pointer at a time: the main mouse button, a touch or a pen, and a second finger is ignored.
  While a press on a drawing or on any slider in the grid, number-line, bar-model or balance
  puzzles lasts, Pip's box keeps its height and the page does not scroll to follow it; it lets go
  when that press ends (not when a second finger lifts), on a resize, at the next puzzle and when
  the puzzle closes. Step buttons at an end stay focusable
  (aria-disabled), marked by a dashed border, not faded. Checked with real touch at 360 × 740 and
  320 × 640 (AP-touch, after AP13).
- AP7 reuses the bar model for N11 (0007, 0001: what fraction a share is; 0005: a known share)
  and N12 (0008, 0001, 0007: a fraction of an amount), draft serving only. Every bar model accepts
  any split into whole parts the question can use (e.g. 2/8 for 1 : 3).
- AP7b adds R4 (ratio notation) to the bar model, draft serving only: 0110 (how many parts in
  2 : 7, answered by the split), then a two-bar grouping view for 0101 (12 : 18 in simplest form)
  and 0111 (3 : 12 as 1 : n). Only the grouping the question asks for is accepted.
- AP8 adds R9 (percentage change) as a percentage bar, draft serving only: 0102 (£45 less 20%),
  0106 (20 cm to 27 cm) and 0108 (£68 after 15% off, original unknown). Shown only where a maths
  engine is connected, because 0108 is typed working.
- Bar-model shares are solid colours from each look, not stripes or dots (owner, 23 Dec): a strong
  and a light tint of the look's primary (in dark looks, a deeper shade of the surface for the
  second share). Left-over blocks are empty with a dashed outline. Labels and rows keep meaning off
  colour alone.
- AP4 adds a reusable bar-model puzzle, first for GCSE Maths Higher R5 (dividing in a ratio),
  draft serving only (its sources 0111, 0112 and 0101 are drafts), same one-topic weak-spot
  rule. Split the bar, value one part, pick the share. Text comes from the items (prompt, hint,
  explanation) or is interface text that states no maths, enforced by tests. The sources never
  appear as marked questions, warm-ups or help after a miss in any topic while drafts are served.
- AP2 adds draft number-line starts for GCSE Maths Higher N1 (ordering), P3 (probability)
  and A22 (linear inequalities). A22 reuses the animated balance with a tilt guided by
  the inequality. A move that does not isolate x shows the resulting load until the pupil
  undoes it. Pupils test numbers in the original expression, then choose one of four
  inequalities to draw the ray and dot together. Each uses three existing items.
  Puzzle text states only maths its source item states (lead ruling, 22 Dec): hints are the
  item's own hint, a solved puzzle shows the item's explanation, and moves are described
  plainly ("Both sides multiplied by 2."), with core tests enforcing it. The one-topic
  weak-spot rule still applies. The preview also needs draft serving, all three selectable
  sources with hints and a separate ordinary question. Only ordinary answers count. The
  sources never come back as help after a miss in any topic.
- Feedback kinds: bug, idea, something confusing, other (plus lesson_helped / lesson_not_helped,
  the pilot's one-tap "Did this help?": item only, no text, one per student and item (unique index, migration 0033), outside the 5 a day); text up to 500 characters with personal
  details refused; device details optional; parents see their family's feedback; never sent to
  GitHub automatically; 5 in any 24 hours per sender; device details off by default for students, on for parents; deleted 12 months after closing (cron).
  The form also offers "Prefer email? help@revisionden.com" and asks for only the personal details
  needed. Device details never include reading comfort or colour choices (reading tint,
  dyslexia-friendly font, colour-blind friendly colours), as they could hint at a health condition
  (L12 ruling, solicitor to confirm); allowed display details are the look name, light/dark, zoom, pixel density,
  high contrast and pattern on/off, plus the content id on screen (privacy notice 1.11, 9.2).
  Operator triage at `/admin/feedback` for sign-in emails in `OPERATOR_EMAILS`. Workstream L.
- Parents confirm the terms and privacy notice in onboarding (version stored in
  `policy_acceptances`) on a "Before you start" page that shows each policy's plain-English
  bullets as cards (word for word, from the policy files; 4 chosen ones first, then "Show all N
  points") with the full text behind "Show the
  details"; a changed version shows a "We've updated" prompt listing, per changed policy, its new version and
  only the Changes lines newer than the version that parent accepted (plus a link to the policy;
  a policy never accepted goes through "Before you start" instead): "I've read the changes" stores the new
  versions for that parent (each parent for themselves); closing it hides it on that device for 24
  hours for those versions only (`revisionden.policyNotice`). A newly linked student
  device shows the young people's notice once (`revisionden.youngPeopleNotice` in local storage).
- The young people's notice has a friendly view built from the same file: 6 short-version cards,
  2 to 4 key points per part visible (in the first run the cards come alone and the parts open with one
  tap, PL7), "Read more" and "Expand all", original icons and Pip;
  motion off under reduced motion. Format rules in `docs/LEGAL.md` (Friendly view).

## Sound

- Original Web Audio sounds, no files. Header quick mute and Settings (on/off, volume, tap sounds
  off by default), per device; follows the iOS silent switch where possible. No correct/wrong
  sounds in Test mode before submit. Sound is never the only signal. Workstream U.
- Style sounds and haptics (U6): every animation fires a feedback event (21: buttonPress, cardFlip,
  correct, wrong, combo, xpTick, ringFill, rewardWobble, rewardOpen, rewardUnlock, setComplete,
  levelUp, homeEnter, nodePop, locked, stylesUnlocked, and U8's goalHit, nodeComplete,
  pageTransition, particleBurst, prizeBox) that plays the active effect style's synthesised sound plus a vibration. Packs: Doodle
  Diary (default, owner-approved 2026-11-26), then the unlockable Sticker Book, Pop Burst,
  Starlight, Comic Pop, Garden Grow and Pixel Arcade (U6c), plus three unlocked together by the
  starting test (U7, owner-approved 2026-11-26: Petal Glow `petal-glow`, Turbo Drive
  `turbo-drive`, Rainbow Parade `rainbow-parade`, never labelled by gender). `stylesUnlocked` is one
  special reveal sound, the same in every style, up to 3 s. U8 (owner: "more exciting sounds,
  lots of pops & whizzes"): every style has pops, whizzes, sparkles and fizz in its own flavour,
  layered on correct, combo, set complete, level up and the prize box, plus the five new events;
  pops wobble up to ±3% in pitch (combos and prize pops climb exactly a whole tone per step); unknown styles use the default.
  Default is one value, `DEFAULT_STYLE` in `feedback/styles.ts`. Square waves
  only in Comic Pop and Pixel Arcade (low-passed at 2800 Hz); "wrong" soft in every style. Vibration switch on by
  default and independent of mute; no vibration on iPhone/iPad browsers (no Vibration API).
  Throttled: ticks and map nodes 70 ms, ring fill 90 ms, ≤10 sounds/s, buzzes ≥100 ms apart and ≤4/s. Reduced motion: half
  loudness, shorter buzzes. `apps/web/src/features/sound/feedback/`; `HapticsDriver` lets a native
  wrapper add real haptics later.
- Reward sounds scale with rarity (common, rare, epic, legendary; 4+ variations each, no repeat
  in a row); milestone ladders and levels climb in pitch and fullness; one sound for several
  rewards at once; legendary at most 3 s and skippable (owner, 2026-11-25; U4).
- Combo chime (U5): each right answer in a row plays the correct chime a whole tone higher, up to
  6 steps (an octave); the first right answer is the plain chime, and part marks rise too. Wrong
  never changes. `PlayOptions.step` in `apps/web/src/features/sound/engine.ts`.
- Reward sound details (U4, `apps/web/src/features/sound/rewardSounds.ts`, `rewardBank.ts`): tier
  = the reward's rarity, except prestige stars always play legendary (prestige 1 to 3 are epic in
  the catalogue). Ladder step = position in its milestone ladder; level step = level ÷ 10. Each
  step is 1.5 semitones higher (8 steps = an octave) and adds one harmony note (up to 4). Voice per
  chapter id (`chapter-<n>-…`); finisher fanfares for the chapter rewards that need
  `gcseFinished` or `aLevelFinished`. Biggest = tier, then finisher, then step. Played on the
  Rewards screen, after an answer and after a flashcard session for `newlyEarned`; a tap or key press skips legendary.
- Defaults: on, medium volume, tap sounds off; saved in `localStorage` key `revisionden.sound`
  (storage errors are ignored). One AudioContext, made at the first tap or key press; paused when
  the app is hidden. Test mode: submit and one reveal for the set; timed papers: only the timer
  warning (once, at 1 minute left). Implemented in `apps/web/src/features/sound/`.
- Starting test timer for screen readers (F14): a polite live region says "One minute left."
  once and "Time is up." at the end; the visible clock is `aria-live="off"`. The 5-minute limit
  can be extended (F17, owner decision 2026-11-27, WCAG 2.2.1 "extend"): "More time" shows in the
  last minute and adds 2 minutes, up to 10 times (`startingTestTime.ts`: `MORE_TIME_SECONDS` 120,
  `MORE_TIME_USES` 10); announced as "2 more minutes added."; the next last minute warns again.
  The limit lives in the app only; the API does not enforce it.
- Wired so far: lessons (correct, wrong, part marks, daily goal met, lesson complete), starting
  test (submit, reveal, timer warning), flashcards (flip, rating) and the Rewards screen (new
  rewards, U4). Gifts and plan sounds exist in the bank but wait for their screens.

## Owner decisions (2026-11-25)

- Hosting reuses the existing Cloudflare token and Neon key; only `revisionden`-named resources
  may be created or changed. New Neon project `revisionden` in London.
- AI marking text may be processed in the US (accepted for now); stored data stays in the UK or EU.
- The app is run by a sole trader; name and contact details come from build variables only.
  Policy contact: `privacy@revisionden.com`; no postal address shown.
  Decision 0003.

## Game feel

- Approved 2026-11-25 (mockup 22): practice screens use a dark "arena" style with particle bursts,
  combos, rising chimes, a set-complete celebration and a pulsing Next mission button; calm screens
  stay light. Combo bonus: +5 XP per right answer from the 3rd in a row (Learn mode; Test mode at the
  reveal). Never lives, timers, pay-to-continue, mystery rewards or streak guilt; after the daily cap
  the call to action becomes "See you tomorrow". Detail: `docs/GAME_FEEL.md`. Workstream J.
- Settled in J17z (W21 contrast sweep, decision 0012): controls share three colours, defined in
  `apps/web/src/design/themes.css`: `--color-control-edge` (the look's secondary text colour) for the edge of
  chips, tabs, inputs and selects; `--color-selected` (the main colour in light, the light edge colour in dark)
  as the fill of a selected chip, tab or period toggle, with `--color-on-selected` words. Flip card topics use
  `--color-primary-edge`; the feedback thanks line uses `--color-text`; Garden Grow and Sticker Book keep their
  pale "Up next" card in dark ink in both modes.
- Settled in J17x part 2 (W21 painted sweep): focus rings use `--color-focus` (the look's edge colour), also in the
  shared `--focus-ring` (3px surface, then 3px focus colour); checkboxes and radio buttons are app-drawn (22px,
  `--color-control-edge` border, `--color-selected` fill when checked; system controls in forced colours); icon-only
  buttons have a control-edge border; the flashcard tabs' current tab is filled like a selected chip; the prize box keeps
  light text inside a lesson. Comic Pop's light edge colour is #0a3d7a and Garden Grow's light secondary text #3d5a46.
- Settled in J17x part 3 (W21b CI contrast list): every typing box without its own class (text, number, date, time and
  the other text-like types, untyped inputs, textareas) has a 2px `--color-control-edge` border (`design/base.css`,
  zero specificity). Starlight's dark secondary text is #e4e0ff.
- Settled in J17x part 4 (W21b painted list): the map's unit arrows are drawn chevron icons; a `.btn` never
  shrinks below its words or grows past its row (`flex-shrink: 0`, `max-width: 100%`), and the parent friends
  rows wrap, so a squeezed "Remove" no longer spills onto the red Block button.
- Settled in J17y (student report "touch areas don't match the buttons", Galaxy Fold 7 open, 750×832): a pressed
  button only sinks, at most 3px (`translateY`, or `translate` up to 3px each way for hard-shadow looks), with
  no squash or shrink (`apps/web/src/design/press.test.ts`). The report was filed at 05:01 on 26 Nov, 23
  minutes before I12 moved the bug button out of the way into the student app's top row; it could not be
  reproduced afterwards.
- Settled 22 Dec (lead's request after AP6): in lessons and puzzles the bug button sits at the end of
  the lesson's own header row (`LessonBugButton`), or in the layout's Pip row on lesson screens with no
  header, never floating in the corner; at 320px with 200% text the corner button had covered the
  question, answer box, Check and puzzle labels while scrolling.
- Settled in J1 (`apps/web/src/features/juice/logic.ts`): stars for a set are 3 for all right, 2 for at
  least 60% right (3–4 of 5), otherwise 1. A burst is about 20 particles, capped at 24; confetti is
  capped at 40 pieces. The combo badge shows from 2 in a row. The CTA pulse takes 1.6 s (well under 3
  flashes a second). Reduced motion removes particles, confetti, float-ups, shakes and pulsing; combo,
  stars and XP still show as text. Arena colours live in `apps/web/src/design/tokens.ts` (`--arena-*`).
- Settled in J17x (owner report: white text on light pages): arena screens sit on the look's own page in light
  and dark. The arena's page tokens (`--arena-bg`, `--arena-raised`, `--arena-text`, `--arena-text-secondary`,
  `--arena-track`, `--arena-glow`) come from the look (`ARENA_FROM_PAGE` in `features/juice/styles/looks.ts`),
  set on `.arena` itself so the background pattern, high contrast and reading tints never change them; the
  answer buttons keep their own fills with `--arena-on-option` (white) text. `--color-mastery-fill` is a
  pale fill only: never white or on-primary text on it (tested).
- Settled in J17 (owner-approved mockup `docs/mockups/all-themes-pip.html`): each effect style has its
  own particles (`apps/web/src/features/juice/particles/plan.ts`, `FLAVOURS`), at most 30 a burst and
  90 on screen; none with reduced motion. Burst sizes: right answer 18 (8 + 2 × combo from 4 in a
  row), goal 22, topic complete 22, level up 28, reward unlock 30. Newly earned rewards open a prize
  box `<dialog>` (drop, three wobbles, lid burst, rewards one by one with reasons, Collect); with
  reduced motion it opens straight to the list. It is not a mystery box: it only holds rewards
  already earned. The step sound is U8's `prizeBox` (`nodePop` until it lands); the burst sound is U8's
  `particleBurst`, at most once every 140 ms, and silent until it lands.
- Settled in J5: light-theme motion lives in `apps/web/src/design/motion.css` and applies only to
  the topic map, rewards and stats (parent area, policies and settings stay calm). The map's Next
  mission button is the pulsing main call to action. Reward reveals show the tier, the items and the
  reason from the reward's one catalogue target ("For: 7-day streak"); epic and legendary add a
  particle burst, legendary a shine. No reason is shown for a reward missing from the catalogue.
- Settled in J2/J3: lessons, the starting test and flashcard review use the arena. Set complete's
  Next mission opens the recommended lesson and says its name (PL3); with none to recommend, or if it
  cannot be loaded, it goes to the map (`/map`). "Or take a break. Your streak is safe for
  today." shows when today's daily goal is met (`progress.goalMet`). The "daily cap" for "See you
  tomorrow" is the daily reward XP cap (`DAILY_REWARD_XP_CAP`, 300 XP today), confirmed by the lead
  on 2026-11-25 for now: the lesson only knows XP, not study minutes.

- Settled in J7 (owner request, 2026-11-25): no plain underlined text links. Navigation uses the
  link components in `apps/web/src/components/links.tsx` (LinkButton, LinkTile, LinkChip; TextLink
  only inside sentences and policy prose: bold, coloured, a soft bar, underline on hover). A guard
  test, `apps/web/src/components/noTextLinks.test.ts`, keeps it that way across the whole web app (no exclusions since 2026-11-25).
- Link tiles reflow (J11, WCAG 1.4.4 and 1.4.10): `LinkTile` may shrink (`min-width: 0`,
  `max-width: 100%`) and wraps its text anywhere (`overflow-wrap: anywhere`), so tile lists fit a
  320px screen with text at 200%. The e2e test "the policies list fits a 320px screen with text at
  200%" (`e2e/tests/pages.spec.ts`, /legal) checks there is no sideways scroll and no tile wider than
  320px. The version footer is gone (UX-1, 2026-11-27): no page shows a version line any more;
  About's "This version" card has the version, environment, build date and commit.
- Button tiles and page transitions (J15a, owner request 2026-11-26): parent home and Policies
  show their links as `ButtonTile`s in a grid (two to a row on phones): a big icon and a 2–3 word
  label, no helper sentence (Policies add who each is for as a badge). Parent home labels: Children,
  Family feedback, Your data, App settings, Policies, Complaints, Get help, and
  per child Stats dashboard, Rewards you set, Reminder times, Subjects, Friends. Each effect style has its own tile look, and
  opening a page from a tile plays the style's page transition (350ms at most, reversed on Back,
  never blocking taps). None for Get help or with reduced motion. Me (`/settings`) adopts the tiles
  with W9 (W owns the layout). See `docs/GAME_FEEL.md` (Links; Page transitions).
- Single screen for doing things (owner design rule, 2026-11-26; lead ruling on scope): at 390 × 844
  with default text, interactive screens (lesson, flashcards and Explain, starting test, 5-a-day and
  recall, map, Plan, papers chooser, set complete and rewards moments, Me page) show the main task
  and the primary button without scrolling, with the primary action always in view. Reading pages
  (Get help, About, policies, long explanations, parent stats) may scroll. At 320 px or 200% text,
  vertical scrolling is allowed, but never page sideways scrolling or clipped content. Contained scrollers are allowed (lead ruling): a sideways chip or badge row (snap, edge fade, Tab reaches every item, 44 px targets) or a labelled, focusable list scrolling inside a card; at 320 px, 200% text or on short screens, the inner vertical scroll gives way to page scrolling. Agreed, not yet
  applied everywhere: see `docs/PRODUCT_RULES.md` (Screen layout) and `docs/design/j12/`.
- One look and full styles (settled, J15s, owner direction 2026-11-26): every effect style is a
  full look for the whole student app, not just accents. A look sets the shared tokens (page,
  surface, edge and text colours, the main colour, progress track, map hex fills, corner radii,
  shadows, heading font, background pattern and its ink) in light and dark
  (`apps/web/src/features/juice/styles/looks.ts`, mirrored in each style's stylesheet, plus
  `styles/patterns/<id>.svg`). Doodle Diary is the base look. Cue colours (right, wrong, warning,
  gold, streak) are never changed by a look, so colour-blind colours work everywhere; body text
  stays Nunito. Every text pair is AA in every look, light, dark and colour-blind (`looks.test.ts`).
  J12's earlier "styles change accents only" proposal and J13a (#268) are superseded.
  Since the J15s revision (approved all-themes mockup rev 5.1) each look also has the mockup's page
  art and heading font (self-hosted: Baloo 2, Bangers, Press Start 2P, Patrick Hand). Vivid and
  night pages (Pop Burst purple, Starlight night sky, Pixel Arcade screen) show in dark mode only;
  light mode keeps a light page there, because the shared status colours need a light page.
  Settings always win over a look: the page texture (lines, halftone, scanlines, stars) shows only
  with Background pattern on; high contrast gets a plain page; reading tints and the
  dyslexia-friendly font override every look (`apps/web/src/design/base.css`).
  Lead ruling (2026-11-26, accessibility comes first): rich pages are dark-mode only for Pop Burst,
  Starlight, Pixel Arcade and (since J16) Turbo Drive's asphalt, light pages in light mode, and those looks use deeper button colours
  with white text (the bright colour stays as the highlight). Every self-hosted font (Nunito,
  OpenDyslexic, Baloo 2, Bangers, Press Start 2P, Patrick Hand, and since J16 Fredoka and Russo One;
  all SIL OFL 1.1, via @fontsource) ships with its licence in `apps/web/public/licences/fonts/`
  (checked by `fonts.test.ts`). Text drawn straight on the page reads AA on the painted page, wash
  and texture included (J15s-b/c: `e2e/tests/support/painted.ts` finds each letter by drawing the
  text in black and in white and measures it in its real colour; faint text fails, never skips), so
  Pop Burst's dark wash is a deep purple-to-plum.
- Living progress bars (J15s revision): every horizontal progress bar's fill gently moves in the
  style's own way (hatching, stripes, gloss, stars, dots, leaves, chase light) with a pulsing
  leading edge; off with reduced motion, paused while the tab is hidden
  (`apps/web/src/features/juice/styles/bars.css`).
- Dev style tester (J12c, owner request 2026-11-26): Settings → Effect style can offer "Tester:
  try any style" (every style: Doodle Diary plus the nine the server sends, Light/Dark,
  Standard/Colour-blind) marked "Dev only: doesn't unlock anything for real". Turned on by the API
  alone: `testerStyles` in `GET /v1/student/rewards/effect-styles` only when
  `ENVIRONMENT=development` and `STYLE_TESTER=true`. **Off on every deployed environment, dev
  included** (J20, owner 2026-12-01: the family tests on dev now); it runs only locally, with
  `STYLE_TESTER=true` in `apps/api/.dev.vars`. A config test checks `apps/api/wrangler.toml` never
  sets it for dev, staging or production. The tried style is saved on the device as
  `revisionden.effectStyleTester`, separate from the real choice, ignored unless the server sends
  the list (so a device that tried a style on dev before J20 shows its earned style at once), and
  cleared by "Reset to my unlocked style". It grants no reward and changes no unlock.

## Exam practice (planned)

- Timed papers sat in real time (exam conditions or practice), each question timed, all marked at
  the end. Pacing target per question = its marks × (official duration ÷ total marks); flags at
  1.5× slow and 0.5× rushed with marks lost. Board-style papers from our own verified items first;
  official past papers only as links to the board's site (never copied). Detail:
  `docs/EXAM_PRACTICE.md`. Workstream X (queued).
- Links to other websites (L16, 2026-11-27): cookies and storage policy 1.8 says that if you follow
  a link to another website, such as an exam board's, that website's own cookies and privacy rules
  apply. Not a material change: no new data, purpose or processor, so no re-prompt.
- All rights reserved (L18, owner request 2026-12-08): root `LICENSE` ("© 2026 JoelBondoux.net.
  All rights reserved."; viewing only, no copying, AI training or text and data mining without
  written permission; gov.uk quotations stay under the Open Government Licence, open-source
  packages keep their licences, exam board specifications not reproduced; contact
  help@revisionden.com), terms of use 1.1 section 8, and `"license": "UNLICENSED"` in every
  `package.json`. Any terms version change shows parents the "We've updated" notice, so families
  see this line; it is not a material change (no new data, purpose or processor). The rights
  holder is the trading name JoelBondoux.net and nothing more: the owner confirmed it in the lead
  session on 2026-12-08 ("You can say RevisionDen is made and owned by JoelBondoux.net"). Draft for solicitor
  review.

## Bug Hunter and secret achievements (planned)

- Bug icon on every screen opens the bug report sheet (student app: in the top row beside Get help and sound; parent screens, `/parent…` and `/family…`: a top row of its own; every other screen: a top row of its own too, never floating, since 2026-12-29). A student's bug confirmed by the lead's triage, or by the operator:
  +50 XP and a step on the hidden Bug Hunter track (badge, title, avatar item, frame, Pip outfit,
  effect, legendary set at 20). Duplicates +10 XP; at most 3 confirmed-bug rewards a week; parents
  are thanked, not rewarded.
- Lead's triage (L14; owner ruling 2026-11-27): a scoped triage token (Worker secret `TRIAGE_TOKEN_HASH`, its SHA-256 only) lets the lead confirm, mark duplicate or Not a bug at `/v1/triage` with a reason (≤300), audited as `triage-bot` (list reads too, as `tickets.list` with the count and query, and single reads as `ticket.read`; pages of up to 200 with `nextBefore`; `status=unreviewed`); same rules as the operator. The operator can undo a triage outcome within 7 days (`TRIAGE_UNDO_DAYS`); undoing a Not a bug lifts a saved removal only if it came at or before the removal. Off in production until the owner approves.
- Bug button rest (L13): the operator can mark a student's bug report Not a bug (no reward,
  closed). 3 within 14 days rest the bug button for 7 days; the 3rd rest within 90 days removes
  it until a parent (Parent home) or the operator switches it back on. Server-enforced; numbers in
  `packages/core/src/bug-button.ts`. Never hides Get help or Ask a parent. A removal is saved on
  the student (`students.bug_button_removed_at`), so the 12-month feedback clean-up never brings the
  button back; only a switch-on clears it. The student's app asks again on focus, on each page
  change and when a rest ends, so a switch-on shows without a reload.
- Tester accounts (L13, owner 2026-11-27): the operator console can flag a student as a tester
  (the adults testing on dev share one pupil test account). Their confirmed bugs earn no XP or Bug
  Hunter step, and their Not-a-bug outcomes never rest the button. Reports show a "Tester" tag.
- Built (L7): the bug button and confirm flow; rules in `packages/core/src/bug-hunter.ts`
  (`bugReward`). The week is Monday to Sunday, UK time, and the 3-a-week cap counts full and
  duplicate rewards; past the cap the student is thanked with no XP and no track step. Bug XP is
  added to total XP but not to the daily goal or streak. Students switch the button off in Settings
  (`revisionden.bugButton` in local storage). Confirmed count: `confirmedBugCount` in
  `apps/api/src/feedback/bugHunter.ts`, `GET /v1/student/bug-hunter`,
  `GET /v1/students/:id/bug-hunter`. The track items are R's.
- Secret achievements: hidden "???" cards with a found count; learning-based conditions only;
  defined in the catalogue with `secret: true`. Detail: `docs/REWARDS.md`.

## Daily limit, two parents, hidden tracks (owner, 2026-11-25; planned)

- Daily limit in active study minutes: defaults GCSE 60/90 (school day/other), A-Level 90/120;
  ceilings GCSE 2h/3h, A-Level 2.5h/3.5h; +30 in exam season (6 weeks before the first exam to the
  last) with parent consent. Parents set 15 min to 6 h per day type; the app only suggests, at most
  weekly (+10 at most fortnightly when the limit is reached on 4 of 14 days with steady late
  accuracy; −10 for one tiredness sign, −15 for two or more). No XP, rewards or streak credit past
  the limit; progress responses carry `dailyLimit`, and set complete says "See you tomorrow" when
  it is reached (300 XP cap kept as a safety net). Confirmed by the owner (2026-11-25): school days
  are Mon–Fri with holidays counted as school days until dates exist; "kept going" means reaching
  the limit; "stopped part-way" means a starting test unfinished for over an hour; parents set
  15 min to 6 h. Either parent can change it (latest change wins); saved limits and accepted
  suggestions are logged for the other parent. Implemented (K7): `packages/core/src/daily-limit.ts`, `apps/api/src/daily-limit/`,
  `daily_limits` table. Detail: `docs/PRODUCT_RULES.md` (Daily limit).
- Two parent accounts with equal control; second invited by link or code (7 days); activity log
  ("Parent 1/2"); both confirm whole-family deletion.
- Hidden tracks besides Bug Hunter (built R7b): Fact Checker (1, 2, 3, 5, 8), Comeback Kid (1, 3,
  5, 10, 20, 35), Explorer (1 to 7 kinds of practice), Planner (1, 4, 8, 16, 30), Pace Setter (1, 3,
  6, 10), Perfectionist (1, 5, 15, 30, 60, 100). Each is invisible until its first step. Only
  Comeback Kid and part of Explorer have data today; the others count 0 until their records exist
  (`docs/REWARDS.md`, `packages/core/src/track-stats.ts`).

## Titles (owner, 2026-11-25; built R8) and Get help (built, workstream W)

- Founding Tester (R5, owner 2026-11-26): one-off badge and title ("Founding" + "Tester") for
  students with an answer or completed flashcard session strictly before the 1.0 cut-off
  `BETA_ENDS_AT` (Worker variable, UTC, unset in every environment until release; set in the 1.0
  release step, `docs/ENVIRONMENTS.md`). Awarded automatically and once by the reward evaluator
  (stat `foundingTester`); reward source `special`, shown only once earned. No new data.
- Two-part titles (built R8): 120 first words and 120 last words, each unlocked by one reward
  (levels, chapters, milestones, collections, seasons, hidden tracks, secrets); a word has its
  reward's rarity. The 99 old single titles were migrated into words (their rewards now give a
  first and a last word, named "Title words: …"). Data: `packages/core/src/catalogue/title-words.ts`;
  rules: `packages/core/src/titles.ts`. `validateTitleWords` checks format (one word, letters and
  hyphens, up to 16), uniqueness, and every possible pairing against the nickname blocked words;
  `REVIEWED_BLOCKED_PAIRS` is the manual review list the picker refuses. The student picks one of
  each (or none) on the Rewards page; saved as `students.title_first` / `title_last` (migration
  0019); `GET`/`PUT /v1/student/rewards/title`; free to change any time; included in the family data export. Shown under the nickname
  on the Rewards page and under each nickname in the friends league (FL, dev only for now).
- Friends league (FL): owner decision 2026-11-26, friends may come from other families from day
  one, not family only. Development only (`FRIENDS_ENABLED`, lead 2026-11-26) until the notices
  are updated and the solicitor has reviewed them.
  Design approved 2026-11-26; screens (League page under Me, Home rank chip, parent Friends page), core rules, API and migration 0030 built
  and weekly wins (finished weeks are settled into `league_weeks` when the child next opens the
  league or their rewards, and also before any friendship ends: remove by the child or a parent,
  block, report, or a parent turning friends off; 8 weeks kept; wins counted in
  `students.league_wins` for the league rewards). A friendship is saved before its request is
  marked started; starting is safe to repeat, and a request left with both approvals is finished
  the next time the child or a parent opens Friends (FL4b, FL4c). A removal is never undone:
  removing, blocking, reporting or turning friends off first declines the open requests (FL4d): `docs/FRIENDS_LEAGUE.md`
  (nickname, avatar, title and weekly learning XP only; one parent per family approves; no chat;
  10-friend cap; siblings join automatically; reports seen by both families' parents and AppDeck;
  rank chip on Home (was the Map until Home landed), League page under Me; head-to-head challenges later).
- "Get help" page (built): `/help` for students (also signed out) and `/parent/help` (adds the
  NSPCC adult helpline, parent-only). Students reach it only from Settings, where it is the
  first tile (via the Me nav item); there is no Get help link in the student header or footer
  (owner decision, 2026-11-26, W7). Also the signed-out header and parent home. Quick exit is sticky at the top;
  topics are in five categories (Right now first and always open) with a private "Find a topic"
  filter (`features/help/categories.ts`). Help buttons wrap their text, so the page fits a 320px screen at 200% text with no
  sideways scroll (W6).
- Data: `content/support/uk-services.json` (schema `content/schemas/support-services.schema.json`).
  Every phone, text, link, opening time and age range has the URL of the service's own page it was
  copied from; `checked_at` per service. `pnpm content:validate` (and `scripts/content/support.test.mjs`)
  fails on a missing or off-site source, a check older than 4 months, or a non-UK number.
- Services first checked 2026-11-25: 999 and NHS 111 (nhs.uk), Childline, Report Remove (Childline
  and IWF), NSPCC Helpline (parents), Samaritans, Shout, The Mix, YoungMinds (website only), Beat,
  FRANK, CEOP, Switchboard, Brook (website only), Victim Support. Added the same day from the
  product owner's own check (`confirmed_by`): Coram Kidscape (young people's page; parent-only
  Parent Advice Line by phone, WhatsApp and email) and Anti-Bullying Alliance (parents only). Left
  out for now: Papyrus (site redirects to an administrator's page), Mind, Carers Trust (bot checks block automated checking). Kooth ("Soluna by Kooth") was added for
  students under feeling low: website only, with the owner's note "Free in some parts of the UK.
  Check if it's available where you live." (a `note` needs `confirmed_by`). See `docs/PRODUCT_RULES.md` (Get help).
- Logos: none shown yet. No organisation's own guidance clearly permits it, so each service has a
  neutral icon and its exact name. Findings and permission-request template:
  `docs/LOGO_PERMISSIONS.md` (W4).
- Private: the page uses its own layout with no API calls (no cards-due badge, no sounds), loads
  nothing from other sites, and opens websites with `rel="noreferrer"`. Quick exit replaces the
  history entry and goes to `/map`. Service worker v3 precaches `/help` and the built files.

## Quick wins (owner approved 2026-11-25; planned, workstream Q)

- Daily 5-a-day mixed set (5 questions from practised topics); recall checks (2 questions at lesson
  start, no penalty, skippable); "Learn it first" links to Oak and BBC Bitesize per topic, checked
  by CI; read aloud with on-device voices preferred; reading comfort settings (dyslexia-friendly
  self-hosted font, larger text, spacing, tint). Detail: `docs/PRODUCT_RULES.md` (Quick wins).
- 5-a-day (Q3, built): `GET /v1/student/daily`. The first request of the student's UK day picks
  up to 5 items from topics with at least one attempt in an enrolled subject (never new topics,
  never extended answers), stores them in `daily_sets` (one per student per day) and returns the
  same set all day. Choice: each topic's mastery drifts down by the 30-day half-life since it was
  last practised, then the normal next-item rules (weak spots first, due flashcards first, at most
  3 in a row per topic), topped up from the same topics if that leaves fewer than 5. Seeded by
  student and day. Done when every item has an attempt after the set was made. Map card above
  the next mission while not done; plays at `/learn/daily` in the lesson player (Learn mode,
  normal XP and combos, counts to the daily goal and streak through XP; the parent's daily limit
  applies through the normal attempts route, `creditableXp`). No push for it. Migration 0014.
- Recall checks (Q4, built): `GET /v1/student/recall?topicId=` before a topic lesson (or unit
  challenge) whose topic has been practised. Up to 2 questions the student has answered before
  (no flashcards, no extended answers), from other practised topics first, then the lesson's own
  topic; weak spots first (next-item rules). Shown as "Remember this?" in the lesson player with
  Skip; answers are normal Learn mode attempts (normal XP when right, wrong ones become
  flashcards, mastery as any answer). If the call fails the lesson starts as normal. Recall
  answers are sent with `recall: true` (Learn mode only) and saved with mode `recall`; a wrong one
  never resets the combo (`comboBefore` passes over it), a right one still adds to it (owner,
  2026-11-25).
  `apps/web/src/features/recall/`, `apps/api/src/routes/recall.ts`.
- Reading comfort (Q1, built): Settings → Reading comfort, per device in `localStorage` key
  `revisionden.reading`. Options: dyslexia-friendly font (OpenDyslexic from
  `@fontsource/opendyslexic`, SIL OFL 1.1, bundled with the app, no font service), text size
  Normal / Large (112.5%) / Larger (125%), more spacing (line height 1.8, letter 0.12em, word
  0.16em), tint none / cream / blue. Defaults: all off. Applied app-wide by `data-reading-*`
  attributes on `<html>` (`apps/web/src/features/reading/`).
  Code (`pre`, `code`, `kbd`, `samp`) is set in `--font-mono` (a system monospace stack) and keeps it
  under the dyslexia-friendly font, because its indentation and columns carry meaning for program
  tracing (J18, W29). Every character in a code block has the same width (e2e `looks.spec.ts`).
  Not yet OpenDyslexicMono: the bundled `@fontsource/opendyslexic` 5.3.0 has no Mono variant, and its
  licence and files could not be checked at the official source from the build environment, so
  code stays in the system monospace until someone verifies the Mono variant's OFL licence there
  and bundles it with its licence file (lead, #524).
- Appearance (J8, built): Settings → Appearance, per device in `localStorage` key
  `revisionden.appearance` (`{theme, palette, pattern}`). Theme `system` (default) / `light` /
  `dark`; palette `standard` (default) / `colourblind`; pattern `on` (default) / `off`. Applied as
  `data-theme`, `data-palette`, `data-pattern` on `<html>` by `public/appearance-boot.js` before
  first paint and by `AppearanceProvider` after (`apps/web/src/features/appearance/`). Colours in
  `apps/web/src/design/themes.ts` / `themes.css`: dark keeps button colours with white text and
  uses `--color-primary-edge` (#C4B5FF) for violet text; colour-blind right #1F6FD1 (blue), wrong
  #B34F00 (orange), checked by simulation (ΔE ≥ 20 for deuteranopia, protanopia, tritanopia) and
  4.5:1 contrast in all four combinations; shapes that carry meaning (empty progress tracks
  `--color-track` / `--arena-track`, the Challenge hex outline `--color-challenge-edge`) reach 3:1
  (`NON_TEXT_PAIRS`, J10f). Doodle tile `apps/web/src/design/doodle-scatter.svg` (original,
  1080px dense sticker sheet: 8 hero doodles, 420 medium (160 motifs, no copy of a motif within
  240px of itself) and 1,600 tiny fillers, no two outlines closer than 4px plus the line, tilted up
  to 25°, 1.4px lines; generated from a fixed seed by `doodleTile.ts`, used as a CSS mask at 7% ink;
  J8b; hand-drawn since J8c: doodles redrawn by `doodleSketch.ts` with wobble, corner overshoot,
  the odd double stroke and light scribble shading, about 58KB gzipped), hidden with
  `prefers-contrast: more` and forced colours. The public site uses the same tile (the older 240px
  grid tile `doodles.svg` was removed in M7).
  Text on gold or streak orange uses `--color-text-on-gold` (including the mastered-topic checkmark on the map). Get help follows the theme (light, dark, colour-blind) with its own AA-checked `--help-*` colours (W3).
- Effect styles (J10a, built; full looks since J15s): one active at a time; it restyles the whole app (see "One look and full styles") plus the game-feel moments, Home
  (topic map) and Rewards. Default and always available: Doodle Diary (`doodle-diary`, owner decision 2026-11-26, J10d).
  Ten styles since J16: the six on the level and mastery ladder plus Petal Glow (`petal-glow`), Turbo
  Drive (`turbo-drive`) and the calmer Rainbow Parade (`rainbow-parade`), unlocked together by
  finishing the starting test (existing reward `starting-test`, `EFFECT_STYLE_UNLOCKS` in
  `packages/core/src/catalogue/effect-styles.ts`), never labelled by gender. Registry
  `apps/web/src/features/juice/styles/registry.ts`; one stylesheet per style, scoped to
  `:root[data-effect-style='<id>']`. Chosen per device in `localStorage` key
  `revisionden.effectStyle` (cookies and storage policy 1.7); a style that is not unlocked falls
  back to Doodle Diary. Unlock ladder (J10b, shortened by PL9, owner 2026-12-30): Sticker Book and Pop
  Burst `secret-first-light`, Garden Grow `subject-topics-5`, Starlight `topics-mastered-10`, Comic Pop
  `level-6`, Pixel Arcade `level-10` (looks earned on the old ladder are kept), added as `effectStyle` items by `withEffectStyles`
  (`packages/core/src/catalogue/effect-styles.ts`). All seven built (J10c, J10d): Doodle Diary (default), Sticker Book, Pop
  Burst, Garden Grow, Starlight, Comic Pop, Pixel Arcade. Unlocked list:
  `GET /v1/student/rewards/effect-styles`, loaded by `EffectStyleRoute` inside the router: never on `/help` or `/parent/help`, again whenever the picker opens, and retried on the next screen after a failed load (J10e). Picker: Settings → Effect style (students only), with
  locked styles showing a preview and how to unlock them. Doodle Diary letters headings in Patrick Hand
  (`@fontsource/patrick-hand`, OFL-1.1, self-hosted) and the provider passes the style to U's
  `useFeedbackStyle`. Lesson surround (J10a2): follows the style; the question and answers
  sit on `.lesson__stage`, kept plain (Doodle Diary and Sticker Book: paper, night paper in dark mode).
- Learn link providers (owner decision, 2026-11-26): only Oak National Academy, BBC Bitesize and
  Isaac Physics / Isaac Science (Cambridge). Criteria: free, made for UK secondary pupils, no ads,
  no comments or social feeds, no sign-up needed to read; ad-supported sites and exam-board pages
  not chosen. Provider enum `oak | bitesize | isaac` (plus `revisionden`, planned); hosts in
  `PROVIDER_HOSTS` (`scripts/content/learn-links.mjs`): www.thenational.academy,
  www.bbc.co.uk/bitesize/, isaacscience.org (isaacphysics.org redirects there, read 2026-11-26).
- Learn more (Q6, owner request 2026-11-26): on the flashcard Explain panel and after a wrong
  lesson answer, behind a "Learn more" tap; most specific links first (item, then learning point,
  then whole topic; flashcards use the topic). A link may carry `learning_points` or `items`.
  A link shows anywhere (Learn it first too) only when `checked_at` is set AND it has a `match`
  record (`page_title` as fetched, `teaches`, `level`, `checked_at`), recorded only for a page
  actually opened. The CI link check fails a match-checked page whose title changed; it also runs
  `--probe-providers` (what each provider's home page answers from the runner) and `--coverage`.
  Any reachable link without a match check fails validation (the Q5 legacy path was removed once
  its 11 links were re-read). Lesson items (`LearnItem.contentId`, from
  `items.content_id`) and flashcards (`Flashcard.contentId`, `Flashcard.learningPoint`, from the
  card's item) carry their content id and learning point (Q6b), so Learn more matches item, then
  point, then topic in lessons and on the flashcard Explain panel.
  Coverage 2026-11-26: 139 links in 44 files; 44/44 topics and 133/133 learning points with items
  have a shown link, 69 points with their own. Pages were opened in a browser and read; the
  match `page_title` is the raw HTML title the CI check compares.
- Oak links go to the pupil lesson page (owner decision 2026-11-26, Q6c): URL
  `https://www.thenational.academy/pupils/lessons/<lesson>/overview` (the bare
  `/pupils/lessons/<lesson>` answers 308 to it; the link check reads titles only on a 200). Pupil
  pages have the lesson video and need no sign-in; titles read "<lesson> | Oak National Academy".
  The teacher page shows the pupil link, so pupil URLs were taken from it, not guessed. The
  validator (`OAK_PUPIL_PAGE` in `scripts/content/learn-links.mjs`) refuses any other Oak path
  unless the link has `no_pupil_page: true`, which is allowed only on an Oak `/teachers/` page.
  Switched 2026-11-26: all 90 Oak links (84 lessons), each re-read (200, lesson outcome, Year 10
  or 11, video player, no sign-in); none kept as a teacher page.
- In-house notes (planned; external links are interim): provider `revisionden` with `route` (an
  app path, no URL), listed first, optional `hide_external`; refused by validation until the
  notes exist (`IN_HOUSE_NOTES_BUILT` in `scripts/content/learn-links.mjs`).
- Learn it first (Q5, built): data in `content/learn-links/<topic id>.json` (title, URL, provider
  `oak` on www.thenational.academy or `bitesize` on www.bbc.co.uk/bitesize/, level, optional
  board, `checked_at` date or null). Validated by `pnpm content:validate`; every URL requested by
  `pnpm content:check-links` in `.github/workflows/learn-links.yml` (PRs that change links, pushes
  to dev, weekly Monday 06:17 UTC); 2xx and 3xx pass. Bundled into the web app at build time;
  the button shows at the top of a topic lesson only for whole-topic links that are shown (above); plain links
  opening in a new tab (nothing loaded until tapped). Pilot: Oak KS4 Higher lessons for the 9 GCSE
  Maths topics with items (n4, n7, a4, a6, a17, a18, r9, g9, g17), URLs found by web search only.
  Superseded on 2026-11-26 by Q6 (above): every link re-read and match-checked, Bitesize added
  once the provider hosts were allowed in the build environment.
- Past papers (Q7, owner request 2026-11-27, cut-down X5: links only): page
  `/learn/subject/:subjectId/past-papers`, from a "Past papers" button on the subject's Learn page
  (not a nav tab). The student's board first (from `GET /v1/student/subjects`), then the other
  boards offering the subject; all boards when the board is Not sure. Links open in a new tab, to
  each board's public finder only (no PDFs, no teacher-only deep links), recorded with status 200,
  page title and date in `PAST_PAPER_PAGES` (`packages/core/src/past-papers.ts`), checked
  2026-11-27: AQA www.aqa.org.uk/find-past-papers-and-mark-schemes, Pearson
  qualifications.pearson.com/en/support/support-topics/exams/past-papers.html, OCR
  www.ocr.org.uk/qualifications/past-paper-finder/, Eduqas
  www.eduqas.co.uk/home/past-papers-and-mark-schemes/. Pearson keeps the last 12 months for
  teachers; OCR's past paper policy keeps five years public. Wording checked by L (2026-11-27):
  a visible "leaving RevisionDen" note above the links, no referrer sent (`referrerPolicy="no-referrer"`),
  board names only (no logos).
- Learn it first, in-house goal (owner direction 2026-11-26, not yet built): RevisionDen should
  eventually write its own verified teaching content (topic notes, explanations per learning
  point, worked examples, code-drawn diagrams) under `docs/VERIFICATION.md`, and retire each
  external link once our notes cover the topic. Plan: `docs/research/question-generation-2026-11.md`
  section 11; review and Oak rules: decision 0010.

## Operator console (planned)

- Operators use AppDeck Admin (repo `appdeck-admin`) with RevisionDen as a managed app. AppDeck has
  no database access; it calls a signed operator bridge (HMAC tag `appdeck-revisionden-operator-v1`,
  per-environment shared secret, 5-minute window, idempotent request ids), and every operator read
  and change is audited. Agents: support; Managers: money and data. Complaints: acknowledge in 2
  working days, aim to resolve in 14. Data requests: one calendar month. Family tags (for example
  Beta tester, Press, Friends & family) are internal; Managers define them and their effects (early
  access, complimentary Premium, exclude from metrics); Agents apply them. Detail:
  `docs/OPERATOR_CONSOLE.md`.

## Pricing (agreed 2026-11-25; not live)

- Free app; Premium per child per month £9.99, £4.99, £2.99, then free; annual about £79.99;
  14-day trial; web only; prices include VAT. Learning, safety and accessibility stay free; offers
  only to parents; rewards never sold; no adverts. Free school meals: scheme choice and date only,
  declaration, soft checks, rare spot checks. Detail: `docs/PRICING.md`, decision 0004.
- Read aloud (Q2, built): Web Speech API only, no audio sent by us. Voice: on-device British
  English, then any on-device English, then online English. On by default only with an on-device
  voice; with only online voices it starts off and Settings says the device's speech service may
  process the text. Speed Slower 0.75 / Normal 1 / Faster 1.25. Saved in `localStorage` key
  `revisionden.readAloud` (`enabled` null until chosen). Speaker buttons: lesson question (with
  options and unit), feedback (verdict, answer, explanation), flashcard front or back. Maths read
  as words (`x^2` "x squared", `8^(2/3)` "8 to the power 2 over 3", `cm^2` "square centimetres",
  `√`, `π`, `×`, `÷`, `≤`, `≥`). `apps/web/src/features/read-aloud/`. Privacy notice 1.4 (6.4); young people's notice 1.3.
