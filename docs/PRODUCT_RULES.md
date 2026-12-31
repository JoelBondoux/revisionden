# Product rules

> Live document. These are the agreed rules. Each one is implemented in `packages/core` with tests.
> Change a rule here and in its tests in the same pull request.

## Feedback levels

| Level | Student sees results             |
| ----- | -------------------------------- |
| 1     | After every question             |
| 2     | After every 5 questions          |
| 3     | At the end of a topic            |
| 4     | At the end of a full timed paper |

- Tracked per topic.
- **Move up:** the average of the last 3 sets is at or above last summer's grade boundary (as a
  percentage) for the student's target grade, for their board and tier.
- **Move down:** the average falls below the boundary one grade under target. Can happen with
  fewer than 3 sets.
- No target yet: use the predicted grade. Boundaries update each August.
- Implemented: `packages/core/src/feedback-level.ts`.

## Learn and Test modes

- Learn shows results live as the student interacts.
- Test hides results until the student submits. One attempt.

## XP, streaks, skip days and gift days

- A streak day counts when the daily goal is met.
- **Skip days** are earned by hitting the weekly goal. They protect the student's own streak.
  Up to 2 in a row.
- **Gift days** come with some rewards (for example streak badges). They can only be given to a
  friend, never used on the student's own streak. Gifting earns 20 XP.
- Details settled in code:
  - XP per correct answer: flashcard 5, multiple choice 10, short answer 15, numeric 15, worked
    maths 20, extended answer 30. Part marks earn part of it (rounded). Wrong answers earn 0.
  - Multiple choice options are shown in a fresh order each time a question is served (F22,
    marking fairness: the right answer was option 1 in nearly every item). Lessons, the starting
    test, the 5-a-day and recall checks all use it; "None of these", "All of the above", "Both of
    them" and "Neither of these" stay last. Marking goes by the option itself (its original
    position), so attempts, the right-answer highlight and review screens line up whatever the
    shown order. Read aloud says the options in the shown order ("Option 2" is the second on
    screen), and a missed question served straight back gets a different order from the one just
    seen (one order per serve, `useServedOptionOrder`; Codex on #448).
    `packages/core/src/option-order.ts` (`shuffledOptionOrder`, injected randomness);
    `apps/web/src/features/learn/shuffle.tsx`. The operator's content review keeps the authored
    order. Flashcard choices (F20) are shuffled the same way (F22b): a fresh order each time the
    card is served, marked by the option, and read aloud in the shown order
    (`useServedChoiceOrder`).
  - Combo bonus (`docs/GAME_FEEL.md`): +5 XP per right answer from the 3rd right answer in a row,
    added to that answer's XP (so levels and rewards count it, with the usual daily cap). Learn
    mode: the API counts the run from the student's own recent answers; a wrong or part-marked
    answer, a Test mode answer or a gap of more than 5 minutes ends it. Test mode (the starting
    test): no combo while answering; at the reveal (`finish`) the same bonus is added to the answers
    in order, once.
  - Daily goal defaults to 50 XP. Weekly goal defaults to the daily goal met on 5 days; each week
    hit earns 1 skip day (paid once per week).
  - A skip day keeps the streak but does not add to it. A day with no activity counts as missed.
  - A gifted day arrives as a skip day for the friend (still limited to 2 in a row).
- Implemented: `packages/core/src/xp.ts`, `packages/core/src/streaks.ts`.

## Study plan rules

- Sessions can be dragged to another day or edited (day, length, type, time of day, note).
- After a move or edit, the app offers to turn it into a rule (for example "Always do Maths on
  Wednesdays", "Keep Fridays free for football training", "Biology sessions are 25 minutes").
  "Just this week" changes only this week.
- Rules belong to a student, can be switched on and off or removed, and are applied every time the
  plan is built. Weak-spot priority and exam dates still apply within the rules.
- If rules conflict or leave too little time before an exam, the planner says so instead of
  silently breaking a rule.
- Edits show who made them (parent or student).

## Parent focus

- Parent picks a subject or a topic and a nudge: light, medium or strong.
- Weights added to the focus subject's share of sessions: light +10, medium +22, strong +38
  percentage points before normalising.
- The student gets double XP on the focus that week. Weak-spot picks still come first.
- Details settled in code:
  - Each topic's weight is (100 − mastery) + 5. A subject's share is the sum of its topics'
    weights, so the weakest topic overall gets the most picks. A topic focus adds the points to
    that topic's share instead.
  - Focus changes how many picks a subject gets; it never changes the order. Within a batch,
    weak spots (mastery below 60) come first, weakest first.
  - No more than 3 items in a row from one topic, counting the items served just before. If that
    cannot be kept (for example only one topic has items left), the batch is cut short.
  - Within a topic, due flashcards come before questions.
  - Look-alikes (F42, owner bug report 2026-12-09): items on one learning point, which includes
    every seed of a template (for example seven Little Man Computer programs that differ only in
    their numbers), are look-alikes. Topic, unit and subject lessons, the starting test, the
    5-a-day and recall order each list (`spreadLookAlikes`, `lookAlikeGroup` in
    `packages/core/src/look-alikes.ts`) so that: every kind appears once before any kind repeats,
    kinds just served after the others; within that, as few pairs of one kind side by side as
    possible, first among the first ten (a lesson serves ten), then in the whole list, a pair
    that is left coming as late as it can; and within that, the given order (easier first) as far
    as it can be kept. No item is dropped. This is checked against the best possible order on random
    lists of up to 13, for first-ten counts of every length. The
    3-in-a-row topic rule always wins over keeping kinds apart, and is never made worse than the
    order before. To keep two look-alike cards apart, a question can go between them; otherwise
    due cards still come first.
  - Tier first: a Foundation pupil never gets a Higher-only question, in any lesson, test, set
    or follow-up question, and a Higher-only topic stays locked on their map. A pupil whose tier
    is Not sure is treated as Foundation until a tier is chosen (F30, `packages/core/src/tier.ts`).
- Implemented: `packages/core/src/next-item.ts` (seeded randomness from `rng.ts`).

## Effort scores (for example CBI)

- Set up per school: name, scale (1–4, 1–5, letters, words), which end is best, grade columns.
- Converted to one internal effort meter (0–100%).
- A low effort score adds a short daily goal in that subject and a weekly parent check-in. It
  never changes the predicted grade.

## Predicted grade

- Built from mock and assessment results, quiz performance and the school's progress indicator.
- Always shown as an estimate.
- Not built yet: it needs verified grade boundaries (docs/VERIFICATION.md), and mocks and school
  reports are not entered yet. Until then the stats dashboards show "Not set up yet" for it.

## AI marking

- Every AI-marked result carries the label: "Marked by AI. This is a guide to help you improve,
  not your teacher's mark."
- AI never rewrites a student's work; it points out what to improve.
- Students confirm the transcription of photographed work before marking.
- Each child has a monthly AI marking allowance (the cost cap, set by the operator). Families see
  it only as an allowance, never as money: a percentage used and the date it resets (Statistics
  dashboards). When it is used up the student sees "You've used this month's AI marking
  allowance. It resets on 1 <month>. Questions marked by the app still work."

## Rewards (avatar unlocks)

The full five-year progression (levels 1 to 100, year chapters, milestones, collections,
seasonal drops, rarity, parent-set rewards) is in [`REWARDS.md`](REWARDS.md), including the level
formula and its assumptions. Summary of what is built:

- Founding Tester (R5): a one-off badge and "Founding Tester" title for students with any
  answer or completed flashcard session before the 1.0 cut-off (`BETA_ENDS_AT`, unset until
  release). Granted automatically once the cut-off has passed; never earnable after 1.0.

- Catalogue as data (`packages/core/src/catalogue/`): every reward has one stated target (a stat,
  a collection or a seasonal challenge), a rarity, a source and the items it gives. The original
  14 targets are kept with the same ids: streaks (7, 30, 100 days), grades (target hit in a mock,
  every target at an assessment), practice (full past paper, 10 weak spots fixed, 10 topics
  mastered, perfect set), friendship (gift 3 days, gift to 5 friends), competition (top of
  friends league for a week), and easy early wins (starting test, 25 right in a row).
- Streak milestones come with gift days: 7 days → 1, 30 → 2, 100 → 3, 365 → 5, 1,000 → 10.
- Rewards never come from time spent or late-night study (22:00 to 05:59 UK time), at most
  300 reward XP count a day, and there are no random draws.
- Newly earned rewards arrive in a prize box (J17). It only appears after the rewards are earned,
  holds exactly those and shows each one's reason, so it is never a mystery box or a random draw.
- Avatar items only unlock from the reward that locks them; locked items are refused when saving.
- Effect styles (J10b, owner decision 2026-11-26; ladder shortened by PL9, owner decision
  2026-12-30): Sticker Book and Pop Burst with the first right answer, Comic Pop at level 6,
  Pixel Arcade at level 10, Garden Grow at 5 topics mastered in a subject and Starlight at 10
  topics mastered, each on an existing reward (table in `REWARDS.md`). A look earned on the old
  ladder is kept. A new student picks between the looks they have after their first question. Any
  locked look can be previewed on the page from Settings; a preview unlocks and saves nothing and
  ends on leaving the page. Styles are never bought, never random and never tied to a streak. Doodle Diary
  is the free default (J10d). The child chooses in Settings
  → Effect style.
- Rewards are named where they are earned and opened at the end (PL11, owner decision 2026-12-30;
  replaces F4's "celebrated where they are earned", 2026-11-25): an answer that wins a reward says
  at once "You won …. Open it at the end." The end of the lesson has one button, "Open your prize",
  for everything won in it, warm-up and match-up included. Leaving early, or not opening them,
  loses nothing: the box opens on the next page outside a lesson. A finished flashcard session and
  the starting test's results screen show the box as before. Those rewards are not shown again as
  "New!" on the Rewards page, which announces only rewards first seen there.
- A lesson has a shape (PL11): a warm-up when there is one, a match-up when there is one, the
  questions, and a last one marked **Final question**. The mark is a signpost only: it is worth the
  same XP. The easy question added after a wrong last answer is not marked as another final one.
- Implemented: `packages/core/src/rewards.ts`, `levels.ts`, `chapters.ts`, `reward-xp.ts`,
  `reward-stats.ts`, `rewards-schemas.ts`; API `apps/api/src/routes/rewards.ts`.
- Parent-set reward met (workstream H2): the parent gets one notification per reward on each of
  their devices with "Reward news" on, while it is not marked given. Not counted in the child's
  2 reminders a day; waits for the end of the child's nightly quiet hours (not school hours).
  Text: "<nickname> reached a reward target: <title>" (fetched by the service worker, never in
  the push itself).

## Parent home (workstream P)

- `/parent` is the parent's way in. It stays short however many children there are (owner,
  2026-12-29): **one child at a time**. A row of buttons, one per child, chooses the child
  (`/parent?student=<id>`, so Back returns to the same child); a number on a button is how many
  things that child has left to check. With one child there are no buttons, just the name.
- For the chosen child: tiles for the stats dashboard, "Rewards you set", "Reminder times"
  (`/parent/reminders/:id`), "Subjects" and "Friends"; "Things to check" when there are any; and
  their linked devices.
- For everyone: one "Family" card (children, family feedback, your data, app settings, policies,
  complaints, Get help), then Parents, Family activity and Reward news.
- Linked devices, Parents and Family activity are **folded** behind their title and number. They
  open by themselves when something needs the parent (no device linked, a request to delete the
  family, a loading error).
- Linked from the profile picker (`/family`, where a parent lands after signing in) and from
  Settings. Focus suggestions get a card once it exists.
- **Nothing is shown twice** (owner, 2026-12-29): the chosen child's name is in the switcher, not
  again as a title under it (Parent home, the stats dashboard, Friends), and Pip is on a student
  screen once, as the Home button.

## Nickname and avatar

- Nickname: letters (A–Z), numbers, underscores and single spaces between words ("Thing 1").
  Spaces at the start and end are trimmed before checking and saving; no double spaces; 2–16
  characters after trimming (also enforced by a database check). Not on the block list. Strong
  words are blocked anywhere (number swaps such as `sh1t`, underscores and spaces are seen
  through, so "f u c k" and "a d m i n" are caught); short words that hide inside ordinary words
  (for example "ass" in "class") only when they stand alone between spaces or underscores.
  Uniqueness within the family and display are unchanged.
- The AI privacy filter and the feedback and flashcard checks match a nickname however its words
  are spaced or joined ("Thing 1", "thing 1", "Thing_1").
  Names pretending to be staff (admin, teacher, moderator) are blocked.
- Avatar code: version `1` then two base-36 characters per layer, in this order: skin, eyes,
  mouth, facial hair, hair style, hair colour, top, top colour, eyewear, headwear, held item,
  background colour, pattern, scene. Locked items are rejected unless their reward is earned.
- Catalogue (approved builder): skin 10, eyes 10, mouth 10, facial hair 5, hair style 16, hair
  colour 14, top 12, top colour 12, eyewear 9, headwear 12, held item 13, background colour 12,
  pattern 8, scene 9. 15 locked items: Alien and Robot skin, neon green and hot pink hair, gold
  hoodie, captain shirt, night vision, laser visor, crown, dino hood, trophy, dino buddy, pixel
  sword, jungle and space scenes. 14 rewards unlock them: one item each, except the 100-day
  streak, which unlocks two (crown and Alien skin).
- Shuffle picks only items the student can wear. Avatars are drawn as SVG shapes, never photos.
- The avatar can be animated (E9): idle, nod, hop and hmm move whole parts with CSS transforms, so
  every item combination moves together; still with reduced motion. Details: `docs/GAME_FEEL.md`.
- Implemented: `packages/core/src/nickname.ts`, `packages/core/src/avatar.ts`.

## Onboarding

- The parent adds each child: nickname, avatar, school year, subjects, and an exam board and tier
  per subject. Years 9 to 11 take GCSE, Years 12 and 13 take A-Level. Changing level clears the
  chosen subjects. Only Years 9 to 13 are accepted (the API and a database check both refuse 7
  and 8).
- Subjects: GCSE English Language, English Literature, Maths, Statistics, Combined Science,
  Biology, Chemistry, Physics, French, Spanish, German, Computer Science, History, Drama, Film Studies. A-Level
  Maths, Further Maths, Computer Science, Physics.
- Boards offered: GCSE Film Studies WJEC Eduqas only; GCSE French, Spanish, German AQA, Pearson
  Edexcel, WJEC Eduqas; A-Level Maths and Further Maths AQA, Pearson Edexcel, OCR; A-Level
  Computer Science AQA, OCR, WJEC Eduqas; everything else AQA, Pearson Edexcel, OCR, WJEC Eduqas.
  "Not sure" is always offered. A subject with one board has it picked already.
- Tiered GCSEs (Foundation, Higher or Not sure): Maths, Statistics, Combined Science, Biology,
  Chemistry, Physics, French, Spanish, German. Other subjects have no tier.
- Each board or tier left as "Not sure" counts as one thing to check later. "Not sure" never
  blocks the parent. The items are shown on the finish screen, in Parent home as "Things to
  check: N" (the parent can set each one; `PATCH /v1/students/:id/enrolments/:subjectId`), and on
  the student's device in Settings > My subjects, where the student can set Not sure boards and
  tiers for their own subjects only, and only from Not sure to a real value
  (`GET /v1/student/subjects`, `PATCH /v1/student/subjects/:subjectId`). The student's home shows
  a gentle nudge until they are all set.
- Continue on the Add a child form is always tappable. If something is missing, a short summary
  appears next to it ("Add a nickname that isn't a real name", "Choose a school year", "Choose at
  least one subject. You can change them later") and the first problem is focused. The API still
  accepts a child with no subjects; such a student sees "Pick your first subject" on Home and the
  map, with the way to add one or ask a parent, never the error screen (PL5). A blocked nickname says: "That looks like a real name or a word we
  don't allow. Try a made-up nickname like Pixel_Fox".
- Starting look: Boy, Girl or Neutral (Neutral preselected), plus Edit avatar. Only the avatar
  code is stored, never a gender. On the child's first open on a newly linked device, "Make it
  yours" shows the avatar builder with "Maybe later" (`GET`/`PUT /v1/student/avatar`; locked items
  still need their reward).
- Changing subjects later (E5): the chosen child's card in Parent home links to "Subjects"
  (`/parent/subjects/:studentId`), where either parent can add a subject (the same picker as
  onboarding, with "Not sure" for the board, and only subjects for the child's level that they
  do not already take), change its board or tier (under the headings "Exam board" and "Tier"), or remove it. Removing asks first and says the
  child's progress is kept and comes back if the subject is added again: only the enrolment is
  deleted, never the answers or mastery. A subject with no questions ready yet shows "Questions
  coming soon". Adding, removing and changing a board or tier are important changes in the family
  activity log ("added a subject for …", "removed a subject from …", "changed a subject
  for …"), so the other parent is told. A board or tier change clears a target grade that is no
  longer on the scale. The child's own Settings > My subjects works as before. API:
  `GET`/`POST /v1/students/:id/subjects` (400 `invalid_subjects`, 409 `already_added`),
  `DELETE /v1/students/:id/subjects/:subjectId` (404 if not taken) and
  `PATCH /v1/students/:id/enrolments/:subjectId`.
- Final exams are in the summer: Years 11 and 13 at the end of the current school year (which
  starts in September), Years 10 and 12 a year later, Year 9 two years later.
- A new child has earned no rewards, so their avatar cannot use locked items.
- The school report step (upload, same school as a sibling, skip) stores nothing: it says a report
  can be added from Parent home once set-up is done (see "School reports").
- Implemented: `packages/core/src/onboarding.ts`, `apps/api/src/routes/onboarding.ts`,
  `apps/web/src/features/onboarding/`.

### "Who's revising?" (`/family`, parents only)

Product owner decision, 2026-11-25: **parent view only**.

- After sign-in a parent lands on `/family`, which lists their children (a family with none goes
  to `/onboarding`).
- Tapping a child opens the parent's view of that child: the parent home with that child
  chosen (`/parent?student=<id>`, workstream P), which links on to their stats, rewards and
  reminder times. It never opens student screens.
- Each child is one row: avatar, name, year, and a badge only when something needs doing ("No
  device linked", "2 to check"). Rewards and linking a device are inside that child's parent home
  (owner, 2026-12-29: too busy with several children). The page links to family feedback
  (`/feedback/family`) and to adding or managing children (`/onboarding`).
- Students always use their own device, linked by QR code and passkey. A student device behaves
  as before.
- After the 12-hour device session, the student unlocks with the passkey: on the welcome page
  ("I'm a student: unlock with my passkey"), or at `/unlock`, where any student screen sends them
  when its session has run out, and back to that screen afterwards. With no passkey on the device:
  "Ask a parent to link this device", with no account details shown. A passkey synced to the
  student's other devices (iCloud Keychain, Google Password Manager) works there too: each device
  it is used on becomes its own linked device, which a parent can unlink on its own, and both
  parents are told ("RevisionDen noticed <nickname>'s passkey being used on a new device"). At most
  one new device a day per passkey (cleared browser storage); an unlinked device stays refused.
- **Use my phone instead (E10).** On a computer or tablet, and anywhere after "No RevisionDen
  passkey was found", a second button signs in with the passkey on the student's phone: "Your
  browser shows a QR code. Scan it with the phone you use for RevisionDen." The computer then
  becomes a linked device, the parents are told, and the one-new-device-a-day limit applies, as
  for synced passkeys. If it fails: could not reach your phone (turn on Bluetooth on both, keep
  the phone close), or this browser cannot sign in with your phone (try Chrome, Edge or Safari),
  with "If you ask for help, give this code: RD-…".
- **Passkey refused (E11).** With either button, a passkey the server does not accept says "That
  passkey didn't work", why that can happen, and what to do: pick your own if you see more than
  one, or ask a parent to link the device again. Sign-in screens never show an error name, only
  the RD-… code; the name still goes in the error report.
- **While signing in (E11).** Neither button greys out. The pressed one shows a spinner with
  "Waiting for your passkey…" (or "your phone…"), then "Signing you in…". Until the passkey is
  given, pressing the other button drops that try and starts the other way in.
- Parents and students share one sign-in page, the welcome page
  (`decisions/0007-student-passkey-unlock.md` in project memory).

### Linking a device (E4)

- The parent's "Link a device" step shows a one-time QR code (10 minutes). Under it, "Send a link
  instead" makes a shared link that lasts **24 hours** (messages aren't opened straight away):
  Share (the phone's share sheet: WhatsApp, Messages, email and so on) with "Copy link" as the
  fallback. The message reads "Set up RevisionDen on your phone: <link>". The link and message
  hold no nickname or other personal data (only the token and the family id).
- Each QR code and shared link also has a short code (8 characters, no look-alikes: no 0/O,
  1/I/L, shown as ABCD-EFGH) the child can type at `/link` when the camera or link is awkward.
  Codes and tokens are single use and stored only as hashes: a link is used up when a device
  finishes setting up its passkey with it (`/v1/device/link/verify`, atomically, so only one
  device can). Opening it before then (a reload, or trying again) is fine and gets a fresh
  5-minute passkey challenge each time while the link is unused, not cancelled and not expired
  (E8). Code attempts at `/link` have their own rate limit per address.
- Passkey set-up on the child's device (E8): if it fails, the page says why in plain words and
  shows "Details: <error name> (RD-XXXXXX)". Cancelled or timed out: "Try again" (with a fresh
  challenge fetched straight away); no screen lock: set up a PIN, pattern, fingerprint or face
  unlock first; this device already has a passkey for the child: "Unlock with my passkey";
  unsupported browser: open the page in Chrome (or Safari on an iPhone); link cancelled, used or
  expired: ask a parent for a new one. Before the tap, a browser without passkeys, or an in-app
  browser (the Google app or Lens, Instagram, Facebook, TikTok and the like), shows "Open this
  page in Chrome" with "Copy link" and, on Android, an "Open in Chrome" link; a device that says
  it has no screen lock gets a warning. The failure is reported with the error name only
  (`POST /v1/client-errors`, kind `passkey`) and carried into a bug report sent from that screen
  (`lastProblem`); a refused verify is logged with its own code (`invalid_challenge`,
  `passkey_not_verified`, `link_cancelled`, `link_already_used`, `invalid_link_token`).
- The parent sees "Waiting for <nickname>'s device…" and "Cancel this link" (a cancelled link no
  longer works, even on a device that had already opened it and not yet finished its passkey).
  The screen updates once the device that used that link has set up its passkey (each link
  records its own set-up, so another device or link never marks it done), and parents with
  push on are told "<nickname>'s device is set up" (a family event with no parent as the actor,
  so both parents hear).
- The parent home lists the chosen child's linked devices: device type (phone, tablet or computer, as
  the device reported it; never the browser or model) and the date linked, with "Remove", which
  ends that device's session.
- API: `POST /v1/students/:id/link-tokens` (`{ kind: 'qr' | 'share' }`), `GET`/`DELETE
/v1/students/:id/link-tokens/:tokenId`, `POST /v1/device/link` with `{ code }`,
  `GET /v1/students/:id/devices` (with `deviceType`).

## Combined Science (F39, F40; owner 2026-12-08 and 2026-12-09)

The owner decided to offer GCSE Combined Science and the three separate sciences. The design is
in `docs/design/combined-science.md` and the content schema in
`docs/design/combined-science-schema.md`.

**One set of content.** Combined Science has no topic tree of its own: its subject entry lists
`draws_on` (Biology, Chemistry, Physics, in display order), and its pupils use those subjects'
topics and items. There is no fourth tree and no copied item.

- **Separate only.** A topic or learning point marked `separate_only` is in the separate science
  but not in Combined Science. A Combined pupil never gets an item on it.
- **Combined only.** A topic marked `combined_only` is in Combined Science but in no separate
  science. A separate-science pupil never gets an item on it.
- A mark on a topic applies to every topic below it. Content sync stores the marks on topics
  and items, and stores each subject's `draws_on` (F39).
- A pupil who has both courses (an older pair) gets what either shows.

**Choosing (lead rulings, 2026-12-08).**

- A pupil takes Combined Science or separate sciences, never both, as **study** subjects. A new
  study add that would make a pair is refused. An existing pair keeps working, and the parent is
  asked to pick one: nothing is moved or deleted.
- The rule is for study subjects only. Interest subjects (F36) are unaffected.
- Combined Science has one tier for the whole qualification. Its enrolment's tier applies to all
  three sciences.

**Progress (owner, 2026-12-09).** A Combined pupil's progress shows three rows (Biology,
Chemistry, Physics), not one "Combined Science" row, with the paired Combined Science grade shown
once alongside them. No answer is dropped from the stats. The grouping is a display choice.

**Built so far.** F39 adds the marks, the stored views and the rules (`courseRoutes`,
`itemShownInCourse` in `packages/core/src/course-view.ts`; `courseAllowedItem` in
`apps/api/src/learning/course-view.ts`). F40 wires them in on the server:

- Every path that reads a pupil's subjects goes through `studentCourse`: the map, lessons,
  starting tests, recall, Today's plan, the flashcard deck and its interest limit, and the stats.
  A Combined pupil sees Biology, Chemistry and Physics as their own subjects, never a
  separate-only topic or item.
- One tier: each science reached through Combined Science takes the Combined enrolment's tier
  (Foundation hides Higher-only items in all three).
- Stats: each science is its own mastery row and every answer counts. A science reached through
  Combined Science is study or interest as the Combined enrolment is.
- "Never both": a new study add that would pair Combined Science with a separate science it draws
  on is refused with 409 `combined_clash`, on every parent add path (Add a subject, the Add a
  child form, switching an interest subject to study, and the older enrolments route). Adding
  for interest is always allowed. An existing pair keeps working, and
  `GET /v1/students/:id/subjects` gives each of its subjects `clashesWith` so the parent can be
  asked to pick one.
- For the web: `GET /v1/subjects` (public, no personal data) lists every subject with `drawsOn`
  (from `subject_views`; `[]` for an ordinary subject), so pickers can grey out a clashing study
  choice without keying off a subject id. The map lists the sciences flat, each reached through
  Combined Science carrying `course`. The parent dashboard has one row per science (with
  `course`, and no grade of its own) and `pairedGrades`, the Combined grade shown once.
- Target grades: a subject whose content entry says `award: "double"` (synced to
  `subject_views.award`, migration 0040) takes the GCSE double-award scale, on any board (see
  Target grades below). Nothing keys off the subject id.
- Still to come (web): the three science rows with the paired grade shown once, the "pick one"
  line, and greying out a clashing choice in the picker.

## Interest subjects (F36, owner approved 2026-12-08; lead rulings on #622)

A pupil may take any GCSE or A-Level subject just for interest, outside their normal study. This
is allowed and encouraged. An interest subject never counts in any grading. It is a game mechanic
only: it earns XP, streaks, rewards and unlocks exactly like a study subject.

**Kind of subject.** Each enrolment is either `study` (the default, and every subject that exists
today) or `interest`. It is a property of the enrolment, not of the pupil, so it adds no personal
data.

- **Adding.**
  - The pupil can add a subject in Settings > My subjects, but **only as an interest subject**.
    A pupil can never add a study subject. Today only a parent can add subjects.
  - The parent's Add a subject form (Parent home) offers Study or Interest, with Study selected by
    default.
  - When a pupil adds or removes an interest subject, the parents are told: it goes in the family
    activity log and appears in the "new since last visit" notice (no push notification).
- **Changing.**
  - Only a parent can change a subject's kind, either way, at any time. It is logged as an
    important change ("changed {nickname}'s subjects").
  - Turning a study subject into an interest subject first shows the parent a confirm line saying
    that both target grades will be cleared.
  - The pupil cannot change the kind.
- **Removing.** A parent can remove any subject, as today. The pupil can remove an interest
  subject but not a study subject.
- **School year.** A study subject must fit the school year, as today (Years 9–11 GCSE, 12–13
  A-Level). An interest subject can be any subject on the onboarding list, at either level
  (`validateInterestChoice` in `packages/core/src/interest-subjects.ts`).
- **Boards and tiers.**
  - These are still chosen for an interest subject, exactly as for a study subject.
  - Not sure is allowed and counts as a thing to check.
  - A tiered GCSE left on Not sure is treated as Foundation until a tier is chosen (F30), so the
    tier filter and content picking work as normal.
- **Switching back and forth.**
  - Switching kind keeps all answers, mastery and rewards.
  - Study to interest clears both target grades, after the parent confirms.
  - Interest to study starts with no targets.

**Every place a grade is worked out or shown, and what an interest subject does there:**

| Where                                                                                        | Today                                                      | Interest subject                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Target grades (K8): `stats/target-grades.ts` routes, the Target grades panel, My stats       | Two targets per enrolled subject                           | Not listed and cannot be set: `PUT` returns 422 `interest_subject`. Switching to interest clears both targets.                                                                                                    |
| "On target" and "how far below" in the parent subjects table                                 | From the parent's target                                   | Never shown                                                                                                                                                                                                       |
| Predicted grade: `stats/adapters.ts` `grades()`, both stats pages                            | Always null ("Not set up yet")                             | Always null. When predicted grades are built, an interest subject never gets one.                                                                                                                                 |
| Feedback levels: `core/feedback-level.ts`, moved by grade boundaries (not wired up yet)      | By target or predicted grade                               | No grade boundary applies. The topic stays on the starting level (results after every question).                                                                                                                  |
| Subjects table: mastery, change and grades on My stats, the parent dashboard and Save as PDF | One table                                                  | Moved to a separate **For fun** group under the table: mastery % and change only, no grade columns. Empty groups are hidden.                                                                                      |
| Weak spots (stats)                                                                           | Every enrolled subject                                     | Leaves out interest subjects, which are shown only in the For fun group.                                                                                                                                          |
| Mock and assessment results (`exams`), school report grades and effort scores                | School reports: a parent adds them. Mocks: not entered yet | Never count towards a predicted grade, and are never compared with a target. The milestones "Target grade in a mock" and "Beat a target grade" cannot be earned from an interest subject, since it has no target. |
| Starting test                                                                                | Sets first mastery. Gives no grade                         | Unchanged. The pupil may take one.                                                                                                                                                                                |
| Answer standard levels (S4, levels 2 and 3)                                                  | Never shown as a grade                                     | Unchanged                                                                                                                                                                                                         |

**Things that work exactly as for study subjects:** XP, double XP, the app-wide streak, gift and
skip days, rewards, styles, badges, milestones (other than the two target ones), the map, lessons,
recall checks and the friends league.

**Effort figures** (lead ruling) count study subjects only: the subjects taken for study now. A
subject no longer taken counts in neither group, so removing an interest subject never turns its
practice into study results, and a removed study subject's progress comes back if it is added again
(Codex on #626). This covers active minutes, accuracy
and the study time chart on the parent dashboard and its PDF, and the answered and accuracy tiles
on My stats. Healthy habits (quiet-hour sessions, days over the daily limit, rest days) still
count all practice, because they are about wellbeing and match the daily limit itself. Interest practice is shown
separately under **For fun** (minutes and accuracy). Interest practice never meets a requirement set
for a study subject, for example the extra daily goal a low effort score adds in that subject. It
still keeps the app-wide streak going and earns XP, since rewards accrue as normal.

**Study subjects come first.** Interest subjects never crowd study subjects out:

- **Daily 5-a-day (`routes/daily.ts`).** Picks from study subjects first. Interest topics only
  fill slots that study subjects cannot.
- **Flashcards (`learning/flashcard-store.ts`, 20 a day).** Due study cards come before due
  interest cards. New deck cards from interest subjects are added after study ones.
- **Reminders.** Reminders do not name a subject today, so nothing changes. If they ever name
  one, it must be a study subject.
- **Parent focus.** A parent may still choose an interest subject as the focus, since that is
  their explicit choice.
- **Mixed-subject lessons.** Every lesson today is from one subject or topic, so nothing changes.
  Any future lesson drawn from several subjects must pick from study subjects first.

**Data.** The kind is a new column, `enrolments.kind` (`study` or `interest`, default `study`,
with a check constraint). It appears in the family data download. Existing enrolments become
`study`.

**APIs.**

- `POST /v1/student/subjects` lets the pupil add an interest subject, with
  `{ subjectId, board, tier }`. It always creates an interest subject, and returns 409
  `already_added` if the subject is already on the list. The parents are told (logged as
  `subject_added_by_student`).
- `DELETE /v1/student/subjects/:subjectId` removes an interest subject only. It returns 403
  `study_subject` otherwise. The parents are told (`subject_removed_by_student`).
- The parent's `POST /v1/students/:id/subjects` takes an optional `kind`.
- `PATCH /v1/students/:id/enrolments/:subjectId` takes `kind`.
- Every enrolment the API returns carries `kind`.

**Web (built in W34).**

- Add an interest subject in My subjects (interest only), and Remove for an interest subject.
- The Study or Interest choice on the parent's Add a subject form.
- A kind control in Parent home, with the confirm line about targets when moving study to
  interest.
- A For fun group (subjects, minutes, accuracy) on My stats, the parent dashboard and its PDF.
- An "Interest" tag on the map and in My subjects.
- The pupil's add and remove shown in the family activity and the "new since last visit" notice.

## Learning loop (workstream F)

- **Content gate.** Students only ever see items whose verification status is `verified`.
  Drafts are served only when `SERVE_DRAFT_CONTENT=true` in development or staging (never in
  production; staging since the owner's decision of 2026-12-01), and each draft screen then shows
  the slim note "Draft content: not checked yet. For testing only." Quarantined and retired items
  are never served. Answers to items that may not be served are refused (404).
- **Starting test** per subject: about 5 minutes (300 seconds, up to 10 questions), Test mode
  (no feedback until the end). One question per topic before a second from any topic, middle
  difficulty (3) preferred; no flashcards or long answers. Its answers set the first mastery for
  each topic it covers. When time runs out it takes no more answers at once, waits for an answer
  still being saved (saved or not), then marks what was answered: an answer given in time always
  counts.
- **A subject's own page** (PL1): the starting test, mixed practice, command words, past papers and
  every topic with its mastery. The Your subjects sheet, opened from the subject button on Home,
  Learn and Cards, links to it ("Maths: tests and practice") once the subject has questions. A
  topic the student has no mastery in yet is marked **New**, never "Weak spot".
- **First minute** (PL7): after the avatar and the privacy notice (short version first), Pip says
  hello and offers one real question from the student's first topic, one that a tap answers where
  there is one, then Home. It can be skipped. A student who already has XP, or has no question
  ready, goes straight Home. Until three topics are tried, Home offers the starting test as **Show
  Pip what you know** in place of "Fix these".
- **Welcome back** (PL7): after 7 days or more without an answer, Home's one big button is an easy
  start: the open topic in that subject they know best, three questions, no warm-up check. It shows
  their best streak as a record that is still theirs. It never says how long they were away, what
  was missed or that a streak ended, and it goes once they answer anything. It gives no extra XP,
  so there is nothing to gain by staying away. It is three questions at most, all on that topic: no
  review questions due from other topics, and a wrong answer adds none.
- **Lessons** run in Learn mode at feedback level 1: every answer is marked at once with the right
  answer, the explanation and, for maths working, the first line that goes wrong (maths engine,
  no AI). Long answers are shown with a "marked by AI soon" note and are not marked yet.
- **Mastery** of a topic is recomputed from the student's last 30 attempts after every answer;
  a retry after a wrong answer counts at half weight (see Learning from mistakes).
- **Typed short answers** are marked fairly (workstream F6, `packages/core/src/answer-normalise.ts`):
  word answers ignore case and extra spaces; maths answers also ignore every space, and treat the
  unicode minus as `-`, `×`, `·`, `*` (and `x` between two numbers) as one multiply, `÷` as `/`,
  superscripts as `^`, `≤`/`≥` as `<=`/`>=`, `√` as `sqrt`, and "and" or `;` in a list like `,`.
  A multiply sign is kept between two numbers and before a sign (`3n × -2` is not `3n - 2`).
  When the item sets `answer.any_order`, a list's items may be in any order but each item must be
  exactly as written (F23: in `HH, HT, TH, TT`, `HT` is not `TH`); a single answer may write
  products and sums in any order (signs stay with their terms, and up to 4 letters on their own
  such as `pq` count as a product) and an equation either way round; coordinates and
  inequalities are never reordered. Outer set braces around a whole list are optional
  (`{4, 5, 6}` is `4, 5, 6`; F23). `answer.units` lists units the answer may end with or leave
  off, in any of their spellings as numeric answers accept them (F25: `60 degrees` for `°`).
  `answer.kind: "hex"` (F24, opt-in per item) compares a hexadecimal value: case, a `0x` prefix
  and leading zeros are ignored (`0x2F`, `2f` and `02F` all match `2F`); ordinary answers are
  unchanged. Different forms of a value (`√32` and `4√2`, `three` and `3`) still need listing.
- **A full stop at the end** of a typed short or numeric answer is ignored (F59, `readings` in
  `packages/core/src/learning.ts`): `260 J.` is `260 J` and `It stays the same.` is right. Only one
  is ignored, so `3..` stays wrong, and a stored answer that ends in a full stop still needs it.
- **A decimal typed without its leading zero** is read as if it had one (Joel, 2026-12-29;
  `withLeadingZero` in `packages/core/src/answer-format.ts` and `answer-normalise.ts`): `.45` is
  `0.45`, `-.45` is `-0.45`, and `y = .5x` is `y = 0.5x`. The unit, form and rounding rules then
  apply as usual, so `.450` is still wrong for 0.45 to 2 decimal places. A dot after a digit or a
  letter, or a second dot (`..45`), is left alone.
- **Numeric answers** accept a UK thousands separator (`withoutThousands` in
  `packages/core/src/answer-format.ts`): a space (also a thin or non-breaking space) or a comma
  between groups of exactly three digits, the same one throughout, so `38 700` and `38,700` are
  38700, rounded or not. Any other space between two digits makes the answer wrong (`3 87` is not
  387); spaces around a sign or `/` are fine.
- **Numeric answers** also read the unicode minus and dashes (`−1`, `–1`) as a minus, a mixed
  number (`1 1/3` is 4/3, never 11/3; `withoutUnit`, `withMinus` in
  `packages/core/src/answer-format.ts`), and an answer typed with the item's own `answer.unit`:
  the unit as written (with `^2`, `²` or, F58, a plain `2`: `68 cm3` for cm³), its words and symbols (`m` or `metres`, `£9600` or
  `9600 pounds` for pounds, `100p` for pence, `4 h` for hours; F25 adds `°` as degrees or deg,
  ml (mL, millilitres), mg, `%` (percent, per cent), days, N/m² (N/m^2, newtons per square
  metre), m/s², kg/m³, g/cm³, litres per minute (l/min) and km per minute (km/min) in words;
  F46 adds the GCSE physics units: °C (degrees C, deg C, degrees Celsius), J/kg °C (J/kg°C,
  J/kg/°C, J kg^-1 °C^-1, J per kg per °C), J, kJ, kJ/kg, N, N/kg, N/m, N m (Nm), W, Pa, Hz, A,
  V, C, Ω, kg m/s and (F49) T for teslas and TWh (terawatt-hours or terawatt hours), each also in words
  (joules, newtons per kilogram, watts, amps, ohms…); m/s may also be `m/sec` or metre(s) or
  meter(s) per second, km/s may also be `km/sec`, `km per second` or kilometre(s) or kilometer(s)
  per second, and a counted number of forces `2 force`, `2 contact forces` or
  `2 vertical forces`; GCSE biology adds µm (μm, um, micrometres, microns), a magnification (unit
  `times`: `×600`, `x600`, `600x`, `600 times`, or `25 times as big`, `bigger`, `as large`, `larger`,
  `as great` or `greater`, `as likely`, `more likely`, `as high`, `higher`, `as much` or `more`, also after `x` or `×`), a count of
  chromosomes, and a surface area to volume ratio (unit `cm²/cm³`: `3 cm²`, `3 cm⁻¹`, `3 : 1`) and cm³ per hour (`cm³/h`, `cm³/hour`), fatty acid molecules (`36 fatty acids`), hydrogen ions (`5 ions`, `5 H+`), kJ/mol (`kJ per mole`, `kJ mol⁻¹`), and ng/cm³ (`15 ng/cm³`, `15 ng`, `15 nanograms`); GCSE chemistry adds mol (mole, moles) and mol/dm³ (`mol per dm³`, `mol dm⁻³`, `moles per cubic decimetre`);
  one list, `unitSpellings`, serves numeric and short answers). Symbols stay case-sensitive
  (`j` is not J), and a bare `C` is coulombs, never °C. A different unit (`15 cm` when the
  unit is m) or a unit on an item without one stays wrong, with one exception (F51, lead
  2026-12-15): a numeric answer from 0 to 1 with no unit and no form (an efficiency) may be typed
  as the percentage of equal value, `80%` or `80 %` for 0.8. The decimal point moves two places
  as typed (`80%` is 0.80), and the item's own rounding, significant figures or tolerance then
  apply. A plain `80` stays wrong, and so does a percentage for any other answer (`250%` for 2.5).
- **Signed answers (braking; lead ruling 2026-12-15):** the question's wording carries the sign,
  and marking is strict about it. A braking question asks for "the deceleration" and stores a
  positive size (2 m/s²); a typed −2 for a deceleration is wrong, unless the item lists −2 under
  `answer.also_accept` (below). Where the direction is the point
  (the acceleration of a braking car, the gradient of a velocity-time graph), the stored answer is
  negative (−2 m/s²) and a typed 2 is wrong. There is no global "either sign" rule; a per-item
  opt-in (`answer.sign: "either"`) would be built only if the lead later rules an item needs it.
- **Also accepted, with a note (F53; owner ruling 2026-12-15):** a numeric item may list up to
  three `answer.also_accept` entries, each a value and a short note (for a braking item: `-4` with a
  note that a deceleration is given as a positive size). A typed answer matching an entry scores as
  right in Learn and Test mode, and in Learn mode the note is shown under the feedback and read
  aloud; Test mode shows no feedback, so no note. For now the content validator allows only the
  exact negative of the stored value (not for 0), so it cannot be used to widen marking in general.
- **Bearings (owner ruling 2026-12-29):** a numeric item whose answer is a bearing sets
  `answer.bearing: true`. The question asks for three figures whenever the answer is under 100°, and
  the answer is shown as 035°. A typed `35` is still right, with a short note in Learn mode:
  "Bearings are written with three figures, so write 035°." The content validator holds all of this.
- **Answer form**: when the question asks for the answer in a form, the numeric item sets
  `answer.form` (`inForm` and `indexForm` in `packages/core/src/answer-format.ts`; the maths
  engine uses the same names for worked maths, T2), and the answer must be in that form as well
  as have the right value, as in GCSE marking:
  - `fraction` ("as a fraction"): a whole number or a/b, never a decimal or a mixed number, so
    `0.375` is wrong for 3/8;
  - `simplest_fraction` ("simplest form", "lowest terms"): also in lowest terms, so `69/99` is
    wrong for 23/33;
  - `improper_fraction` ("as an improper fraction"): in lowest terms and never a mixed number, so
    `2 9/20` and `98/40` are wrong for 49/20 (no form accepts a mixed number);
  - `standard_form` ("in standard form"): a × 10^n with 1 ≤ a < 10, so `640000000` is wrong;
  - `index_form` ("in index form"): powers of distinct primes, compared by value, so
    `2³ × 3² × 5` is right and `360` is wrong.
- **Standard form** in numeric answers (`standardForm` in `packages/core/src/answer-format.ts`):
  `a × 10^n` with ×, x, X, \*, · or ⋅ as the multiply sign and `^n`, `^(n)` or superscript
  digits for the power, or e-notation (`6.4e8`), is read as its exact value. When the answer key is
  in standard form, only proper standard form (1 ≤ a < 10) is right, so `64 × 10^7` and
  `640000000` are wrong; when the key is a plain number, standard form is accepted by value. With
  significant figures, the number in front shows the accuracy (`6.40 × 10^8` is 3 sf). A power of
  ten beyond ±100 (`1e999999999`) is not read as standard form, so the answer is simply wrong.
- **Maths working** may end with a letter answer such as `x = 2a` (or `2a = x`, or `a = x`
  either way round): a solved value may use other letters, never the unknown itself. Repeated
  alternatives count once, and a line with more than 64 ways to read it is marked wrong.
- **Mastery** of a topic is recomputed from the student's last 30 attempts after every answer.
- **Wrong answers** in a lesson (Learn mode, not the starting test) become a flashcard due at once,
  once per question.
- **Flashcard buttons:** Again (SM-2 quality 1, back in 10 minutes), Hard (3), Good (4), Easy (5).
  Each button shows when the card would come back, worked out by the scheduler. Deck XP is per
  **session, not per card** (product owner, 2026-11-25), so rating every card "Good" earns
  nothing extra:
  - A session ends when the due queue is empty or after 20 cards, whichever comes first. A
    session for one deck ("All decks", Review) only needs that deck's due cards done. A
    completed session of at least 5 cards earns **20 XP**, whatever the ratings. Fewer than 5
    cards, or leaving early, earns nothing.
  - At most **2 rewarded sessions a day** (40 XP), so flashcards alone cannot reach the daily goal.
    A session is paid at most once, and the limit holds even when sessions finish at the same
    moment (each rewarded session takes one of two daily slots, enforced by the database).
  - Cards answered "Again" coming back in the same session do not count twice.
  - Self-ratings only schedule the card (SM-2); they never change topic mastery or the predicted
    grade. The "flashcards reviewed" milestones count cards in completed sessions. Deck cards come from flashcard items in the
    student's enrolled subjects; students can add their own cards (front and back up to 300
    characters) to a topic. Like feedback, an own card holding an email address, a UK mobile
    number or a nickname from the family is refused ("Please leave out personal details…").
- **Daily goal and streak:** XP is totalled per day in UK time (Europe/London). The first time a
  day's total reaches the daily goal (50 XP) the day counts on the streak, once. On the first goal
  day of a new week, last week is settled (a skip day if the weekly goal was hit). A streak with
  missed days shows as lapsed (or kept by skip days) before anything is saved.
- **Command-word lessons** (exam technique basics) are items tagged `command-word` in `content/`.
  None are verified yet, so the lesson says nothing is ready.
- **Topic map (F2):** units are the top-level topics of a subject's tree; each shows its leaf
  topics in specification order. A topic is locked while a lesson on it would find no question
  (UX-3: none of its items may be served, or the only ones are typed working without the maths
  engine or interactive pilot steps; the same rule, `lessonReadyItem`, filters the subject's topic
  list). Tapping a locked topic says "<topic> is coming soon: its questions are still being
  checked." If a lesson still finds nothing, it offers "Try a topic that's ready" (the map's next
  mission) above Back. Otherwise a topic is mastered at 80% or more, a weak spot when tried and below 60%, otherwise in progress. Unit
  mastery is the average of its open topics and its challenge unlocks at 80% (the challenge lesson
  draws on every topic in the unit). The next mission is the weakest weak spot, else the first
  topic not yet mastered, else a review of the weakest mastered topic. It says "Start" for a topic
  not tried yet and "Continue" for one begun, and moves on from the topic practised last today
  (unless that is a weak spot or the only one left) until tomorrow (PL3). "Next mission" at the
  end of a lesson opens it directly, and says its name. Implemented in
  `packages/core/src/map.ts` and `apps/api/src/routes/map.ts`.
- **Subjects with no questions yet** (owner bug RD-MBXKTC, F8): the map opens on the first
  enrolled subject with questions. A subject with none is `status: "coming_soon"`: the Map tab
  says "Questions for <subject> are on their way." with "Try <subject> meanwhile" when another
  subject has questions, never the error screen. With 2 or more subjects a subject switcher shows
  them all ("Chemistry (coming soon)"). Only a student with no subject at all, or an unknown
  subject id, gets "Choose a subject first" (404). The 5-a-day, recall and flashcards answer
  empty for these subjects.
- Implemented: `packages/core/src/learning.ts`, `apps/api/src/routes/learn.ts`,
  `apps/api/src/routes/flashcards.ts`.

## Match-ups in ordinary lessons (PL8, owner decision 2026-12-30)

An ordinary one-topic lesson opens with a puzzle: three of its own questions and their three
answers, to be matched. This changes the earlier rule that a lesson's puzzle is never marked and
earns nothing; the interactive steps below keep that rule.

- **No new content.** The questions, answers, explanations and marking are the items' own, so only
  questions that may be served appear. No separate approval is needed.
- **Marked by the API** like any answer: usual XP, combo, review ladder and wrong-answer flashcard.
  Choosing from three is easier than recalling, so each counts at half weight for mastery, like a
  retry. Its time is not judged. A miss does not come back as a retry in the same lesson.
- **Fair sets only** (`apps/api/src/learning/match-up.ts`): numbers with numbers, words with the
  same number of words, each answer right for one question only. Answers are in size or alphabet
  order. Units are shown only when all three match. No pictures, programs, warm-ups or long text.
- **Same length lesson:** the three come out of the lesson's questions and are not asked again. At
  least two ordinary questions stay.
- **Not** in unit challenges, subject lessons, the 5-a-day, tests, the quick welcome-back mission or
  a lesson that already opens with another puzzle. A topic with no fair three opens as before (today
  that is about two thirds of topics, mostly in the sciences, whose questions are longer).
- Tap a question, tap its answer. No dragging, no clock, and any answer can be moved until Check.
- **Read aloud**, when it is on, has its usual button in the corner. It reads the chosen question,
  then the answers in the order shown. After Check it reads the score, then the right answer and
  the reason for each pair missed.

## Puzzles to choose (PL17, owner decision 2026-12-30)

- "Play a puzzle" on Home opens `/puzzles`: up to 12 match-ups (PL8), each made from one topic's own
  approved questions, from the student's own subjects. Topics they have practised come first, then
  each other subject's in turn. One is marked "Today's pick"; the others stay open, and nothing
  counts down or runs out.
- A puzzle is the same every time, so a replay is a chance to get it right. It says how many of its
  three have ever been matched (this never goes down). There is no clock and no speed score.
- Once all three are right on the same day the puzzle rests until tomorrow, so one puzzle can't be
  repeated for XP or mastery. Opening its page again says so, and the API holds to it too: its three
  sent as a match-up while it rests (from a page left open, or a lesson that opens with the same
  three) are marked but nothing is saved.
- Answers are marked and stored as in any lesson: the same XP and daily XP cap, half-weight
  mastery, and the daily study limit. At the limit the page shows no puzzles.
- **Changes an earlier rule** (owner decision, 2026-12-31): the interactive lessons design
  (`docs/design/j18`) said "There is no separate Games tab". There is still no tab, but there is now
  a page of puzzles.
- API: `GET /v1/student/puzzles` and `GET /v1/student/puzzles/:topicId`
  (`apps/api/src/routes/puzzles.ts`). Nothing new is stored.

## The family picture (PL18, owner decision 2026-12-30)

One weekly goal the children of a family share: a picture that fills in as they practise.

- **Off until a parent turns it on** (Parent home, "Family picture"), either parent can turn it off,
  and both changes are in the family activity log. A child cannot leave it themselves (owner
  decision, 2026-12-31). It is offered, and shown to the children, only
  with two or more children.
- **It counts days, not effort or time.** Each day a child answers any question adds one, once a day
  per child. Six in a week (Monday to Sunday, UK time) finish the picture, in any mix and for any
  number of children, so more time in one day never helps.
- **No shares are shown.** Children see the same card on Pip's den page: how many of four parts are
  filled and how many pictures the family has finished. The API returns nothing about who.
- **It changes overnight.** Today is left out, so it never shows that someone is practising now.
- **The reward is the picture, the same for every child.** No XP, no prize, nothing random.
- **No pressure.** A week that ends unfinished is never mentioned, a finished picture is kept, there
  is no countdown, and there are no pushes about it.
- API: `GET` and `PUT /v1/family/quest` (parent), `GET /v1/student/quest`; rules in
  `packages/core/src/family-quest.ts`. Removing a child removes the days they added.

## Interactive lesson pilot (workstream W8, owner decision 2026-11-26)

In draft previews only, AP3 opens a single weak A4 topic with three local multiplication
grids when 0105, 0107 and 0106 are selectable and another ordinary item is available.
Each cell is a signed product, so negative terms never represent lengths. The grid shows
the actual expansion for every choice, including unsuccessful ones. Hints and retries
stay local; each hint is the source item's own hint. The three examples are excluded from
subsequent marked items and warm-ups in this lesson, and never come back as help after a miss
(a similar, easier or confidence question) in any topic while drafts are served, because a
confidence question can come from anywhere in the subject (the shared puzzle filter below:
`puzzleSources()` and `markableItem`). In other cases the existing pilot rules below still apply.

AP1 uses the same one-topic weak-spot rule for Linear equations (A17). The draft `balance`
steps adapt 0110, 0101 and 0103. The three puzzles and bag reveal run locally before the first
ordinary question, 0105. Only ordinary answers count towards progress and XP. Without all three
steps and a selectable 0105 the normal lesson runs. See `docs/design/j18/` for the design.

AP11 adds move cards, the balance's written form (`packages/core/src/interactive/move-cards.ts`),
for GCSE Maths Higher A21 (0112, 0101, 0103: build the equation from the words, then solve it)
and A5 (0109, 0110, 0102: make x the subject), under the same one-topic weak-spot rule and only
while drafts are served, because the sources are drafts. A21 0101 and 0103 are typed-working
questions, so the A21 preview also needs the maths engine that makes them selectable. A card does
the same to both sides (or, while forming, to the left expression); the algebra is pure core
functions, each move is described plainly and never says what it gives, and every line on the
way is one the item itself writes (a core test checks this). An A5 hint describes the first move, so it shows only
while the line is the starting line; after a move the hint says it is for the starting line and
points to Undo (`hintFor`; Codex on #1094). A21 hints describe the whole method and always show. A formed equation is right when each
side has the same value as the item's for every value of the letter (`formed`), so b + 3 + b = 41 and
2b + 3 = 41 are accepted for b + b + 3 = 41 and solving carries on from the pupil's own line; a puzzle
is solved when the letter stands alone on the left and the right has the item's answer's value
(`solved`), whatever route reached it (Codex on #1094). Core tests check this over every line the
cards can make. The lesson response carries
`moveCards` (the topic and the three items' own hints); the sources are left out of the marked
questions, warm-ups and help after a miss in any topic. Nothing is stored per move.

AP5 adds a reusable line-plotter puzzle (`packages/core/src/interactive/line-plotter.ts`), first
for GCSE Maths Higher A8 (coordinates), under the same one-topic weak-spot rule and only while
drafts are served, because its source items are drafts. Its three puzzles use A8 0101, 0106 and
0103 directly: the pupil drags, taps or moves (buttons or arrow keys) a point on a −5 to 5 grid
to the point the item asks for; given points are drawn as the prompt gives them. Grid lines,
axes and the point reach 3:1 against the card in every look (decision 0012; checked in
`e2e/tests/line-plotter.spec.ts`, because the contrast sweep does not read SVG strokes). The lesson
response carries `linePlotter` (the topic and the three items' own hints) beside the ordinary
questions, which leave out the three sources, including as warm-ups and as help after a miss in
any topic (a confidence question can come from anywhere in the subject; the shared puzzle
filter, `puzzleSources()` and `markableItem`). Without all three sources with hints and another
ordinary question, the normal lesson runs. Only ordinary answers count; nothing is stored per
move. Puzzle text follows the lead's ruling of 22 Dec: the item's own prompt, hint and
explanation, or interface text that tests prove states no maths.

AP9 adds straight lines to the line plotter for A9 (0104, 0109, 0111) and A10 (0101, 0103,
0110), same rules (`packages/core/src/interactive/line-draw.ts`). The pupil places one point beside
a point the item gives (A9 0104, 0109), or two points, and the line through them is drawn right
across the grid; A9 0109 also draws the item's line y = 5x + 2, dashed. Any two different grid
points on the item's line are right, in any order and spacing (`judgeLine`). The live line says
where the moved point is and the step between the points ("Across 2, down 6."; flat, straight up
and "both in the same place" too), never right or wrong in A9; in A10 it also puts the moved point
into the item's own equation ("(0, 4): 2 × 4 = 8 and 6 × 0 + 8 = 8, so it fits."). A solved line
says the pupil's two points and step, then the item's explanation after "Another way:". The
pupil's line is solid, a given line dashed, and both reach 3:1 against the card in every look.
Point and move buttons wrap onto whole words at large text sizes.

AP10 adds a curve reader to the line plotter for A12 (0109, 0104, 0106), same rules
(`packages/core/src/interactive/curve-reader.ts`). Each puzzle has its own axes: y = x³ for x from
−3 to 3 and y from −10 to 10; four graphs for 0104 on −3 to 3 by −4 to 4; y = sin x for 0° to 360°
and y from −1.5 to 1.5, with the ° sign on x. Gridlines fall on every whole number (every 0.5 for
sine) and every second one is numbered; numbers sit outside the plotting area, so they never cover a
curve, the marker or a guide. In 0109 and 0106 the pupil slides a marker along the curve to the x
the item names, by buttons, arrow keys or dragging along the graph (stopping in the wrong place says
so, with no hint, and is not a miss), then sets the
reading on the y-axis with a slider or Lower and Higher. In 0104 the pupil shows the item's four
graphs in any order, as often as they like, slides to x = 0, and picks one; at x = 0, y = 1/x says
plainly that it has no point there. The curve's y value is never printed before a correct Check: a
screen reader instead hears how many gridlines from the x-axis the guide meets ("8 lines below the
x-axis"), as a sighted pupil counts them. Each puzzle opens with its marker on the grid, away from the
answer; where the curve leaves the grid, Pip says so to everyone. A solved 0104 moves the marker to
x = 0. Solved: the pupil's reading, then the item's explanation
after "Another way:" when it has one. Powers show as superscripts (2ˣ, x³).
Curve, gridlines and guides reach 3:1 and the numbers 4.5:1 against the card in every look.

AP12 adds a place-value slider to the number-line family for N2 (0013 0.3 × 0.2, 0009 3.7 × 0.64,
0010 0.23 × 4.5), same rules (`packages/core/src/interactive/place-value.ts`). Seven fixed
columns, thousands to thousandths, with short labels on screen and full names for screen readers;
the point never moves, always between the ones and the tenths. The item's whole-number
calculation shows above ("37 × 64 = 2368"), and its product's digits start whole and slide right
through the columns by drag (by the columns dragged, from whichever digit is picked up; a tap
changes nothing), buttons or arrow keys; they stop at the last column, so no digit is
ever dropped. Empty columns up to the point, and an empty ones column, show a placed zero that is
dashed and lighter than the product's own digits. The live line shows only the number made ("Your
number: 23.68"). Solved: "You moved the digits 3 places right: 2.368." then the item's explanation
after "Another way:". Digits and placed zeros read 4.5:1 in every look. A18 is left out (its
factorising items have no explanation and need the maths engine; its flashcards are already
factorised), and so is N2 0008, whose sign step this puzzle does not show.

AP13 adds an angle turner to the line-plotter family for G3 (0101 angles on a straight line, 0103
vertically opposite angles, 0102 angles around a point), same rules
(`packages/core/src/interactive/angle-turner.ts`). The item's diagram is drawn to scale from its
numbers, and the pupil turns one arm to set x in whole degrees, by dragging its handle (by how far
the pointer goes round from where it was picked up; a tap changes nothing), by Back and
On buttons (a little or a lot) or by arrow and page keys. Nothing snaps, and nothing changes or
sounds when the arm meets a line. x starts well away from the answer and stays between 1° and 359°,
stopping cleanly at each end; only the exact whole number is right, and a near miss gets the
normal "Try again" with the item's hint. The live line shows the pupil's x and, where the item adds
angles, the total of what is on screen ("128° + 52° = 180°"), never a target and never "too big"
or "too small". A screen reader has the drawing described in words throughout: which angles are
given and where x is, never its size. Each given label's text box sits clear of its own arc and arms; x's label moves within its own
angle to the nearest spot clear of every line, arm, arc, the handle and the given labels, with a
clear gap from them (checked at every x in all three puzzles, sized for the dyslexia font). Labels
are drawn above the pupil's arm, with an outline, so the arm never hides one. The drawing takes touch itself (touch-action none),
so a vertical drag turns the arm rather than scrolling the page; only the finger that picked the
handle up turns it, the turn adds up unclamped and only the result is kept between the ends, and the
handle has a target at least 44 px across and answers only the main mouse button. Pip's box keeps
its height while the handle is held, so the drawing never moves under a finger. Buttons at an
end are aria-disabled, so focus stays on them. Solved: "Your arm makes x = 52°." then the item's explanation after "Another way:". G15
(bearings) is left out: only two of its items fit a turner and pass every check. So are G3's
parallel-line items, which need a second line.
AP14 adds transformations to the line plotter's point puzzle, under the same one-topic weak-spot
rule and only while drafts are served: G7 0101 (reflect (3, 5) in the x-axis), 0104 (rotate
(5, 2) 90° clockwise about the origin) and 0108 (enlarge (2, 1) by scale factor −2, centre
(0, 0)); G8 0101 (two reflections), 0103 (three translations) and 0105 (reflect in y = x, then a
half turn). The point the question moves starts on a fixed Start mark, a diamond with its label,
drawn under the pupil's round point so it never hides it or takes its touches; the centre (a ring
with a cross, labelled) is drawn where the question turns or enlarges about the origin, and the
mirror line where the question names y = x. Nothing that gives the answer away is drawn: no image,
turn arrow or halfway point. Only the final position is judged. A point left at a middle position
that the item's own explanation names (G8 0101 at (2, −3), 0105 at (1, 5)) is told "Your point is
at (2, −3)." and the item's hint, never that it is nearly right or which step is missing; anywhere
else that is wrong is the usual "Try again" with the hint. A screen reader hears what is drawn
besides the point, from the task, in a description outside the live region ("Start at (5, 1).
Centre at (0, 0). Dashed line y = x."). Exactly one mark is drawn, at the start. The question keeps
"y = x", "x-axis" and "y-axis" on one line when it wraps (display only). Every grid puzzle's move
buttons are EndButtons: at the grid's edge a button is marked ended and keeps focus. The "y = x"
label and the axis names stay clear of the line, the grid's numbers and the edge in both fonts.
A13, G11 and G24 are left out: only one item each has an answer inside the grid.
AP16 adds an outcome grid (`packages/core/src/interactive/outcome-grid.ts`) for P7 (0101, 0105,
0106), under the same one-topic weak-spot rule and only while drafts are served. The grid holds every
outcome of the item's two dice, coin and dice, or two spinners; each shows its total, its product or
both results, worked out from its row and column. The pupil taps outcomes to mark or unmark them. It
is right when every outcome the item asks for is marked and no other (`judge`). Before Check, Pip only
counts the marks, the same for right and wrong ones; after a miss the marks stay and Pip gives the
item's own hint. Solved shows the item's explanation. A marked outcome has a thick border, an
underline and a tick, never colour alone. The grid is one tab stop, moved with the arrow keys, Home
and End. Outcomes are at least 44 × 44 px from 390 px wide; at 320 px they stay 44 px tall but are
narrower. The lesson response carries `outcomeGrid`; nothing is stored per move.

AP15 serves P2 (expected outcomes) on the bar model, under the same one-topic weak-spot rule and
only while drafts are served: 0101 (a fair dice rolled 120 times, how many 6s), 0103 (a fair coin
flipped 90 times, how many heads) and 0104 (3 red and 7 blue counters, 50 draws with replacement,
how many reds). The bar is the item's number of trials, split into the item's equally likely
parts (1 : 5, 1 : 1, 3 : 7); the pupil splits it, sets one part and picks the share the question
expects. The title, "What to expect", says no more than the items' own "would you expect". The
last step's buttons are facts about the bar, following the pupil's split ("1 part: 20", "5 parts:
100"), with no first or second share key, and Pip says "Tap how many times you would expect." (the
items' own words). Any split the question can use is right, as on every bar model; a fair split
whose parts would not be whole (four parts of 90) is not a miss: Pip says "The amount does not fit
these parts exactly. Try another split.", as R9 does. On every share bar (R5, N11, N12, P2): a
share is right when it is worth what the asked share is, so either coin share is right, and the
share the pupil tapped is the one marked; the bar shows which parts belong to which share only
after the split has passed Check, so a right split looks and reads the same as a wrong one before
Check (N11 0005's given amount shows from the start, at every split); part values shrink to fit
their part, so a three-digit value at 200% text stays whole on one line; and the value row keeps
"Lower" and "Higher" whole, the slider dropping to its own line.
AP17 adds a frequency tree for P9 (conditional probability), under the same one-topic weak-spot
rule and only while drafts are served: 0101 (a club's chess players), 0116 (adults and children in
a survey) and 0117 (French and Spanish students). The top box holds the whole group (the prompt's
own number, or its two parts put together) and is given; the other six start at 0. The pupil taps
a box and sets its number with Fewer, More or the slider, from 0 to the whole group, and each split
shows its live sum ("9 + 18 = 27"). Nothing is judged before Check. Check then says, from the top
down, the first split that does not come to its box ("Girls: 30. Chess and no chess: 9 + 18 =
27."), or, when every split fits, the first box whose number is not the question's; what was filled
in stays. The second step, "Who could be
chosen?", asks the pupil to tap every box of people who could be chosen; the instruction stays on
the card, and never names the group, because finding it is the skill. Any picks that cover exactly
that group are right ("Children" is as right as both of the children's boxes), the whole group can
be picked and is a miss, and a miss keeps the picks and shows the item's hint. Pip names what is
picked, never whether it is right, before Check. A picked box has a thick border and a tick, not
only a colour. The third step, "Write the probability" (owner, 29 December), has the pupil set the
top and bottom numbers of the fraction, with the marked tree still in view. A miss says which
number to look at again. The right fraction in any form that is not simplest (9/21, 6/14) stays on
the card and the pupil then writes its simplest form; writing the simplest form straight away is
right too. The star and the item's own explanation come only after the simplest form. In a narrow card or at large text sizes the two parts stack, each above its
own two boxes.
A puzzle's items are never marked questions while puzzles are served (drafts on): one shared list
of every puzzle's sources (core `puzzleSources()`, built from the puzzle data, so a new puzzle
cannot be missed), plus balance steps and area-model pilot steps, is left out of every path that
picks a marked question: topic, unit and subject lessons, the starting test, command words,
warm-ups, help after a miss, recall, new 5-a-day sets and What's new. The map counts topics the
same way, so a topic whose only questions are puzzle items is locked rather than opening an empty
lesson. Flashcards are left alone on purpose: seeing a card again is what they are for, and taking
one out could remove a card a pupil is already learning. A 5-a-day set already made, and an answer
to a question already given, are unchanged. With drafts off nothing changes. A lesson left short
serves what is left, and progress, the finish screen and XP count what was served.

**Starter puzzles (AP18): proposed, switched off, awaiting the owner's decision.** With
`STARTER_PUZZLES` on, a question in a one-topic lesson that has a starter puzzle (core `starter`: the
first questions of each subject's first topic) is answered with it in place of its answer box or
options. The lesson's questions and their order do not change. Unlike the puzzles above, these
are real questions: the API marks what the puzzle sends as it marks any answer, with the usual XP,
mastery and feedback, and they need no weak spot. The puzzle shows what was done and what will be
sent, never whether it is right. "Answer the usual way" always brings back the ordinary answer area.
Warm-ups, the starting test and unit and subject lessons never use them. GCSE Maths N1 opens with
its number-line puzzles (unmarked, no XP) for a pupil with no history there. The draft gate is
unchanged, and production ignores the switch. Off, nothing changes. Read aloud says the puzzle's
instruction and choices, then the ordinary options.

Every drag puzzle follows the same touch rules (the AP-touch follow-up, checked with real touch,
not a mouse, at 360 × 740 and 320 × 640, at the bottom of the page and 60 px above it). The grid's
points, the curve reader's marker, the place-value digits, the angle turner's arm and the balance's
cubes and bags answer one pointer at a time: only the main mouse button, a touch or a pen picks
something up, and a second finger never moves, drops or takes over what is held. While a press on
a drawing (the grid, the curve reader, the angle turner, the place-value row, the balance scene) or
on any slider in the grid, number-line, bar-model or balance puzzles lasts, Pip's box keeps the
height it had when the press began and the browser does not scroll to follow a message that grows,
so nothing moves under the finger; the box lets go when that press ends (a second finger's tap does not end it), on a resize or rotation,
at the next puzzle and when the puzzle closes, so no gap is left. A step button at an end (fewest parts, the leftmost
column and so on) is aria-disabled rather than disabled, so keyboard focus stays on it and pressing
it does nothing; it is marked by a dashed border and softer (still 4.5:1) text, never by fading the
whole button, so its focus ring keeps 3:1 in every look. The grid takes every touch itself; the
curve reader and place-value row drag across only, so an up-and-down swipe there still scrolls the
page, and the page always scrolls from outside a drawing.
AP4 adds a reusable bar-model puzzle (`packages/core/src/interactive/bar-model.ts`), first for
GCSE Maths Higher R5 (dividing in a ratio), under the same one-topic weak-spot rule and only
while drafts are served, because its source items are drafts. Its three puzzles use R5 0111,
0112 and 0101 directly: split the bar into parts, choose what one part is worth (the bar works
out what the parts come to), then tap the share the question asks for. The lesson response
carries `barModel` (the topic and the three items' own hints) beside the ordinary questions,
which leave out the three sources, including as warm-ups and as help after a miss in any topic
(a confidence question can come from anywhere in the subject; the shared puzzle filter,
`puzzleSources()` and `markableItem`). Without all three sources with hints and another ordinary
question, the normal lesson runs. Only ordinary answers count.

Puzzle text states only maths a source item states (lead ruling, 22 Dec): the prompt is the
item's own, every hint is the item's own hint, a solved puzzle shows the item's explanation, and
anything else is interface text that states no maths. Core and component tests reject digits,
relation symbols and maths words in interface text. The two shares are solid colours from the
look (owner, 23 Dec): a strong and a light tint of its primary, or in dark looks a deeper shade of
its surface for the second share, so they differ in lightness. Each share also has its own label
and, in the two-bar view, its own row, so meaning never rests on colour alone. Text on a fill reads
4.5:1, and edges, group outlines and unit lines 3:1, in every look, light and dark
(`e2e/tests/bar-model-fills.spec.ts`). Nothing is stored per move.

AP7 reuses the bar model for N11 (0007, 0001, 0005) and N12 (0008, 0001, 0007), same rules. A
fraction question (N11 0007, 0001) has no value stage and reads each share as a fraction of the
pupil's own split; N11 0005 gives one share's amount (24 toffees) instead of the whole. Any split
the question can use is right, in every bar model: a whole number of the item's parts each, with
whole parts (`judgeSplit`), so 1 : 3 split into eight (2/8) is accepted. A fraction answer is right in any equal
form, worked out by cross-multiplying (`equalFractions`, `judgeFraction`; 9/24 = 3/8). A solved
puzzle shows the item's explanation when the pupil built the item's own bar; after a finer split it
shows the pupil's own bar worked out ("There are 10 parts, so one part is 20 ÷ 10 = 2. …"), then
the item's explanation unchanged after "Another way:" (`solvedText`; Codex on #1097).

AP7b adds R4 (ratio notation), same rules. 0110 (2 : 7) asks how many parts there are, so the
split is the answer and only the item's own count is right. 0101 (12 : 18, simplest form) and
0111 (3 : 12 as 1 : n) use a two-bar view: one bar of blocks per share, the same block size on
both, and the pupil chooses a group size. The live line works out what the groups make ("Groups of
6: 12 is 2 groups and 18 is 3 groups, so 12 : 18 = 2 : 3.", or which bar leaves blocks over;
`groupText`). Only the grouping the question asks for is right (`judgeGroups`): simplest form when
the group counts share no factor, 1 : n when the first bar is one group, so the solved text is the
item's explanation. Left-over blocks are empty with a dashed outline, and groups are outlined,
never colour alone.

AP8 adds R9 (percentage change) as a percentage bar in the bar-model family, same rules: the bar
is 100% of the original, split into parts of a whole percentage (`percent-bar.ts`). 0102 (£45 less
20%) and 0106 (20 cm to 27 cm) value one part, then grow or shrink the bar; 0108 (£68 after 15%
off) has the original as "?", so the pupil marks the 85% first, then values a part from £68.
Any fair split is accepted. A fair split that cannot show the change as whole parts (20 cm in ten
parts for a 7 cm rise) is not a miss: Pip says so and the pupil splits again. While the original
is "?", a split is judged only on 85% being whole parts and £68 sharing evenly, and the slider
stops at £68, so nothing gives away £80. In 0106 the live line shows amounts only ("27 parts = 27
cm"), never a percentage. A solved bar shows the pupil's own working, then the item's explanation
after "Another way:". Parts taken away are empty with a dashed outline, parts past the start take the second
share's colour with a heavy edge, and "Where it started" marks 100%. 0108 is typed working, so R9's puzzles appear only
where a maths engine is connected.
Check learner-facing instructions, diagrams, hints, retries and explanations against
the current task and the learner's actual progress at every step. Include partial moves,
alternative operations, undo and transitions in the checks. A mathematically true
instruction for a previous step can still mislead on the current screen.

AP2 adds three number-line previews under the same rule for GCSE Maths Higher. These
use source items directly. With draft serving enabled, the lesson can return a `numberLine`
topic and three source hints alongside its ordinary questions. No new question records or
answer keys travel with that preview. The lesson leaves the three examples out of that
session's marked queue, including warm-ups, and never return as help after a miss (a
similar, easier or confidence question) in any topic while drafts are served, because a
confidence question can come from anywhere in the subject (the shared puzzle filter,
`puzzleSources()` and `markableItem`). If a source or
hint is unavailable, or there is no other question, it uses the normal lesson.

| Topic | Source suffixes in order | What the pupil does                                        |
| ----- | ------------------------ | ---------------------------------------------------------- |
| N1    | 0009, 0010, 0011         | Compare negatives, decimals, then a fraction and a decimal |
| P3    | 0110, 0109, 0102         | Place impossible, certain and even chances on a scale      |
| A22   | 0110, 0101, 0102         | Solve on a balance, test values, then draw the solution    |
| N16   | 0007, 0008, 0009         | Slide the marker from the rounded value to the bound       |
| N15   | 0004, 0006, 0005         | Set both ends of the error interval and each end's symbol  |

**What the puzzle may say (lead ruling, 22 Dec).** Puzzle text states only maths that its
source item states. Every hint is the source item's own hint, every solved puzzle shows the
item's own explanation, and a prompt is the item's prompt or a question using only its
numbers. Anything else is interface text that states no maths, or a plain description of a
move ("Both sides multiplied by 2.") that leaves the pupil to read the result off the scale.
`packages/core/src/interactive/number-line.ts` holds all of it; its tests check the hints and
explanations against the items and reject digits, relation symbols and maths words in
interface text, and `numberLineText.test.ts` rejects any such wording in the components.

For A22 the animated balance illustrates the comparison without assigning a fixed
weight to x. Signed expressions use labelled tiles. The learner applies an operation to both
sides; the inequality after each move is worked out by pure core functions (`apply`,
`format`) and a move that does not isolate x shows its result until the pupil undoes it. The
learner then tries numbers in the original inequality (`evaluate`, `holds`). Only after finding
all the examples that work does the line appear. It starts unshaded. Choosing one of four
inequalities (x < n, x > n, x ≤ n, x ≥ n, for the dot's number) draws the ray and dot
together; no text explains the dot. The item's prompt stays as the heading.

AP6 (N16, N15) reuses the same number line. For an error interval (N15) the pupil sets the lower
and upper ends with two labelled sliders and picks ≤ or < for each end (`judgeInterval`,
`intervalText` in core); the line draws a filled or hollow dot at each end, and the interval is
read out in the item's own notation, with no text explaining the dots. The ends cannot cross
(`moveEnd`), so the line never shades a span the inequality does not describe; on a narrow
screen with enlarged text each end's slider takes its own full-width row.

The owner pulled one interactive (Brilliant-style) lesson forward from Stage 4 as a pilot:
factorising quadratics (spec A4) with an area model, scope A only (x² + bx + c with b and c
positive whole numbers; negatives later).

- **Who sees it:** a student whose A4 topic is a weak spot (mastery below 60) gets the pilot
  steps first in the A4 lesson. Not at exactly 60 or above, not for a topic with no answers yet,
  and never in a unit challenge or subject lesson (`showsInteractivePilot`,
  `arrangeInteractivePilot` in `packages/core/src/interactive/pilot-lesson.ts`; content tag
  `interactive-pilot`). The same gate covers warm-ups and "similar question" retries: a pilot
  step is never picked as either, so it cannot come back into a subject lesson, a unit challenge
  or a lesson after mastery reaches 60, and keeps its order in an eligible lesson (W8b, Codex
  review; `apps/api/src/learning/mistakes.ts`).
- **Steps:** explore (x² + 5x + 6), two guided (x² + 6x + 8, x² + 8x + 12, each with a hint),
  one typed (factorise x² + 9x + 20, checked by the maths engine in factorised form), then the
  topic's normal questions as the hand-over (among them "Factorise x² + 7x + 12").
- **The area model step** (`area_model` item type): x² + bx + c drawn as one x² square, b x
  strips and c unit squares. The student picks the pair of numbers that multiply to c and add
  to b; the tiles make a rectangle whose sides, x + q and x + p, are the brackets. Tapping a tile
  lights up its term in the expression in the same colour and says what it is ("It is x by x, so
  its area is x²"). Explore says at once whether the tiles make a rectangle; guided keeps the
  verdict for Check. The answer is the pair ("2,3"), marked on the server.
- **Tiles are never added or removed** (W8b, Codex review): whatever pair is picked, the picture
  keeps exactly b strips and c unit squares. The frame for p and q has q strip slots on the right
  and p along the bottom; the strips fill the right first. If the pair adds to more than b, the
  empty slots are outlined (dashed); if less, the spare strips sit to the side, faded
  (`fitStrips` in `packages/core/src/interactive/area-model.ts`).
- Counts like any question: XP (10, as multiple choice), streak, daily goal and mastery; a wrong
  answer gets the in-lesson retry and becomes a flashcard.
- **No tile-movement logging.** Only the checked answer is sent, as for any question.
- **Accessible:** tiles are buttons (one keyboard stop per kind), pairs are radio buttons, so
  nothing needs dragging; read aloud lists the pairs; theme colours; fits 320px at 200% text.
- **"Did this help?"** after the last tile step is checked: one tap, Yes or No, stored as
  feedback kind `lesson_helped` or `lesson_not_helped` with the item and never any text, one
  answer per student and item (a second tap changes the first; enforced by the database with a
  unique partial index and an upsert, migration 0033, W8b), not counted in the daily feedback
  limit. Parents and the
  operator see it with the family's feedback.
- **Hidden until verified:** the pilot items are draft content, so production does not serve
  them until they pass `docs/VERIFICATION.md`; development and staging serve drafts with the draft note.
  The specification citation (1MA1 Higher, A4, page 14 / PDF page 26: "factorising quadratic
  expressions of the form") is quote-checked.

## Learning from mistakes (workstream F5, owner request 2026-11-25)

A wrong or very slow answer is not just marked and forgotten: the learning point comes back.

- **Learning point:** an item's optional `learning_point` tag in `content/`, or its topic when it
  has none. Content writers should give each learning point at least 3 items.
- **In-lesson retry:** after a wrong answer (Learn mode, not flashcards, long answers or recall
  checks), a similar question (another item on the same learning point, not answered in the last
  7 days, closest difficulty first) comes back 2 to 4 questions later. With no similar question,
  the same question comes back at the end: "Another go at this one: you've got this." There is
  no penalty, a retry earns the same XP as a first try and can build a combo, and a right retry
  gets a small "Comeback!" celebration. A question that came back can be skipped ("Skip this
  one"); the lesson finishes once every retry is answered or skipped.
- **No repeat-after-repeat** (owner guardrails, 2026-11-25), so the child always feels they are
  progressing:
  - At most **one retry per learning point** and **2 retries per lesson**.
  - A **second miss** on a point (its retry, or another question on it) ends retries for it today
    and **steps down** instead: "This one's tricky today, so we'll come back to it another day",
    with "Learn more" (as after any wrong answer), and an easier question on the same topic (lower
    difficulty) next if there is one. The point then waits for the review ladder.
  - **Never 2 hard retries in a row:** a **confidence question** (one the student has answered
    right before, same subject, another learning point) goes just before each retry; without one,
    a retry that would sit next to another waits for the ladder instead.
  - A lesson **ends on a success:** if the last answer was wrong, one confidence question comes
    before the summary.
- **Slow = shaky:** a right answer that takes more than **twice the expected time** still scores
  in full, but its learning point is shaky. Expected time is the item's `expected_seconds` when
  set, else a rough guide by type (owner, 2026-11-25): flashcard 15 s, multiple choice 20 s,
  numeric 40 s, short answer 45 s, worked maths 120 s. Long answers are never timed.
- **Review ladder:** a learning point with a wrong or shaky answer comes back the next day, then
  after 3 days, then after 7 days (`review_points`). Each right answer on time, on or after the
  day it is due, climbs a rung; a right answer at the 7-day rung takes it off the ladder. A
  right answer before it is due (such as the retry in the same lesson) changes nothing; a wrong
  or slow answer starts it again from the next day. A point clears after three right answers on
  time (days 1, 3 and 7; lead and owner, 2026-11-25). A point still missed on **3 ladder visits**
  is **parked for a week** and flagged as "worth a look with a teacher or parent" for the parent
  dashboard (`worthALook`; never shown to the child as a failure), instead of looping.
- **Where it comes back:** lessons and the 5-a-day open with up to **2 warm-up** questions on due
  learning points from the same subject ("Warm-up: this one came up last time"), preferring a
  question not seen for 7 days.
- **Mastery:** first attempts count as before; a retry counts at **half weight**, because it shows
  learning but is easier just after seeing the answer.
- Implemented: `packages/core/src/mistakes.ts`, `apps/api/src/learning/mistakes.ts`, the attempts,
  lesson and daily routes, `apps/web/src/features/learn/LessonPlayer.tsx`. Migration 0026.

## Lesson reactions (F13, for J14; owner approved 2026-11-26)

F decides **when** Pip and the student's avatar react in a lesson; J decides **how** (Pip's mood
or animation, the avatar's `react('nod' | 'hmm' | 'hop')`, placement and timing).

- `LessonPlayer` takes an optional `onAnswerReaction(event)` with
  `event = { kind: 'right' | 'wrong' | 'helped' | 'goal', combo }`. No styling or timing comes
  from F.
- It is called once per marked answer, once the right or wrong feedback is on screen (J asked for
  this, so the reaction lands with the feedback). Kinds:
  - `goal`: the answer was right and met today's goal for the first time today (it wins over the
    others);
  - `right`: a right answer;
  - `helped`: right, but after "Help me understand" (half XP), so the reaction should be
    encouraging, not a celebration;
  - `wrong`: a wrong answer, helped or not.
- `combo` is the right answers in a row after this answer, from the API (0 after a miss or a
  helped answer).
- It is never called for an answer that could not be marked (F12), for an error, or outside the
  lesson player (Test mode and the starting test use their own screen).
- Reduced motion is J's side: E9's `react()` already does nothing then.
- Implemented in `answerReaction()` (`apps/web/src/features/learn/reaction.ts`) and
  `LessonPlayer.tsx`.
- J's side (J14): `onAnswerReaction` defaults to Pip's `reactToAnswer`
  (`apps/web/src/features/juice/pip/reactions.ts`), so every lesson screen reacts without each page
  passing it. How each kind looks is in `docs/GAME_FEEL.md` ("The lesson screen").

## Typed working without the maths engine (F12, 2026-11-26)

- Typed working (`worked_maths`) is marked by the maths engine (`MATHS_ENGINE_URL`). When no
  engine is set up, students are never given typed working: lessons, warm-ups, similar, easier
  and confidence questions, the 5-a-day (including a set already made today), recall and the
  starting test all leave it out.
- If one is answered anyway (a lesson loaded before), the answer is **unmarked**: the API returns
  `{ unmarked: true, itemId }` and saves nothing, so there is no attempt, XP, streak, combo or
  mastery change, and it is not counted as wrong. The lesson says "We can't mark typed working
  right now, so this one's skipped. No XP lost." and Continue moves on.
- Implemented in `selectableItem` and `markItem` (`apps/api/src/learning/items.ts`),
  `UnmarkedAttemptResponseSchema` in core and `LessonPlayer.tsx`.
- **Time cap (F43).** Every call to the maths engine is cut off after 8 seconds, reply included
  (`MATHS_ENGINE_TIMEOUT_MS`, an abort signal in `createMathsEngineClient`). An engine that is too
  slow, cannot be reached, replies with an error or sends a reply that cannot be read takes the
  same path as no engine: the answer is unmarked (`{ unmarked: true, itemId }`), nothing is
  saved (no attempt, XP, streak, combo, mastery or flashcard change) and it is never counted as
  wrong. The lesson shows the same line ("We can't mark typed working right now, so this one's
  skipped. No XP lost.") and Continue moves on. Before F43 an unreachable engine gave the pupil
  a "Something went wrong" error. A line the engine cannot read (F27) is unchanged.

## A line of typed working the engine cannot read (F27, owner ruling 2026-12-01)

- A line the maths engine cannot read (a stray symbol, a slip) is **not a wrong answer**. The API
  returns `{ unreadable: true, itemId, line }` (`line` 0-based) and saves nothing: no attempt,
  score, XP, streak, combo, mastery, review or flashcard change, and no helped flag.
- The lesson and the starting test stay on the question with the working kept, and say: "We
  couldn't read line N of your working, so it's not marked. Check it for typing slips: powers
  like x^2, square roots like √5 or sqrt(5), times as \* or ×. Then press Check again." N counts
  the rows of the working box, blank rows included.
- Only working the engine can read is marked, right or wrong.
- The engine reads phone-keyboard notation: `√5`, `2√2` and `√(x + 1)` are square roots, and one
  `±` in an equation is its two solutions (`x = ±√5` is `x = √5 or x = -√5`).
- Implemented in `services/maths/app/notation.py` and `working.py` (`UnreadableLine`, 400 with
  `unreadable_line`), `UnreadableLineError` and `markItem` in the API,
  `UnreadableAttemptResponseSchema` in core, and `unreadable.tsx`, `LessonPlayer.tsx` and
  `StartingTestPage.tsx`.

## Clues and help (F10, owner 2026-11-26)

- **Need a clue?** shows the item's verified hint, with no penalty. It is offered only when a
  verified hint exists; the hint is no longer shown up front.
- The button then becomes **Help me understand**: the item's verified worked solution, one step
  at a time (worked steps, else the inline mark scheme, then its explanation, ending on the
  answer; the F7 Explain steps). With no hint but verified steps, it starts there. With neither,
  there is no button. Never AI-made (CLAUDE.md rule 7).
- Both open in place under the question, so the answer box and Check stay on screen.
- After help the student still has to answer: help is never a free answer. The answer is
  **helped**. A right helped answer earns half the usual XP, rounded down (owner), and never a
  combo. It is practised like a miss: it counts as wrong for mastery (on the topic map and in the
  parent and student dashboards, while accuracy keeps its real score), goes on the review ladder,
  becomes a flashcard, and can come back in the lesson. The feedback says "Correct, with help".
  A clue on its own changes nothing. Help that arrives after the pupil has moved on never marks
  the next question as helped.
- Learn mode only: there is no clue or help in Test mode or the starting test (the API refuses a
  helped Test mode answer).
- Implemented in `packages/core/src/help.ts`, `GET /v1/student/learn/items/:id/help`,
  `attempts.helped` (migration 0029) and `apps/web/src/features/learn/HelpPanel.tsx`.

## Showing maths (F9, owner 2026-11-26)

- Powers are shown as superscripts wherever students see maths: x^2 is shown as x², 10^-3 as
  10⁻³, 10^(2 + 8) as 10²⁺⁸ (a raised bracket loses its brackets). Only the power is raised
  (x^2y is x²y), and a^b^c is a to the power b^c, read right to left as in maths; a compound
  power raised again keeps its brackets (x^(a+b)^2 shows (a+b)² raised). This covers
  prompts, options, units, flashcards (both faces and the card list), Explain steps, answers and
  explanations in feedback, hints, and the review batch screens. Stored content keeps its ^.
- Screen readers hear the words from the read-aloud rules ("x squared", "to the power minus 3").
- A tap on any power switches every power on screen between x² and x^2, and back on another tap
  (F9b, owner). The choice is remembered on this device (`revisionden.powersSwitched`). In
  computing, powers start as ^ and a tap raises them. The tap only switches: it never chooses an
  answer or turns a flashcard. Screen readers hear the same words either way.
- A ^ with nothing it can raise stays as it is (content says "Use ^ for powers", which is how a
  power is typed).
- Typed-answer boxes and worked maths have a "Power" key that types ^ where the cursor is, and a
  "Shows as:" preview with the powers raised. ^ and ² typed straight in are still accepted.
- The Power key shows only where it may be needed (owner, 2026-12-30): on every typed maths question,
  so it never hints that the answer has a power, and in other subjects only when the question or its
  unit has a power or asks for standard form. It never looks at the answer, so a question whose answer
  needs a power must show or ask for one in its wording. The preview shows wherever a power is typed.
- Computing subjects (subject or topic id containing "comput") show ^ as typed, with no Power
  key: there ^ is a real symbol (owner).
- Implemented in `packages/core/src/powers.ts` and `apps/web/src/components/MathText.tsx`; the
  test `apps/web/src/features/learn/powers.content.test.tsx` checks every real item that shows a power, without a browser, and the e2e sweep `e2e/tests/powers.spec.ts` opens a fixed sample (3 per subject and item type) on the real lesson page, so it stays quick as content grows (F38).

## Flashcards and mastery

- Flashcards follow SM-2: intervals 1 day, 6 days, then interval × ease; a wrong card comes back
  within 10 minutes. Due cards are ordered by how late they are compared with their interval.
- Mastery 0–100: weighted average of the last 30 attempts; weights halve every 30 days; two
  imaginary wrong answers as a starting point, so mastery is earned and fades without practice.
  A weak spot is a topic below 60.
- **Daily card limit (F11, owner 2026-11-26):** at most 20 review cards a day
  (`DAILY_CARD_LIMIT`), so the Cards tab never shows a backlog like "99+". The Cards badge and
  "Due today" show today's remaining number (0 to 20). Which 20: cards being relearned first, then
  the most overdue for their interval; among equally overdue cards, weak-spot topics first, then
  the most recent wrong answers, then the one due earliest. The student's own cards count; All
  decks is browsing, not review, and is not limited. After 20 the Cards tab says "Done for today!"
  (with the usual celebration sound and vibration) and offers "10 more" for keen students; extra
  cards schedule normally. A review session over all decks is complete (and earns its session XP
  under the usual rules) when the cards offered today are done, the daily 20 plus any "10 more",
  not when the whole backlog is (F11b; the session stores `extra_cards`, migration 0032). Cards past the cap stay due and roll to the next day with no penalty
  and no overdue message: SM-2 sets the next gap from the card's own interval, never from how late
  it was reviewed, so a held-back card is not treated as forgotten. The parent stats show no
  flashcard backlog today (the API returns `backlog` for a later parent view). Implemented in
  `packages/core/src/card-limit.ts` and `apps/api/src/learning/card-limit.ts`.
- Implemented: `packages/core/src/spaced-repetition.ts`, `packages/core/src/mastery.ts`.
- **Turning a card (F7, owner):** tap the card, or press Space or Enter, to turn it either way as
  often as you like. Turning it back to the question never counts as another try and never
  changes the rating; the rating buttons stay once the answer has been seen. The answer face is
  empty until the answer is revealed, and each new card starts on its question with no turn, so
  the next card's answer never flashes while the card turns.
  The card and the rating buttons are named by the words they show (F8b, WCAG 2.5.3 Label in
  Name): the card reads its showing face, with "Turn over to see the answer" (or "Turn back to
  the question") as its description, and a rating reads, for example, "Good 1 day".
- **Explain (F7, owner):** on the answer side, "Explain" walks through the item's verified
  content one step at a time ("Next step", "Back", ending on the answer): its worked steps, else
  its inline mark scheme, then its `back_formula` and each condition, then the answer, then its
  verified `explanation` as a final "Why" step (enough on its own for a button). No AI-made explanation
  (CLAUDE.md rule 7). Cards without such content, and the student's own cards, have no Explain
  button. Implemented in `packages/core/src/flashcard-explain.ts` (`explain` on each card).
  F21 (owner, 2026-11-27): Explain sits on the turned-over card face, in its bottom corner (its own
  button, 44px tap target, beside the card's turn control rather than inside it), so revealing the
  answer moves nothing below the card: the rating buttons take Show answer's place. The card is as
  tall as its taller face before and after it turns. The topic shows once, in the deck header (not
  again on the card).
- **Multiple choice cards (F20, owner bug, 2026-11-27):** a card made from a multiple choice
  question (a missed lesson question) carries its options and right answer (`options`,
  `answerOption`), because its prompt ("Which of these…") makes no sense without them. Its front
  shows the choices as buttons, with no Show answer; tapping one is the answer: the card turns
  over to "Right!" or "Not quite. The answer is:" and the right option, and "Next card" saves the
  rating from it (right Good, wrong Again). Plain recall cards keep Show answer and self-rating.
  A guard test checks every served card from a multiple choice question has its options.

## School reports (workstream SR1, owner request 2026-12-30)

- A parent adds a child's report from Parent home → **School report**
  (`/parent/school-report/:studentId`), from a photo, a screenshot or a PDF, or by typing it in.
  Typing is offered at every step.
- **PDFs** are turned into a picture on the parent's device, and the PDF itself is never sent. With
  more than one page the parent turns to the page with the grades; only that page is read, and the
  covering starts again on each page. A PDF with a password can't be opened: the app says so.
- **Covering comes first.** The parent cuts off the top and bottom and can black out other areas.
  "Read the grades" works only after they tick that all names and the school are covered; changing
  the cover clears the tick.
- **The parent checks everything.** What AI read fills the form (date, effort scale, and subject,
  grade now, target and effort per row) and nothing is saved until Save. A report needs a date that
  is not in the future and at least one subject with a grade, target or effort score; at most 30.
- The photo is never stored. Saved reports are listed newest first and can be removed ("Yes, remove /
  Keep it"). Both parents can see, add and remove them; adding and removing shows in Family activity.
- Reports are for parents only, are not shown to the child, and never change predicted grades or
  target grades.
- API: `GET`/`POST /v1/students/:id/school-reports`, `DELETE …/school-reports/:reportId`,
  `POST /v1/students/:id/school-report-reading`.

## Statistics dashboards (workstream K)

Two read-only dashboards built from data the app already holds. No new personal data is collected.
Mockups: screens 19 (student) and 20 (parent).

On a phone the panel scrolls into view above the bottom bar when it opens and on each step
(F7b), instantly under reduced motion.

### Student: My stats (`/progress`, from "My progress" on the Me page)

- Opens with one thing that got better (PL10): the subject that rose most, or else more answers
  right. Never time, XP or number of questions, and nothing at all when nothing rose.

- Period toggle: **Week** (Monday to Sunday, UK time), **Term** (weeks of the current term),
  **Year** (school year, September to August).
- Headline tiles: XP, questions answered (and how many correct), accuracy, current streak. Each
  tile has a short note comparing with the previous period.
- One bar chart of XP per day (Week), per week (Term) or per month (Year). The goal line is the
  daily goal (Week) or the weekly goal (Term); Year has no goal line. Tap or hover a bar for its
  value; every chart also has a table view for screen readers.
- Mastery by subject: the average of that subject's topic mastery scores (0 to 100), with the
  change over the period.
- Personal bests: longest streak, most correct answers in a row, best week of XP.
- Level progress bar (levels from `REWARDS.md`).
- Kind framing: the student view shows gains and "same", never red or "worse" wording. Drops are
  visible to the parent and in the student's topic list, not called out here.

### Parent: stats dashboard (parent portal)

- Student switcher; one child at a time. Parents see only their own children.
- Headline tiles for this week: active study time (with change on last week), plan sessions kept
  (done of planned), accuracy, streak.
- **Something kind to say** (PL15): one line a parent could use, from what the page already shows:
  the weak spot that has risen most in 4 weeks, or else the subject. About the learning only, never
  time, XP, streaks or habits, never a drop, and no card when nothing has risen. The student's
  Settings list says their parent gets it.
- Study time for the last 8 weeks as one bar chart with the weekly plan as a dashed line.
- Subjects table: mastery (average of topics), predicted grade and target (with "on target" or
  how far below), change in mastery over the last 4 weeks.
- Weak spots: the three weakest topics, 4 weeks ago and now.
- **Worth a look together** (K11): topics holding learning points the child has missed on
  several review-ladder visits across days (flagged by F5's `worthALook`), one row per topic
  with how many points, and "Learn it first" where the topic has checked lessons. Wording:
  "These have been tricky for a while. A chat or a look with their teacher may help." No card
  at all when nothing is flagged. Parent only: never on the child's My stats.
- Effort scores from the latest school report that has any, on the school's own scale, with the
  report's date and a link to add or see reports.
- Rewards (workstream K10, owner request 2026-11-25): every parent-set reward for the child with
  its progress bar, and add, edit and remove right on the dashboard ("Add a reward", "Edit",
  "Remove" with a "Yes, remove / Keep it" step). It uses R's editor (`ParentRewardForm`) and
  routes (`apps/api/src/routes/rewards.ts`), so the checks and the two-parent activity log are the
  same as on the rewards page; given rewards can no longer be edited or removed. With none yet:
  "No rewards yet" and "Add a reward".
- Healthy habits: sessions in quiet hours, days at the daily limit, rest days taken.
- AI marking allowance (workstream K9, owner decision 2026-11-25): the per-child monthly cap shown
  as a percentage used ("12% used this month") and "Resets on 1 <next month>"; at 100%, "This
  month's AI marking allowance is used up. It resets on 1 <month>." Families never see money,
  spend or cost for AI. The month is the cap's own calendar month (UTC, `monthStart` in
  `apps/api/src/ai/gateway.ts`). The percentage is rounded down, so 100% only shows once it is
  really used up (`aiAllowance` in `packages/core/src/stats-allowance.ts`). No money leaves the
  API to a family client: the dashboard carries `aiAllowance` (`percentUsed`, `usedUp`,
  `resetsOn`), `GET /v1/students/:id/ai-usage` returns `allowanceUsedPercent`, `usedUp` and
  `resetsOn`, and the family data download shows each AI call's `allowanceUsedPercent` instead
  of its cost. The raw cost stays in the database and operator routes only.
- Recent activity: the last 10 events (lessons, flashcards, papers, homework marked, plan edits).
  No free text written by the student is shown.
- **Save as PDF**: made in the browser, nicknames only, nothing stored on the server.

### Motion on the stats pages (K5, owner 2026-11-26)

- Every stat tile number counts up from 0 to its value, and the bar charts and progress bars
  grow in (bars from the baseline, progress bars from the left). About 700ms, ease-out, a
  stagger of 60ms or less, the whole set within 1 second.
- Each runs once, the first time it comes into view; never again on a re-render, refetch or
  new period (switching Week, Term or Year shows the new values at once, with no second settle
  sound). A value that changes later shows at once. On the parent dashboard each child's
  dashboard animates once.
- Reduced motion (the device setting; the app has no motion setting of its own): no animation,
  final values at once. Printing (Save as PDF), even mid-count, shows the final numbers and
  full bars.
- Screen readers only ever get the final value (the moving digits are hidden from them), with
  no live announcements. Digits use tabular figures and keep the final width, so nothing shifts,
  and every frame is formatted like the final value (%, "1 h 20 min", "3 of 4").
- Sound: the parent pages are silent. On the student's My stats, one soft "settle" sound and
  vibration (`ringFill`, in the active sound pack, respecting mute) when the counts finish;
  never per digit, and none with reduced motion.

### Rules for the numbers

- **Active study time** counts time between answers in a session; a gap of more than 5 minutes
  ends the session and the gap is not counted. Time past the student's daily limit is not counted.
- **Accuracy** is correct answers ÷ marked answers in the period (part marks count as the
  fraction earned). Unmarked or "check with your teacher" answers are left out.
- **Plan kept** is sessions completed on their day (or the day they were moved to) ÷ planned
  sessions. Before the study plan exists it shows "No plan yet".
- Panels with no data (no school report, no parent reward, no plan) show a short "Not set up yet"
  line with a link to set it up, never zeros.
- All periods use the family time zone (default Europe/London). Time is injected in tests.
- The student can see, in Settings, exactly which stats their parent can see (Children's Code
  transparency).
- Charts follow one style: single violet series, one axis, a dashed reference line where there
  is a goal or plan, values in tooltips and a table view, and no animation with reduced motion.
- **Terms** (until real term dates are entered): autumn 1 September to 31 December, spring
  1 January to 31 March, summer 1 April to 31 August. The school year runs 1 September to
  31 August (August counts in the year just ended); the Year chart has 12 months.
- **Goal lines**: daily goal 50 XP (Week); weekly goal 250 XP, 5 days of the daily goal (Term).
- **Daily limit**: each student's own limit for that day (see "Daily limit (wellbeing)").
- **Subject mastery** averages the topics the student has practised; the change replays topic
  mastery from the marked answers at the start of the period (student) or 4 weeks ago (parent),
  counting topics not practised then as 0. Weak spots are the three lowest practised topics.
- **Healthy habits** are for this week: sessions that start in the reminder quiet hours (night or
  school hours, as set by the parent), days past the daily limit, and finished days with no study.
- **Recent activity** groups back-to-back answers of one kind and subject (gaps up to 5 minutes)
  into lessons, tests, starting tests and flashcard practice. Flashcard reviews show only each
  card's latest review (that is all that is stored).
- The level bar and parent-set rewards come from the rewards progression (workstream R), read
  through R's read-only `rewardsProgress` (`apps/api/src/stats/reward-adapters.ts`), so the
  numbers match the Rewards page and reading them never uses up the student's "New!" rewards. Parent-set
  rewards are listed not-yet-given first, without the note to the student.
- **Target grades** (workstream K8; owner decision 2026-11-25). Each subject has two targets, both
  goals to reach for:
  - the **parent's target**, set or cleared by either parent in the "Target grades" panel of the
    parent stats dashboard. The latest change wins, and each change goes in the family activity
    log as an important change ("changed {child}'s target grades");
  - the **child's own target**, set or cleared by the child on My stats. It is not logged as a
    change for the parents.
  - The child sees both side by side on My stats; the parents see both in their panel, and the
    subjects table shows the parent's target. When they differ the tone stays encouraging: no
    red, "fail" or "below" styling or wording.
  - Both must be on the subject's grade scale for its board and tier, best first. A scale is a
    regulated fact, so it is offered only where its official citation is stored
    (`packages/core/src/target-grades.ts`, `GRADE_SCALES`). Scales are cited from Ofqual on
    gov.uk (Open Government Licence), never from exam board text (owner ruling, Q8). Today that is
    GCSE Maths on Pearson Edexcel: higher tier 9 to 3 and U, foundation tier 5 to 1 and U, and 9 to
    1 and U while the tier is not chosen (Ofqual GCSE qualification-level conditions, Condition
    GCSE3.1; GCSE maths subject-level conditions, tiering paragraphs 4 and 5). Other subjects and boards, and every A-Level,
    say "not available yet" until their scale is cited.
  - A double-award subject (GCSE Combined Science; content `award: "double"`, lead ruling
    2026-12-09) takes the paired scale on every board (`AWARD_GRADE_SCALES`): all 17 grades from
    9-9 to 1-1 and U while the tier is not chosen, foundation 5-5 to 1-1 and U, higher 9-9 to
    4-4, 4-3 and U. Cited to Ofqual's qualification-level conditions ("Specified levels of
    attainment for GCSE double award qualifications") and its Combined Science subject-level
    conditions (awarding of grades in each tier, paragraphs 6 and 7), read on gov.uk 2026-12-09.
  - Changing a subject's board or tier (parent in Parent home, or the child turning Not sure into
    a value in Settings > My subjects) clears either target that is not on the new scale, for
    example a 9 when the tier becomes foundation; a target still on the scale is kept.
  - Kept with the child's courses (`enrolments.parent_target_grade`, `student_target_grade`) and
    in the family data download.
  - API: `GET /v1/students/:id/target-grades` (each enrolled subject, both targets and the grades
    they can take, or `grades: null`); `PUT /v1/students/:id/target-grades/:subjectId` (parent's
    target) and `PUT /v1/student/target-grades/:subjectId` (child's own), each `{ targetGrade }`,
    null to clear, 422 `grade_not_on_scale` or `no_grade_scale`. Student stats carry `targets`.
- Panels not built yet (study plan, predicted grades) come from
  adapters in `apps/api/src/stats/adapters.ts` that return null and show "Not set up yet".
- Implemented: `packages/core/src/stats.ts` (pure functions) and `stats-schemas.ts` (shared
  schemas); API `GET /v1/student/stats?period=week|term|year` (student device),
  `GET /v1/students/:id/stats?period=…` and `GET /v1/students/:id/dashboard` (parent, own children
  only); web `apps/web/src/features/stats/**` (`/progress` My stats, `/parent/stats` dashboard,
  "What your parent can see" in Settings).

## About page, policies and feedback (workstream L)

### About

- Reached from Settings (student and parent) and from the footer of the sign-in page.
- Shows the app version (`VERSION`, for example `00.04.012`), environment (development, staging
  or live), build date and short commit id, all injected at build.
- **What's new**: the plain-English changelog. Each version lists the lines from its
  `### What's new` subsection in `CHANGELOG.md`, newest first; versions without one are hidden.
  The newest five lines show first, with a "Show all" button for the rest (2026-12-29).
  The technical changelog stays on GitHub.

### What's new for you (W10, owner approved 2026-12-15)

- A student page in the Me area (`/settings/whats-new`, the "What's new" tile on Me) with two
  sections. **New challenges**: topics in the student's study subjects (interest subjects are left
  out) with questions that became servable since the student last opened the page, or since they
  joined if they never have; newest first, at most 10, each with a "Try it" button that opens the
  topic. With none, it says "Nothing new in your subjects yet. New questions will show up here."
  **App updates**: the newest five `### What's new` lines of this build (About keeps the full
  list, linked as "All updates").
- A small dot on the Me button in the main navigation (seen on Home; no new panel) when there are
  new challenges, or when an app update was released on a later day than the student's last look.
  The Me link's name then ends "something new for you". Opening the page marks everything seen and
  clears the dot.
- Only the time the student last opened the page is stored (`students.whats_new_seen_at`), never
  what they looked at, and nothing is shown to anyone else. When a question became servable is
  `items.servable_since`, set by content sync when an item becomes verified (kept while it stays
  verified, cleared when it stops); questions verified before W10 count as long servable.
- Links to every policy in `docs/LEGAL.md`, the open-source licences used by the app (generated
  at build) and "Report a bug" / "Send an idea".
- **Content credits** (decision 0013, L17): "Contains public sector information licensed under the
  Open Government Licence v3.0.", word for word, with the licence linked (new tab), for the quoted
  DfE subject content; and "Exam board specifications are referred to by section number only.
  Their text is not copied."

### Policies

- One page per policy at `/legal/<name>`: the plain-English summary first, then the full text
  behind a "Read the full text" heading on the same page (not hidden), then the change history.
- Reachable without signing in. Printable. No tracking.
- The young people's notice (`/legal/privacy-for-young-people` and `/welcome/privacy` after linking)
  uses a friendly view: "The short version" as 6 icon cards, then one card per part with its 2 to 4
  key points always visible and "Read more" (a button with `aria-expanded`) for the full text;
  "Expand all" at the top; printing shows everything. Original SVG icons and Pip (with a padlock at
  the top, waving at the end). Cards slide in on scroll and parts open smoothly; no motion under
  reduced motion, and text is never faded (contrast stays AA). No "Was this clear?" vote: the
  feedback table has no place for a yes/no answer and a notice version without a migration.

### Feedback and bug reports

- **Bug icon:** a small bug button is on every screen, never covering content: in the student app
  it sits in the top row beside Get help and the sound button, and on parent screens in a top row
  of its own; in a lesson or puzzle it sits at the end of the lesson's own header row (beside
  Pip; the row wraps at 320px with text at 200%), or in the layout's Pip row when a lesson screen
  has no header of its own, so it never floats over a question, answer box or puzzle (lead's
  request, 22 Dec; `e2e/tests/lesson-bug-button.spec.ts`); the lesson's header sits outside its answer form, so sending a
  bug report never submits or re-sends the answer (Codex on #1096); a puzzle's own button styles
  apply only below its header, so Pip and the bug button look the same in every puzzle as in an
  ordinary lesson (`e2e/tests/puzzle-header-buttons.spec.ts`); on every other screen
  (welcome, About, feedback, adding children) it sits in a top row of its own too, never floating (2026-12-29). It is hidden during timed papers and Test mode
  questions. It opens the bug report
  sheet straight away, with the current screen filled in. Students can turn the icon off in
  Settings.
- When the lead's triage, or the operator, confirms a student's bug, the student is told in the app and earns the Bug
  Hunter rewards in `REWARDS.md`.
- Operator triage (`/admin/feedback`) has **Confirm bug** and **Duplicate of…** (an earlier
  confirmed report) for bug reports. Each report can be confirmed once. Rules:
  `packages/core/src/bug-hunter.ts`; a week is Monday to Sunday, UK time; the 3-a-week cap counts
  full and duplicate rewards, and past it the student is thanked with no XP and no track step. The
  student sees the thank-you once (a toast on their next visit). Bug XP counts towards total XP,
  not the daily goal or streak. The button's on/off setting is per device
  (`revisionden.bugButton`). Built in L7.
- **Lead's triage (L14).** Owner ruling, 2026-11-27: "Confirm is an automated process by you [the
  lead] if you see a genuine issue that needs fixing." The lead confirms, marks duplicate or marks
  Not a bug with a scoped triage token (`/v1/triage`, `docs/PRIVACY.md`) through the same code and
  rules as the operator, giving a reason (at most 300 characters) each time. The operator can undo
  a triage outcome for 7 days in AppDeck (`tickets/{id}/undo-triage`): the reward is taken back and
  an undone Not a bug no longer rests the bug button. Dev and staging only until the owner approves
  production.
- **Bug button rest (L13, owner request 2026-11-27):** operator triage also has **Not a bug** for
  bug reports (outcome `not_a_bug`, closed as will not fix, no reward). Only reports sent as a bug
  and marked Not a bug count; ideas, "confusing", content reports and unreviewed reports never
  do. 3 Not-a-bug outcomes within a rolling 14 days rest the student's bug button for 7 days from
  the third; the 3rd rest within 90 days removes it. The outcomes behind a rest don't count
  again. Rules and numbers: `packages/core/src/bug-button.ts`. The server enforces it
  (`GET /v1/student/bug-button`; `POST /v1/student/feedback` with kind `bug` answers 403
  `bug_button_resting`; other kinds still work). The app hides the icon and Settings shows a kind
  note ("The bug button is taking a rest until …"); Settings can't switch a removed button back
  on. Parents see a note on Parent home and can switch it back on (`POST
/v1/students/:id/bug-button/on`); so can the operator from the ticket (AppDeck, audited). Get
  help, Ask a parent and every safeguarding route are never hidden by this.
- **Tester accounts (L13, owner 2026-11-27):** an operator-console flag on a student (`tester`,
  default off, audited `student.tester`; never hard-coded). A tester's bug reports are fixed as
  normal, but Confirm and Duplicate give no XP and no Bug Hunter step (the outcome is still
  recorded), and their Not-a-bug outcomes never rest or remove the bug button. `/admin/feedback`
  tags their reports "Tester".

- Kinds: **bug**, **idea**, **something confusing**, **other**. (Mistakes in a question keep
  using "Report a problem" on the item, which quarantines it: one report per family per item
  version, and at most 20 a day per family hide an item for everyone; past that a report is kept
  for triage and hides the item for that family only (F34).) Also, from the interactive lesson
  pilot only, the one-tap **lesson_helped** / **lesson_not_helped** ("Did this help?"), which
  carry the item and no text and do not count towards the 5 a day (W8).
- Optional text up to 500 characters. Before saving, the same checks as the AI privacy filter
  run: email addresses, phone numbers and the student's nickname are refused with a friendly
  "please leave out personal details" message.
- Optional "include device details": off by default for students, on by default for parents
  (Children's Code high-privacy default; lead decision 2026-11-24), either can change it: app version, screen,
  route, browser family, screen size and online/offline. From a lesson or the Cards tab it also
  names the question or deck card on screen by its content id (F16: an id only, never its text,
  never a student's own card), so the content team can find it. It also says how the screen
  looked (F16): look, light or dark, pattern, pixel density, pinch zoom and text size against
  16px (never the reading tint, dyslexia-friendly font or colour-blind colours: L ruling, notice
  1.11), so a layout or touch bug can be reproduced. If a screen showed a problem code in the last 15 minutes (F18: an error's "RD-…" from any
  `<ErrorRef>`, or a passkey or phone sign-in code), the form shows it as its own item, "Problem
  code: …", apart from device details (owner, 2026-11-27: "Parents auto, kids one tap"; notice
  9.2a): a parent's report includes it unless they tap Remove; a student sees an "Include it" tick,
  off until they tap it, and ticking it sends only `{ lastProblem }`, never the device details with
  it. A newer code replaces it, and signing out forgets it. Sending the bug report does not send the
  error report: that still needs the "Send error report" tap (owner, 2026-11-27). Never IP
  address, location or contacts.
- Students can send feedback; the form tells them their parent can see it. Parents see their
  family's feedback and its status in the parent portal.
- Stored in a `feedback` table (family id, sender role, kind, text, device details, status). The
  operator sees and triages it at `/admin/feedback` (operator role from configuration, not from
  an email in code). Status: new, looking into it, fixed, will not fix; the sender sees status
  changes.
- Device details never include reading comfort or colour choices (reading tint, dyslexia-friendly
  font, colour-blind friendly colours): they could hint at a health condition or a learning
  difference (L12 ruling, 2026-11-26; solicitor to confirm). Display details that are allowed:
  the active look name, light or dark mode, page and pinch zoom, pixel density, high contrast on or off and background
  pattern on or off (privacy notice 9.2, version 1.11).
- Never sent automatically to GitHub (the repository is public). The operator may copy a report
  into an issue by hand, without any text that could identify the family.
- Rate limit 5 in any 24 hours per sender (each student, each parent sign-in). Deleted 12 months
  after it is closed (fixed or will not fix), by the daily clean-up. The operator is any parent
  whose sign-in email is in `OPERATOR_EMAILS`; anyone else gets a 404 from `/v1/admin/feedback`.
- Until real parent and student sign-in is wired in the web app, the form sends as the student when
  the device has a chosen student, otherwise as the parent.
- Implemented: `apps/api/src/feedback/`, `apps/web/src/features/{legal,about,feedback}/`; tables
  `feedback` and `policy_acceptances` (migration 0005).

## Family data: export, clean-up and inactive accounts (workstream B2)

- **Export:** "Download your family's data" in the parent area (the family list in onboarding)
  downloads `GET /v1/export`: one JSON file with the parent's sign-in email, provider account id,
  policy confirmations, the family, and for each of that parent's own children the profile and
  every record (courses, devices, answers, mastery, exams, reports, plans, rewards, streak, daily
  XP, starting tests, flashcards and flashcard sessions, the review ladder, reminders, AI usage, parent-set rewards), plus the family's
  feedback and question reports. Secrets are left out (session and link-code hashes, passkey keys
  and credential ids, push keys). Never another family's data.
- **Activity:** any parent or student request marks the family as used (`families.last_active_at`,
  written at most once an hour).
- **Inactive accounts:** a family nobody has used for more than 12 calendar months is deleted by
  the daily clean-up, with its students and all their records and the parents' sign-in
  records. A sign-in that never became a family is deleted 12 months after it was made.
- **Warning:** the parent area always says the date the account will be deleted if nobody uses it.
  If the family comes back after 11 months or more without use, the parent area shows a warning
  with the date it would have been deleted (for that visit: until the next hourly activity
  write). No emails are sent.
- **Clean-up** (once a day, 03:17 UTC; production only): expired device link codes, student sessions, parent sessions,
  passkey challenges and sign-in checks are deleted.
- **Sign-in tokens:** the Google or Microsoft access, refresh and ID tokens are never kept.
- Implemented: `apps/api/src/cleanup.ts`, `apps/api/src/routes/{family,export}.ts`,
  `apps/api/src/auth.ts`, `apps/web/src/features/family-data/`; migration 0006.

### Error reports (workstream I)

- Every error that shows a reference code (`RD-XXXXXX`) also shows **Send error report**. One tap,
  no typing; then "Thanks, we're on it." If it cannot be sent, the button stays to try again.
- The report is anonymous: the code, the screen and the failing API path (ids replaced by
  `:id`), the status, the app build, the browser family, online or not, and the time. Never the
  nickname, ids, free text or answers (`POST /v1/error-reports`, strict schema).
- One stored report per code; rate limited (30 a minute per address); deleted after 90 days.
- The operator sees them grouped by screen, API path and status at `/admin/feedback` (filter
  "Error reports") and from `GET /v1/admin/error-reports?since=…` or
  `DATABASE_URL=… node scripts/error-reports.mjs`. The API logs a line with the same code, so a
  report matches the API's own error line.

## Sound effects (workstream U)

- Short, original sounds made in the browser with the Web Audio API (no audio files, no
  third-party sounds). Playful but not childish: soft, musical, under half a second for taps.
- Events: tap (subtle), correct, wrong (gentle, never a buzzer), part marks, submit, results
  reveal, streak day met, level up, reward unlocked, gift sent or received, card flip, flashcard
  rating, plan session dropped, celebration, timer warning (one at 1 minute left).
- **Mute**: a quick mute button in the app header and a Sound section in Settings with on/off,
  volume, and a separate "tap sounds" switch (off by default). Saved per device. Sounds default to
  on at a medium volume except tap sounds.
- On iPhone and iPad, sounds follow the silent switch where the browser allows it
  (`navigator.audioSession.type = "ambient"`). No sound plays before the first tap (browser rule)
  or while the app is in the background.
- **Test mode**: no correct or wrong sound before the student submits; the reveal plays once for
  the whole set. Timed papers play only the timer warning.
- **Reward sounds grow with the reward** (product owner, 2026-11-25). Bigger rewards sound
  bigger, and there is enough variety to stay fresh over five years:
  - Four tiers follow the reward's rarity (`REWARDS.md`): **common** (a bright chime, about
    0.5 s), **rare** (a two-part motif, about 1 s), **epic** (a rising run with shimmer, about
    1.5 s) and **legendary** (a short fanfare with harmony and a low hit, at most 3 s).
  - Each tier has at least **4 variations**; the same one never plays twice in a row (randomness
    injected, so tests are repeatable).
  - **Ladders climb:** each step of a milestone ladder (for example streak 7, 30, 60, 100 … 1,000
    days) plays its tier's sound a step higher and a little fuller than the step before, so the
    100-day streak sounds bigger than the 30-day one.
  - **Levels:** the level-up sound rises gently every 10 levels; every 10th level plays the rare
    sound; prestige stars play legendary.
  - **Year chapters** each have their own sound colour (a different synth voice), so Year 11
    rewards sound different from Year 9; the GCSE and A-Level finisher sets get unique fanfares.
  - Several rewards at once play only the biggest one, once (never a pile-up), after the lesson's
    own result sound.
  - Legendary sounds can be skipped with a tap; all reward sounds follow mute and volume, and never
    play in Test mode before submit.
- Sound is never the only signal: every sound has a matching visual. Reduced motion does not mute
  sound, but animation sounds play at half loudness and vibrations are shorter (U6).
- **Style sounds and haptics (U6, owner rule: "All animation should have an appropriate movement
  and sound").** Every animation fires one feedback event: `buttonPress`, `cardFlip`, `correct`,
  `wrong`, `combo` (step 1–6), `xpTick`, `ringFill`, `rewardWobble`, `rewardOpen`, `rewardUnlock`,
  `setComplete`, `levelUp`, plus `homeEnter` (Home entrance, once per visit), `nodePop` (topic
  nodes popping in on the map), `locked` (tapping something locked) and `stylesUnlocked` (U7: the
  one-off moment the starting test unlocks three styles together; one special reveal, the same in
  every style, at most 3 s, never in Test mode before submit), and U8's `goalHit` (daily goal
  ring completes), `nodeComplete` (a topic node completes), `pageTransition` (a soft whoosh
  between screens, no vibration), `particleBurst` (synced with J's particle bursts; waits for
  submit in Test mode) and `prizeBox` (one prize popping out of the prize box, `step` 1, 2, 3...
  climbing) (`useSound().emit(event)`). Each plays the active effect style's sound and
  a vibration pattern. One sound pack per style, synthesised with Web Audio (no files): Sticker Book
  (paper peel, slap, stamp, pencil tick), Pop Burst (bubbly pops, jelly boings), Starlight
  (chimes, shimmer, soft swells), Comic Pop (punchy low-passed squares, whooshes, POWs), Garden Grow
  (soft woodwind and chimes), Pixel Arcade (chiptune arpeggios) and Doodle Diary (pencil scratches,
  page flips, biro clicks, a rubber squeak for locked, a scribble flourish for unlocks), matched to
  J's mockup previews (U6c). Square waves only in Comic Pop and Pixel Arcade, always low-passed
  (2800 Hz) and under the loudness cap; "wrong" stays a soft sine or triangle in every style. The
  default is one value, `DEFAULT_STYLE` in `features/sound/feedback/styles.ts` (Doodle Diary,
  owner-approved; Sticker Book is now an unlockable style like the others). Unknown styles use the default. Style
  ids: `sticker-book`, `pop-burst`, `starlight`, `comic-pop`, `garden-grow`, `pixel-arcade`,
  `doodle-diary`. U7 (owner-approved 2026-11-26) adds three styles
  unlocked together by the starting test, never labelled by gender: Petal Glow (`petal-glow`,
  music-box bells and petal swishes), Turbo Drive (`turbo-drive`, low thumps, clicks, whooshes and
  power-fifth stabs) and Rainbow Parade (`rainbow-parade`, bright major-scale colour runs). J's style system calls
  `useFeedbackStyle(styleId)`. Older `play()` calls for tap, correct (combo when it has a step),
  wrong, card flip, celebration, level up and reward unlocked follow the style too; the rest keep
  the main bank, and reward tiers (U4) keep their own sounds but add the matching vibration.
  - Juice (U8, owner 2026-11-26: "more exciting sounds, lots of pops & whizzes"): each style has
    a flavour of pops, whizzes, sparkles, fizz and a whoosh (paper pocks for Sticker Book, coin
    pops for Pop Burst, glassy chimes for Starlight, POW blips for Comic Pop, seed pops for
    Garden Grow, chiptune blips for Pixel Arcade, pencil taps for Doodle Diary, bubble pops for
    Petal Glow, click-thumps for Turbo Drive, colour pops for Rainbow Parade), layered on correct
    (pop and sparkle), combo (a rising whizz that climbs with the step), set complete and level
    up (whizz up, then a pop cascade) and the prize box (rattle, big POP, rewards popping out).
    Pops vary their pitch by up to 3% either way so repeats never sound robotic; combos and
    prize pops climb exactly a whole tone per step. Same rules: mute, first tap, Test mode,
    throttling (bursts 60 ms, prize pops 50 ms, page whooshes 150 ms), similar loudness.
  - Vibration: a light tick for presses and flips, a double pulse for right answers, a rising rhythm
    for combos and a longer pattern for unlocks, set complete and level up; a light tick for the
    Home entrance and one short buzz for a locked tap; none for fast ticks or map nodes popping in.
    Sticker Book feels crisp, Pop Burst bouncy, Starlight soft and long, Comic Pop strong and
    snappy, Garden Grow gentle, Pixel Arcade short rapid blips, Doodle Diary light pen taps.
  - Settings: a **Vibration** switch next to Sound, on by default, saved per device
    (`vibration` in `revisionden.sound`). It works on its own: muting sound does not stop vibration,
    and turning vibration off does not mute sound.
  - Limits: the same tick sounds at most every 70 ms (XP, map nodes) or 90 ms (ring fill), presses
    every 40 ms,
    and no more than 10 feedback sounds a second; vibration needs 100 ms between buzzes and at
    most 4 a second. Nothing plays or vibrates before the first tap; mute, volume, tap sounds and
    the Test mode rule all apply.
  - Devices: vibration uses `navigator.vibrate` where it exists (Android browsers). iPhone and iPad
    browsers and Home Screen apps have no Vibration API, so there is no vibration there and the
    Settings switch says so; there is no workaround. The module (`features/sound/feedback/haptics.ts`,
    `HapticsDriver`) is the plug-in point: a native wrapper (for example Capacitor or React Native)
    could later pass a driver that uses the platform's real haptics on iOS and Android.
- Volume levels (master gain): low 0.12, medium 0.25, high 0.45. Settings key on the device:
  `revisionden.sound`; if the browser cannot save, the choice still applies until the app closes.
  The Settings section has a "Play a sample" button and Common, Rare, Epic and Legend reward
  samples (each tap plays another variation). The starting test timer turns orange at
  1 minute left, alongside the warning sound. Screen readers hear it too (F14): a polite live
  region says "One minute left." once and "Time is up." at the end. It belongs to the whole page
  (F14b), so it stays mounted from the test to the results and is still read when the results
  come back at once. The visible clock stays `aria-live="off"`, so it never reads every
  second. The 5-minute limit can be extended (F17, owner decision 2026-11-27, WCAG 2.2.1
  "extend"): in the last minute a "More time" button sits by the clock and adds 2 minutes, up to
  10 times; each use is announced ("2 more minutes added.") and the next last minute warns again.
  The intro says so. The limit is kept in the app only (the API does not enforce it).
- Implemented: `apps/web/src/features/sound/**` (`SoundProvider`, `useSound().play(event, { mode })`,
  `MuteButton`, `SoundSettingsCard`, the synthesised sound bank in `bank.ts`, the Test mode rule in
  `events.ts`), with one-line `play()` calls in lessons, the starting test and flashcards. Reward
  sounds (U4): `rewardSounds.ts` (which sound: tier, step, voice, fanfare, biggest, variation),
  `rewardBank.ts` (synthesis) and `<RewardSound rewards={newlyEarned} />` on the Rewards screen.
  Prestige stars play legendary even where the catalogue rarity is epic. Combo chime (U5):
  `play('correct' | 'partMarks', { step })` raises the chime a whole tone per step, clamped at 6
  (an octave); the lesson player passes `comboStep(combo - 1)`, so the first right answer is the
  plain chime. The wrong sound never changes. Gifts, plan and timed
  papers get their calls when those screens are built.

## App updates (installable app)

So nobody runs an old copy of the app for long after a deploy (decided 2026-11-25):

- Opening or reloading the app always fetches the newest page from the server; the offline copy
  is only used when there is no connection, and is replaced by the newest page each visit.
- Every build publishes its id at `/version.json` (version and commit). The app checks it when it
  starts, when it comes back to the foreground and every 15 minutes. When a newer build is
  deployed it shows "A new version of RevisionDen is ready." with a Refresh button.
- If an API reply suggests the app is out of date (an unknown route, or a reply in an unexpected
  shape) the app checks at once and, when a newer build exists, reloads by itself, once per new
  build, so it can never get stuck or loop. Without browser storage it only shows the banner.
- Implemented: `apps/web/public/sw.js`, `apps/web/src/pwa/updates.tsx`, `apps/web/vite.config.ts`.

## Add RevisionDen to this device (I6)

Owner request, 2026-11-25: a clear install button, not only a text link in Settings.

- "Add RevisionDen to this device": a short row in the Today strip of the child's topic map (J12b)
  and a card with Pip on the parent home. Both are part of the page, never a pop-up. Settings has
  the same entry as a button. "Not now" in either hides both.
- **Chrome, Edge and Android:** the app keeps the browser's install prompt (`beforeinstallprompt`)
  and shows it when the button is tapped.
- **iPhone and iPad Safari** (no install prompt): the button opens a sheet with three illustrated
  steps (Share, Add to Home Screen, Add), worded for an iPhone or an iPad. `/install` shows the
  same steps for the device in use (both, plus the Chrome and Edge way, on other devices).
- **Browsers that cannot install** (for example Firefox on a computer): no card or row; Settings links to
  `/install`.
- Hidden once installed (opened from the Home Screen, `display-mode: standalone`, or the
  `appinstalled` event), and for 30 days after "Not now" on this device (local storage
  `revisionden.installDismissed`).
- Implemented: `apps/web/src/pwa/{install.ts,InstallCard.tsx,IosSteps.tsx,installStore.ts}` and
  `apps/web/src/map/InstallRow.tsx`.

## Daily limit (wellbeing)

Requested by the product owner on 2026-11-25. One daily limit per student, in **active study
minutes** (the same measure as the stats dashboards: time between answers, gaps over 5 minutes not
counted).

- **Defaults** (a starting point, not a target): GCSE 60 minutes on school days and 90 at weekends
  and in holidays; A-Level 90 and 120. Exam season (from 6 weeks before the student's first exam)
  adds 30 minutes, if the parent agrees.
- **Hard ceiling** the app never suggests going past: GCSE 2 hours on school days and 3 on other
  days; A-Level 2.5 and 3.5. A parent may set a lower or higher limit by hand.
- **Parent control:** either parent can change the limit at any time (per day type) from the parent
  area. The student sees their limit and how much is left; they can always stop early with no
  penalty.
- **Suggestions, never pushes.** Once a week the app may suggest a change to the parent; it never
  changes the limit by itself.
  - **Suggest a small rise** (+10 minutes, at most once a fortnight) only when, over the last 2
    weeks, the student reached the limit on at least 4 days, accuracy in the last 15 minutes of
    sessions stayed within 5 points of the first 15, and they chose to keep going (not prompted).
  - **Suggest easing off** (−10 to −15 minutes) when accuracy drops by more than 10 points late in
    sessions (tiredness), sessions keep being abandoned part-way, or rest days are being skipped.
  - Suggestions say why in plain words ("Accuracy dips after about 40 minutes"); the parent accepts,
    changes or dismisses them. The student is told when their limit changes.
- **At the limit:** practice screens show "Great work today. See you tomorrow"; no XP, rewards or
  streak credit past it (the existing healthy-limits rule). Timed papers may finish past the limit;
  the limit then pauses other practice for the rest of the day.
- The XP reward cap (`DAILY_REWARD_XP_CAP`, 300 XP) stays as a safety net alongside the minutes
  limit.

How the rules are settled in code (workstream K7; the four judgement calls marked ✓ were confirmed
by the product owner on 2026-11-25):

- ✓ **School days** are Monday to Friday; other days are weekends and holidays. School holidays are
  not known yet (no term dates are entered), so for now holidays count as school days (see
  `project_memory/operations/contradictions.md`).
- **Exam season** runs from 6 weeks (42 days) before the student's first exam (`exams`, kind
  `exam`) to the day of the last exam.
- ✓ A parent may set any limit from 15 minutes to 6 hours per day type; a limit left unset follows
  the default for the student's level (Years 9 to 11 GCSE, 12 and 13 A-Level).
- **Reaching the limit**: the answer that takes today's active minutes to the limit, and anything
  after it, earns no XP (answers, test-mode combos and flashcard session XP; a flashcard session
  finished past the limit keeps its reward slot for another day). Mastery still updates.
  Every progress response carries `dailyLimit` (limit, used, left, reached) for the practice
  screens; the set-complete screen says "Great work today. See you tomorrow" when it is reached
  (or, as a safety net, at the 300 XP reward cap: `pastDailyCap` in `features/juice`). Timed papers may finish past the limit (`creditsPastLimit`; papers are not built yet).
- **Suggestions** are worked out at most once every 7 days, when a parent opens the daily limit
  panel, and wait there until accepted, changed or dismissed. Easing off: −10 minutes for one
  tiredness sign, −15 for two or more, never below 15 minutes. Signs: accuracy in the last 15
  minutes of sessions of 30 minutes or more is more than 10 points below the first 15; ✓ two or more
  starting tests left unfinished for over an hour (lesson sets are not recorded yet, so these are the sessions we
  can see stopped part-way); no rest day in the last two weeks. A rise (+10, both day types, never
  past the ceiling or below a limit set by hand) needs the limit reached on 4 of the last 14 days
  and late accuracy within 5 points of early accuracy; ✓ the app never prompts a student to keep
  going, so reaching the limit counts as their own choice. At most one rise a fortnight.
- The student sees today's minutes left on My stats, and a one-time notice when a parent changes
  the limit.
- **Two parents:** either parent can change the limit or answer a suggestion; the latest change
  wins. Each change (a saved limit or an accepted suggestion, not a dismissal) goes in the family
  activity log as "changed the daily limit", so the other parent is told.
- Implemented: `packages/core/src/daily-limit.ts` and `daily-limit-schemas.ts`; API
  `apps/api/src/daily-limit/` (`GET`/`PUT /v1/students/:id/daily-limit`,
  `POST /v1/students/:id/daily-limit/suggestion`, `GET /v1/student/daily-limit`,
  `POST /v1/student/daily-limit/seen`); the `daily_limits` table; web
  `apps/web/src/features/stats/DailyLimit.tsx`.

## Two parents (shared parent control)

Requested by the product owner on 2026-11-25.

- A family can have **two parent accounts with equal control**. The first parent invites the
  second from the parent area with a one-time link or code (valid 7 days); the second signs in with
  their own Google or Microsoft account (only their sign-in email is kept, as for the first).
- Both parents can do everything: add or remove children, settings, limits, focus, rewards,
  feedback, export and deletion. Deleting the whole family needs both parents to confirm (or one
  parent after the other is removed).
- A family activity log shows what changed and by which parent ("Parent 1", "Parent 2"; no names),
  and the other parent is notified of important changes (limits, children added or removed,
  rewards given, exports, deletion requests).
- Either parent can remove the other; the removed parent sees an in-app notice on next
  sign-in and loses access at once. Students see that two parents can view their progress.
- The privacy notice must list the second parent's sign-in email as data kept.
- **How it works (workstream B3):** "Invite a second parent" in the parent home gives a
  12-character code and a `/join?code=…` link (7 days, used once, stored hashed, 5 a day per
  family; joining is rate-limited like sign-in). The second parent signs in with their own account
  and joins; they become Parent 2 (or whichever number is free). A parent whose own account already
  has children or another parent cannot join until it is deleted. At most two parents.
- **Equal control:** every parent route works from the family, so both parents pass every guard.
- **Removing:** either parent removes the other ("Remove Parent 2"). The removed parent is refused
  at once (`403 removed_from_family`) and sees a notice in the parent home; after OK they start
  again with an empty family. Nobody removes themselves.
- **Deleting the family:** "Delete the family account" deletes everything at once when there is
  one parent; with two, it waits until the other parent confirms ("Confirm deletion") and either
  can cancel. Deletion removes every child's records and both parents' sign-ins.
- **Activity log:** every successful parent change is logged as "Parent 1"/"Parent 2" + what
  changed (children, subjects, avatar, devices, reminders, daily limit, rewards, export, invites,
  joining, removal, deletion). Important ones (children added or removed, limit changed, reward
  given, data downloaded, deletion asked or cancelled, parent joined or removed) count as new for
  the other parent until "Mark as seen", and are pushed to the other parent's devices once by the
  reminder cron (every 30 minutes, 06:30 to 20:30 UTC; not in UK nightly quiet hours, not after a day). Entries about a child go with
  the child; entries are kept 12 months.
- Implemented: `apps/api/src/routes/family-parents.ts`, `apps/api/src/family-events.ts`,
  `apps/web/src/features/parents/`; migration 0012.

## Friends league (workstream FL)

Owner decisions, 2026-11-26. Full design: `docs/FRIENDS_LEAGUE.md`.

- **Development only for now** (lead ruling, 2026-11-26): behind `FRIENDS_ENABLED` (dev only);
  in staging and production every friends route answers `404 friends_not_available`. It turns on
  in production only after L updates the notices and the owner's solicitor reviews them.

- Friends can come from other families. Off per child until a parent turns on "Allow friends".
  A child shares a one-time 8-character code in person; the friend types it and confirms; then
  one parent from **each** family approves (7 days). Codes: 48 hours, used once, hashed, 3 a
  day; 3 waiting requests; 5 wrong tries an hour per child, 20 a day per family; every failure
  says only "That code isn't valid".
- Friends see nickname, avatar, title and this week's league XP only. No chat or free text.
  Brothers and sisters join automatically when friends is on for both. At most 10 friends.
- League XP: reward XP from answers and flashcard sessions this UK week (Monday to Sunday);
  friends see totals up to the end of yesterday. Equal XP share a place; no XP has no place; a
  win needs 50 XP and someone else with XP; ties share the win.
- The child can hide from the league, remove, block or report (fixed reasons) a friend; parents
  can remove, block, unblock and add a private label (30 characters, no email or phone).
  Reports are seen by both families' parents.
- Implemented so far: `packages/core/src/league.ts`, `apps/api/src/routes/friends.ts`,
  `apps/api/src/routes/friends-league.ts`; migration 0030.
- Screens: the League page at `/league` (from a "Friends league" tile on Me, and a rank chip
  "You're 2nd this week" on Home, in place of "Friends league Soon" where friends are
  available; it moved from the Map header when Home landed); the parent
  Friends page at `/parent/friends/:studentId` (a "Friends" tile on the child's card). Code:
  `apps/web/src/features/league/`. Weekly wins and rewards come next.

## Me page (`/settings`, workstream W9, owner feedback 2026-11-26)

Owner: "The avatar/Me settings page is a little convoluted, and it doesn't allow customising your
own avatar." The page is now short enough for one phone screen (390 × 844):

- **Top:** heading "Me", the student's avatar (large) and nickname, and **Edit my avatar**. It opens
  the avatar builder (E's, reused as it is) in a sheet with Save and Cancel. Cancel, Escape or the
  close button ask "Throw away your changes?" (Keep editing or Throw away) if anything changed.
  Save sends the look with `PUT /v1/student/avatar`; the nav's Me avatar changes as soon as the
  server says yes. The API's only rule is that every item is unlocked (locked items need their
  reward); there is no parent approval and no rate limit. The nickname comes from
  `GET /v1/student/me`.
- **Then:** Get help (always the first link on the page), My progress, My rewards, Look and sound, More, as J15a button tiles: an icon over a 2–3 word label, no helper sentences (owner, 2026-11-26). Get help uses `tone="help"` (calm, no page transition).
- **Look and sound** (`/settings/look-and-sound`): Reading comfort, Appearance (theme), Effect style
  (students only; its picker is unchanged), Read aloud, Sound (with vibration).
- **More** (`/settings/more`): My subjects, Reminders, This device (install, Switch profile, Show
  the bug button), Parents (Parent home, Ask a parent), Feedback (send, yours, your family's),
  Policies and About, and What your parent can see. Links there are button tiles too (Switch profile,
  Parent home, Ask a parent, Send feedback, My feedback, Family feedback, Policies, About); the
  install button keeps its own control. Both sub-pages end with "Back to Me".
- A parent on `/settings` (no student on the device) sees no avatar header, and gets a Parent home
  tile on the main page as well as in More.
- Code: `apps/web/src/pages/SettingsPage.tsx`, `apps/web/src/features/me/` (`MeHeader`,
  `MyAvatarProvider` shared with the nav). Screenshots: `docs/design/w9/`.

## Get help (support resources)

Requested by the product owner on 2026-11-25.

- A **"Get help"** page for students, reachable from Settings (the Me page; first link on it). Also
  reachable signed out. Owner decision, 2026-11-26 (W7): students find Get help on Settings only,
  reached from the "Me" avatar item in the main nav; it is no longer in the student header or
  footer. (Was: Settings, the profile menu and the footer of every student screen.)
- It lists UK support services by topic, each with what they help with, how to contact them
  (tap-to-call `tel:` links, text numbers, web chat links) and opening hours where published.
  Topics: feeling low or anxious, exam stress, suicidal thoughts (urgent), bullying (including
  online), abuse or neglect, online safety and nude images, eating and body image, self-harm, drugs
  and alcohol, sexual health and relationships, LGBTQ+, young carers, grief, crime and victims,
  physical health (NHS 111) and emergencies (999).
- Services to consider (each must be confirmed on its own official website): Childline, NSPCC,
  Samaritans, Shout, Papyrus HOPELINE247, YoungMinds, Kooth, The Mix, Beat, Talk to Frank, CEOP,
  Childline and IWF Report Remove, Switchboard, Mind, Brook, Anti-Bullying Alliance, Kidscape,
  Carers Trust, Victim Support, NHS 111.
- **Verified facts only:** every phone number, text number, URL and opening time is copied from the
  service's own official page, with that URL and the date checked recorded in the data file. Any
  detail that cannot be confirmed is left out, never guessed. Rechecked every term; a test fails if
  an entry has no source or its check is older than 4 months.
- **Private:** nothing about visiting this page or tapping a link is recorded, logged, shown to
  parents or sent anywhere (no analytics, no feedback prompts, no activity log). The page works
  offline (cached) so a number can be found without signal.
- A **Quick exit** button takes the student straight to a neutral screen (the topic map) and replaces
  the page in history.
- At the top: "If you are in danger right now, call 999." Wording is warm, short and non-judgemental;
  it never asks the student to explain themselves.
- Parents can see the same page from the parent area, plus the NSPCC adult helpline for worried
  adults.

### How it is built (workstream W, 2026-11-25)

- Pages: `/help` (students, also signed out) and `/parent/help` (parent area; adds a "Worried about a
  child?" card with the NSPCC Helpline). Links: for students, a prominent Get help tile at the top
  of Settings (above everything else), reached from the **Me** item, the last item in the main
  nav (owner, 2026-11-26, W7). The student main nav is now Home, Learn (the map), Cards and Me
  (UX-1, 2026-11-27; Plan and Papers leave it while they are coming soon); Progress moved onto the Me page as "My progress", right after Get help, and Me is marked
  current on `/settings` and `/progress` (and their sub-pages); signed out, the public header; parents, parent home. History: W3
  added a header chip and a map tile, W5 removed the map tile, and W7 removed the student header
  chip and the footer heart link (the owner chose "Settings only" over keeping the footer heart).
  All use the shared link components; tapping them records nothing.
- Layout (W3, 2026-11-25): the "Quick exit" button sits in a bar that stays at the top of the
  screen while scrolling (sticky, padded for phone notches with `env(safe-area-inset-*)`, first
  control after the skip link). Topics are grouped into categories
  (`apps/web/src/features/help/categories.ts`): **Right now** (In danger right now, Thinking about
  suicide) is always first and always open; **Feelings and mental health** starts open; **Staying
  safe**, **Home, school and friends** and **Body and health** are collapsible (native
  `<details>`), each summary listing its topics. A "Find a topic" box filters by the words of the
  topics and their services; "In danger right now" always stays; a live status says how many
  topics match. The search is component state only: never stored, sent or put in the address.
  Grouping is presentation only: every verified entry and all wording are unchanged.
- Service cards (W3): each service is a compact card with its name, its one-line description (and
  any confirmed note), and its contact actions as clear buttons (shared `LinkButton`, at least
  48px tall): **Call** and **Text** are primary buttons (`tel:`/`sms:` links unchanged); chat,
  website, WhatsApp and email are secondary buttons (new tab, no referrer). Opening hours show
  under each button. Age range and area sit behind "More about <service>". No plain text links,
  no new wording. Buttons are calm on this page (normal case, no 3D shadow or press movement), and
  in forced colours (Windows High Contrast) the danger panel, Quick exit, category headings and
  search box keep visible borders. Button text wraps (W6): on a 320px screen with text at 200%
  every button fits and the page never scrolls sideways (e2e `help.spec.ts`).
- Data: `content/support/uk-services.json`, schema `content/schemas/support-services.schema.json`.
  Each service has topics, one plain sentence of our own (`helps_with`), its official domains,
  optional age range and area, contacts (phone as `tel:`, text number with keyword as
  `sms:<number>?&body=<KEYWORD>`, web chat, website) with optional hours, and `checked_at`. Every
  contact, hours, age range and area has a `source`: the https URL of the service's own page it was
  copied from, which must be on one of its official domains.
- Checks (`scripts/content/support.mjs`, run by `pnpm content:validate` and its tests in CI): schema;
  sources on the official site; links on the official site; `checked_at` not in the future and not
  older than 4 months; phone numbers in UK format (10 or 11 digits starting 0, 116 numbers,
  Childline's 0800 1111, 111, 999) with a matching `tel:` link; text numbers as UK short codes or
  mobiles with a matching `sms:` link; every topic has at least one service for students.
- Added 2026-11-25 from the product owner's own check of the official sites (recorded as
  `confirmed_by` in the data): **Coram Kidscape** (was Kidscape; `coramkidscape.org.uk`): its young
  people's advice page for students under bullying; for parents only, the **Parent Advice Line**
  (phone and WhatsApp 0300 102 4481, email, 9am to 9pm Monday to Friday and 10am to 3pm Saturday
  and Sunday). **Anti-Bullying Alliance**: parents only (website), because its site sends young
  people with a problem to Childline; students' bullying card lists Childline and Coram Kidscape.
- **Kooth** (now "Soluna by Kooth"; added 2026-11-25 at the product owner's request): students and
  parents, under feeling low. Website `https://www.kooth.com/` only, as seen by the build session.
  The note "Free in some parts of the UK. Check if it's available where you live." is the product
  owner's (kooth.com did not say it), so the entry has `confirmed_by`. No hours, ages or areas.
- A service may have a short `note` shown on the page; the validator only allows it with
  `confirmed_by`, because no checked source backs it.
- Contacts can also be WhatsApp (UK number, link `https://wa.me/44…` that must match it) and email
  (`mailto:` link; the address must be on the service's official domain).
- Recheck each term: open every `source`, confirm each detail, update `checked_at`. Leave out any
  detail that can no longer be confirmed.
- Left out on 2026-11-25 (could not be confirmed on the service's own site from the build
  environment; recheck by hand): Papyrus HOPELINE247 (`papyrus-uk.org` redirects to an insolvency
  administrator's page), Mind and Carers Trust (their sites block automated visits). These stay out for now (lead, 2026-11-25). Also left out: Samaritans web chat (a pilot,
  "not currently available"), FRANK live chat and email, Switchboard chat and email (could not be
  seen from outside the UK), Beat's email and web chat hours, and Childline's message service. Grief has
  no specialist service yet (none was on the list to check) and young carers' one (Carers Trust)
  could not be checked, so both topics list Childline and Samaritans.
- Logos (W4, 2026-11-26): organisations' logos are trademarks, so one is shown only when the
  organisation's own guidance clearly allows this use or it gives written permission. None does
  yet: every service shows a neutral icon beside its exact name. Findings per organisation, and an
  email template for the owner to request permission, are in
  `docs/LOGO_PERMISSIONS.md` (a test checks it covers every service). A permitted
  logo would be self-hosted under `apps/web/public/support-logos/`, unaltered, with alt text equal
  to the organisation's name, and never hot-linked.
- Privacy: its own layout with no navigation, sounds or API calls; nothing is fetched to show it
  (the data is built into the app); websites open in a new tab with `rel="noreferrer"`. A unit test
  and an e2e test check that visiting it makes no API calls and no requests to other sites. The
  effect style provider wraps every screen but loads nothing on Get help (J10e, tested in
  `EffectStyleRoute.test.tsx`).
- Style: calm, no game-feel effects (`features/help/help.css`). Follows the app's theme (light,
  dark, colour-blind) through its own `--help-*` colours; every text pair meets WCAG AA and Quick
  exit and control borders meet 3:1 in every theme (`helpTheme.test.ts`). The danger panel keeps a
  thick border and bold text in each theme (red, or orange-brown in the colour-blind palette);
  Quick exit is solid (dark in light themes, white in dark themes).

## Quick wins from the competitor research (owner approved 2026-11-25)

From `docs/research/competitors-2026-11.md`. Workstream Q.

### Daily 5-a-day

- Each day a student gets a short mixed set of **5 questions** from topics they have already
  practised, chosen by spaced repetition and weak spots (never brand-new topics), across their
  subjects. Takes about 5–8 minutes. A set made after a lesson leaves out the questions already
  answered that day, so it can be shorter than 5 (PL3).
- Learn mode, normal XP and combos; finishing it counts as a lesson for the streak and daily goal.
  It appears in the topic map's Today strip, under the next mission, until done; it never nags (no
  push just for 5-a-day).

### Recall checks

- At the start of a lesson on a topic practised before, 2 quick recall questions on things learned
  in earlier lessons ("Remember this?").
- No penalty: wrong answers do not lower mastery more than a normal answer would, earn no XP loss,
  and simply become flashcards. Right answers earn normal XP. They can be skipped.
- Combos (owner decision, 2026-11-25): a wrong recall answer never resets the combo, because recall
  checks test older topics and should feel safe. A right one still adds to the combo.

### Learn it first and Learn more

- **Allowed providers** (owner decision, 2026-11-26): **Oak National Academy**, **BBC Bitesize** and
  **Isaac Physics / Isaac Science** (University of Cambridge). No others. Criteria: free, made for UK
  secondary pupils, no ads, no comments or social feeds, no sign-up needed to read. Ad-supported
  sites and exam-board pages were not chosen. Isaac's host is `isaacscience.org` (read on
  2026-11-26: isaacphysics.org now redirects there and the site calls itself Isaac Science).
- **External links are interim** (owner goal): all of this teaching is to be in-house, as our own
  verified notes. The data is ready for that: provider `revisionden` points at an in-app route (not
  a URL), is always listed first, and can hide the external links for the item, point or topic it
  covers (`hide_external`). The notes are not built yet, so the validator refuses them for now.
- Each topic can link to free lessons from those providers (and, later, our own verified notes).
  A link can be for the whole topic, or only for some of its learning points or items.
- **Learn it first**: at the top of a topic lesson (and on the parent's "Worth a look together"),
  the topic's whole-topic links.
- **Learn more** (owner request, 2026-11-26: "link out to authoritative, age-appropriate sources
  for further tuition guidance when a question needs more explanation"): on a flashcard's Explain
  panel and after a wrong answer in a lesson, behind a "Learn more" tap. It shows the most specific
  links: those for the item, else for its learning point, else the whole topic's. Lesson items and
  flashcards carry their content id and learning point (Q6b), so both match all three levels.
- Links only (open in a new tab on tap; nothing loaded from those sites until then, nothing
  recorded about taps), stored as data per topic with the page title, URL and dates.
- A link shows only when it is both **reachable** (`checked_at`: the CI job requests every link and
  fails on broken ones) and **match-checked** (`match`: someone opened and read the page and
  recorded its title as fetched, what it teaches, its level and the date). A page that was not
  opened is never recorded. The CI job also fails when a match-checked page's title changes, so the
  match is re-checked.
- Every reachable link needs the full match check; the validator refuses one without it. (The 11
  Oak links from Q5 were re-read and match-checked on 2026-11-26, so the temporary "legacy" path
  for them was removed.)
- Coverage (2026-11-26): every GCSE Maths topic and learning point with items has a shown link:
  44 of 44 topics and 133 of 133 learning points, 69 of them with a page of their own (139 links:
  Oak lessons and BBC Bitesize pages). `pnpm content:check-links --coverage` prints the numbers.
- Links point at the right level (GCSE or A-Level) and the student's board where the page is
  board-specific.
- **Oak links go to the pupil lesson page** (owner decision, 2026-11-26): the page made for
  students, with the lesson video and no sign-in, not Oak's teacher page. The link is the pupil
  lesson's overview page (`/pupils/lessons/<lesson>/overview`). The validator refuses an Oak
  teacher page (`/teachers/...`) unless the link is marked `no_pupil_page` (the lesson has no
  pupil page). BBC Bitesize and Isaac pages are already made for students.
  All 90 Oak links (84 lessons) were switched and re-read on 2026-11-26; every lesson had a pupil
  page, so none is marked `no_pupil_page`.

### Past papers

- **Past papers** (owner request, 2026-11-27: "the list of links to get past exam papers from
  various boards"; a cut-down X5, links only, no self-marking yet): a "Past papers" button on
  each subject's Learn page opens a page of links to the exam boards' own past-paper finders. It
  is not a nav tab.
- The student's board for that subject comes first ("Your exam board"), then the other boards that
  offer the subject ("Other boards"). If the board is not known yet ("Not sure"), or the
  subjects cannot be loaded, every board that offers the subject is listed ("Exam boards").
- Links only, each to the board's own public past-paper or finder page, opened in a new tab
  under the line "Papers and mark schemes are on the exam board's website." ("each exam board's"
  when the board is not known). Nothing is copied or embedded, nothing is loaded from the boards
  until a link is tapped, and taps are not recorded.
- Leaving RevisionDen (L, 2026-11-27, ICO children's code): above the links, a visible note says
  "These links take you to the exam board's own website. It is not part of RevisionDen and has
  its own rules, so check with a parent if you're not sure." Each link also says "(opens in a new
  tab)" to screen readers, and sends no referrer (`rel="noopener noreferrer"`,
  `referrerPolicy="no-referrer"`), so a board never learns which app page a child came from.
  Board names only, no board logos.
- No deep links to papers a board keeps for teachers: we link to the public finder, which shows
  what students may see. Pearson keeps the last 12 months' papers for teachers; OCR's past paper
  policy (read 2026-11-27) keeps five years of papers on its site. The page says: "The newest
  papers are sometimes for teachers only, so ask your teacher if you can't find one."

- Each page was fetched (200) and read, and its title and the date recorded, in
  `packages/core/src/past-papers.ts`. A test checks that every subject and board we support has a
  page or an explicit `'none'`.

### Read aloud and reading comfort

- **Read aloud** button on questions, answers, explanations and flashcards, using the device's own
  speech voices (Web Speech API), preferring voices that run on the device (`localService`); where
  only online voices exist the setting explains that the device's speech service may process the
  text, and it stays off by default. Speed control. Maths is read sensibly (for example "x squared").
  A program in a question (W29) is announced with its language and length ("Program (OCR
  pseudocode), 6 lines", "Little Man Computer program, 6 lines" or, for an SQL question (F41),
  "SQL query, 3 lines") and read line
  by line in words, with each line's indentation ("Line 3, indented: …"); symbols are read as
  words (`!=` "is not equal to", `←` "becomes") and brackets, quotes and colons are not read.
  A question's diagram is read after its prompt, as "Diagram: " and its words (DG).
  What is shown and what is read come from one place each (`ShownProgram`, `programSpeech`), used
  for every item type in the lesson, the starting test (which now has Read aloud too, options in
  the order shown) and Cards; a test runs every type on every surface.
- **Reading comfort** settings per device: a dyslexia-friendly font (self-hosted, open licence, no
  third-party font service), larger text, more line and letter spacing, and a soft tinted background
  option. These apply across the app and are remembered on the device.
- **Appearance** settings per device (Settings → Appearance, next to Reading comfort; students and
  parents): Theme System (default, follows the device), Light or Dark; Colours Standard or
  Colour-blind friendly (right is blue and wrong is orange instead of green and red, checked for
  deuteranopia, protanopia and tritanopia; icons and words always carry the meaning too);
  Background pattern On (default) or Off. Applied before the first paint, so there is no flash.
  The doodle pattern is our own original art, very faint, and is never shown in high contrast or
  forced colours. Get help follows the theme too (light, dark, colour-blind), with its own calm,
  high-contrast colours (owner, 2026-11-25, W3). The sales site follows the
  device's theme only.

## Accessibility: contrast (owner request, 2026-11-26)

- Every screen in every look, light and dark (plus colour-blind and reading tints), meets WCAG 2.2 AA:
  text 4.5:1, large text (24 px, or 18.66 px bold) 3:1, and 3:1 against what is behind them for
  anything that shows state (selected chips and tabs, checked boxes, toggles, focus rings), input
  boundaries and icon-only buttons. A text button whose label passes needs no 3:1 fill or border. A control's spoken name contains its visible words.
- Contrast is measured against the pixels actually behind the text (page art, gradients, the lesson
  arena, a button's fill), not a theme colour token. Text too faint to measure fails.
- Text on the page uses the text colours or `--color-primary-edge`; text on the lesson arena uses
  `--arena-glow`; gold is never text on the page; white text only on a fill measured to pass.
- Enforced by the CI contrast sweep (W21, being added; every route and its main dialogs, all looks,
  light and dark): a fast check on every pull request, and the full painted sweep nightly, on style
  changes and before promotion to staging. A new look, route or dialog is not done until it passes.
- If a look's colour cannot pass, the colour changes or that surface stays plain in that mode.
- Decision: `project_memory/decisions/0012-contrast-policy.md`.

## Screen layout

- **Single screen for doing things** (owner design rule, 2026-11-26; how to apply it: lead ruling,
  same day). On screens where the student does something, the main task fits on one screen
  without scrolling, at 390 × 844 with default text: the question or card, the answer input, and
  the primary button. The primary action is always in view (for example a sticky action bar).
  PL4 measures it with questions as long as real ones (`e2e/tests/lesson-fit.spec.ts`): Check and
  Continue stay at the bottom of a lesson or starting test, and Show answer and the ratings stay
  above the bottom nav on Cards.
  Secondary detail sits behind a tap (expand, sheet or tab).
  - Covered: the lesson and question player, flashcards (including Explain), the starting test,
    the daily 5-a-day and recall, the map, Plan, the papers chooser, set complete and reward
    moments, and the Me page.
  - Not covered: reading pages (Get help, About, policies, long explanations, parent stats). These
    may scroll.
  - Programs in questions (W29, A-Level Computer Science program tracing, up to 30 lines of
    60 characters): a numbered monospace code block under the prompt that scrolls inside itself,
    sideways for a long line (never wrapped, never moving the page) and up and down past about
    11 lines, so a 30-line program still leaves the answer and Check on one 390 × 844 screen. On
    Cards the program sits under the card (not on it, which turns on a tap) and stays after the
    turn.
  - Diagrams in questions (DG, `docs/DIAGRAMS.md`): under the prompt, as wide as the card up to
    400 px and at most 24% of the screen's height (never under 180 px), with the prompt a little
    smaller, so a usual question with a diagram keeps its answer and Check on one 390 × 844 screen.
    On Cards the diagram sits under the card, like a program.
  - Contained scrollers are allowed (lead ruling, 2026-11-26): a row of chips or badges that
    scrolls sideways, or a list inside a card that scrolls up and down. The page itself never
    scrolls sideways. Sideways rows use scroll snap and an edge fade that shows there is more,
    bring the selected item into view on load, keep every item reachable with Tab (focus scrolls
    it into view), have touch targets of at least 44 px, and show a scrollbar or arrow buttons on
    pointer devices. A scrolling list in a card is a labelled, focusable region.
  - Accessibility wins: at 320 px or 200% text, with a short screen, or with a very long question,
    the page may scroll up and down, and an inner up-and-down scroller gives way to normal page
    scrolling (no scroll inside a scroll). The page must never scroll sideways or clip content.
  - Status: agreed, not yet applied everywhere. Mockups and the current heights are in
    `docs/design/j12/` (AUDIT.md); the proposed e2e check is in `docs/design/j12/SKIN.md`.
