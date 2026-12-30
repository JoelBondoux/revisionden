# Policies and legal text

> Live document. Index of the policies shown in the app, and the rules for writing and changing
> them. The policies are **drafts** until a qualified UK solicitor has reviewed them; they must be
> reviewed before the app is offered to anyone outside the family.

## Status

All twelve policies are written as version 1.0 drafts (workstream L, 2026-11-24; the complaints
policy by L for workstream O4, 2026-11-25). Pages:
`/legal` (index) and `/legal/<name>`, built from these files by `apps/web/src/features/legal`.
Open points for the product owner and a solicitor are in the L pull request and in
`project_memory/operations/contradictions.md`.

Working documents that are not policies live outside `docs/legal/`, because every file in
`docs/legal/` is published as a policy (in the app and on the sales site). For example, the Get
help logo permission findings and email template are in `docs/LOGO_PERMISSIONS.md` (W4).

## Layout of every policy

Each policy is one Markdown file in `docs/legal/`, shown in the app at `/legal/<name>`:

1. Title, version (`1.0`, `1.1` …) and effective date.
2. **In plain English**: a short summary a parent, or a student of 13, can read in two minutes.
   Short sentences, no legal words, bullet points.
3. **Full text**: the complete legal wording. Where the two differ, the full text applies, and the
   summary says so.
4. **Changes**: a short history in plain English.

The same file is the source for the repository and the app (imported at build), so they can
never drift apart. The public site (`apps/www`, decision 0005) renders the same files at
`revisionden.com/policies/<name>` and reads the order and "Who it is for" from the table below;
its build fails if a file in `docs/legal` is missing from that table.

## The policies

| File                          | Who it is for          | What it covers                                                                       |
| ----------------------------- | ---------------------- | ------------------------------------------------------------------------------------ |
| `privacy-notice.md`           | Parents and carers     | Full UK GDPR privacy notice: who we are, data, purposes, lawful bases, sharing       |
| `privacy-for-young-people.md` | Students               | The same notice written for 13 to 18 year olds (Children's Code transparency)        |
| `data-retention.md`           | Everyone               | How long each kind of data is kept and how it is deleted                             |
| `processors.md`               | Everyone               | Every service that handles data for us, what it receives, where, and safeguards      |
| `cookies-and-storage.md`      | Everyone               | Cookies, local storage, passkeys and push keys (all strictly necessary)              |
| `terms-of-use.md`             | Parents (and students) | The agreement for using the app, parental responsibility, liability                  |
| `acceptable-use.md`           | Students and parents   | Community rules: nicknames, friends, gifting, feedback text, misuse                  |
| `ai-and-marking.md`           | Everyone               | Where AI is used, what it receives, its limits, "Marked by AI", human checks         |
| `content-accuracy.md`         | Everyone               | How questions are verified and cited, reporting a mistake, what happens next         |
| `accessibility-statement.md`  | Everyone               | Accessibility standard (WCAG 2.2 AA), known gaps, how to ask for help                |
| `childrens-code.md`           | Parents, reviewers     | How each of the ICO Children's Code's 15 standards is met                            |
| `complaints-policy.md`        | Parents and carers     | Making a formal complaint, timescales (2 working days, 14 days), escalation, the ICO |

## Friendly view (young people's notice, L6)

`privacy-for-young-people.md` is also shown as a friendly page, built from the same file (one
source; the Markdown stays the legal text). Hints are HTML comments, so the file still reads
normally on GitHub:

- Under "In plain English", a `### The short version` list of 5 or 6 one-sentence cards, each item
  starting `<!-- icon: name -->`.
- Each `###` part of the full text starts with `<!-- icon: name -->`, then `**In short:**` and 2 to
  4 key points (short sentences, about a 12-year-old's reading level, no legal words). The rest of
  the part is the "Read more" text.
- Icon names are the original SVG icons in `apps/web/src/features/legal/NoticeIcon.tsx`; a test
  fails if the file uses an unknown icon or a part has fewer than 2 or more than 4 key points.

When a device is first linked (`/welcome/privacy`, PL7) the page opens on the introduction and the
short version. "Read the rest here" opens every part on the same screen, in the same words, and the
full page stays one tap away. The notice's text is unchanged. `/legal/privacy-for-young-people`
still shows everything at once.

The parent notice and the other policies keep the plain layout for now.

## Accepting the terms and privacy notice (L8)

A new parent's "Before you start" step (`BeforeYouStart.tsx`) shows the Terms of use and the
Privacy notice in the same friendly style, built from their own files (one source, no extra
hints, so the policies do not change version):

- Every top-level bullet of a policy's "In plain English" section becomes a card, word for word.
  A bold start ending in a full stop (`**Who we are.** …`) becomes the card's label. Text before
  the bullets is shown above the cards. A test checks every card against the policy text.
- Only 4 cards show at first, chosen in code (`FEATURED_POINTS`, product owner 2026-11-25):
  Terms: the parent is in charge; a revision helper, not a teacher; AI marks are a guide; no
  promises about grades. Privacy: what we keep about your child; what we keep about you; AI
  marking; your rights. "Show all N points" (`aria-expanded`, `aria-controls` on the list) shows
  the rest in place, in policy order; a test fails if a chosen point stops matching one card.
- Icons are chosen in code from the label (or, for unlabelled cards, only from strong words such
  as "AI"); they are decoration and add nothing to what the policy says.
- "Show the details" opens the policy's full text in place (`aria-expanded`, `aria-controls`);
  "Read the full …" links to `/legal/<name>`. Cards slide in gently, never with motion when the
  device asks for reduced motion.
- Then the "I have read the Terms of use and Privacy notice" checkbox and Continue. What is
  stored is unchanged: the two policy versions in `policy_acceptances`.

## Rules

- **Credits for adapted open content** (decision 0010). Any teaching text adapted from an Oak
  National Academy lesson published after 1 September 2022 shows, wherever it appears, Oak's
  required statement: "A [subject] lesson by Oak National Academy licensed under Open Government
  Licence (OGL)", with a link to
  https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/. Nothing may suggest
  Oak endorses RevisionDen. Oak content from before that date and anything Oak marks as
  third-party are never used. Source: Oak's terms and conditions, read 2026-11-26.

- **Credit for DfE subject content** (decision 0013). Citations quote the DfE subject content
  (for example DFE-00233-2013), published under the Open Government Licence v3.0. DfE gives no
  attribution statement of its own, so the OGL default is used, word for word: "Contains public
  sector information licensed under the Open Government Licence v3.0.", linked to
  https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/. It is shown on the
  About page under "Content credits", next to "Exam board specifications are referred to by
  section number only. Their text is not copied." (Pearson documents are cited by location only.)

- **All rights reserved** (L18, owner request 2026-12-08). The root `LICENSE` file says "©
  2026 JoelBondoux.net. All rights reserved." and "RevisionDen is made and owned by
  JoelBondoux.net." The code, questions, answers, mark schemes, diagrams, artwork and text may
  be viewed but not copied, modified, redistributed, sold or used to train, test or evaluate
  machine-learning systems without written permission, and text and data mining is reserved (to
  the extent the law allows). It carves out gov.uk quotations (Crown copyright, Open Government
  Licence v3.0), open-source packages (their own licences) and exam board specifications (not
  reproduced; section numbers only), and gives `help@revisionden.com` as the contact. Terms of use
  1.1 section 8 says the same. Every `package.json` is `"private": true` and
  `"license": "UNLICENSED"`. A test (`apps/web/src/features/legal/rightsNotice.test.ts`) guards all
  of this. The rights holder is written out as the trading name JoelBondoux.net: the product owner
  confirmed it in the lead session on 2026-12-08 ("You can say RevisionDen is made and owned by
  JoelBondoux.net"), and the lead made that change (see "No personal details" below). Draft: the solicitor reviews the notice and the text
  and data mining reservation.

- **Truthful to the code.** Every statement about data must match what the code does today
  (`docs/PRIVACY.md`, `docs/AI.md`, `docs/ARCHITECTURE.md`, the code). If the code and a policy
  disagree, it is a bug: fix one in the same PR or record it in
  `project_memory/operations/contradictions.md`. A new kind of data, processor or purpose needs the
  policy updated in the same PR.
- **No personal details in the repository.** The rights holder in the root `LICENSE` is the
  trading name JoelBondoux.net, the one name the owner has approved for the repository (see "All
  rights reserved"); no personal name, email or address goes with it. The operator's name and contact email are
  placeholders (`{{OPERATOR_NAME}}`, `{{CONTACT_EMAIL}}`), filled at build from
  `VITE_OPERATOR_NAME` and `VITE_CONTACT_EMAIL`. The contact is `privacy@revisionden.com` and no
  postal address is shown (product owner, 2026-11-25); `{{POSTAL_ADDRESS}}` is still supported if
  one is ever added. A build
  without them shows "contact details to be added". `{{EFFECTIVE_DATE}}` comes from
  `VITE_POLICY_EFFECTIVE_DATE` ("date to be added" when unset). `{{SUPPORT_EMAIL}}` (help
  requests) comes from `VITE_SUPPORT_EMAIL`, default `help@revisionden.com` (not personal data, so
  the default is in the repository). `{{CONTACT_EMAIL}}` (`privacy@revisionden.com`) stays the
  contact for privacy questions, data rights and security. Production builds fail without them
  (workstream G).
- **Accurate legal references only.** Name laws and guidance exactly (UK GDPR, Data Protection
  Act 2018, Privacy and Electronic Communications Regulations 2003, ICO Age Appropriate Design
  Code). Never invent a section number, case or quote; if unsure, describe it without a number.
- **Changes.** A change raises the version and adds a plain-English line under "Changes". A
  material change (new data, new purpose, new processor) is shown to parents in the app on their
  next visit and needs them to confirm; students see a plain-English note.
- Parents confirm the terms and privacy notice once during onboarding (version stored, no other
  data). When a version changes, the "We've updated" notice lists each changed policy
  with its new version, only the Changes lines newer than the version that parent last accepted
  (accepted 1.7, now 1.10: the 1.8, 1.9 and 1.10 lines), and a link to the full policy; a policy
  with nothing newer is left out, and a policy the parent never accepted goes through "Before you
  start" instead. "I've read the changes" stores the new versions for that parent, so it never shows again for them; closing it
  hides it on that device for 24 hours (those versions only, `revisionden.policyNotice`). It shows
  again only for a newer version. Students see the young people's notice when their device is first linked.
