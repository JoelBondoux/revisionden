# Rewards and progression

> Live document. Rewards must keep a student motivated for **five years of study**: GCSE
> (Years 9 to 11) and A-Level (Years 12 and 13). Rules here are implemented in `packages/core`
> with tests. Short facts live in `project_memory/domain/product-facts.md`.

## Principles

1. **Something to earn every week, something to chase every year.** Small wins often, big wins
   rarely, nothing that runs out.
2. **Rewards follow learning, not screen time.** They come from mastery, practice, verified
   progress and kindness, never from minutes spent or taps.
3. **Fair across subjects and levels.** Targets scale with the student's own course, so an A-Level
   student and a Year 9 student both have reachable goals.
4. **No pay-to-win and no loot boxes.** Every reward has a stated target; no random paid draws.
5. **Nothing is ever lost.** Everything earned carries over from GCSE to A-Level.
6. **Healthy limits.** No rewards for studying late at night or past the daily cap.

## The five layers

| Layer          | What it is                                                    | Spans                |
| -------------- | ------------------------------------------------------------- | -------------------- |
| Level          | XP levels 1 to 100, with a gentle curve                       | All five years       |
| Year chapters  | A themed reward track per school year (about 30 unlocks each) | One school year each |
| Milestones     | Long-term achievements (streaks, mastery, papers, grades)     | All five years       |
| Collections    | Sets of items; completing a set unlocks a bonus item          | All five years       |
| Seasonal drops | New items each term, earned through that term's challenges    | Each term            |

### 1. Levels (1 to 100)

- XP from correct answers, lessons, flashcards, papers and verified homework.
- Curve tuned so a student practising most days reaches about level 20 a year, level 100 near
  the end of Year 13. A level-up every week or two early on, every few weeks later.
- Every level unlocks something small (a colour, a frame, a title); every 10th level unlocks a
  rare item.
- After level 100: **prestige stars** (up to 5) and gold frames, so it never stops.

**Formula (implemented in `packages/core/src/levels.ts`).** The XP to go from level L to L + 1
is `min(750, 300 + 50 × (L − 1))`: 300 XP for level 2, rising by 50 a level until it reaches
750 XP at level 10 and stays there. Level 20 needs 12,000 XP in total and level 100 needs
72,000 XP. Each prestige star after level 100 needs another 7,500 XP (ten levels' worth).

**Assumptions behind the tuning** (exported constants, checked by tests):

- A practice day earns about **60 XP** (the 50 XP daily goal plus a little more).
- A school year has about **250 practice days** (most school days plus some in the holidays),
  so about 15,000 XP a year and about 300 XP a week.
- That gives a level-up about every week at first and every two to three weeks from level 10;
  about level 24 after Year 9, then about 20 levels a year, and level 100 about 4.8 school years
  in (late in Year 13). Students who practise less still level up, just more slowly.

**Which XP counts** (`packages/core/src/reward-xp.ts`): XP from answers and completed flashcard
sessions only (never minutes or taps); XP earned **late at night (22:00 to 05:59 UK time)** does not count; at most **300 XP a
UK day** counts (five times the daily goal). The XP still shows and still counts for the daily
goal; it just does not move levels, chapters or seasonal challenges.

**Flashcards and pacing.** A completed flashcard session of 5+ cards earns 20 XP, at most 2 a day
(40 XP), below the 50 XP daily goal. A student who only did flashcards would earn about
40 × 250 = 10,000 XP a school year, slower than the 15,000 the curve assumes (60 XP × 250 days),
so tapping through cards can never outpace real practice. The "flashcards reviewed" milestones
count cards in completed sessions.

### 2. Year chapters

Each school year has its own themed track that opens in September and stays available forever.

| Chapter | Year    | Theme idea                | Finale reward                                                  |
| ------- | ------- | ------------------------- | -------------------------------------------------------------- |
| 1       | Year 9  | First steps into GCSE     | Chapter badge and hoodie                                       |
| 2       | Year 10 | Building up (mocks begin) | Rare jacket and scene                                          |
| 3       | Year 11 | Exam year                 | "GCSE finisher" legendary set, given when the last exam is sat |
| 4       | Year 12 | Sixth form                | Sixth-form wardrobe tier opens                                 |
| 5       | Year 13 | Final year                | "A-Level finisher" legendary set                               |

A student who joins mid-way (for example in Year 12) starts at that chapter; earlier chapters
remain earnable for collectors.

**How it works (`packages/core/src/chapters.ts`, `catalogue/chapters.ts`).** Each chapter has 30
steps: 29 steps one every 400 chapter XP (12,000 XP fills a chapter, a little under a year of
daily practice) and a finale. Chapter XP is reward XP earned during that chapter's school year
(school years start on 1 September). Once a chapter is full, extra XP from that year spills into
the earliest unfinished earlier chapter, which is how a mid-way joiner can still collect
chapters 1 to 3; nothing spills forward. Steps 10, 20 and 25 are epic Pip outfits, other even
steps are rare. The Year 11 and Year 13 finales are given when the last GCSE or A-Level exam is
sat. A-Level students (Year 12 and up) count as having sat their GCSEs, so the GCSE finisher set
carries over. Nothing resets at A-Level: level, XP and every earned item carry over.

### 3. Milestones

| Kind                          | Steps                                                                    |
| ----------------------------- | ------------------------------------------------------------------------ |
| Streak days                   | 7, 30, 60, 100, 180, 365, 500, 750, 1,000                                |
| Questions answered correctly  | 100, 500, 1,000, 2,500, 5,000, 10,000, 25,000                            |
| Topics mastered (per subject) | 5, 10, 25, 50%, 75%, all topics ("Subject master")                       |
| Weak spots fixed              | 10, 25, 50, 100, 250                                                     |
| Full past papers              | 1, 5, 10, 25, 50, 100                                                    |
| Mock and assessment grades    | target hit once; target hit in every subject; beat target                |
| Flashcards reviewed           | 500, 2,500, 10,000                                                       |
| Kindness                      | gift days given: 3, 10, 25; different friends helped: 5, 15              |
| Friends league                | weekly win; 5 wins; 20 wins (`students.league_wins`, FL)                 |
| Exams                         | first GCSE exam sat; all GCSEs sat; first A-Level exam; all A-Levels sat |

The 50%, 75% and "Subject master" steps count every topic of the student's course, tried or not
(PL2, 2026-12-30). Topics the student is never asked about are left out: Higher-only ones for a
Foundation pupil, and separate-only ones for a Combined Science pupil. A topic with no questions
yet still counts. A topic learnt on a tier or course since left keeps its place in "topics mastered"
but is no part of the percentage. Badges given under the old rule, which counted tried topics only, are kept.

Streak milestones also grant gift days (7 → 1, 30 → 2, 100 → 3, 365 → 5, 1,000 → 10).

### 4. Collections

Items belong to sets (for example "Gig kit", "Skate crew", "Pitch day", "Pixel world",
"Dino expedition", "Cinema night"). Completing a set unlocks a bonus item and a profile title.

A set is a list of reward ids from any source (levels, chapters, milestones). The six hobby
sets give an epic bonus (a Pip outfit or frame plus a title); each term's seasonal drop is also a
set whose bonus is a "collector" title (`packages/core/src/catalogue/collections.ts`).

### 5. Seasonal drops

- Each term (6 a year, 30 over five years) brings about 8 to 12 new original items tied to a
  short challenge (for example "master 3 topics this half-term").
- Exam-season drops reward revision consistency, not cramming.
- Missed drops come back later as collection items, so nothing is gone for good.

The 2026/27 drops are in `packages/core/src/catalogue/seasons.ts`: six back-to-back windows
(1 Sep to 1 Nov, 2 Nov to 3 Jan, 4 Jan to 21 Feb, 22 Feb to 11 Apr, 12 Apr to 6 Jun, 7 Jun to
31 Aug), 8 items each at rising challenge targets (3 common, 3 rare, 2 epic). The challenge
counts right answers or daily-goal days inside the window only; the summer exam-term drop
counts goal days (consistency, not cramming). Each drop comes back for the same window a year
later. Later years' drops are added as data each term.

## Rarity

Each rarity has its own reward sound, bigger as the rarity rises (`PRODUCT_RULES.md`, sound
effects).

| Rarity    | Typical source                                                  | Share of items |
| --------- | --------------------------------------------------------------- | -------------- |
| Common    | Levels, early milestones                                        | About 50%      |
| Rare      | Every 10th level, chapter steps, mid milestones                 | About 30%      |
| Epic      | Chapter finales, collections, big milestones                    | About 15%      |
| Legendary | Year 11 and Year 13 finishers, 1,000-day streak, Subject master | About 5%       |

The catalogue validator test checks the shares stay within 6 points of these. Today (369
rewards): common 52.6%, rare 30.6%, epic 14.6%, legendary 2.7%.

## Volume

| Source                                | Over five years |
| ------------------------------------- | --------------- |
| Level unlocks (100 levels + prestige) | About 110       |
| Year chapters (5 × about 30)          | About 150       |
| Milestones                            | About 70        |
| Collections bonuses                   | About 20        |
| Seasonal drops (30 terms × about 10)  | About 300       |
| **Total**                             | **About 650**   |

Rewards are not only avatar items: profile frames, titles ("Algebra Ace"), app colour themes,
Pip the fox outfits and extra gift days.

**Built so far** (the rest arrive as seasonal data each term): 99 level rewards and 5 prestige
stars, 150 chapter steps, 55 milestones, 12 collection bonuses and 48 seasonal items for
2026/27 (369 in total). The catalogue is data in `packages/core/src/catalogue/`; each entry has
an id, name, rarity, source, one stated target (a stat, a collection or a seasonal challenge),
the items it gives and its gift days. The 14 original reward ids are unchanged, so rewards
already earned stay earned. Avatar items only unlock from the reward that locks them in
`AVATAR_CATALOGUE`; new avatar items are always appended to their layer so saved avatar codes
keep working.

## Guard rails (tested)

- No reward stat measures time spent, sessions or app opens; late-night XP never counts.
- No randomness anywhere in the rewards code; every reward has a fixed, stated target.
- Avatar items are rejected until their reward is earned.
- Each reward is stored once (student + reward id), so gift days that come with it are added
  once.

## Parent-set rewards

Parents can add their own real-world rewards to any target (for example "cinema trip at a
100-day streak" or "new game when the Year 10 mocks hit target"). Built in R5.

- The parent sets a title (up to 60 characters), an optional note (up to 200), and a target:
  any target type from the catalogue (streak days, questions correct, topics mastered, weak spots
  fixed, papers, mock or assessment grades, level) or a custom date.
- The student sees it in their track with a "from home" badge and their progress towards it.
- When the target is met: a celebration for the student and a notification for the parent.
- The parent marks it "given". Before that the parent can edit or delete it; once given it is
  kept as history and cannot be changed.
- The student cannot send free text to the parent about it (no chat).
- Progress also shows on the parent stats dashboard (`PRODUCT_RULES.md`, statistics dashboards).

**Built (R5):** `parent_rewards` table; routes in `apps/api/src/routes/rewards.ts` (add, edit,
delete, mark given; editing or deleting a given reward answers 409); target = a catalogue
reward, a stat reaching a number (level, streak and the rest) or a UK date. The student's
`/rewards` screen shows them under "From home" with progress and a "Target met" celebration;
the parent manages them at `/family/:id/rewards` (linked from the family list and the parent
home at `/parent`). The parent stats dashboard (workstream K10) lists them too, with add, edit and
remove, using the same editor (`ParentRewardForm`) and routes.

**Parent notification (H2):** when a target is met and the reward is not marked given, each
parent device with "Reward news" turned on (parent home, `/parent`) gets one web push, once per
reward (`parent_rewards.reached_notified_at`, migration 0007). The push has no payload; the
service worker fetches "<nickname> reached a reward target: <title>" from
`GET /v1/parent/notifications/latest`. It waits out the nightly quiet hours and time zone set for
that child; the weekday school-hours window and the child's reminder switch do not apply. It is
not one of the child's 2 reminders a day. If no parent device has it on, nothing is used up: the
parent is told once they turn it on (while the reward is still not given). Code:
`apps/api/src/notifications/parent-rewards.ts`, run by the reminder cron (every 30 minutes in UK daytime, see `apps/api/src/crons.ts`).

## Bug Hunter track (hidden)

Requested by the product owner on 2026-11-25. Rewards students who help make the app better.

- A student who reports a bug (bug icon or error report) that the operator then **confirms** gets
  **+50 XP** and moves one step along the **Bug Hunter** track.
- The track is hidden: it appears in the student's rewards only after their first confirmed bug.
- Steps (customisations, all original art): 1 bug badge; 2 "Bug Hunter" title; 3 magnifying-glass
  avatar item; 5 circuit-board profile frame; 8 Pip "debug" outfit; 12 glitch avatar effect;
  20 legendary "Exterminator" set.
- Fair play: one reward per distinct bug. Duplicates of a bug already confirmed for someone else
  earn a smaller "Thanks for confirming" (+10 XP, no track step). At most 3 confirmed-bug rewards a
  week. Parents' reports are thanked but do not earn student rewards. The operator's decision is
  final; nothing is automatic. A report the operator marks **Not a bug** earns nothing; several
  in a short time rest the student's bug button (L13, `docs/PRODUCT_RULES.md`). Tester accounts
  (operator-console flag) earn no Bug Hunter XP or steps.
- Built (L7): the confirm flow, XP and caps (`packages/core/src/bug-hunter.ts`). The catalogue reads
  the number of confirmed bugs that earned a step from `confirmedBugCount` in
  `apps/api/src/feedback/bugHunter.ts` (or `GET /v1/student/bug-hunter`). Feedback rows are deleted
  12 months after they are closed, so the catalogue should record each step once it is earned
  rather than recount it later.

**Built (R7):** catalogue entries `bug-hunter-1` … `bug-hunter-20` in
`packages/core/src/catalogue/hidden.ts` (source `hidden`, track `bug-hunter`) on the stat
`confirmedBugs`; original art for the magnifying glass (avatar held item) and the glitch effect
(a new `effect` item kind, `apps/web/src/features/rewards/effects.tsx`). The count is
workstream L's `confirmedBugCount` (`apps/api/src/feedback/bugHunter.ts`, duplicates don't
count), and L's bug reward XP (`bugRewardXp`) is added to reward XP for levels in the rewards
route. It is not an answer, so it does not fill year chapters or seasonal challenges.

## More hidden tracks

Like Bug Hunter, each track is invisible until its first step is earned, then shows its next step.
All are learning-based (the principles above); art follows the established style.

| Track             | Steps count                                                                                                                          | Rewards along the way (examples)                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| **Fact Checker**  | "Report a problem" on a question that the review queue confirms was wrong (rare, so steps at 1, 2, 3, 5, 8)                          | Magnifier badge, "Fact Checker" title, quill item     |
| **Comeback Kid**  | Weak spots turned into strong topics (below 60 → 80+ mastery), steps at 1, 3, 5, 10, 20, 35                                          | Phoenix badge, rising-flame frame, Pip phoenix outfit |
| **Explorer**      | First use of each kind of practice: lesson, flashcard session, starting test, timed paper, worked maths, homework marking, plan edit | Compass badge, map frame, explorer hat                |
| **Planner**       | Weeks where at least 80% of planned sessions were done, steps at 1, 4, 8, 16, 30                                                     | Calendar badge, "On Schedule" title, planner pack     |
| **Pace Setter**   | Timed papers finished with every question within its target time, steps at 1, 3, 6, 10                                               | Stopwatch badge, "Cool Head" title, pace stripes      |
| **Perfectionist** | Perfect sets (all right at feedback level 2 or above), steps at 1, 5, 15, 30, 60, 100                                                | Diamond badge, crystal frame, prism avatar effect     |

**Built (R7b):** all six tracks in `MORE_HIDDEN_TRACK_REWARDS` (`packages/core/src/catalogue/hidden.ts`),
each ending in an epic or legendary set (Truth Seeker, Risen, Pathfinder, Master Planner, Clockwork,
Flawless). Stats: `factChecks`, `weakSpotsTurnedStrong`, `practiceKindsTried` (out of 7),
`plannedWeeks`, `pacedPapers`, `perfectSetsLevel2`; the pure counters are in
`packages/core/src/track-stats.ts`. Comeback Kid is counted from answer history (a topic below 60
mastery after at least 3 answers that later reaches 80). Explorer counts lessons (Learn mode
answers), flashcard sessions, starting tests and worked maths today; timed papers, homework marking
and plan edits count once those records exist. Fact Checker, Planner, Pace Setter and Perfectionist
have no data source yet and count 0 (problem reports have no student id; no planned sessions, timed
papers or stored practice sets yet). New avatar items: quill (held item) and explorer hat
(headwear), appended. New effects: embers, pace stripes, prism.

## Two-part titles

Requested by the product owner on 2026-11-25 (inspired by games where players build titles from
unlocked words; our words and art are our own).

- A title has a **first word** and a **last word**, unlocked separately, for example
  "Algebra Ace", "Cosmic Scholar", "Unshakeable Explorer". The student picks one of each; the title
  shows under their nickname on their profile and in the friends league.
- Words come from rewards across all layers (levels, chapters, milestones, collections, seasons and
  hidden tracks). Rarer rewards unlock rarer words; hidden tracks unlock their own words (for example
  "Bug-Hunting", "Exterminator", "Fact-Checking", "Comeback").
- Aim for about 120 first words and 120 last words over five years, written in a teen voice:
  playful, a bit epic, never childish, never violent, crude or mean.
- **Safety:** every word is curated data; a validator checks every possible pairing against the
  blocked-word list and a manual review list, so no combination reads as offensive. No free text.
- Titles can be changed at any time, free.

**Built (R8):** 120 first words and 120 last words in `packages/core/src/catalogue/title-words.ts`,
each unlocked by one reward and carrying that reward's rarity. The 99 single titles from R1 to R7b
were migrated: those rewards now give a `titleWord` item for each part (for example level 11 gives
"Opening" and "Act"), and their names read "Title words: Opening, Act". Secret achievements and 18
milestones add one word each. `validateTitleWords` (`packages/core/src/titles.ts`) checks the format
(one word of letters and hyphens, up to 16 characters), that each word is unique in its part, that
every reward which had a title has words, and every possible first + last pairing against the
nickname blocked-word list. `REVIEWED_BLOCKED_PAIRS` is the manual review list: pairs that read
badly together, refused by the picker. The choice is stored as `students.title_first` and
`title_last` (migration 0019) through `GET` and `PUT /v1/student/rewards/title`, which accept
only unlocked words. The Rewards page shows the title under the nickname with a picker. The friends
league (FL, dev only for now) shows each student's title under their nickname too.

## Effect styles (J10b)

An effect style is how rewards, combos, celebrations, the Home screen and Rewards look (see
`docs/GAME_FEEL.md` "Effect styles"). The owner set the ladder on 2026-11-26 and shortened it on
2026-12-30 (PL9), so a second look comes in the first session. Each style comes as an extra `effectStyle` item
on a reward that already exists, tied to learning progress, so children who already earned it
have the style straight away:

| Style        | Comes with                      | Reward id            | Roughly when           |
| ------------ | ------------------------------- | -------------------- | ---------------------- |
| Sticker Book | The first right answer          | `secret-first-light` | The first session      |
| Pop Burst    | The first right answer          | `secret-first-light` | The first session      |
| Garden Grow  | Mastering 5 topics in a subject | `subject-topics-5`   | Usually the first term |
| Starlight    | Mastering 10 topics             | `topics-mastered-10` | Usually the first term |
| Comic Pop    | Reaching level 6                | `level-6`            | The first months       |
| Pixel Arcade | Reaching level 10               | `level-10`           | Usually the first year |

Doodle Diary is everyone's free default (owner decision 2026-11-26, built in J10d); a look
earned on the old ladder (levels 3, 5, 20 and 40) is kept. All six unlockable styles are built (J10c).

They are added by `withEffectStyles` (`packages/core/src/catalogue/effect-styles.ts`), the same
way as title words, so the source catalogue files are unchanged. `GET /v1/student/rewards/effect-styles`
lists the styles a student has unlocked (`{ unlocked: string[] }`). The child picks one in
Settings → Effect style; the choice is kept on the device, and a style that isn't unlocked falls
back to Doodle Diary. Styles are never bought, never random and never tied to a streak.

## Seeing and wearing rewards (PL10)

Every reward the catalogue gives can be seen in the web app. Before PL10, 269 of 434 could not.

- **Drawn from data:** `apps/web/src/features/rewards/wear/catalogue.ts` has one line per frame,
  colour theme, effect and Pip outfit; `FrameArt.tsx`, `PipWear.tsx` and `RewardArt.tsx` draw them
  from a small set of original parts. Badges are a medal with a picture and its number. A test fails
  if the catalogue gives an item that is not drawn, or if two look the same.
- **Your shelf** on the Rewards page shows what has been won, by kind. Tap to put it on or take it
  off. Each kind also shows the next two to win from levels and milestones, and how. A streak is
  never offered as the next one, and hidden tracks and secrets are never shown before they are
  earned.
- **Wear it now** in the prize box puts on a frame, theme, effect, Pip outfit, avatar item or a
  single new look in one tap.
- **Where it shows:** the avatar on the Me item, the Me page and in lessons; Pip's outfit wherever he
  is the Home button. Pip keeps the prop for the subject. Effects are still.
- **Kept on the device only** (`revisionden.worn.<student id>`). Nothing is sent and friends do not
  see it.

## Founding Tester (R5)

Owner decision 2026-11-26. A one-off **badge** and **title** ("Founding Tester": first word
"Founding", last word "Tester") for students who used RevisionDen before version 1.0. It can never
be earned after 1.0.

- **Who:** a student with at least one answer (a lesson, quiz or practice set answer, any mode)
  or one completed flashcard session **strictly before** the 1.0 cut-off. Activity exactly at the
  cut-off, or after it, belongs to 1.0 and does not count. Unused accounts do not qualify.
- **When:** automatically, once the cut-off is set and has passed. The cut-off is the Worker
  variable `BETA_ENDS_AT` (a UTC timestamp, for example `2027-09-01T00:00:00Z`). It is unset in
  every environment until release, so nobody can get it early; a test checks `wrangler.toml`
  never sets it. The normal reward evaluator awards it (the stat `foundingTester` is 1 or 0,
  `packages/core/src/founding-tester.ts`) the next time the student answers, finishes a
  flashcard session or opens Rewards, saved once in `rewards` like every other reward, so it is
  idempotent and auditable (the row's `earned_at`).
- **How it looks:** announced with the normal "New!" reveal, shown as a moment (the badge drawn
  large with a thank-you). Then it sits in a **Special** card on the Rewards page. It is never
  teased before it is earned. Badge art: original, code-drawn, Doodle Diary style
  (`apps/web/src/features/rewards/badges.tsx`).
- **Privacy:** no new data; eligibility comes from existing `attempts` and `flashcard_sessions`
  rows.
- **Release step:** see `docs/ENVIRONMENTS.md` ("Releasing 1.0").

## Secret achievements

- A set of achievements whose names and conditions are hidden until earned. The rewards page shows
  them as locked "???" cards with a count ("Secret achievements: 3 of 24 found"), plus a vague hint
  for some (for example "Something about comebacks…").
- Earning one reveals it with its own reward sound tier and a celebration.
- Conditions follow learning, never screen time, late nights or spending (the principles above).
  Examples: a perfect set straight after a wrong answer streak ("Comeback"), practise every
  enrolled subject in one week, a 10-answer combo, fix 3 weak spots in a day, finish a timed paper
  with every question on pace, review 100 flashcards in finished sessions in a week, gift a day to
  3 different friends.
- They are defined as data in the reward catalogue like other rewards (with `secret: true`), so
  they are tested and can be added each term.

**Built (R7):** 24 secret achievements in `packages/core/src/catalogue/hidden.ts` (source
`secret`), 9 with vague hints. Their stats come from answers and goal days
(`packages/core/src/secret-stats.ts`): comebacks (5 right straight after 3 wrong), every enrolled
subject in a week, best day and week of right answers, topics and subjects in a day, subjects
practised, answers in one topic, answer types right, full-mark extended answers, perfect worked
maths, full weekends, perfect weeks and goal days in a month; late-night answers never count.
Three use stats nothing records yet and count as 0 until it does: weak spots fixed in a day,
papers on pace (workstream X) and flashcards in a week. The overview masks unearned secrets
(`???`, no name, items or condition leave the server); the rewards page shows "N of 24 found".
Earning one appears in `newlyEarned`, so the page's celebration and reward sound (U4) play. The
validator requires secret and hidden rewards to have a stat target, a track for hidden ones, and
keeps them out of collections.

## Content pipeline for new items

- Items are original SVG art in the app's style, inspired by the student's hobbies (music,
  football, skateboarding, films, gaming) and never copying games, brands or characters.
- New items are added each term as data (catalogue entries plus SVG layers), reviewed in a pull
  request like any other change.

## Pip's den (PL16)

`/den`, one tap from My rewards. Every topic a student masters (80%) brings one thing to Pip's den, in
a fixed order that the page tells them: a rug, a lamp, a bed and so on (`FURNITURE` in
`apps/web/src/features/den/furniture.tsx`, twelve things), then a book on the shelf for each topic
after that, so it never runs out. The list under the picture says which topic brought what.

- **Nothing decays.** `topicsEverMastered` (`packages/core/src/track-stats.ts`) counts a topic from
  the first time it was mastered, by the same rule as mastery itself (`masteryAttempt`): a helped
  answer counts as wrong, a retry or matched answer at half weight. A later drop in mastery takes nothing away, and nothing in the den
  gets hungry, dusty or sad while a student is away.
- **Nothing is bought, random or timed**, and it gives no XP.
- **One Pip.** He is the Home button on this page too, so the den does not draw him a second time.
- `GET /v1/student/rewards/den` works it out from the answers already kept: no new data is stored.
  Only the student sees it.
- The family picture (PL18) shows on the same page when a parent has turned it on. Its rules are in
  `docs/PRODUCT_RULES.md`.
