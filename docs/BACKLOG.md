# Delivery backlog

> Live document. The detailed, ordered task list for every workstream. Each task lists the tests
> that must be written first (red) and pass (green). Sessions tick tasks off in their PRs.
> Overview and stages: [`PLAN.md`](PLAN.md). Who is on what: [`WORKSTREAMS.md`](WORKSTREAMS.md).

## Definition of ready (before a task starts)

- The task has acceptance tests written as Given / When / Then below.
- Its dependencies are merged into `dev`.
- It touches only paths the workstream owns.

## Definition of done (before a PR is merged into `dev`)

- Tests were written first and seen failing; all tests pass; coverage gates met.
- Lint, typecheck and format pass in CI.
- Docs updated: the affected live docs, `CHANGELOG.md` (Unreleased), this backlog's checkbox and
  the workstream row.
- No personal data or secrets in the diff.
- Accessible: keyboard reachable, labelled, 44px targets, 4.5:1 contrast (UI tasks).
- Works at phone (390px), tablet (820px) and desktop (1280px) widths (UI tasks).

---

## Wave 1 (Stage 1 foundations, in parallel)

### A. Web foundations and design system (`apps/web`)

- [x] **A1 Design tokens.** Colours, type (Nunito), spacing, radii, shadows from the mockups as CSS
      variables; light theme first.
  - Test: token file exports every named token; contrast check script passes 4.5:1 for text pairs.
- [x] **A2 Core components.** `Button` (primary, secondary, danger, 3D press), `Pill`, `ProgressBar`,
      `Card`, `BottomNav`, `Toast`, `Sheet`, `Avatar` (renders from avatar code, placeholder until E).
  - Tests: renders label; disabled state not clickable; `ProgressBar` exposes `role=progressbar`
    with correct values; `Toast` announces via `role=status`.
- [x] **A3 Routing and layout.** Routes for welcome, family, path, lesson, lesson complete,
      progress, plan, settings; phone layout with bottom nav, tablet and desktop with side nav.
  - Tests: each route renders its heading; unknown route shows a friendly 404.
- [x] **A4 API client and mocks.** Typed client using Zod schemas from `packages/core`; MSW
      handlers for development and tests.
  - Tests: client rejects responses that fail the schema; network error shows retry UI.
- [x] **A5 PWA.** Manifest (name, icons, theme colour), service worker caching the app shell,
      offline banner, "Add to Home Screen" help screen for iPad.
  - Tests: manifest valid; offline banner shows when `navigator.onLine` is false.
- [x] **A6 Screen shells.** Welcome and sign-in, learning path, lesson question, lesson complete,
      matching the mockups, wired to MSW data.
  - Tests: path shows locked, done, current and weak-spot nodes; lesson shows answer feedback.
- [x] **A7 Topic map.** The learning path becomes a honeycomb of hexagons, one per topic, grouped
      by unit: mastered (gold, tick), in progress (violet, mastery fill level and %), weak spot
      (orange, wrench, pulsing glow), locked (grey, lock) and a unit challenge (dark, crown,
      unlocks at 80%). Next mission card above the map; unit headers with % mastered; Learn tab
      renamed Map; Cards tab shows the due count.
  - Tests: each hex state and its accessible name; locked items explain how to unlock; mission
    card links to its lesson; Cards badge shows the due count.

### B. API, database and sign-in (`apps/api`, `packages/db`)

- [x] **B1 Database schema.** Drizzle tables from `ARCHITECTURE.md`; first migration; seed script
      with made-up data.
  - Tests (PGlite): migration applies cleanly; foreign keys enforced; no column named for real
    names, birth dates or student emails (schema guard test).
- [x] **B2 Worker setup.** Wrangler config for dev, staging, production; bindings for Neon
      (Hyperdrive or serverless driver), R2, AI Gateway; `/health` reports version.
  - Tests: health returns version; env validation fails fast on missing bindings.
- [x] **B3 Parent sign-in.** Better Auth with Google and Microsoft; sessions in Postgres; sign-out.
  - Tests: protected routes reject anonymous requests (401); session cookie is HttpOnly,
    Secure, SameSite=Lax.
- [x] **B4 Family and students.** Create family on first sign-in; CRUD for student profiles
      (nickname, avatar code, year group); enrolments (subject, board, tier, "not sure").
  - Tests: nickname validation (from core); a parent cannot see another family's students.
- [x] **B5 Device linking.** Parent creates a one-time token (10 minutes, single use) shown as QR;
      student device redeems it and registers a passkey; later unlock with passkey.
  - Tests: token expires; token cannot be reused; wrong family cannot redeem.
- [x] **B6 Rate limits and errors.** Consistent JSON errors; rate limit on auth and AI routes.
  - Tests: error shape matches schema; 429 after limit.
- [x] **B7 One new device a day, made atomic (follow-up to I5b #96).** Two unknown browsers
      unlocking the same synced passkey at the same moment can both pass the 24-hour check in
      `deviceForUnlock` (`apps/api/src/routes/devices.ts`) and each add a device and an alert.
      Accepted for now by the lead (harmless and visible to parents). The Neon HTTP driver has no
      interactive transactions, so add a unique constraint instead (for example a new-device claim
      per credential per day) and insert the claim before the device.
  - Tests: two concurrent unknown-browser unlocks of one passkey add one device and one
    `passkey_new_device` event.

### C. Core domain rules and shared schemas (`packages/core`)

- [x] **C0 Feedback levels** (done in skeleton).
- [x] **C1 Schemas.** Zod schemas for every API request and response defined so far (students,
      enrolments, items, attempts, plans).
  - Tests: valid samples parse; invalid samples give readable errors.
- [x] **C2 Nickname and avatar code.** Nickname rules (2 to 16 letters, numbers, underscore; block
      list); avatar code encode, decode and validate against the item catalogue, including locked
      items.
  - Tests: round-trip encode/decode; locked item rejected unless earned.
- [x] **C3 Spaced repetition.** Card scheduler (SM-2 style intervals); wrong answers return sooner.
  - Tests: interval grows on success; resets on failure; due cards ordered by urgency.
- [x] **C4 Mastery.** Topic mastery 0 to 100 from recent attempts with decay over time.
  - Tests: correct answers raise mastery; old attempts weigh less; never outside 0 to 100.
- [x] **C5 Next-item selection.** Weak spots first, parent focus weights (light +10, medium +22,
      strong +38 points), due flashcards, variety rule (no more than 3 in a row from one topic).
  - Tests: weakest topic chosen most often (seeded randomness); focus subject share rises by the
    expected amount; variety rule holds.
- [x] **C6 XP, goals and streaks.** XP per answer type; daily goal; streak days; skip days (earned
      by weekly goal, max 2 in a row); gift days (only given away; +20 XP for gifting).
  - Tests: streak breaks without goal or skip day; third skip in a row refused; gift day cannot be
    applied to own streak.
- [x] **C7 Rewards catalogue.** Reward definitions with unlock targets; evaluator that returns newly
      earned rewards from stats.
  - Tests: each target type (streak, grade, practice, friendship, competition) unlocks correctly.

### D. Content format and maths engine (`content`, `services/maths`, `scripts/content`)

- [x] **D1 Schemas.** JSON Schemas for subjects, topic trees (spec references), items (multiple
      choice, short answer, numeric, worked maths, flashcard, extended answer), mark schemes.
  - Tests: sample files validate; missing source reference fails.
- [x] **D2 Validator.** `pnpm content:validate` checks schemas, unique IDs, topic links, and sends
      every maths answer to the engine.
  - Tests: duplicate ID fails; wrong maths answer fails; orphan topic fails.
- [x] **D3 Pilot topic tree.** GCSE Maths Higher topic tree from the official specification (one
      board), with specification references.
  - Tests: every leaf topic has a spec reference; tree depth at most 3.
- [x] **D4 Working-lines checker.** Engine endpoint takes ordered lines of working and returns the
      first line that is not equivalent to the previous, plus final-answer correctness.
  - Tests: correct chain passes; sign slip detected on the right line; unsafe input rejected.
- [x] **D5 Container.** Dockerfile builds; container answers `/health`; ready for Cloud Run.
  - Tests: container smoke test in CI.
- [x] **D6 Citations and verification records.** Required `citations` (min 1) and `verification`
      record on every item, topic leaf, mark scheme and diagram, per `VERIFICATION.md`.
  - Tests: missing citation, quote, location or URL fails; verified item without required checks
    fails; `other_authoritative`-only item without `needs_human_approval` fails.
- [ ] **D7 "Either order" topic groups (owner, 2026-11-26).** The new topic map (J15c) can fork
      where two or more topics in a unit can genuinely be learned in either order, then rejoin.
      Topic trees gain an optional `order_groups` list per unit (topic IDs that may be done in any
      order). A group is added only with a reason a teacher would accept, recorded like any other
      content decision (citation to the specification's ordering, or human approval per
      `VERIFICATION.md`); with no group the unit stays in specification order. The Higher side
      branch for Foundation students needs no new data (it uses each topic's tier).
  - Tests: unknown topic ID in a group fails; a group spanning two units fails; a group without a
    reason or approval fails; units with no groups keep specification order.
- [ ] **D8 Cross-subject links ("bridge" topics) (owner, 2026-11-26).** On the map, a topic from
      another subject the student also studies can appear as an optional side node where it helps
      (for example Physics "speed, distance and time" next to Maths "rearranging formulae"). It is
      discovered: hidden until the student first opens the linked topic, then it pops in on its own
      side branch with "You might find this Physics topic useful", and stays there; a bridge topic's
      own links are discovered the same way (chains). Topic trees gain optional `links` (target
      subject and topic ID, a one-line plain-English reason, and a citation showing the overlap,
      for example both specifications' references, or human approval). Starts once a second
      subject (Physics) has verified content; Astronomy is not yet a subject.
  - Tests: link to an unknown subject or topic fails; a link without a reason or citation fails;
    links only show for subjects the student is enrolled in; discovery is remembered per student.

---

## Wave 2 (after Wave 1 is merged)

### E. Family onboarding and avatar builder (`apps/web/src/features/onboarding`, `.../avatar`)

- [x] E1 Onboarding flow from screen 15 of the mockups, against the real API.
- [x] E2 Board and tier picker per subject, with "not sure" reminders.
- [x] E3 Avatar builder from screen 16 (layers, shuffle, locked items, short code).
- [x] E4 QR device linking screens (parent shows code; student scans; passkey set-up).
- Tests: Playwright journey "parent adds two students and links a device"; component tests per step.

### F. Learning loop (`apps/web/src/features/learn`, `apps/api` learn routes)

- [x] F1 Starting test per subject (about 5 minutes) sets initial mastery.
- [x] F2 Learning path from mastery; lesson player for each item type; instant feedback.
      The topic map (A2) reads `GET /v1/student/map` and the Cards badge `GET /v1/student/cards/due`;
      map hexes, unit challenges and the next mission open the lesson player.
- [x] F3 Flashcards with spaced repetition.
- [x] F4 XP, daily goal and streak shown and updated.
- [ ] F5 Exam technique basics: command word lessons. The lesson screen and API are done
      (items tagged `command-word`); verified command-word items are still to be written through
      the content pipeline.
- Tests: API integration for attempt recording; Playwright "complete a lesson and see XP".

### G. Deploy pipelines and end-to-end (`.github/workflows/deploy-*.yml`, `e2e/`)

- [x] G1 Deploy web and API to Cloudflare per branch (dev, staging, production). Production web
      waits for the operator details; CI deploys wait for the GitHub secrets (docs/ENVIRONMENTS.md).
- [x] G2 Neon branch per environment; migrations run on deploy.
- [ ] G3 Maths engine to Cloud Run per environment. Workflow written and disabled until Google
      Cloud is set up (`.github/workflows/deploy-maths.yml`).
- [x] G4 Playwright suite at three viewports with axe accessibility checks on PRs into staging and main.
- [x] G5 Version shown in the app footer and `/health`.

### H. Reminders and AI gateway (`apps/api` notifications and AI)

- [x] H1 Web push subscription and scheduled reminders with quiet hours.
- [x] H2 AI gateway client with provider routing, retries and per-child monthly cap.
- [x] H3 Short-answer marking via the small model with fixture tests (no live provider calls).

---

### V. Verification pipeline and audit (`scripts/verify/`, `apps/api` review routes, `evals/`)

- [x] V1 Quote checker: fetches the cited source (or private archive copy) and confirms the quote at the stated location.
- [x] V2 Blind-answer and adversarial review runners using two different providers; results written to the verification record.
- [x] V3 Exact checkers: units, chemical equation balancing, equation-sheet lookups (maths via the engine).
- [x] V4 Human review queue (admin screen) with batch sampling rule and approval recording (role, not name).
- [x] V5 Quarantine on report; recalculation of affected scores; batch re-check trigger.
- [ ] V6 `pnpm content:audit` report (done) and parent-portal PDF export (to do).
- [x] V7 Double AI marking with criterion citations and disagreement flagging; golden-set evals with the pass bars in `AI.md`.
- Tests: each checker red/green with known-good and known-bad fixtures; audit report snapshot test.

### T1. Maths question templates (`services/maths/app/templates/**`, `docs/TEMPLATES.md`)

- [x] T1a Template core: typed parameters, rules, seeded deterministic draws, cross-check (content checks plus an independent recheck), build with review records kept and a `--check` drift test.
- [x] T1b Pilot: 5 templates for 1MA1 Higher (A4, A17, A19, N12, N9), 25 draft items through quote check, blind answer and adversarial review; owner preview `docs/TEMPLATE_PREVIEW.md`.
- [x] T1c More templates for thin topics: A18, A25, N10, N5, A7 (25 more draft items).
- [ ] T1e Further templates (stacked PRs) for the next thinnest topics.
- [ ] T1d Fresh numbers per student at run time: the API asks the engine for a new seed of a verified template per attempt and marks against that instance's computed answer. Needs a ruling on how a verified template (not each instance) is approved, since instances would no longer pass through the review queue one by one.
- Tests: parameter ranges and rules, determinism by seed, item shape and schema, citation reuse, each broken template caught, committed files match a fresh generation.

### R. Five-year rewards progression (`packages/core`, catalogue data, avatar layers)

- [x] R1 Level curve (1 to 100 plus prestige) from XP, tuned so daily practice reaches about level 20 a year.
- [x] R2 Catalogue as data with rarity, source (level, chapter, milestone, collection, season) and unlock target; validator for unique ids and reachable targets.
- [x] R3 Year chapters (Years 9 to 13) and milestone ladders from `REWARDS.md`, with carry-over from GCSE to A-Level and mid-way joiners.
- [x] R4 Collections and set bonuses; seasonal drops with term windows and later re-release.
- [x] R5 Parent-set real-world rewards tied to any target, marked as given by the parent.
- [x] R6 First seasonal drop and chapter 2 (Year 10) item art as original SVG layers.
- Tests: curve properties (monotonic, reachable), each target type unlocks once, no reward for late-night study or time spent, catalogue validator fixtures.

### K. Statistics dashboards (`packages/core/src/stats.ts`, `apps/api/src/stats/**`, `apps/web/src/features/stats/**`)

Spec: `PRODUCT_RULES.md`, statistics dashboards. Mockups 19 and 20.

- [x] K1 Pure stats functions in core: periods (week, term, year in the family time zone), XP and questions per bucket, accuracy, active study time (5-minute gap rule, daily cap), personal bests, subject mastery average and change, weak-spot trend.
- [x] K2 API: `GET /students/:id/stats?period=` (student or own parent only) and `GET /parent/students/:id/dashboard` (parent only), with shared Zod schemas.
- [x] K3 Student "My stats" screen (from the Progress tab; since W7 from "My progress" on the Me page): period toggle, tiles, XP bar chart with goal line, tooltip and table view, mastery by subject, personal bests, level bar.
- [x] K4 Parent dashboard: student switcher, tiles, 8-week study time chart with plan line, subjects table, weak spots, effort scores, reward progress, healthy habits, AI spend, recent activity.
- [x] K5 Save as PDF in the browser (nicknames only); "Not set up yet" states for missing panels; student Settings line showing what the parent can see.
- [x] K6 Accessibility: table view for every chart, keyboard focus on bars, reduced motion.
- Tests: each number rule red/green with fixed clocks (gap rule, cap, part marks, unmarked answers left out, week boundaries in UK time, term and year buckets); access control (a parent cannot read another family's child); empty states; component tests for toggles, tooltips and table views.

### L. Policies, About page and feedback (`docs/legal/**`, `apps/web/src/features/legal/**`, `apps/web/src/features/about/**`, `apps/web/src/features/feedback/**`, feedback API routes and table)

Spec: `docs/LEGAL.md` and `PRODUCT_RULES.md` (About page, policies and feedback). Mockup 21.

- [x] L1 Write every policy in `docs/LEGAL.md` (plain English first, then full text), checked statement by statement against the code and docs; list every mismatch found.
- [x] L2 Policy pages at `/legal/<name>` built from the same Markdown, with placeholders filled from build variables; reachable signed out; print style.
- [x] L3 About page: version, environment, build date, commit, "What's new" from `CHANGELOG.md`, policy links, open-source licences.
- [x] L4 Feedback: form, privacy checks, device details toggle, parent view, operator triage at `/admin/feedback`, status updates, rate limit, retention.
- [x] L5 Policy acceptance in onboarding (version stored) and the "policy changed" prompt.
- [x] L6 Friendly view of the young people's privacy notice: short-version cards, key points with "Read more", icons, Pip, gentle motion (built from the same file).
- [x] L7 Bug button on every screen (hidden in Test mode and timed papers, can be switched off), operator Confirm bug / Duplicate of…, Bug Hunter XP and caps, confirmed-bug count for the rewards track.
- [x] L8 Friendly "Before you start" acceptance page: the terms and privacy notice as cards built from their plain-English bullets, full text behind "Show the details", links to the full text; acceptance and stored versions unchanged.
- [x] L10 The About page content reflows at 320px with 200% text (version facts and support email wrap).
- [ ] L17 About page "Content credits": the OGL v3.0 default attribution for quoted DfE subject content, with the licence linked, and the note that exam board specifications are referred to by section number only (decision 0013).
- [ ] L14 Lead's triage token: scoped machine credential (`TRIAGE_TOKEN_HASH`) for confirm, duplicate and Not a bug at `/v1/triage`, audited as `triage-bot` with a reason; operator undo within 7 days; dev and staging first (owner ruling 2026-11-27).
- [ ] L13 Bug button rest: operator Not a bug; 3 in 14 days rests the bug button for 7 days, the 3rd rest in 90 days removes it; server-enforced; parent and operator can switch it back on (owner request 2026-11-27).
- [x] L9 The "We've updated" notice stops reappearing: "I've read the changes" stores the versions; closing hides it on the device for 24 hours (those versions only). It shows only the changes since the parent's accepted version, per policy.
- Tests: placeholder filling and the missing-value message; What's new parsing (versions without the subsection hidden); feedback refuses emails, phone numbers and nicknames; a parent sees only their family's feedback; only the operator role reaches triage; rate limit; acceptance version stored.

### U. Sound effects (`apps/web/src/features/sound/**`)

Spec: `PRODUCT_RULES.md` (Sound effects).

- [x] U1 Sound bank synthesised with Web Audio (one function per event), `SoundProvider` and `useSound().play(event)`.
- [x] U2 Settings: header quick mute, Settings section (on/off, volume, tap sounds), saved per device; iOS ambient audio session; no sound before first tap or in the background.
- [ ] U3 Wire `play()` into lessons, flashcards, streaks, rewards, plan and celebrations (one-line calls, listed in the PR), with the Test mode rule. Done: lessons (correct, wrong, part marks, daily goal met, celebration), starting test (submit, reveal, one-minute timer warning), flashcards (flip, rating). Still to wire when those screens exist: level up, reward unlocked, gifts, plan session dropped, timed papers (`mode: 'timed'`).
- [x] U4 Reward sound tiers (common, rare, epic, legendary) with 4+ variations each, climbing ladders and levels, chapter sound colours, finisher fanfares, one sound for several rewards, skippable legendary.
- Tests: mute and volume respected; tap sounds off by default; Test mode plays no correct/wrong before submit; nothing plays before first interaction; a fake AudioContext records calls.

### J. Game feel (`apps/web/src/design/**` motion tokens, `apps/web/src/features/juice/**`, practice screens)

Spec: `docs/GAME_FEEL.md`. Mockup 22.

- [ ] J1 Motion and colour tokens (arena theme, easing, durations), reduced-motion switch, effect components (particle burst, float-up text, shake, combo badge, star reveal, confetti, pulsing CTA).
- [ ] J2 Lesson player and flashcard sessions in the arena style with all effects, wired to U's sounds; Test mode reveal rules.
- [ ] J3 Set complete screen (stars, tally, daily goal, Next mission, take-a-break line, daily-cap message).
- [ ] J4 Combo XP bonus in core (+5 from the 3rd in a row, Learn mode; Test mode at reveal), wired through the learn API and R's reward XP.
- [ ] J5 Light-theme polish: bouncy buttons, entrance motion and reward reveals on map, rewards and stats.
- Tests: effect components respect reduced motion; no right/wrong effect before submit in Test mode; combo rules (reset on wrong, cap, Learn vs Test); daily-cap message; axe on the arena theme; performance budget check (particles capped).

### X. Exam practice: timed papers (`docs/EXAM_PRACTICE.md`)

- [ ] X1 Paper structure data per board, paper and tier (duration, sections, mark totals), cited and verified; access arrangement extra time.
- [ ] X2 Board-style paper builder from verified items, matching structure and marks.
- [ ] X3 Exam player: exam conditions or practice, countdown, per-question timing, review and finish, no feedback until the end.
- [ ] X4 Results: marks, grade against latest boundaries, pacing chart (time vs target per question), rule-based pacing advice, per-question improvement notes, AI commentary for long answers (double-marked, labelled).
- [x] X5a Past paper links (lead task "Q7", owner request 2026-11-27): a Past papers page per subject with each board's public past-paper finder, own board first. Self-marking (the rest of X5) still to do.
- [ ] X5 Official past papers as links: guided self-marking with the board's mark scheme, or per-answer photo marking via Mark my homework; legal review first.
- [ ] X6 Parent dashboard and study plan integration; "Full past papers" milestones.
- Tests: timing per question with going back, extra time, time running out, pacing flags (1.5× slow, 0.5× rushed with marks lost), grade from boundaries, no feedback before the end, citations present for every duration and total.

### Q. Quick wins (`docs/PRODUCT_RULES.md`, Quick wins from the competitor research)

- [x] Q1 Reading comfort: dyslexia-friendly self-hosted font (OpenDyslexic, OFL), larger text, spacing and tint in Settings, per device, app-wide.
- [x] Q2 Read aloud: Web Speech API, on-device voices preferred, off by default with only online voices, speed control, maths read sensibly; privacy notice line.
- [ ] Q1 Reading comfort: dyslexia-friendly self-hosted font (OpenDyslexic, OFL), larger text, spacing and tint in Settings, per device, app-wide.
- [ ] Q2 Read aloud: Web Speech API, on-device voices preferred, off by default with only online voices, speed control, maths read sensibly; privacy notice line.
- [x] Q3 Daily 5-a-day: core selection (practised topics, spaced repetition and weak spots), API route and a card on the topic map, played in the lesson player.
- [x] Q4 Recall checks: 2 questions at lesson start on previously practised topics, skippable, no penalty; wrong answers become flashcards.
- [x] Q5 Learn it first: `content/learn-links/*.json` with schema and validator, button on topics with a checked link, CI link check. Pilot GCSE Maths Higher Oak links; Bitesize and other subjects later.
- [x] Q6 Recall checks never reset the combo: a wrong "Remember this?" answer is passed over; a right one still adds to it (owner decision).
- [x] Q9 Learn more (lead task "Q6", branch `feature/Q6-learn-more`, owner request 2026-11-26): Learn more on Explain and after a wrong answer, links per learning point or item, a recorded match check per link, Isaac allowed. Built, with match-checked links for all 44 topics and 133 learning points with items (2026-11-26). Item- and point-level matching in lessons and on flashcards followed in Q6b (`contentId` on LearnItem and Flashcard, `learningPoint` on Flashcard).
- [x] Q10 Remove the legacy Learn it first path once the 11 Q5 Oak links have each been re-read and match-checked (`LEGACY_UNMATCHED_URLS` in `scripts/content/learn-links.mjs` and the no-match case in the web `isShown`).
- [x] Q11 Oak links go to pupil pages (lead task "Q6c", owner decision 2026-11-26): every Oak link switched to the pupil lesson page (lesson video, no sign-in), re-read and match-checked; the validator refuses Oak teacher pages unless marked `no_pupil_page`.
- [x] Q7 BBC Bitesize links for Learn it first: find and check pages on bbc.co.uk (not reachable from the build environment), board-specific where the page is, and add them to `content/learn-links/`.
- [ ] Q8 Learn it first beyond the 9 pilot GCSE Maths Higher topics: the rest of the 1MA1 tree, then other subjects and A-Level, each link with a title that clearly matches the topic and a passing CI link check.
- Tests: settings saved and applied per device; voice choice and default; maths reading; selection with fixed clock and seeded randomness; no penalty for recall; links validated and checked.

### O. Operator bridge for AppDeck (RevisionDen side) (`docs/OPERATOR_CONSOLE.md`)

- [ ] O1 Signed operator bridge: HMAC verification, timestamps, request ids, rate limit, per-environment secret, audit log table and retention.
- [ ] O2 Read endpoints: overview metrics, family search (exact email or id), family detail (minimal fields), tickets and error-report groups, content reports, audit log.
- [ ] O3 Actions: notes, ticket replies shown in the parent or student app, status changes, confirm bug / duplicate, trial and free-place changes, data request handling.
- [ ] O4 Complaints: new feedback kind, parent "Make a complaint" flow, due dates, complaints policy in `docs/legal/`.
- [ ] O5 Discount codes model and rules (enforced at checkout with workstream $).
- [ ] O6 Family tags: tag catalogue, family tag links, effects (early access via feature flags, complimentary Premium flag for $, exclude from metrics), filter by tag, "Beta" badge for the beta programme effect.
- Tests: signature vectors shared with AppDeck, replay and clock-skew refusal, role checks (Agent vs Manager), minimal fields only (no answers or child free text), audit entries for every read and change.

### AD. RevisionDen in AppDeck (repository `appdeck-admin`)

- [ ] AD1 Add RevisionDen as a managed app with environments, settings and service status.
- [ ] AD2 Screens: overview, families, tickets, complaints, discount codes, free places, data requests, content reports, audit, family tags.
- [ ] AD3 Role gating (Agent/Manager) matching the bridge; signed client with the shared test vector.

### $. Payments and Premium (`docs/PRICING.md`)

- [ ] $1 Plans and entitlements in core (per-child pricing, sibling order, trial, annual), feature gates for each Premium feature, neutral "not included" states for students.
- [ ] $2 Stripe checkout and billing portal for parents (web only), webhooks, VAT-inclusive prices, cancel as easily as subscribe.
- [ ] $3 Free school meals claims: scheme choice and date, declaration, soft checks, September renewal, operator spot-check flow with no stored proof.
- [ ] $4 Parent-only upgrade surfaces; privacy notice and terms updates (following `docs/LEGAL.md`).
- [ ] $5 Later: school, council and charity codes for free places.
- Tests: entitlement maths (sibling order, 4th free), gating, trial expiry, webhook idempotency, no upgrade prompts on student screens, FSM rules.

### M. Public sales website (`apps/www`, decision 0005)

- [x] M1 Skeleton: static TypeScript build, Workers `revisionden-www` and `revisionden-www-staging`, www → apex redirect, security headers, self-hosted fonts, reused design tokens, sitemap and robots, `deploy-www.yml`.
- [x] M2 Pages and content: home (parents first, teen section), how it works, pricing (free now, Premium coming soon from `docs/PRICING.md`), for young people, help and contact, policies from `docs/legal`, about.
- [x] M3 Polish: Open Graph image and touch icon (original Pip art), theme colour, accessibility pass (axe, WCAG 2.2 AA, light and dark).
- [x] M5 Links in the app's J7 styles (buttons, tiles, chips, inline links; owner request).
- [x] M6 Dark theme from the device setting with the app's dark values (J8; owner request).
- [x] M7 The app's doodle background behind every page (J8), hidden for high contrast and forced colours.
- [x] M7b The site uses the app's scattered 1080px doodle tile (J8b); the old 240px tile is removed.
- [ ] M4 First live deploy (lead): staging, then production once the app is on `app.revisionden.com` and the Cloudflare secrets are set.
- Tests: page render, every internal link resolves, no third-party origins, policies come from `docs/legal`, production build refuses missing operator details.

## Stage 2 and later

Broken down into tasks when Stage 1 ships, following the same format. Headline order:

1. Predicted grade (the stats dashboards are workstream K). Target grades are built (K8). The
   predicted grade waits for verified grade boundaries (docs/VERIFICATION.md) and for mocks and
   school reports; grade scales for subjects other than GCSE Maths (Edexcel) need citing
   (from Ofqual, not board text) before targets can be set for them. The Ofqual maths rules apply
   to every board's GCSE Maths, so other boards could follow with no new source.
2. Exams, mocks and assessments entry; study plan generator and calendar (editable by both):
   drag sessions between days; detail panel to edit a session; custom rules created from edits,
   toggled and removed, applied by the generator, with conflict warnings (mockup screen 5).
3. School report setup and upload reading (delete after confirm).
4. Parent portal: weekly summary and focus nudges.
5. Feedback levels in the lesson player; Learn and Test modes.
6. Wellbeing guards.
7. Stage 3: past papers, maths working, essays and Mark my homework, access arrangements,
   A-Level extras.
8. Stage 4: rewards UI, friends league, skip and gift days UI, mascot kits, interactive lessons.
   - [x] Friends league: show each student's two-part title under their nickname (R8). Done in FL
         PR 2 (`apps/web/src/features/league/LeaguePage.tsx`). The title is
         `formatTitle` of `students.title_first` and `title_last`; `GET /v1/student/rewards/title`
         shows the shape (`docs/REWARDS.md` "Two-part titles").
   - [x] Friends league follow-up (FL, lead 2026-11-26; done in FL PR 4): an AppDeck support view of friend reports
         (nicknames, avatar code, fixed reason and date only), where support can also close a report.
         Parents can already close a report their child made, and closed reports are deleted 12 months
         later (FL PR 3); see `docs/FRIENDS_LEAGUE.md` sections 7 and 8.
