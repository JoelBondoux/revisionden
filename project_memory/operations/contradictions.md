# Contradictions

> Where project memory, docs and code disagree and it was not settled in the same change.
> Add a `- [ ]` line naming both sides, the paths and why it was not settled. Tick when resolved.

## Open

- [ ] **NHS website quotes and how they are credited (for the owner's solicitor).** The NHS
      website's terms (clause 3.6, read 2026-12-08) ask for the credit "Information from the NHS
      website" on unchanged, dated copies, but say adapted content must not name the NHS as its
      source. A biology fact row would hold a short word-for-word NHS quote as its citation while
      the row's own sentence is ours. The lead accepted that reading for draft and checking work
      (2026-12-08) and ruled that **no NHS-cited row ships to families until the owner's
      solicitor has looked at clause 3.6**. Also for the solicitor (lead, same day): three US
      government sites are permitted text sources and call their text "public domain" under US
      law; whether anything more is needed to use it in the UK. Also for the solicitor (lead, same day):
      if a short line is quoted, or quoted in our own translation, from a source under a
      share-alike licence (CC BY-SA 4.0), what that obliges: S8's reading is that only the quoted
      or translated line must carry the same licence, not the row, the question or the bank,
      provided the row was written independently and the quote sits beside it as a citation.
      Not settled: legal questions. Paths:
      `docs/research/biology-sources-terms-2026-12.md`, `docs/design/biology-fact-tables.md`.
- [ ] **Rights notice (L18): solicitor review.** The root `LICENSE`
      and terms of use 1.1 section 8 (all rights reserved; no copying, AI training or text and
      data mining without permission; gov.uk, open-source and exam board carve-outs) are drafts.
      A solicitor should review the wording and whether the text and data mining reservation is
      effective (written in plain words, no section numbers). The rights holder's
      name is settled: the owner confirmed the trading name JoelBondoux.net in the lead session
      (2026-12-08) and the lead wrote it into `LICENSE`; `docs/LEGAL.md` "No personal details"
      now records it as the one approved name.

- [ ] **Lead's triage (L14) sends feedback text to an AI session, but privacy notice 9.3 says
      feedback is never sent automatically to any other service.** `docs/legal/privacy-notice.md`
      9.3 (and the processors list) against `apps/api/src/feedback/triage.ts`. Not settled: the
      routes are off in production in code (`apps/api/src/env.ts`), and turning them on there needs
      a privacy-notice change (version bump and parent re-prompt) and the AI provider named as a
      processor for feedback, both signed off by the owner (and solicitor). Dev and staging hold
      only made-up or adult-tester reports.

- [ ] **Contrast sweep known failures (decision 0012).** The contrast sweep
      (`e2e/tests/contrast-sweep.spec.ts`) finds text and UI parts below WCAG AA in some looks and
      modes. Each one is listed in `e2e/tests/contrast-known.json` (tier 1 from computed styles, tier
      2 as painted), grouped in the W21 pull requests. On 2026-11-27 tier 1 was empty (J17z) and
      tier 2 held 943 rows once the sweep scrolled the whole page and counted text too faint to
      sample (336 of them) as failing; the list is sent to J for J17x part 2. That list was made locally; the first CI run of tier 2 (train #403) found rows only CI sees, so tier 2 reported without failing on pull requests (W21c) until W21b made the list from CI runs; after two CI runs in a row matched it, pull requests block again. W21b adds parent and staff screens and the colour-blind and reading-tint variants: tier 1 then holds 18 rows (date, time and number boxes on parent screens in Pop Burst dark, standard and colour-blind, 2.41:1), and tier 2 holds 2,168 rows over the four variants (mostly text too faint to sample, then focus rings, text and edges), made locally and then corrected to what CI finds (first CI run: 88 rows CI does not see removed, 20 it does added; 14 of those came and went between runs, a look's font arriving mid-measurement, so the sweep now waits for fonts). The design (looks and tokens) disagrees with
      `docs/PRODUCT_RULES.md`'s AA rule. Not settled here: J fixes them (W21 is test-only); each fix
      removes its lines from the JSON, and this box is ticked when the list is empty.

- [x] **Bug reports now carry the question or card on screen, but the privacy notice does not
      list it.** F16 (#391) adds `contentId` to the optional device details of a bug report.
      Settled by L12: `docs/legal/privacy-notice.md` 1.11 (9.2) and
      `docs/legal/privacy-for-young-people.md` 1.8 now list the question or card on screen (id
      only), the last-problem code (E8, which 9.2 had also left out) and the display details F
      (including the active look name, a display choice like light or dark)
      plans next. Merge L12 together with, or after, both F PRs, so the notice never lists data the
      app does not send.

- [ ] **Accessibility settings in bug reports: solicitor to confirm the special-category line.**
      Lead asked (2026-11-26) whether the app's own accessibility settings (background pattern, high
      contrast, reading tint) may go into bug-report device details. L12 ruling: a reading tint,
      the dyslexia-friendly font or colour-blind friendly colours could let someone infer a health
      condition or learning difference about a child (health data is special category under UK
      GDPR), and they add little to fixing touch and contrast faults, so they are left out.
      High contrast (on or off) and the background pattern stay, as common display choices that
      the contrast bugs need, named in 9.2 and shown to the sender before sending. Not settled:
      this is a judgement, not legal advice; the solicitor should confirm it. The product owner signed
      off privacy notice 1.11 and young people's 1.8, and the parent re-prompt, on 2026-11-27 (via
      lead), with the exclusions above. If the
      solicitor says high contrast is also too revealing, F drops it and the notice changes again.
      The owner also signed off privacy notice 1.12 (9.5, the bug button rest) and young people's
      1.9, the parent re-prompt and the rest numbers (3 in 14 days, 7-day rest, removal at the 3rd
      rest in 90 days) on 2026-11-27 (via lead), for L13 (#409).
      Also: held PR #292 used privacy notice 1.11 and young people's 1.8; it becomes 1.14 and 1.11
      when it lands.

- [x] **Starting test time limit vs WCAG 2.2.1 Timing Adjustable.** The starting test
      (`apps/web/src/features/learn/StartingTestPage.tsx`, `timeLimitSeconds` from
      `apps/api/src/routes/learn.ts`; e2e `e2e/tests/starting-test.spec.ts`) has a 5-minute
      limit that a pupil cannot turn off, adjust or extend, and its one-minute warning is a colour
      change and a sound only (the timer is `aria-live="off"`), so screen-reader users get no
      warning. WCAG 2.2.1 (AA, which the product targets) needs one of those options unless the limit
      is essential. No ruling on whether it is essential was found in `docs/PRODUCT_RULES.md`,
      `docs/GAME_FEEL.md` or `project_memory/`. Not settled here: a product decision, routed to owner
      by lead (W19, 2026-11-26). The silent warning is a bug either way and is routed to F.
      **Settled (F17, 2026-11-27):** the owner chose "extend": a "More time" button in the last
      minute adds 2 minutes, up to 10 times (the WCAG minimum), each announced to screen readers.
      The silent warning was fixed in F14.

- [ ] **Friends league is built, but the policies still say friends are not available.** The
      friends screens (`apps/web/src/features/league/`, FL PR 2) and API (`apps/api/src/routes/friends.ts`)
      exist, while `docs/legal/acceptable-use.md` 4.2 says "Friends are not available yet" and lists only
      nickname, avatar and XP (the league also shows the two-part title and this week's XP, and reports are
      seen by both families' parents and AppDeck). Not settled here: FL may not write legal text (CLAUDE.md,
      `docs/FRIENDS_LEAGUE.md` section 11); workstream L and the owner's solicitor must update the notices
      before friends is released.

- [x] **Clean-up cadence vs "within 15 minutes" retention promise.** The clean-up now runs once
      a day in production (`apps/api/src/crons.ts`, `apps/api/wrangler.toml`) to let the Neon database
      suspend, but `docs/legal/data-retention.md` (summary, and the table rows for parent sessions, invite
      codes, device link codes and student sessions, and section 3.1), and `docs/PRIVACY.md` (line
      ~119) say expired codes and sessions are deleted "within 15 minutes" / "every 15 minutes".
      Expired codes and sessions are already refused on use (`gt(expiresAt, now)`), so only deletion is
      later. Decided by the product owner on 25 November 2026: "For RDen let's change the 15min
      cleanup to within 24h." The legal and privacy text is to say "within 24 hours"; that wording
      change is with the policies workstream (L). Resolved by L: `docs/legal/data-retention.md` 1.11 now says
      expired codes and sessions are deleted within 24 hours, 2026-11-26.

- [ ] **ICO complaint wording awaiting owner check.** `docs/legal/complaints-policy.md` 6.1 has a
      marked placeholder instead of the ICO's complaint page and phone number, and the parent's
      complaint page (`apps/web/src/features/complaints/ComplaintsPage.tsx`) names the ICO without
      contact details. The wording in `docs/legal/privacy-notice.md` ("ico.org.uk/make-a-complaint,
      or by phone on 0303 123 1113") could not be re-checked: ico.org.uk is blocked from the build
      sessions. Not settled: the product owner will check ico.org.uk personally (decision 0006).
- [ ] **CIAAW atomic weights and a paid tier.** The chemistry "taken as" relative atomic masses
      (`content/standard-results/gcse-chemistry.json`) cite CIAAW, whose terms allow free use
      "for educational purposes" with an acknowledgement and say "For commercial use of this
      content please contact CIAAW Secretariat" (https://www.ciaaw.org/impressum.htm, read
      2026-12-08). `docs/PRICING.md` plans an optional paid tier. Not settled: the owner asks
      CIAAW before any paid tier launches; the lead has told the owner. Also needed: CIAAW's
      acknowledgement on the credits page (workstreams L and W).
- [ ] **Combined Science and the build rule.** `docs/CONTENT_PLAN.md` "Initial subject set" leaves
      out GCSE Combined Science, which `project_memory/domain/product-facts.md` and
      `packages/core/src/onboarding.ts` offer; it also says content is built "only for the board and
      tier combinations actually selected", while the owner now wants the most-used board first
      (`docs/research/board-shares-2026-11.md`). Not settled: a content-plan decision for the
      product owner, not a research change.
      Update 2026-12-08 (S8): the owner asked for GCSE sciences on AQA, so the board half is
      answered for sciences. Still open: whether the family takes Combined Science (Trilogy) or
      the three separate sciences (the lead is asking the owner); until then S8 builds for both,
      with Combined and separate-only flags (`docs/sourcing/gcse-sciences-aqa.md`).
      `docs/CONTENT_PLAN.md` now lists Combined Science (fixed with the physics tree).
      Update 2026-12-08 (S8, owner decision recorded by the lead): "Offer combined and separate."
      Both are offered, so the Combined-or-separate half is settled
      (`project_memory/decisions/0014-sciences-dfe-first.md`, `docs/design/combined-science.md`).
      Still open, so the box stays unticked: `docs/CONTENT_PLAN.md` still says content is built only
      for the combinations a family has selected, and Combined's specification code is not known
      (grading and the tier rule are now settled from Ofqual's documents, in the design note).
      Update 2026-12-08 (S8, from the owner via the lead): the specification code is now known,
      8464, "Combined Science: Trilogy", supplied by the owner by hand with no AQA document read.
      Still open, so the box stays unticked: the `docs/CONTENT_PLAN.md` wording above.
- [ ] **Hidden tracks with no data yet (R7b).** Fact Checker (`factChecks`: `item_reports` has a
      family id but no student id, workstream V), Planner (`plannedWeeks`: no planned sessions,
      workstream P), Pace Setter (`pacedPapers`: no timed papers, workstream X) and Perfectionist
      (`perfectSetsLevel2`: practice sets are not stored) are in the catalogue but count 0 in
      `apps/api/src/routes/rewards.ts`. Explorer counts 4 of its 7 kinds today (no timed paper,
      homework marking or plan edit records). Not settled because the data belongs to other
      workstreams.

- [ ] **School holidays and the daily limit.** `docs/PRODUCT_RULES.md` (Daily limit) gives other
      days (weekends and holidays) the higher limit, but no school holiday dates are stored, so
      `dayTypeOf` in `packages/core/src/daily-limit.ts` treats holidays as school days (it takes a
      `holidays` list that the API passes empty). Not settled: term and holiday dates need the
      school report or study plan work, or a parent setting.
- [ ] **Secret achievement stats with no data yet.** "Patch Day" (weak spots fixed in a day),
      "On Pace" (timed papers on pace, workstream X) and "Card Shark" (flashcards in a week; deck
      reviews have no timestamped record) are in the catalogue but their stats count as 0 until the
      data exists (`packages/core/src/catalogue/hidden.ts`).

- [ ] **AQA's AI clause and our content pipeline.** AQA's copyright policy says it "does not
      permit the use of any AQA material in any manner or for any purposes in connection with the
      training" of AI tools and "will not allow the use of any AQA material" in a third-party work
      partly "generated or produced using Artificial Intelligence"
      (https://www.aqa.org.uk/about-us/who-we-are/our-standards/copyright-and-intellectual-property-policy,
      checked 2026-11-25). `docs/CONTENT_PLAN.md` writes items in AI working sessions from official
      source excerpts and quotes them in citations. Not settled: needs a legal answer or written
      AQA permission before any AQA subject is built; the pilot (Pearson Edexcel 1MA1) is not
      affected. Detail: `docs/research/competitors-2026-11.md` section 3.3. OCR and WJEC Eduqas have no AI clause
      (`docs/research/board-shares-2026-11.md` section 3). Pearson, read directly 2026-11-27 for
      A-Level 9MA0 / 9FM0 (`docs/research/pearson-terms-2026-11.md`): its copyright policy says
      specifications "may not be copied or made available electronically in whole or in part
      without permission from Pearson", with exceptions for exam centres only. No AI clause on the
      `qualifications.pearson.com` pages or in the specifications, but the `www.pearson.com` website
      terms (dated 10 July 2025, which the qualifications site links to as its legal notice) reserve
      "text and data mining and training of artificial intelligence and similar technologies" and
      allow only "personal, non-commercial and class room use". **Pearson part settled** by the
      owner's decision 0013 (2026-11-27, `decisions/0013-pearson-location-citations.md`): Pearson
      is cited by location only and the quoted source is the DfE subject content (Open Government
      Licence); every 1MA1 citation was re-cited. Still open: the AQA question above.
      Update 2026-12-08 (S8, `docs/research/aqa-terms-2026-12.md`): AQA's pages were read again.
      The AI clause is unchanged and is also in the "Policy on the use of AQA material" (version
      4.0, February 2024). The website terms (last updated 16 September 2026, clauses 3.1 and
      3.2) also limit downloading AQA material to personal non-commercial or school use. GCSE
      sciences start from the DfE subject content only; S8 has read no AQA specification. Still
      open: whether a build session may read the AQA specification to get section numbers, and
      whether citing numbers alone counts as use of AQA material (legal answer or AQA
      permission). Lead ruling the same day (decision 0014): no session reads any AQA document;
      science trees are built from the DfE content and AQA numbers stay empty until a person
      supplies them. That lets sciences go ahead, but the legal question itself is still open.
- [x] **Pearson grade-scale quotes in `packages/core/src/target-grades.ts`.** Decision 0013 says
      no Pearson text is quoted or stored, but `GRADE_SCALES` holds three verbatim quotes from the
      1MA1 specification (Awarding and reporting, page 31) with the PDF's SHA-256. Not settled in
      the S4 location-cites PR because `packages/core` belongs to workstream K: the quotes should
      become a Pearson location (`1MA1 Assessment information`) plus an Ofqual or DfE source (Open
      Government Licence) for the 9 to 1 scale and the tier grades.
      **Settled 2026-12-01 (Q8):** the three Pearson quotes are gone; `GRADE_SCALES` now quotes
      Ofqual on gov.uk (OGL): the GCSE qualification-level conditions (Condition GCSE3.1: 9 to 1
      and unclassified) and the GCSE maths subject-level conditions (tiering paragraphs 4 and 5).
      No Pearson location is kept: the Ofqual rules cover every fact, so nothing points at a
      Pearson document. A test refuses any board-owned publisher, link or quote in a scale citation.
- [ ] **Reward stats with no data yet.** Milestones for past papers, mock and assessment grades,
      exams sat, weak spots fixed, perfect sets, gifting and the friends league
      are in the catalogue, but nothing records those numbers yet, so the rewards route counts them
      as 0 (`apps/api/src/routes/rewards.ts`). They unlock once those features store the numbers.
- [ ] **Live AI providers in the docs.** `docs/ARCHITECTURE.md` (diagram) and `docs/AI.md` (photo
      reading by Gemini or Claude) describe Gemini and OpenAI as live providers, but in the code only
      Anthropic is used live; OpenAI's `second_check` job is not called by any route and Gemini is
      used only offline in `scripts/verify`. Not settled: docs belong to H and the lead; the policies
      describe the code.
- [ ] **R2 bucket location.** `docs/PRIVACY.md` principle 5 says data stays in the UK or EU, but
      `apps/api/wrangler.toml` sets no R2 jurisdiction or location for `UPLOADS`. Not settled:
      deploy config is G's lane; nothing uploads yet.

- [ ] Request schemas for the H routes (push subscriptions, reminder settings, short-answer
      marking) live in `apps/api/src/notifications/routes.ts` and `apps/api/src/ai/routes.ts`, but
      `docs/ARCHITECTURE.md` (Conventions) says every body has a Zod schema in `packages/core`.
      Not settled: `packages/core` is outside workstream H's lane (same TODO as B's device routes).
- [ ] **Question reports when a family is deleted.** `docs/legal/data-retention.md` says reports
      of a mistake are "kept as part of the content audit trail; linked to the family until the
      family account is deleted", but `item_reports.family_id` is `on delete cascade`
      (`packages/db/src/schema.ts`), so deleting a family (by hand or the 12-month inactive
      clean-up) deletes its reports too. Not settled: keeping them needs a nullable family id and
      a decision from workstream V on the audit trail; B2 left the code as it is.

- [ ] **The standard results sign-off list is out of date.** `docs/STANDARD_RESULTS_SIGNOFF.md`
      says it is generated by `pnpm content:results --list`, but on `dev` (2026-12-16) the command's
      output differs from the file by about 750 lines: it adds the A-Level Further Maths results
      and others written since the file was last regenerated, and some results the file shows as
      draft are now verified. The results themselves live in `content/standard-results/*.json`,
      which is right; only the list a reviewer reads is stale. No CI step checks the file against
      the command. Not settled: regenerating it touches a file several content workstreams update,
      and a freshness check in CI belongs to the workstream that owns `scripts/verify/`. Until
      then, run `pnpm content:results --list` rather than trust the file.

## Resolved

- [x] **Puzzle sources served as marked questions (AP15 review).** `project_memory/domain/product-facts.md`
      says puzzle sources never appear as marked questions, warm-ups or help after a miss in any
      topic. In `apps/api/src/routes/learn.ts`, only `helpable()` leaves them out: a probe test
      with drafts served got R5 0111 and another bar-model source back from a subject lesson
      (`subjectLesson` filters only pilot steps), and `withWarmUps` draws from `selectable`, which
      does not leave them out either. Not settled here: it covers every puzzle topic, and the lead
      may want it as its own PR.
      Settled by the AP-sources PR: one shared filter on every marked-question path; flashcards
      excepted on purpose.

- [x] **Topic map and cards due have no API yet.** The web app's map (`/map`) and Cards badge call
      `GET /v1/student/map` and `GET /v1/student/cards/due` (`apps/web/src/api/client.ts`), agreed
      with F2, but `apps/api` has neither, so on staging the map shows "Something went wrong" (with
      a code) and the badge shows 0. A student device therefore has no way into subject lessons
      except a direct link. Not settled: F2's lane; no F2 branch or PR exists yet (2026-11-25).
      Settled (I10, 2026-11-26): F2 built both routes (`apps/api/src/routes/map.ts`, mounted at
      `/v1/student`; listed in `apps/api/routes.json`), so the map and the Cards badge read real data.

- [x] **The privacy notices only mention the QR code for linking a device.** E4 (#105) added
      "Send a link instead" (`apps/api/src/routes/devices.ts`), but `docs/legal/privacy-notice.md`
      3.2 says a parent "links the student's device with a one-time QR code" and
      `docs/legal/privacy-for-young-people.md` ("How your account works") says "Your device is
      linked with a QR code". Not settled: changing the privacy notice raises its version, which
      asks every parent to confirm it again; raised with the lead (L, 2026-11-25).
      Resolved by L on the lead's decision (pre-launch, re-prompt accepted): privacy notice 1.10,
      young people's notice 1.7, 2026-11-25.
- [x] **Shared device links last 24 hours, but the data-retention policy says 10 minutes.** E4
      (#105) adds "Send a link instead": a single-use link and short code that last 24 hours
      (`apps/api/src/routes/devices.ts`, `docs/PRODUCT_RULES.md` "Linking a device (E4)"). The
      QR code still lasts 10 minutes. `docs/legal/data-retention.md` (1.9) says "link codes last
      10 minutes" and its table says device link codes are "Valid for 10 minutes and usable
      once". Clean-up also now keeps an expired link while a passkey set-up it started is still
      valid (up to 5 more minutes), so "deleted within 15 minutes of expiring" can be up to 20.
      Not settled in E4: the policy is L's versioned legal text and needs a version bump. Raised
      with the lead on 2026-11-25.
      Resolved by L: `docs/legal/data-retention.md` 1.10 (QR 10 minutes, sent link 24 hours,
      deleted within 20 minutes of expiring), 2026-11-25.
- [x] **Synced passkeys unlock on other devices (owner question).** `docs/PRODUCT_RULES.md` says
      students use their own device, linked by QR code and passkey, and parents see and unlink
      each linked device. But a passkey synced through iCloud Keychain or Google Password Manager
      unlocks on the child's other devices too, as the same `devices` row
      (`apps/api/src/routes/devices.ts` matches `devices.credential_id`). Not settled: the owner
      should choose to allow it, refuse synced passkeys at linking, or allow it and tell the
      parent (options in `project_memory/decisions/0007-student-passkey-unlock.md`).
      Settled 2026-11-25: the owner chose "allow, and tell the parents" (decision 0007, I5b).

- [x] **Daily limit changes in the activity log.** `docs/PRODUCT_RULES.md` ("Two parents") says the
      other parent is told when a limit changes, but the daily limit (same page, "Daily limit") has
      no API route yet. B3 logs `PUT /v1/students/:id/daily-limit` as an important change
      (`apps/api/src/family-events.ts`, `LOGGED_CHANGES`); the limits workstream must use that
      route (or update the table) when it builds it.
      Settled (K7): the route is `PUT /v1/students/:id/daily-limit`, so B3's table logs it; an
      accepted suggestion (`POST .../suggestion`) logs `limit_changed` itself.
- [x] Bug Hunter count and XP: settled once workstream L's #52 merged. The rewards route reads
      L's `confirmedBugCount` and adds L's `bugRewardXp` to reward XP for levels
      (`apps/api/src/routes/rewards.ts`); nothing is written to `attempts`.
- [x] **Flashcard deck XP and rewards.** `docs/REWARDS.md` says XP from flashcards counts towards
      levels, but deck reviews (`apps/api/src/routes/flashcards.ts`) only add to `daily_xp`, which
      has no time of day, so the late-night rule cannot be checked. Reward XP is therefore built
      from `attempts` only (`apps/api/src/routes/rewards.ts`) and deck reviews do not count yet.
      Not settled: the fix (a timestamped XP record for deck reviews) is in workstream F's lane.
      Settled by F3 (2026-11-25): each completed session is stored with its time in
      `flashcard_sessions`, and its XP counts for rewards under the same late-night and daily cap
      rules. Flashcards reviewed now counts too.
- [x] **Parent reward notification.** `docs/REWARDS.md` says the parent gets a notification when a
      parent-set target is met; not built (reminders are workstream H). The student celebration is
      built. Settled by H2 (2026-11-25): parent devices get one web push per reward
      (`apps/api/src/notifications/parent-rewards.ts`, migration 0007); not counted in the 2-a-day
      limit, respects the child's nightly quiet hours.
- [x] **OAuth tokens kept.** `docs/PRIVACY.md` and the policies say only the parent's sign-in
      email is stored, but Better Auth stores `access_token`, `refresh_token` and `id_token` in
      `auth_accounts` (`packages/db/src/schema.ts`, `apps/api/src/auth.ts`); a Google or Microsoft
      ID token usually carries the account name and picture URL. Not settled: auth is workstream
      B's lane. The privacy notice (4.5) describes it as it is today.
      B2 (2026-11-25): settled. Better Auth needs only the provider account id to sign a parent in
      again, so the account hook blanks access, refresh and ID tokens (and their expiry times) on
      create and update (`apps/api/src/auth.ts`, tested in `auth.test.ts`). Privacy notice 4.5,
      `docs/legal/processors.md` and `docs/PRIVACY.md` updated.
- [x] **Youngest school year.** Onboarding and the policies take Years 9 to 13 (13+), but the
      `students_year_group_range` check in `packages/db/src/schema.ts` allows 7 to 13. Not
      settled: schema is B's lane; needs a product owner nod to tighten to 9.
      B2 (2026-11-25): settled by the B2 brief (product owner). Database check is now 9 to 13
      (migration 0006), and core's `YearGroupSchema` and the web response schema match, so the API
      answers 400 for Years 7 and 8.
- [x] **Promised deletion tools not built.** `docs/PRIVACY.md` says "export first is offered" and
      "accounts unused for 12 months are deleted automatically"; neither exists in `apps/api`.
      Expired link tokens, student sessions and parent sessions are not cleaned up either. The
      policies (`docs/legal/data-retention.md`) say "still to do". Not settled: outside L's lane.
      B2 (2026-11-25): settled. Export (`GET /v1/export` and a parent-area button), 12-month
      inactive deletion with a return warning, and clean-up of expired link codes, sessions,
      challenges and sign-in checks, all in the 15-minute cron (`apps/api/src/cleanup.ts`).
      `docs/legal/data-retention.md` and the privacy notice updated. The parent account deletion
      button is still to do (not in this contradiction).
- [x] **Own flashcards are not privacy-checked.** Students can write their own flashcards (300
      characters a side, `apps/api/src/routes/flashcards.ts`) and they are stored as free text with
      no personal-data check, unlike AI requests and feedback. Not settled: F's lane; the
      community rules ask students to take care.
      B2 (2026-11-25): settled. Own cards get the feedback check (email, UK mobile, any family
      nickname) before saving (`apps/api/src/routes/flashcards.ts`, cleared with F for this change).
- [x] **"Who's revising?" on a parent's device.** Picking a child opened `/map`, which needs the
      student device cookie. Settled by the product owner (2026-11-25): parent view only. Tapping
      a child opens the parent's stats dashboard for that child (`/parent/stats?student=<id>`),
      with "Rewards you set" and "Link a device" per child and a "Family feedback" link; it never
      opens student screens (`apps/web/src/pages/FamilyPage.tsx`, `docs/PRODUCT_RULES.md`).

- [x] `docs/PRIVACY.md` principle 5 says data stays in the UK or EU, but `docs/AI.md` sends
      answers, essays and homework photos to Anthropic, OpenAI and Gemini, which may process them
      in the US. The answers carry no identifying details, but they are still personal data, and a
      photo of homework may show a name. Not settled: needs a product owner decision (EU/UK
      processing where offered, or say so in the privacy notice with the UK transfer safeguard).
      Workstream L must describe whatever is true in `docs/legal/processors.md`.
      L (2026-11-24): `docs/legal/processors.md` and the privacy notice now say honestly that
      answer text may be processed in the US and that the safeguard is still to confirm. Still open.
      Settled 2026-11-25 by the product owner: US processing of AI marking text is accepted for
      now; stored data stays in the UK or EU. Recorded in decision 0003; PRIVACY.md and the
      privacy notice updated. The per-provider safeguard is still to confirm before any public release.

- [x] **Feedback device details default.** Spec said on by default; the Children's Code prefers the
      most private default. Lead decision (2026-11-24): off by default for students, on for parents.
      Implemented in `apps/web/src/features/feedback/FeedbackPage.tsx` with a test; PRODUCT_RULES,
      product facts, the privacy notice and `docs/legal/childrens-code.md` updated.

- [x] 15 locked avatar items and 14 rewards: settled by workstream R. In the five-year catalogue a
      reward can give several items (the finisher sets give three), so the 100-day streak giving
      the crown and the Alien skin is consistent and keeps rewards already earned intact. Every
      locked avatar item now names the one reward that unlocks it, checked by the catalogue
      validator (`packages/core/src/catalogue/validate.ts`).

- [ ] The approved avatar builder has 15 locked items but there are 14 rewards and the old rule was
      "each reward unlocks one item". Settled for now by letting the 100-day streak unlock two items
      (crown and Alien skin) in `packages/core/src/avatar.ts`; `docs/PRODUCT_RULES.md` and
      `product-facts.md` updated. Needs the product owner to confirm or name a 15th reward.
      Superseded by workstream R (five-year rewards catalogue, about 650 unlocks), which gives every
      locked item its own reward.
- [x] **Item type names.** Settled by workstream V: the content schema names (`worked_maths`,
      `extended_answer`) are used everywhere (`packages/core` ItemTypeSchema and XP table, API, web);
      F's `contentTypeToItemType` mapping is removed.
- [x] Item JSON in the `items` table: settled by workstream V. The format is the one the content
      sync writes (`ItemBody` and `ItemAnswer` in `apps/api/src/learning/content-sync.ts`, now with
      `body.marks`); H's marking (`apps/api/src/ai/items.ts`) reads `answer.key.accepted` and
      `answer.markScheme`. Round trip tested in `apps/api/src/ai/items-roundtrip.test.ts`.
- [x] Extended-answer blind marking: implemented by workstream V (`blind-marking` check, validator
      and review-queue rules).
- [x] Extended-answer verification: settled by the lead session in `docs/VERIFICATION.md` section 3.
      Extended answers replace the blind answer with blind marking of exemplar answers, and always need
      individual human approval. Implementation is a follow-up for workstream V.
- [x] GCSE Statistics boards: checked on the board websites (2026-11-24). Only AQA (8382) and
      Pearson Edexcel offer GCSE Statistics; OCR and WJEC Eduqas list none. Fixed in
      `packages/core/src/onboarding.ts` with a test.
- [x] Flashcard XP (superseded 2026-11-25: deck XP is now 20 per completed session, see PRODUCT_RULES): keep 5 XP for a flashcard answered inside a lesson and 2 XP per deck review, so
      quick deck flipping cannot farm XP. Lead decision; the product owner can change it.
- [x] Spec reference on flashcards: acceptable. The product owner said citations need not be shown,
      not that they must be hidden; showing the specification point (`source_ref`) is fine. The full
      citation record stays out of the app.
- [x] **"Again" time on flashcards.** The flashcards mockup labels Again "< 1 min"; the scheduler
      (`packages/core/src/spaced-repetition.ts`, PRODUCT_RULES "within 10 minutes") brings a missed
      card back in 10 minutes. The brief says each button shows the time the scheduler computes, so
      the button shows "10 min". Settled by workstream F.
- [x] **Content item ids vs database ids.** Content items have slug ids; `items.id` and core's
      `ItemSchema.id` are uuids. Settled by workstream F with an additive `items.content_id` column.

- [x] **`where` on `/check-working` (S6 engine route).** S6's handover in #890 and
      `project_memory/domain/product-facts.md` said the expected side of `/check-working` takes
      `where`; `services/maths/app/matrices.py` (`check_matrix_working`) reads it, but the HTTP
      request model `ExpectedAnswer` in `services/maths/app/main.py` has no `where` field, so the
      route drops it. Not settled in F47 (engine paths are S6's): live marking does not need it,
      because it sends the item's answer (no names) in matrix mode. Either add `where` to the route
      or stop saying it takes it. Raised by F, 2026-12-15.
      Resolved by S6 (#910, 2026-12-15): `ExpectedAnswer` now has `where` (at most 10 names,
      only with `mode: "matrix"`), and `project_memory/domain/product-facts.md` says so.
