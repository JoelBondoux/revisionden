# Curriculum-cited fact rows (GCSE Biology)

> **Approved by the owner on 2026-12-08** (in the lead session, recorded by the lead): "Yes to
> both. But use 'curriculum-cited, human-approved'". That approves this rule and the spend on the
> two model checks, up to US$5 in total for biology. The rule takes effect when the lead applies
> the text in section 4 to `docs/VERIFICATION.md` and `CLAUDE.md` and writes decision record 0015;
> those files belong to workstream V and the lead, so they are not changed here. No row uses the
> route yet and no paid check has been run.

## 1. Why

A fact row needs an official source that states the fact in its own words
(`docs/design/biology-fact-tables.md`). After checking every permitted source, 53 of the 176
draft rows have one, 29 have half of one and 94 have none
(`docs/drafts/biology-us-federal-check.md`). The 94 are ordinary GCSE facts (xylem and phloem,
diffusion, enzymes, respiration, laboratory technique) that the owner has read and found correct.
The DfE subject content says they are on the course but does not state them.

The owner's decision ("go with 1 and 2") has two parts:

1. **Route 2, unchanged:** where a permitted official source states the fact, cite it.
2. **Route 1, new:** where none does, cite the DfE statement that puts the topic on the course,
   and let the wording rest on the owner's recorded approval plus two AI models from different
   providers each agreeing the statement is correct at GCSE level.

## 2. The rule, in plain words

1. **Where it may be used.** Fact-table rows only, and for now GCSE Biology only. Not for
   anything the maths engine can work out, not for shared standard results (they keep their own
   routes), not for questions written by hand. A question or mark scheme may rest on such a row
   only when code builds it from verified rows.
2. **A real source comes first.** If a permitted source states the fact, the row uses it and the
   quote is attached. The new route is only for rows where the search found none, and the row
   records which sources were searched and when. If a stating source is found later, it is added
   and the row moves to the stronger label.
3. **The DfE citation.** The row cites the DfE GCSE subject content (gov.uk, Open Government
   Licence): the document, its SHA-256, the page, and the exact statement the fact falls under,
   quoted word for word. The citation is marked as showing **scope** (the topic is on the
   course), not as stating the fact.
4. **The owner's approval.** A human-approval check on each row, recorded by the lead only after
   hearing it from the owner (tool `human:owner`, as for the physics and chemistry results).
5. **Two model checks.** Two models from two different providers, neither of them the provider
   that drafted the row, each see only the statement, the tier and the quoted DfE statement. Each
   answers two questions: is the statement correct at GCSE level (`correct`, `incorrect` or
   `check`), and does it fall under the quoted DfE statement (`yes` or `no`). They are not told
   the owner has approved it. The row passes only if both say `correct` and `yes`.
6. **Any doubt goes back to the owner.** One `incorrect`, `check` or `no` from either model sends
   the row back to the owner with the model's reason. A reworded row is a new version and goes
   through every check again, the owner's included.
7. **The label.** Every verified row carries one of two labels, which the app and the credits
   page can read: **official source states it** or **curriculum-cited, human-approved**.
8. **When the curriculum changes.** Each citation names the exact DfE file by its SHA-256. The
   project keeps one list of the DfE documents in force. When the DfE replaces a document, the
   list is updated and every row citing the old file is flagged for re-review automatically; the
   sign-off page lists them. A flagged row is checked against the new document: if the statement
   it cites is still there, the citation is moved to the new file; if not, the row goes back to
   the owner.

Unchanged: no AQA document is read; NHS-cited rows still wait for the solicitor; rows are drafts
until every check passes; no session records an approval for the owner.

## 3. Changes to the fact row

Two additions to the row in `docs/design/biology-fact-tables.md` section 2:

```json
{
  "source_route": "curriculum",
  "citations": [
    {
      "source_type": "dfe_subject_content",
      "role": "scope",
      "document": "dfe-gcse-single-science-2015",
      "sha256": "<hash of the PDF as read>",
      "location": "page 12, Cell biology",
      "quote": "<the DfE statement, word for word>",
      "date_read": "2026-12-08"
    }
  ],
  "sources_searched": { "date": "2026-12-08", "sources": ["dfe", "nhs.uk", "genome.gov"] }
}
```

| Field              | Meaning                                                                                                                                                                                                                                                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source_route`     | Gains a fourth value. `dfe` and `official` mean a source states the fact; `curriculum` means the DfE citation shows scope only; `none` stays draft.                                                                                                                                                                         |
| `role`             | On each citation: `states` (the quote says the fact) or `scope` (the quote puts the topic on the course). A `curriculum` row has only `scope` citations. A third value, `partial`, marks a quote that says part of the fact (the half-stated rows): it is kept as supporting material and never counts as stating the fact. |
| `document`         | A key into the list of DfE documents in force, so a replaced document can flag its rows.                                                                                                                                                                                                                                    |
| `sources_searched` | Which permitted sources were checked before falling back, and when.                                                                                                                                                                                                                                                         |

The label in rule 7 is read straight from `source_route`; it is not stored twice.

Checks on a `curriculum` row, replacing check 3 of the design note:

| #   | Check                                                             | Done by                         | Cost                   |
| --- | ----------------------------------------------------------------- | ------------------------------- | ---------------------- |
| 1   | Schema, topic link, tier, unique id                               | Content validator               | Free                   |
| 2   | The DfE quote is in the cited file, word for word, hash matches   | Existing quote checker          | Free                   |
| 3a  | Model check, provider A: correct at GCSE level; within the quote  | `content:model-check`, new mode | Paid (section 5)       |
| 3b  | Model check, provider B, a different provider: the same questions | `content:model-check`, new mode | Paid (section 5)       |
| 4   | No clash inside a group                                           | New code, small                 | Free                   |
| 5   | Wrong-option safety                                               | The person approving the group  | Review time            |
| 6   | Human approval, one row at a time                                 | The owner; the lead records it  | About 17 seconds a row |

## 4. Exact wording proposed for the rule documents

**`docs/VERIFICATION.md` section 3, replacing the "Fact tables" paragraph** (owner: workstream V):

> **Fact tables** (decision 0010; curriculum route, owner's decision 2026-12-08). Items generated
> by code from fact-table rows that were each approved individually may be batch-sampled; every
> item still passes steps 1 to 6. A fact-table row is verified by one of two routes, and its
> `source_route` says which. **Official source states it** (`dfe`, `official`): a permitted
> official source states the fact in its own words and the quote is attached. **Curriculum-cited,
> human-approved** (`curriculum`): used only where no permitted source states the fact. The row
> cites the DfE GCSE subject content statement it falls under (document, SHA-256, location,
> quote), marked as showing scope; it carries a human-approval check from the owner; and two
> models from two different providers, neither the provider that drafted the row, each judge the
> statement `correct` at GCSE level and within the quoted DfE statement, without being told of
> the owner's approval. Any other answer from either model returns the row to the owner. A source
> that states the fact, when one exists, takes precedence and is attached. The curriculum route is
> for fact-table rows only (GCSE Biology at first); it is never used for calculable facts,
> standard results or hand-written questions. When the DfE replaces a cited document, every row
> citing the old file is flagged for re-review.

**`docs/VERIFICATION.md` section 2, one sentence added after the list of allowed sources:**

> A citation records whether its quote **states** the claim or only shows it is in **scope**; a
> scope citation is enough only for a fact-table row on the curriculum route (section 3).

**`docs/VERIFICATION.md` section 3, step 4b ("Fact check"), one clause added:**

> A fact backed by a verified fact-table row of either route counts as cited.

**`CLAUDE.md` rule 7** (owner: the lead). The rule can stay as it is: the DfE statement is an
official citation and the checks are defined in `docs/VERIFICATION.md`. If the owner would rather
the short rule said so, this is the smallest change:

> 7. **Verified content only.** Any educational content (questions, answers, diagrams, facts,
>    mark schemes) follows `docs/VERIFICATION.md`: at least one official citation, all checks
>    passed. For a fact-table row the citation may show that the fact is on the course rather than
>    state it, under the curriculum route in that document. Never invent a fact, a citation or a
>    quote.

**A new decision record** (owner: the lead), `project_memory/decisions/0015-…`, recording the
owner's words, the date and this rule, and noting that it replaces the lead's earlier ruling that
rows with no permitted source stay draft with no owner-attested route.

## 5. Cost of the two model checks

The owner approved the spend on 2026-12-08, capped at US$5 in total for biology. Before each
paid run the row count and estimated cost go to the lead.

- **Measured:** the two-run check on the 28 physics equations cost about $0.09, about a third of
  a cent a row, with one provider.
- **Estimate for this rule:** one run each from two providers is a similar amount of text. If the
  second provider costs the same, a batch of 50 rows is **about $0.16**; allowing for a dearer
  second provider and re-runs after corrections, **under $0.50 a batch**. The second provider's
  price has not been measured.
- **All of GCSE Biology:** 176 rows cover 55 of the tree's 143 leaves, so the whole subject is
  roughly 450 to 500 rows. If about half need this route, that is roughly 250 rows: **about $1 to
  $2.50**. Checking every row this way, sourced or not, would be about $2 to $5.

## 6. What it does not solve, and what the owner settled

- **It is weaker than a quote.** Two models agreeing is evidence, not a source. The label keeps
  that visible, and a real source replaces the route whenever one is found.

Settled by the owner with the approval (2026-12-08, as put by the lead):

- **Scope:** biology fact-table rows only for now. Other subjects need a separate decision.
- **Which providers:** rows are drafted with Anthropic's model, so the two checkers are OpenAI
  and Google. If one is unavailable the row waits.
- **A row flagged after a DfE change** (rule 8) stays in use until it is re-reviewed.
- **The 29 half-stated rows** go through this route with their reviewed wording, and the partial
  quote stays attached to the row as supporting material (it is not a `states` citation).
- **Spend:** the two model checks may cost up to US$5 in total for biology. The check tool stops
  before that figure and reports the actual spend after each run.
- **Approvals already given:** the owner's approval of rows 1 to 176 (batch 1 with the reworded
  rows 16, 17, 24, 27, 30, 32 and 33; batch 2 with 95 and 110; batch 3 as written) is recorded on
  the rows by the lead once the fact table exists. A row whose wording changes after that needs
  the owner again.

## 7. Who would change what, once approved

| Lane                               | Change                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Workstream V                       | The three `docs/VERIFICATION.md` edits; a model-check mode that asks the two questions of two providers.   |
| Content schemas and validator (S5) | `source_route: "curriculum"`, citation `role`, `sources_searched`; the list of DfE documents and the flag. |
| Lead                               | Rule 7 if wanted; the decision record; recording approvals.                                                |
| Credits page (L, W)                | Show the two labels.                                                                                       |
| S8                                 | DfE scope citations for each row; the generator; the sign-off page showing each row's label and any flags. |
