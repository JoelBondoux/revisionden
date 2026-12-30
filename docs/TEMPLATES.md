# Maths question templates

> Live document (workstream T1). How the maths engine writes maths questions from templates, so
> every answer is correct by construction, and how to add a template.

## Why templates

A hand-written maths item can carry a slip in its answer, its steps or its explanation. A
template is a small Python recipe that builds all of them from the same numbers with SymPy, then
has the maths engine check the result two independent ways. A wrong item cannot be written: the
build stops instead. The owner still reviews every item through the normal queue.

## How it works

Code: `services/maths/app/templates/` (`core.py`, `text.py`, `gcse_maths_higher.py`,
`build.py`). Tests: `services/maths/tests/test_templates.py`.

A template (`Template` in `core.py`) has:

| Part                        | What it is                                                                                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `version`             | For example `gcse-maths-h-a17-unknown-both-sides`, version 1. Change `version` whenever the wording or maths changes.                                                 |
| `topic`, `learning_point`   | An existing leaf topic and learning point                                                                                                                             |
| `params`                    | Typed whole-number parameters: `IntParam(name, low, high, exclude=(0,), step=1)`                                                                                      |
| `rules`                     | Plain-English constraints such as "the right-hand number is not zero" or "neither bracket has a common factor". A draw that breaks a rule is thrown away and redrawn. |
| `write(params)`             | Builds the question text, answer, `verify`, worked `steps`, hint, explanation and mark scheme from the parameters, using SymPy                                        |
| `recheck(params, item)`     | The independent check (below)                                                                                                                                         |
| `type`, `marks`, difficulty | Marking settings in the normal item schema (`numeric`, `worked_maths`, `short_answer`, with `any_order`, `unit` and so on)                                            |
| `source_ref`, `citations`   | The board, specification point and an official citation. Copied exactly from items already in the same topic whose quote check passed. Never write a new one here.    |

**Seeds.** `draw_params(template, seed)` is deterministic: the same template, version and seed
always give the same item. `generate` uses seeds 1, 2, 3, ... and skips a seed whose question
repeats an earlier one or a hand-written item already in the bank. Each item records
`"template": {"id", "version", "seed"}` (in `content/schemas/item.schema.json`).

**The cross-check.** Before an item is accepted, `cross_check` runs:

1. **The content checks** (`app/content_check.py`, the same code `pnpm content:validate` runs in
   CI): the answer against `verify`, the form (for example expanded), and every line of the
   worked steps.
2. **The template's `recheck`**, which does not trust `write`: it reads the question text back
   with the engine's parser, confirms it shows the parameters' maths, and recomputes the answer
   another way (whole-number formulas, exact fractions, solving the equations shown).

Any disagreement raises `GenerationError` and nothing is written. Tests prove a wrong answer, a
wrong step, question text that disagrees with its numbers, and a non-standard-form answer are
each caught.

## Build and review

**Template approval and sampling (decision 0010).** The owner reads a template's preview
(`docs/TEMPLATE_PREVIEW.md`) and approves it once. The content session then records a passing
`template-approval` check on each of its items (`tool`: the reviewer role, `tool_version`:
`<template id> v<version>`, for example `gcse-maths-h-a4-double-brackets v1`). A batch made only of
such items, with their cross-check (`maths-engine`) passed, is sampled at 3%, at least 10; a mixed
batch keeps 10%, at least 30 (`docs/VERIFICATION.md` section 3). A new template version changes
its items, so they need a new approval. Science templates may use the DfE subject content
equations (board-neutral, Open Government Licence) while AQA's answer is awaited.

```bash
pnpm content:templates   # writes content/items/gcse-maths-higher/templated/*.json and docs/TEMPLATE_PREVIEW.md
```

- One file per template, 5 items each. Items start as `draft` with two checks recorded:
  `grounded-writing` (the template, from the cited specification point) and `maths-engine` (the
  cross-check). They then go through the normal pipeline like any other item: `pnpm
content:quote-check --only <id> --write`, `pnpm content:model-check --blind gemini --review
gemini --only <id> --write`, `pnpm content:validate`, then the owner's review queue
  (`docs/REVIEW_GUIDE.md`).
- A clean rebuild leaves no diff (S4, lead 2026-12-10). The build writes compact JSON and the
  prettier step lays it out exactly as the content tools write JSON when they record a check
  (`scripts/verify/content-files.mjs`, prettier over `JSON.stringify`), so neither side rewrites
  the other's layout. `pnpm test:scripts` fails, naming the file, if a template file drifts from
  that layout; pytest fails if any course's preview (`docs/TEMPLATE_PREVIEW*.md`) is out of date
  with its items.
- A rebuild keeps the review record (`verification`, `checked_by`) of every item whose content
  is unchanged, so pipeline results survive. A changed item gets a new draft version and must go
  through the pipeline again.
- `python -m app.templates.build --check` (in pytest, so CI) fails if the committed files differ
  from a fresh generation. Never edit template items by hand: change the template and rebuild.
- `docs/TEMPLATE_PREVIEW.md` lists every question with its answer, steps, explanation and checks,
  for the owner to read.

## Add a template

1. Pick an existing leaf topic in `content/topic-trees/` that already has items, and copy one of
   their citations (same `location`, `quote`, `sha256`). A test fails if the citation is not
   already used in that topic.
2. Write a failing test in `tests/test_templates.py` (at least: a deliberately broken version of
   the template is caught).
3. Add the `Template` to `gcse_maths_higher.py` (or a new module for another course) and to
   `TEMPLATES`. Keep wording in the style of the existing items in the topic; use `text.py` to
   write terms (`3x - 5`, `x^2 + 2x - 15`) so the engine can read them back.
4. Write `recheck` by a different method from `write`. Read the question text back rather than
   trusting the parameters.
5. Add rules until every draw is a fair exam-style question (no zero coefficients, whole-number
   answers, no common factors, sizes a student can do without a calculator where that applies).
6. `pnpm content:templates`, read the preview, then run the pipeline.

## Pilot (2026-11-26)

GCSE Maths Higher, Pearson Edexcel 1MA1: 5 templates, 25 items.

| Template                                 | Topic | Type           | Notes                                              |
| ---------------------------------------- | ----- | -------------- | -------------------------------------------------- |
| `gcse-maths-h-a4-double-brackets`        | A4    | `worked_maths` | (ax + p)(bx + q), x term never cancels             |
| `gcse-maths-h-a17-unknown-both-sides`    | A17   | `worked_maths` | ax + b = cx + d, whole-number solution             |
| `gcse-maths-h-a19-elimination`           | A19   | `short_answer` | Linear pair, y eliminated by adding or subtracting |
| `gcse-maths-h-n12-percentage-change`     | N12   | `numeric`      | Increase or decrease a price with a multiplier     |
| `gcse-maths-h-n9-standard-form-multiply` | N9    | `worked_maths` | (A × 10^m) × (B × 10^n), answer with 1 ≤ A < 10    |

Percentage change sits under N12 ("interpret fractions and percentages as operators"), where the
bank already has a multiplier item, because R9 has no items or citation yet. `numeric` and
`short_answer` items have no `steps` field, so their worked steps are written out in the
explanation.

## Thin topics (T1c, 2026-11-26)

5 more templates, 5 items each, for topics with few items:

| Template                                 | Topic | Type           | Notes                                                       |
| ---------------------------------------- | ----- | -------------- | ----------------------------------------------------------- |
| `gcse-maths-h-a18-quadratic-factorising` | A18   | `worked_maths` | x^2 + bx + c = 0 with two different whole-number roots      |
| `gcse-maths-h-a25-linear-nth-term`       | A25   | `short_answer` | dn + c from four terms, going up or down                    |
| `gcse-maths-h-n10-recurring-decimal`     | N10   | `numeric`      | 0.ababab... as a fraction in its simplest form, by 100x - x |
| `gcse-maths-h-n5-product-rule`           | N5    | `worked_maths` | Starters, mains and desserts: the product rule for counting |
| `gcse-maths-h-a7-composite-function`     | A7    | `numeric`      | fg(k) or gf(k) with f linear and g(x) = x^2 + r             |

The recheck for N10 does long division of the answer; for N5 it counts the meals one by one.

## A-Level Computer Science, strand 1: data representation (S5, 2026-11-27)

OCR H446 (board confirmed by the owner). `app/templates/alevel_cs.py`, built with
`python -m app.templates.build --course alevel-cs` (part of `pnpm content:templates`) into
`content/items/alevel-computer-science/templated/`, 7 items per template; preview for the owner:
`docs/TEMPLATE_PREVIEW_CS.md`.

- Answers come from the CS engine (`app/cs/bases.py`, `app/cs/floating.py`). Each `recheck`
  reads the question text back and recomputes by another method (place values, Python's own
  integer conversions, digit tables, bit weights), so `GenerationError` stops any disagreement.
- Citations: the topic tree leaf's own location citation (no quoted text; OCR is cited by location
  only), with `supports: ["question"]`, plus a quoted line from the DfE subject content for
  computer science (`app/templates/alevel_cs_sources.py`); a test checks the OCR citation matches
  the tree word for word.
- Every question states the conventions it depends on (8 bits, two's complement, the floating
  point format), and a guard test fails if one does not.
- Hexadecimal items declare the digit facts they rely on (4 bits per digit, each digit's pattern,
  A to F, place values), each with a `cs_base` engine proof (lead ruling 2026-12-01).
- Hints and explanations that state a rule the specification does not state (two's complement
  place values, normalisation, shift and mask rules) list it in `facts` with a neutral `ask`, and
  the item sets `needs_human_approval: true` (decision 0009), until the fact-check stage can run.
- Denary answers are `numeric` items (marked by value, so 1.1250 is 1.125 and 034 is 34), with a
  place-value sum in `verify.expression` that the maths engine re-evaluates. Hexadecimal answers
  also accept `0x` and a leading 0. Binary answers stay `short_answer` and must show every bit.
- `build.py` now takes `--course` (`COURSES`); GCSE Maths Higher stays the default, unchanged.

| Template                                            | Topic   | Items | Facts (0009) |
| --------------------------------------------------- | ------- | ----- | ------------ |
| `alevel-cs-ocr-1-4-1-b-binary-to-denary`            | 1-4-1-b | 7     | no           |
| `alevel-cs-ocr-1-4-1-b-denary-to-binary`            | 1-4-1-b | 7     | no           |
| `alevel-cs-ocr-1-4-1-c-denary-to-sign-magnitude`    | 1-4-1-c | 7     | yes          |
| `alevel-cs-ocr-1-4-1-c-denary-to-twos-complement`   | 1-4-1-c | 7     | yes          |
| `alevel-cs-ocr-1-4-1-c-twos-complement-to-denary`   | 1-4-1-c | 7     | yes          |
| `alevel-cs-ocr-1-4-1-d-binary-addition`             | 1-4-1-d | 7     | no           |
| `alevel-cs-ocr-1-4-1-d-twos-complement-subtraction` | 1-4-1-d | 7     | yes          |
| `alevel-cs-ocr-1-4-1-e-denary-to-hexadecimal`       | 1-4-1-e | 7     | no           |
| `alevel-cs-ocr-1-4-1-f-binary-to-hexadecimal`       | 1-4-1-f | 7     | no           |
| `alevel-cs-ocr-1-4-1-f-hexadecimal-to-binary`       | 1-4-1-f | 7     | no           |
| `alevel-cs-ocr-1-4-1-f-hexadecimal-to-denary`       | 1-4-1-f | 7     | no           |
| `alevel-cs-ocr-1-4-1-g-denary-to-floating-point`    | 1-4-1-g | 7     | yes          |
| `alevel-cs-ocr-1-4-1-g-floating-point-to-denary`    | 1-4-1-g | 7     | yes          |
| `alevel-cs-ocr-1-4-1-g-normalise-floating-point`    | 1-4-1-g | 7     | yes          |
| `alevel-cs-ocr-1-4-1-h-floating-point-addition`     | 1-4-1-h | 7     | yes          |
| `alevel-cs-ocr-1-4-1-i-masks`                       | 1-4-1-i | 7     | yes          |
| `alevel-cs-ocr-1-4-1-i-shifts`                      | 1-4-1-i | 7     | yes          |

## A-Level Computer Science, strand 2: Boolean algebra (S5, 2026-11-27)

`app/templates/alevel_cs_boolean.py`, joined to `alevel_cs.TEMPLATES`, so the same build and
preview make it. 9 templates, 7 items each, for 1.4.3 (a) to (e).

- Answers come from the CS engine (`app/cs/logic.py`: truth tables, `simplify`, Karnaugh maps,
  `full_adder`). Each `recheck` reads the question back and checks it without `app.cs.logic`:
  its own evaluator built on Python's `ast` module (OCR's binding, NOT, AND, XOR, OR, is Python's
  for `~ & ^ |`), the shapes of the two expressions for the named rules, binary arithmetic for the
  full adder and an edge-by-edge simulation for the flip-flop.
- A Boolean expression cannot be marked as text (one function has many right forms), so a
  question asks for something with one right form: a column of bits, one bit, a count, or one of
  four options (`multiple_choice`) where exactly one is equivalent to what the question
  describes. Wrong options are near misses (a literal negated, a term dropped, AND and OR
  swapped), each checked not to be equivalent.
- Questions state what they depend on: truth table rows in counting order, top row first;
  Karnaugh map rows and columns in the order 00, 01, 11, 10; when a D type flip-flop changes.
- Citations: the leaf's location citation plus the DfE subject content line "Boolean algebra"
  (`alevel_cs_sources.BOOLEAN_ALGEBRA`).
- Engine record (version 2, lead ruling 2026-12-01): each template's `maths-engine` check notes
  end "The recheck established that …" with exactly what its recheck proves (`ESTABLISHED`), for
  example that the marked option, and no other, has the truth table the question describes. The
  reviewer is shown these notes word for word, and a test breaks each item the way the statement
  rules out and expects the recheck to fail.
- `core.make_item` now copies `options`; the preview shows them with the right one in bold.
- A Karnaugh map question asks for the simplest sum of products (a factored form can have fewer
  letters). Every item that uses OCR's symbols lists what they mean as a fact (decision 0009).

| Template                                           | Topic   | Type              | Facts (0009) |
| -------------------------------------------------- | ------- | ----------------- | ------------ |
| `alevel-cs-ocr-1-4-3-a-define-a-problem`           | 1-4-3-a | `multiple_choice` | yes          |
| `alevel-cs-ocr-1-4-3-b-simplify-expression`        | 1-4-3-b | `multiple_choice` | yes          |
| `alevel-cs-ocr-1-4-3-b-karnaugh-map-three-letters` | 1-4-3-b | `multiple_choice` | yes          |
| `alevel-cs-ocr-1-4-3-b-karnaugh-map-four-letters`  | 1-4-3-b | `multiple_choice` | yes          |
| `alevel-cs-ocr-1-4-3-c-de-morgan`                  | 1-4-3-c | `multiple_choice` | yes          |
| `alevel-cs-ocr-1-4-3-c-name-the-rule`              | 1-4-3-c | `multiple_choice` | yes          |
| `alevel-cs-ocr-1-4-3-d-truth-table`                | 1-4-3-d | `short_answer`    | yes          |
| `alevel-cs-ocr-1-4-3-e-full-adder`                 | 1-4-3-e | `short_answer`    | yes          |
| `alevel-cs-ocr-1-4-3-e-d-type-flip-flop`           | 1-4-3-e | `short_answer`    | yes          |

More Boolean rules forms on 1.4.3 (c) (lead 2026-12-15: topics furthest below 10 families
first). Each asks a different thing, has its own family and opens differently from `de-morgan`
and `name-the-rule`; each lists OCR's notation, the named rules and De Morgan's laws in `facts`,
so it needs individual approval:

- `rule-apply` (`cs-rule-apply`, `multiple_choice`): "Applying distribution to B ∧ (C ∨ A) gives
  which of these?" The rule is distribution (expanding a bracket), association, or one of De
  Morgan's laws on a bracket inside a larger expression. The wrong options are the usual slips
  (the wrong operation, the wrong letter repeated, a NOT left out), every option has the same
  letters, brackets and length as the right one, and at least one wrong option uses exactly the
  right one's operators, so none stands out (lead, 2026-12-15; an association question puts a NOT
  on one letter so this is possible). The
  recheck reads every option with its own evaluator and checks exactly one has the expression's
  truth table.
- `rule-wrong-row` (`cs-rule-wrong-row`, `short_answer`): "A student rewrites ¬(A ∨ C) ∨ B as
  (¬A ∨ ¬C) ∨ B. When A = 0, what values of B and C make the two give different results? Give B
  then C as two bits (for example 01)." The rewrite misapplies distribution or De Morgan's laws.
  The given letter and value are chosen so that exactly one pair of values for the other two
  letters shows the difference (lead, 2026-12-15: one right answer); the recheck tries all four
  pairs itself, checks every value the explanation gives and that the explanation's correct
  rewrite has the first expression's truth table.

Both forms draw from a fixed list of expression shapes (10 for `rule-apply`, 8 for
`rule-wrong-row`), one item per shape, so no two items in a family are the same expression with
its letters reordered (lead, 2026-12-15); a test checks it.

More Karnaugh map forms on 1.4.3 (b) (lead 2026-12-15: topics furthest below 10 families
first). Each has its own family and opens differently from the existing map questions; each
states the map's row and column order and lists OCR's notation and how Karnaugh map groups work
in `facts`, so it needs individual approval:

- `kmap-fewest-groups` (`cs-kmap-fewest-groups`, `short_answer`): "What is the fewest groups that
  cover every 1 in this Karnaugh map of Q? ..." Ten three-letter maps from a fixed list, answers
  from 1 to 4, and several where every smallest set of groups wraps round from the first column
  to the last (lead: not learnable from simple adjacency). The recheck searches every set of
  valid groups itself and checks the groups the explanation names.
- `kmap-group-term` (`cs-kmap-group-term`, `multiple_choice`): "Which product term does one group
  of this Karnaugh map of Q give? ... The group is the cells (A = 1, BC = 00) and (A = 1,
  BC = 10)." Seven maps, each group a different set of cells and as large as its map allows;
  three wrap round the edges. The options are every NOT pattern of the same letters, so none
  stands out. The recheck confirms the cells are one valid group of 2 or 4 cells (a rectangle,
  wrapping allowed) that holds only 1s and that no larger group of 1s contains, that exactly one
  option is 1 on exactly those cells, and the number of 1s the explanation gives (so a change
  anywhere in the map is caught).

No two items in either family are the same map (or map and group) with its letters renamed or
flipped; tests check it.

More D type flip-flop and adder forms on 1.4.3 (e) (lead 2026-12-15: topics furthest below 10
families first). Each has its own family and opens differently from `full-adder` and
`d-type-flip-flop`; each declares how the part works in `facts`, so it needs individual
approval:

- `adder-chain-carries` (`cs-adder-chain-carries`, `short_answer`): "Four full adders are chained
  to add the 4-bit numbers A = 1110 and B = 0011 ... How many of the four adders give a carry out
  of 1?" Seven fixed pairs, chosen so the answers 0 to 4 all appear and none is more than twice as
  common as another (lead). The writer chains the CS engine's full adder; the recheck adds the
  three bits in each column as numbers and checks every sum and carry the explanation gives.
- `flip-flop-timeline` (`cs-flip-flop-timeline`, `short_answer`): Q is stated before the first
  rising edge (lead), D is given as a timeline ("D is 0 at t = 0 and changes value only at t =
  3.5, 4.5, 5.5 and 6.5"), and the question asks for Q just after each of the edges at t = 2, 4, 6
  and 8 as four bits. Every timeline holds a pulse of D that starts and ends between two edges, so
  Q never shows it, and D never changes on an edge. The writer walks the timeline; the recheck
  counts the changes before each edge and checks the pulse, the explanation's values of Q and D
  (it starts from the stated Q), and that the example in the question is the fixed format example
  and not the answer, so a change anywhere in the question is caught.

## A-Level Computer Science, strand 3: algorithm tracing (S5, 2026-12-01)

`app/templates/alevel_cs_tracing.py`, joined to `alevel_cs.TEMPLATES`. 9 templates, 7 items each,
for 2.3.1 (e) and (f): bubble sort after a pass, bubble sort pass count, insertion sort after a
pass, quick sort first partition, binary search items looked at, shortest distance, stack
contents, circular queue pointers and binary search tree traversals.

- Answers come from the CS engine (`app/cs/tracers.py`). Each `recheck` reads the question back
  and recomputes with its own short implementation of the stated procedure (Bellman-Ford for the
  shortest distance), and also checks that the question's numbers are the drawn ones.
- Each question states the exact procedure it depends on (left-to-right passes, when a bubble
  sort stops, the pivot rule, `mid = (low + high) DIV 2` with positions from 0, how a circular
  queue's pointers start and wrap, how values go into the tree, what each traversal visits). A
  list answer is written with commas, and the question says so.
- Citations follow the lead's ruling of 2026-12-01: OCR by location only (no quoted text), and a
  quoted line from the DfE subject content for computer science (Open Government Licence v3.0):
  "following and writing algorithms" (paragraph 4, page 2), from
  `alevel_cs_sources.FOLLOWING_ALGORITHMS`. The quote check skips the OCR location citation.
- Every item lists the procedure it relies on in `facts` (decision 0009) and needs individual
  human approval.

## A-Level Computer Science, strand 4: program tracing (S5, 2026-12-01)

`app/templates/alevel_cs_programs.py`, joined to `alevel_cs.TEMPLATES`. 15 templates, 7 items
each, for 2.2.1 (a) to (d) (OCR reference pseudocode: loops, selection, MOD and DIV, arrays,
recursion, a parameter that hides a global, byRef and byVal, functions) and 1.2.4 (c) (Little Man
Computer).

- The program is in the item's `code` field (with `code_language`, `pseudocode` or `lmc`), shown
  under a one-line question; one statement per line, blocks indented by four spaces. The CS engine
  runs it (`app/cs/pseudocode.py`, `app/cs/lmc.py`) for the answer.
- Each `recheck` first checks the question is exactly the one its parameters draw, then reads the
  program back from the question and works it out with its own few lines of Python (closed forms,
  ranges, digit lists; never the interpreter), and checks every value the explanation states and
  its final "prints …" clause.
- Engine record (lead ruling 2026-12-01): each template's `maths-engine` notes end "The recheck
  established that …" with exactly what it proves (`ESTABLISHED`); tests break items the way each
  statement rules out (a wrong output, a wrong stated value, a changed program number, an array
  that does not match its declared size, an LMC question without its BRP rule) and expect the
  recheck to fail.
- Every question states what it depends on: how BRP branches (zero or more), that a parameter is
  local, that array positions start at 0, that a list answer is separated by commas.
- Every item declares how the language behaves in `facts` (decision 0009) and needs individual
  approval. 2.2.1 items quote the DfE line "fundamentals of programming"; no DfE line covers
  Little Man Computer, so 1.2.4 (c) items cite by location only.
- Display: the app shows `code` as a code block (W29); this strand stays draft until that is on
  dev.

More sequence, iteration and branching forms on 2.2.1 (a) (lead 2026-12-16: topics furthest
below 10 families first). Neither asks what a program prints; each has its own family and
opening, shows its program in `code` and declares how OCR's pseudocode behaves in `facts`, so it
needs individual approval:

- `loop-line-count` (`cs-loop-line-count`): "How many times does the line `total = total + j`
  run?" Seven fixed programs, each a different shape (a for loop, a while loop, a do ... until
  loop, nested loops, a loop with an if inside), with seven different answers. The engine counts
  the line's runs in its trace; the recheck turns the program into Python line by line, runs it
  with a counter after that line and checks the values the explanation lists.
- `branch-boundary` (`cs-branch-boundary`): "This program reads a whole number into x. What is the
  smallest whole number that makes it print medium?" (or the largest). Seven fixed if ... elseif
  ... else programs mixing `>`, `>=`, `<` and `<=`, with seven different answers. The engine runs
  the program for every whole number from -100 to 200; the recheck does the same with its Python
  version, checks the numbers that print the word form one bounded range with no gaps, and checks
  the range the explanation gives. Declares a new fact on `input` and `int` (`INPUT_FACT`),
  cited by location to the specification's pseudocode guide (appendix 5d, page 33).

## A-Level Computer Science, strand 5a: scheduling algorithms (S5, 2026-12-09)

`app/templates/alevel_cs_scheduling.py`, joined to `alevel_cs.TEMPLATES`. 5 templates, 7 items
each, for 1.2.1 (d): first come first served (when a process finishes), shortest job first (the
finishing order with every process waiting from time 0, and when a process finishes with staggered
arrivals), shortest remaining time and round robin (when a process finishes).

- The CS engine (`app/cs/scheduling.py`) works out each schedule for the answer. Each `recheck`
  checks the question is the one its parameters draw, reads the processes back from the question
  and works the schedule out by its own second method (a closed formula for first come first
  served, event-to-event jumps for shortest remaining time, one time unit at a time round the
  remaining processes for round robin), then checks the answer, every stretch of processor time
  the explanation lists and its final clause. The cross-check caught a recheck bug while the
  templates were written (round robin skipped the next process after one finished), so the engine
  and the recheck do disagree when either is wrong.
- Every question states what it depends on: no time to switch between processes; for shortest job
  first, that a process runs to the end once it starts; for shortest remaining time, that a shorter
  arrival interrupts; for round robin, the time quantum, that all processes arrive at time 0 in
  the listed order, that a process that still needs time joins the back of the queue and that a
  process gives up the processor as soon as it finishes. Parameters are drawn so that no tie ever
  decides a schedule (distinct needs; `srt_has_tie` for shortest remaining time).
- Engine record: each template's notes end "The recheck established that …" (`ESTABLISHED`);
  tests break items the way each statement rules out (a wrong answer or order, a wrong stretch, a
  changed need in the question) and expect the recheck to fail.
- Every item declares how its algorithm works in `facts` (decision 0009) and needs individual
  approval. Citations: the leaf's OCR location and the DfE line "the need for and functions of
  systems software" (paragraph 4, page 2), the line the topic tree already quotes for 1.2.1.
- No model checks yet (no live model calls in this change).

## A-Level Computer Science, strand 5b: SQL (S5, 2026-12-09)

`app/templates/alevel_cs_sql.py`, joined to `alevel_cs.TEMPLATES`. 5 templates, 7 items each, for
1.3.2 (d): `and-count` (how many rows a SELECT with AND returns); `or-items`, `like-items` (a `%` wildcard)
and `join-items` (an INNER JOIN), which list the items in table order; and `delete-count` (how
many rows a DELETE leaves).

- The query is in the item's `code` with `code_language` `sql` (lead ruling 2026-12-09; schema
  #729), and the table is one sentence of the question. The tables hold stock items and towns,
  never people. A list answer gives the items in the order their rows are listed, and the question
  says so.
- The CS engine's SQL runner (`app/cs/sql.py`) is Python's built-in sqlite3, in memory, on tables
  built for the question: no file, network or extension; an authorizer allows only reading the
  question's tables (and, for a DELETE, deleting from the one named table); one statement only;
  rows come back in the first table's listed order. Each `recheck` checks the question and query
  are the ones its parameters draw, reads the table and the query back and filters the rows with
  its own Python, then checks the answer, every row the explanation names and its last clause.
- Parameters are drawn so each condition matters (AND: each part alone picks more rows; OR: each
  part picks its own rows) and a list has two or three items.
- Engine record: each template's notes end "The recheck established that …" (`ESTABLISHED`);
  tests break items (a wrong answer or order, a wrong row named, a changed query) and expect the
  recheck to fail.
- Every item declares how SQL behaves in `facts` (decision 0009) and needs individual approval.
  Citations: the leaf's OCR location and the DfE line on databases (paragraph 5, page 2), the line
  the topic tree already quotes for 1.3.2. No model checks yet (no live model calls).
- Display: the app shows the query as an "SQL query" code block and reads it aloud (core's
  `ProgramLanguageSchema`, which the API's content sync and flashcards route use; F41, W37).

## A-Level Computer Science, strand 6a: compression (S5, 2026-12-10)

`app/templates/alevel_cs_compression.py`, joined to `alevel_cs.TEMPLATES`. 5 templates, 7 items
each, for 1.3.1 (b): `rle-encode` and `rle-decode` (run length encoding of a text in the letters A
to E), `rle-saving` (how many bytes encoding saves), and `dict-encode` and `dict-decode`
(dictionary coding of a six-word text with a five-word dictionary).

- Every question states its convention: a run is written as its length followed by its character,
  so XXX becomes 3X (runs of 1 to 6, so a count is one digit); for sizes, one byte for each
  character of the text and for each count and character of the encoded form; dictionary numbers
  count from 1. Parameters are drawn so that neighbouring runs use different letters, encoding
  saves at least one byte, and a text uses at least four of the dictionary's words.
- The CS engine (`app/cs/compression.py`) gives each answer. Each `recheck` checks the question is
  the one its parameters draw, reads the text, code or dictionary back from the question and works
  the answer out by a second method (regular expressions for runs and pairs, a lookup built from
  the dictionary sentence), then checks the answer, the working the explanation gives and its
  final clause.
- Engine record: each template's notes end "The recheck established that …" (`ESTABLISHED`);
  tests break items (a wrong answer, a wrong run, pair, size or dictionary number in the working,
  a changed question) and expect the recheck to fail.
- Every item declares how its coding method works in `facts` (decision 0009) and needs individual
  approval. Citations: the leaf's OCR location only, as the topic tree has for 1.3.1: no DfE subject
  content line or annex topic covers compression. No model checks yet (no live model calls).

More compression forms on 1.3.1 (b) (lead 2026-12-15: topics furthest below 10 families first).
Each asks a different thing, has its own family and opens differently from the strand 6a forms;
each states its convention and declares how its coding method works in `facts`, so it needs
individual approval:

- `rle-wrong-pair` (`cs-rle-wrong-pair`): "A student encoded CCCEEEEEBAAAAAABBBBBB as 3C5E1B6A5B
  using run length encoding ... Which pair is it?" One run's count is one too high or too low and
  that pair appears once. The recheck finds the runs itself, compares the two encodings pair by
  pair and checks exactly one pair differs, then checks the right encoding the explanation gives.
- `rle-which-shorter` (`cs-rle-which-shorter`, multiple choice): "Three texts are to be stored
  using run length encoding. ... Which text takes fewer bytes once encoded: EABBB, ABBBC or
  CCCDDDEEEE?" Each text has three runs; one is 8 or more characters and the others 5 or fewer, so
  none ties. The recheck counts each text's runs and sizes and checks exactly one saves bytes.
- `dict-build` (`cs-dict-build`): "A dictionary is built from the text "box red bag big red big"
  by numbering each different word in the order it first appears, counting from 1. Encode the
  text ..." The engine's new `dict_build` gives the dictionary; the recheck builds its own lookup
  word by word and checks the dictionary and numbers the explanation gives.
- `dict-saving` (`cs-dict-saving`): "Dictionary coding is used to store the text "..." ... How many
  bytes are saved?" Letters take one byte each and spaces are not stored; each number takes one
  byte; the dictionary is not counted. The recheck counts letters and words itself.

## Look-alike families (S5, 2026-12-10)

A template may name a look-alike family (`Template.look_alike`); `make_item` copies it into each
item as `look_alike` (item schema: optional kebab-case string, at most 40 characters). Templates
whose questions read alike although they sit on different learning points share a family, so the
app can spread them as if they were one learning point (lead request 2026-12-10; reader F44).

- A-Level CS families are declared next to their templates: each topic module
  (`alevel_cs_programs`, `alevel_cs_sql`, `alevel_cs_scheduling` and the rest) has its own
  `LOOK_ALIKE`, grouped under a comment per topic, and `alevel_cs.OWN_LOOK_ALIKE` holds the
  number-representation ones; `alevel_cs.LOOK_ALIKE` merges them and refuses a family declared
  twice (lead 2026-12-11, so forms PRs on different topics stop editing one shared list). A new
  form adds its family at the end of its own topic's block. Families include `cs-trace-print`,
  `cs-scheduling`, `cs-floating-point`, `cs-sql-product`, `cs-karnaugh`, `cs-bubble-sort` and
  `cs-lmc`, `cs-rle`, `cs-dict-coding`, `cs-linked-list` and `cs-hash-table`.
  `test_questions_that_open_alike_on_different_learning_points_share_a_family` fails if two
  templates on different learning points open with the same six words without sharing a family;
  it masks values as F's `stemOpening` does (binary of 4+ digits, uppercase hex of 2+ characters,
  numbers) and lower-cases.
- The family only steers serving, so a rebuild that adds or changes it keeps each item's review
  record and version (`build.SERVING_KEYS`).

## A-Level Computer Science: a second kind of question on one-kind topics (S5, 2026-12-10)

Lead plan 2026-12-10 (owner bug: alike questions back to back). Five topics had only one kind of
question; each gains a second that changes the task and the opening, not only the numbers. Existing
stems are not reworded (that would restart their review records); only new templates vary.

- 1.4.1 (e) `hexadecimal-addition` (`alevel_cs.py`): "Add the hexadecimal numbers 24 and 6F." Two
  two-digit numbers whose right-hand column carries, sum at most FF. The recheck adds column by
  column with its own carry and checks both denary values and the sum the explanation gives.
- 1.4.1 (h) `floating-point-subtraction` (`alevel_cs.py`): "Work out A - B, where A has mantissa
  …", the format sentence after the task; the exponents differ. Family `cs-floating-point`. Engine
  record and broken-intermediate tests as for addition.
- 1.4.3 (a) `define-a-problem-count` (`alevel_cs_boolean.py`): the problem sentence first, then
  "For how many of the 8 combinations of A, B and C is Q equal to 1?" (3 to 6). The recheck finds
  the sentence's own rule and checks the count, the rows listed and the expression stated.
- 1.4.3 (d) `gate-circuit-output` (`alevel_cs_boolean.py`): a circuit in one unambiguous sentence
  ("A and B go into an AND gate. The output of the AND gate and input C go into an OR gate, whose
  output is Q", sometimes through a NOT gate), then Q for given inputs. The recheck works each gate
  with Python's bit operators and checks every gate output the explanation gives.
- 2.2.1 (c) `global-final-value` (`alevel_cs_programs.py`): "After this program runs, what value
  does the global variable total hold?" A procedure adds to the global, another has a parameter
  named total; no print. Its own family, `cs-scope-final-value` (lead 2026-12-10: the final value
  is a different thing asked from `local-and-global`'s output, so they do not feel identical).

Reversed forms (owner 2026-12-10: no identically feeling question twice; a kind may recur in a
different form). Each is a new template with its own look-alike family and recheck:

- `hexadecimal-missing-addend` (`cs-hex-missing-addend`): "4B plus which hexadecimal number makes
  67?" The right-hand column borrows; the recheck subtracts column by column with its own borrow.
- `boolean-which-row` (`cs-boolean-which-row`): "Which of these rows of inputs makes Q equal to
  1?" then the problem sentence; four rows, exactly one makes Q 1 by the sentence's own rule.
- `gate-find-input` (`cs-gate-find-input`): "For which value of C is Q equal to 1, when A = 1 and
  B = 0?" then the circuit sentence; drawn only when exactly one value of C works.
- `scope-start-value` (`cs-scope-start-value`): the program starts `global total = start` and the
  question gives the final total; the engine finds the start by running the program for each
  candidate (it must be unique) and the recheck works it out by subtracting the additions.
- No reversed form for floating point subtraction (it does not reverse cleanly).

More binary forms on 1.4.1 (b) (lead 2026-12-15: topics furthest below 10 families first). Each
asks a different thing and has its own family; binary place values are course content, so they
declare no facts:

- `binary-largest` (`cs-bin-largest`, multiple choice): "Which of these 8-bit unsigned binary
  numbers has the largest value: 01000000, 00110010, 01000011 or 00010111?" The top two share
  their left-hand four bits, so the right-hand four decide. The recheck reads the numbers back,
  checks they are the options, works out each value by place values and checks the marked option
  and the denary values the explanation gives.
- `binary-leftmost-one` (`cs-bin-leftmost-one`, numeric): "In the 8-bit unsigned binary number
  11001111, what is the leftmost 1 worth in denary?" Another 1 always sits to its right. The
  recheck works out the place as a power of two and checks the explanation's place value.
- `bits-needed` (`cs-bits-needed`): "How many bits are needed to write the denary number 27 in
  unsigned binary?" (4 to 10 bits). The recheck converts by repeated division and checks the
  reach of one bit fewer (all 1s, summed as powers of two) and the binary form the explanation
  gives.
- Not built: the largest number k bits can hold (it reads like the two's complement "largest
  value" question on 1.4.1 (c)), adding (1.4.1 (d)) and shifting (1.4.1 (i)).

Further binary forms on 1.4.1 (b) (lead 2026-12-15, second set). Each has its own family and
opening; place values are course content, so they declare no facts:

- `binary-count-ones` (`cs-bin-count-ones`): "How many 1s are there when 118 is written as an
  8-bit binary number?" The count is drawn first (2 to 6) so answers vary. The recheck converts
  by repeated division and checks the place values, binary form and count the explanation gives.
- `binary-next` (`cs-bin-next`): "In 8-bit binary, what number comes straight after 01000111?"
  The number always ends in at least two 1s, so the carry runs. The recheck works out the value by
  place values, adds 1 and converts back by repeated division.

More binary arithmetic forms on 1.4.1 (d) (lead 2026-12-15: topics furthest below 10 families
first). Each asks a different thing and has its own family; column addition is course content, so
they declare no facts:

- `binary-missing-addend` (`cs-bin-missing-addend`): "10000011 plus which 8-bit unsigned binary
  number makes 10110000?" Drawn only when some column carries (so the answer is not just the bits
  that differ). The recheck works out both values by place values, subtracts, converts back by
  repeated division and checks the denary values and difference the explanation gives.
- `binary-carries` (`cs-bin-carries`): "When the 8-bit unsigned binary numbers 01101011 and
  01111110 are added, how many columns carry a 1 into the next column?" At least two columns
  carry and the sum fits in 8 bits. The recheck adds column by column itself and checks the sum,
  the carries and the count the explanation gives.
- Not built: an overflow question (the specification's wording for 1.4.1 (d) does not name
  overflow) and a missing number in a two's complement subtraction (it feels like the missing
  addend).

Further binary arithmetic forms on 1.4.1 (d) (lead 2026-12-15, second set: new families only; the
14 owner-approved items stay as they are):

- `twos-missing-subtrahend` (`cs-twos-missing-subtrahend`): "11000111 minus which 8-bit two's
  complement number gives 11110000?" Declares `TWOS_NEGATE`. The recheck reads both numbers as
  signed values itself, subtracts, writes the answer back in two's complement and checks the
  explanation word for word.
- `binary-borrows` (`cs-bin-borrows`): "When the 8-bit unsigned binary number 10111100 is taken
  from 11001001, how many columns have to borrow from the column to their left?" At least two
  columns borrow. The engine gains `bases.subtract_unsigned` (difference and borrows); the recheck
  subtracts column by column itself and checks the difference and the borrowing columns named.
  Column subtraction is course content, so it declares no facts.

More hexadecimal forms on 1.4.1 (e) (lead 2026-12-10: shorter lessons, every honest form built;
ceiling 6). Each asks a different thing and has its own family:

- `hexadecimal-largest` (`cs-hex-largest`, multiple choice): "Which of these hexadecimal numbers
  has the largest value: B6, 73, C1 or C6?" The top two share a first digit, so the second digit
  decides. The recheck reads the numbers back from the question, checks they are the options,
  works out each value with its own place-value sum and checks the marked option and the denary
  values the explanation gives.
- `hexadecimal-digit-value` (`cs-hex-digit-value`, numeric): "In the hexadecimal number E77, what
  is the digit E worth in denary?" The digit appears once and is in the 16s or 256s place; never 0,
  or 1 (its worth would be a place value the hint names). The recheck works out the place and the
  product and checks the explanation's working.
- `hexadecimal-digits-needed` (`cs-hex-digits-needed`): "How many hexadecimal digits are needed to
  write the denary number 2784?" The count (2 to 4) never equals the number of denary digits. The
  recheck converts by repeated division and checks the capacities and the hexadecimal form the
  explanation gives; each capacity used (F, FF, FFF, FFFF) is a declared fact with a `cs_base` proof.
- Not built (they do not ask a different thing): converting to or from binary or denary (that is
  1.4.1 (f)), counting on by one (addition again), subtraction (the missing addend's set-up).

More shift and mask forms on 1.4.1 (i) (lead 2026-12-15: topics furthest below 10 families first).
Each asks a different thing, has its own family and declares the same fact as its forward form:

- `mask-which-op` (`cs-mask-which-op`, multiple choice, `MASK_RULES`): "Which operation turns the
  8-bit binary number 11110110 into 11111110 with the mask 01111000: AND, OR or XOR?" Drawn only
  when the three operations give three different results. The recheck works out all three with
  Python's own bit operators, checks exactly one matches and is marked, and checks the three
  results the explanation states.
- `shift-before` (`cs-shift-before`, `SHIFT_FILL`): "An 8-bit register is given a logical shift
  left by 3 places and then holds 10010000. The 3 bits shifted out were 0s. What did it hold
  before the shift?" Logical shifts left and right only (an arithmetic shift right cannot be
  undone this way). The recheck checks the filled bits are 0s, shifts back with Python's
  operators and checks the earlier value the explanation gives.
- Not built: a second arithmetic shift form (an arithmetic shift right loses bits it cannot put
  back) and "what does a left shift multiply by" (a rule recall, not a working).

Further shift and mask forms on 1.4.1 (i) (lead 2026-12-15, second set: new families only; the
14 owner-approved items stay as they are):

- `mask-design` (`cs-mask-design`, `MASK_RULES`): "Write the 8-bit mask that, used with AND,
  clears the 1s and 2s bits of any 8-bit number and leaves the other bits unchanged." AND clears,
  OR sets and XOR flips one to three neighbouring bits. The engine applies the mask to all 256
  bytes; the recheck tries the given mask on every byte with Python's own operators and checks the
  rule, places and mask the explanation gives.
- `shift-which-way` (`cs-shift-which-way`, `SHIFT_FILL`): "A logical shift of 1, 2 or 3 places
  turns the 8-bit number 00100101 into 00010010. Which way was it shifted, and by how many
  places?" Drawn only when exactly one of the six shifts fits. The recheck tries all six itself
  and checks the six results the explanation lists.

More floating point representation forms on 1.4.1 (g) (lead 2026-12-11: topics furthest below
10 families first). Each has its own family and records what its recheck established
(`FORM_ESTABLISHED`, version 1):

- `fp-which-normalised` (`cs-fp-which-normalised`, multiple choice): which one of four listed
  mantissas is normalised? The other three start 00 or 11. The recheck reads the mantissas back,
  checks exactly one has first two bits that differ, and checks the first two bits the
  explanation gives for each.
- `fp-largest-value` (`cs-fp-largest`, numeric): the largest positive number a format can hold,
  for mantissas of 5 to 8 bits and exponents of 3 to 5 bits (`_fp_format`). The engine decodes
  0 then ones for both; the recheck works out (1 - 2^-(m-1)) x 2^(2^(e-1) - 1) itself.
- `fp-compare` (`cs-fp-compare`): which of A and B is larger, drawn so the larger mantissa is the
  smaller number (the exponents decide).
- `fp-precision-gap` (`cs-fp-gap`, numeric): the difference between a number and the next larger
  one with the same exponent (one unit of the last mantissa place, 1/128 x 2^e; Codex on #851: adding one can carry, so it is not a one-bit change). The explanation names
  the next mantissa, so a changed question mantissa is caught.

Further floating point representation forms on 1.4.1 (g) (lead 2026-12-15: (g) targets 10
families). Each has its own family and opening, records what its recheck established
(`FORM_ESTABLISHED`) and declares the place-value facts:

- `fp-missing-exponent` (`cs-fp-missing-exponent`): "A floating point number has
  mantissa 10001111. What exponent, in denary, makes it worth -0.220703125?" The engine tries all
  16 exponents and needs exactly one; the recheck divides the value by the mantissa's own value
  and checks the ratio and power the explanation gives.
- `fp-same-value` (`cs-fp-same-value`, multiple choice): which of three mantissa and exponent
  pairs is worth the same as a normalised number. The right one is the number with its mantissa
  moved right 1 or 2 places (no bits lost) and its exponent raised to match; the others use the
  same moved mantissa with other exponents, drawn so the right one's exponent is sometimes the
  largest, sometimes the middle and sometimes the smallest (it never gives the answer away). The
  recheck values every option itself.

More scheduling forms on 1.2.1 (d) (lead 2026-12-11: topics furthest below 10 families first),
in `alevel_cs_scheduling.py`. Each has its own family; each answer and explanation is built by one
function that the writer feeds the engine's schedule and the recheck feeds its own:

- `sched-waiting` (`cs-sched-waiting`): how long a process waits under shortest job first (finish
  less arrival less need; `WAIT_FACT`).
- `sched-which-algorithm` (`cs-sched-which`): which of first come first served, shortest job
  first and shortest remaining time gives a listed run; the three runs always differ and no tie
  decides the shortest remaining time run.
- `sched-sjf-saving` (`cs-sched-saving`): by how much the average waiting time falls when
  shortest job first replaces first come first served (all arrive at time 0; the drop is a whole
  number).
- `rr-switches` (`cs-sched-switches`): how many times round robin switches between processes
  (turns less one; a process's back-to-back turns count as one).
- `srt-running-at` (`cs-sched-running-at`): which process runs in a given time unit under
  shortest remaining time, drawn so first come first served would run a different one.
- `parse_processes` no longer needs the process list at the start of the question.

Reversed SQL forms on 1.3.2 (d) (lead 2026-12-11: topics furthest below 10 families first), in
`alevel_cs_sql.py`. The question gives the result and asks for part of the query, so the `code`
holds a placeholder (`condition`, `'?'`) and is not run as it stands; each has its own family:

- `sql-which-condition` (`cs-sql-which-condition`): which of four listed conditions (Price >,
  Stock <, Category =, Price <) makes `SELECT Item FROM Product WHERE ...` return exactly the
  stated items? Answer the letter. sqlite runs each condition; the recheck filters with its own
  Python and checks that exactly one condition fits and the rows the explanation names for each.
- `sql-join-town` (`cs-sql-join-town`): the join returns exactly the stated items; which town
  does its WHERE clause name? sqlite runs the join for each town and only one may fit.
- Not built: forms that need statements the current items do not use (INSERT, UPDATE, ORDER BY,
  aggregates). Whether OCR's 1.3.2 (d) covers them cannot be read from the cited location alone.

More Little Man Computer forms on 1.2.4 (c) (lead 2026-12-11: topics furthest below 10 families
first), in `alevel_cs_programs.py`. Each has its own family:

- `lmc-machine-code` (`cs-lmc-machine-code`): which number the assembler puts in a mailbox that
  holds an instruction with an address (`LMC_CODES_FACT`: ADD 1xx, SUB 2xx, STA 3xx, LDA 5xx, BRA
  6xx, BRZ 7xx, BRP 8xx, INP 901, OUT 902, HLT 000). Three program shapes; the engine's
  `lmc.assemble` gives the answer and the recheck assembles that mailbox itself.
- `lmc-mailbox-after` (`cs-lmc-memory`): what a counting loop leaves in `count` or `n` when it
  halts. The recheck works out the values n takes with a range and checks each one the
  explanation lists.
- `lmc-missing-input` (`cs-lmc-missing-input`): given the first input and the output, what was
  the second input (reversed arithmetic)?

More recursion forms on 2.2.1 (b) (lead 2026-12-11: topics furthest below 10 families first), in
`alevel_cs_programs.py`. Each has its own family:

- `recursion-call-count` (`cs-recursion-calls`): how many times a two-branch recursive function
  is called in all, counting the first call. The engine runs the same program with a global
  counter added; the recheck uses the recurrence 1 + calls(n - 1) + calls(n - 2) and checks each
  count the explanation lists.
- `recursion-missing-base` (`cs-recursion-missing-base`): the program prints a stated number; what
  is the global `start` that f(1) returns (0 to 99)? The engine tries every candidate and needs
  exactly one; the recheck subtracts the sum f adds on its way down.

Further recursion forms on 2.2.1 (b) (lead 2026-12-15: toward 10 families), in
`alevel_cs_programs.py`. Each has its own family and opening, and declares its facts (two declare
the new `CALL_FACT`: a subroutine waits for a call it makes to return, then carries on):

- `recursion-never-stops` (`cs-recursion-never-stops`): "Which of the calls f(11), f(14) and
  f(21) never reaches its base case?" for a function whose base case tests n == base and whose
  recursive call takes k off n. The engine runs each call and exactly one ends in its "too many
  nested calls" error; the recheck decides by remainders instead and checks each path of n the
  explanation follows.
- `recursion-waiting-calls` (`cs-recursion-waiting`): which calls are still waiting when the call
  that reaches the base case starts. The engine traces the calls by printing n as each starts;
  the recheck lists every value above the base by a range.
- `recursion-unwind` (`cs-recursion-unwind`): "In what order does this program print its
  numbers?" for a procedure that prints after its recursive call, so the numbers come out
  smallest first. The recheck sorts the values above 0 and checks the stopping value.

More parameter and function forms on 2.2.1 (d) (lead 2026-12-11: topics furthest below 10
families first), in `alevel_cs_programs.py`. Each has its own family:

- `byref-which-param` (`cs-byref-which`): one parameter of `change(amount, extra)` is byRef and
  the other byVal; given the output, which is byRef? The engine runs both headers and needs
  exactly one to give the output; the recheck works out both cases itself. Parameter names are
  words so a one-letter answer never shows up inside the hint.
- `function-missing-arg` (`cs-function-missing-arg`): `print(area(a, k) + area(c, d))` prints a
  stated number; what is k (1 to 20)? The engine tries every candidate and needs exactly one.

Further parameter and function forms on 2.2.1 (d) (lead 2026-12-15: toward 10 families), in
`alevel_cs_programs.py`. Each has its own family and opening:

- `byref-swapped-calls` (`cs-byref-swapped`): `change(a:byRef, b:byVal)` adds b × k to a and is
  called as `change(x, y)` then `change(y, x)`, so each call changes a different variable. The
  recheck works out both calls itself and checks the values the explanation gives after each.
- `function-nested-call` (`cs-function-nested`): `print(shift(scale(n)))` or the other way
  round, with `scale` returning n × m and `shift` n + k. The recheck finds which call is inner
  from the print line and checks both return values.
- `function-true-count` (`cs-function-true-count`): a loop counts how many i from 1 to a top value
  make `check(i)` (n MOD k == r) return true; three to six do. The engine traces the passing
  values; the recheck lists them by a range and checks the explanation names exactly those.

More scope forms on 2.2.1 (c) (lead 2026-12-10: shorter lessons, every honest form built; ceiling
6), in `alevel_cs_programs.py`. Each asks a different thing and has its own family; the answers
are names, and each declares `LOCAL_FACT` (a variable first assigned inside a subroutine, with no
global of that name, is local to it):

- `scope-local-names` (`cs-scope-local-names`): which variables are local to `tally`, in
  alphabetical order. Two parameters, a local variable and a second variable that is sometimes
  declared global at the top. The engine decides each name by running the program with a
  `print(name)` after the call; the recheck reads the parameters, the assignments and the
  `global` lines and checks the answer and the explanation's local and global names.
- `scope-error-variable` (`cs-scope-error-variable`): the program prints `total`, the parameter
  `num` and the local `extra` in one of six orders; which variable stops it? The engine runs it
  and reads the name from its "is not defined" error; the recheck takes the first printed name
  that is not declared global.
- `scope-which-changes` (`cs-scope-which-changes`): of three procedures (one assigns the global
  `total`, one has a parameter `total`, one assigns a local `sum`), in one of six orders, which
  changes the global? The engine calls each in turn and compares `total`; the recheck classifies
  each procedure from its header and body.
- Not built: the value on a second call (another trace; it would feel like the final-value form).

More floating point forms on 1.4.1 (h) (lead 2026-12-10: shorter lessons, every honest form
built; ceiling 4). Each has its own family and records what its recheck established
(`FORM_ESTABLISHED`, version 1); each opens with its task, then A and B, then the format:

- `fp-align-shift` (`cs-fp-align`): before adding, which number's mantissa moves right and by how
  many places (the exponents differ by 1 to 4)? Answer the letter and the places ("B 3"). The
  recheck decodes both exponents itself and checks the explanation's exponents, shift and shifted
  mantissa (sign bit copied in, no bits lost).
- `fp-precision-loss` (`cs-fp-precision`, numeric): two positive normalised numbers whose exact
  sum needs more than 8 mantissa bits; the sum is stored normalised with the extra bits cut off
  (`floating.encode_truncated`, positive values only). How much less than the exact sum is the
  stored value? The recheck truncates by its own halving and doubling and checks the values,
  stored bits and difference.
- `fp-sum-denary` (`cs-fp-denary`, numeric): A + B in denary. The weakest form (only the answer
  format differs from `floating-point-addition`), built last as the lead asked.
- Not built: a reversed form (normalisation loses information, so it has no unique answer),
  normalising a result (that is 1.4.1 (g)).

## A-Level Computer Science, strand 6b: linked lists and hash tables (S5, 2026-12-10)

`app/templates/alevel_cs_structures.py`, joined to `alevel_cs.TEMPLATES`. 5 templates, 7 items
each, for 1.4.2 (c): `list-traverse` (the items in list order), `list-insert` (a pointer after an
item is added in order), `list-delete` (a pointer after an item is removed), `hash-place` (where a
key ends up) and `hash-search` (how many places a search examines).

- Every question states its conventions. A linked list is a table of 8 places; the question lists
  each used place's data and pointer in place order, gives the start pointer and says null ends
  the list; insert and delete questions say the items are kept in alphabetical order, and insert
  questions say a new item goes in the lowest-numbered free place. A hash table has 7 or 11 places,
  each key goes in place key MOD size, and a key whose place is taken goes in the next free place,
  wrapping from the last place to place 0. Words are short animal names; keys are 10 to 99.
- Parameters are drawn so that a traversal order is neither alphabetical nor place order, an
  inserted item goes between two others, a deleted item is never the first, and a hash question's
  key meets at least one taken place.
- The CS engine (`app/cs/structures.py`) gives each answer. Each `recheck` checks the question is
  the one its parameters draw, reads the table back from the question and works the answer out by
  a second method (its own pointer walk, the sorted order for neighbours, a fresh probe of each
  key), then checks the answer, the working the explanation gives and its final clause.
- Engine record: each template's notes end "The recheck established that …" (`ESTABLISHED`);
  tests break items (a wrong answer, a wrong number in the working, a changed pointer, start or
  key) and expect the recheck to fail.
- Every item declares how its structure works in `facts` (decision 0009) and needs individual
  approval. Citations: the leaf's OCR location and the DfE line "the concept of data type,
  including primitive data types and complex data structures" (paragraph 4, PDF page 1), the line
  the topic tree quotes for 1.4.2 (b). No model checks yet (no live model calls).
- Look-alike families: the three list questions open alike (`cs-linked-list`) and so do the two
  hash questions (`cs-hash-table`).

More linked list and hash table forms on 1.4.2 (c) (lead 2026-12-15: topics furthest below 10
families first). Each asks a different thing, has its own family and opens differently from the
strand 6b forms; each states its conventions and declares how its structure works in `facts`, so
it needs individual approval:

- `list-wrong-pointer` (`cs-list-wrong-pointer`): "One pointer in the following linked list is
  wrong. ... Which place holds the wrong pointer?" The list is alphabetical and one pointer skips
  the next item (or ends the list early). The recheck sorts the items, works out the pointer each
  place should hold and checks exactly one differs.
- `list-new-start` (`cs-list-new-start`): "What is the start pointer after Bat is added to the
  following linked list? ..." The new item comes before every item, so it takes the
  lowest-numbered free place and the start pointer. Declares a new fact on inserting at the front
  (`START_FACT`).
- `hash-displaced` (`cs-hash-displaced`): "Linear probing moves some keys away from their hashed
  place. ... How many of the keys are not stored in place key MOD 7?" At least one key is moved
  and at least one is not. The recheck inserts every key with its own probe.
- `hash-key-in-place` (`cs-hash-key-in-place`): "Which key is stored in place 0 of the following
  hash table? ..." The key asked about was moved there by a collision. The recheck rebuilds the
  table and checks the place of every key the explanation gives.

## GCSE Physics, first calculations (S8, 2026-12-08)

Built from the DfE subject content only (decision 0014; no AQA document). `app/templates/gcse_physics.py`,
built with `python -m app.templates.build --course gcse-physics` (part of `pnpm content:templates`)
into `content/items/gcse-physics/templated/`, 5 items per template; preview for the owner:
`docs/TEMPLATE_PREVIEW_PHYSICS.md`.

- **Relations of the form y = a × b.** One `Relation` (two quantities with their units and
  whole-number ranges, and one question sentence per unknown) gives three templates: find y
  (substitute, difficulty 1) and find a or b (rearrange, difficulty 2). 21 relations, 63
  templates, 315 items:

  | Relation                                    | Topic leaf           | Tier        |
  | ------------------------------------------- | -------------------- | ----------- |
  | force = mass × acceleration                 | `gcse-physics-3-2-2` | both        |
  | momentum = mass × velocity                  | `gcse-physics-3-2-5` | Higher only |
  | distance travelled = speed × time           | `gcse-physics-3-4-4` | both        |
  | wave speed = frequency × wavelength         | `gcse-physics-4-3-1` | both        |
  | work done = force × distance                | `gcse-physics-2-2-1` | both        |
  | charge flow = current × time                | `gcse-physics-6-1-1` | both        |
  | potential difference = current × resistance | `gcse-physics-6-1-2` | both        |
  | power = potential difference × current      | `gcse-physics-6-4-1` | both        |
  | energy transferred = power × time           | `gcse-physics-6-4-1` | both        |

  | power = work done ÷ time | `gcse-physics-1-1-3` | both |
  | acceleration = change in velocity ÷ time | `gcse-physics-3-4-4` | both |
  | density = mass ÷ volume | `gcse-physics-8-4-1` | both |
  | pressure = force ÷ area | `gcse-physics-2-3-1` | both; separate-only |

  | energy transferred = charge flow × potential difference | `gcse-physics-6-6-1` | both |

  | force = extension × spring constant (decimals) | `gcse-physics-2-1-5` | both |
  | potential difference, current to 1 decimal place | `gcse-physics-6-1-2` | both |
  | charge flow, current to 1 decimal place | `gcse-physics-6-1-1` | both |

  | moment = force × distance (distance to 1 decimal place) | `gcse-physics-2-4-1` | both; separate-only |
  | thermal energy = mass × specific latent heat (kJ, kJ/kg) | `gcse-physics-8-4-2` | both |

  Sixth batch (2026-12-11): the force acts at right angles to a spanner, under a metre from the
  pivot; a specific latent heat is given as a number for "a substance", never a named material
  (a material's value is a fact that needs its own source). Each of these two relations asked
  three ways is its own look-alike family (`moment-three-ways`, `latent-heat-three-ways`). The
  units checker gained `specific_latent_heat` (J/kg, kJ/kg).

  | weight = mass × gravitational field strength (N, N/kg) | `gcse-physics-2-1-2` | both |
  | efficiency = output energy transfer ÷ input energy transfer (efficiency to 1 decimal place, no unit) | `gcse-physics-1-2-4` | both |

  Seventh batch (2026-12-15): the question gives the gravitational field strength as a number
  for "a planet's surface" and names no real planet (a planet's value is a fact that needs its
  own source; this keeps the ruling that g is stated in the question, never stored). The three
  ways of asking are one look-alike family (`weight-three-ways`). The units checker gained
  `gravitational_field_strength` (N/kg).

  Efficiency (2026-12-15): the efficiency is a decimal from 0.1 to 0.9 with no unit, so that
  answer carries no unit and no units check, and its question ends "Give your answer as a
  decimal." The input energy is a multiple of 10 J, so every energy is a whole number of
  joules and the output is always less than the input. The three ways of asking are one
  look-alike family (`efficiency-three-ways`). This leaf declares its learning points in the
  topic tree, so the items use `gcse-physics-1-2-4-lp-core` (a relation can name its learning
  point).

  Three-factor relations (`services/maths/app/templates/gcse_physics_products.py`, 2026-12-15):
  a DfE equation of the form y = a × b × c gives four templates: find y (substitute, difficulty
  1. and find a, b or c (rearrange, difficulty 2, written as y ÷ (the other two multiplied)).
     Whole numbers only, each at least 2, so every answer is exact. The four ways of asking are one
     look-alike family. 4 relations, 16 templates, 80 items; the physics course now has 113 templates
     and 529 items:

  | Relation                                                                         | Leaf                 | Tier                  |
  | -------------------------------------------------------------------------------- | -------------------- | --------------------- |
  | gravitational potential energy = mass × height × gravitational field strength    | `gcse-physics-1-1-1` | both                  |
  | change in thermal energy = mass × specific heat capacity × change in temperature | `gcse-physics-8-4-2` | both                  |
  | force = magnetic flux density × current × length                                 | `gcse-physics-7-2-4` | Higher                |
  | pressure = height × density × gravitational field strength                       | `gcse-physics-2-5-3` | Higher; separate-only |

  The field strength is given in the question for "a planet"; no real planet is named. A
  specific heat capacity is given as a number for "a block's material" (100 to 900 J/kg °C);
  no material is named, since a material's value is a fact that needs its own source. The
  units checker gained `specific_heat_capacity` (J/kg °C). Every
  force-on-a-conductor question says the wire is at right angles to the field; it uses sizes a
  school experiment could have (0.1 to 0.9 T, 2 to 10 A, 0.1 to 0.9 m, so forces from 0.02 N
  to 8.1 N), and the units checker gained `magnetic_flux_density` and the unit T (tesla). A
  liquid-pressure question gives the density (800 to 1300 kg/m³) and the field strength as
  numbers and names no liquid and no planet.

  Squared-term relations (`services/maths/app/templates/gcse_physics_squares.py`, 2026-12-15):
  a DfE equation of the form y = 0.5 × a × b² gives three templates: find y (substitute,
  difficulty 2), find a (rearrange, 3) and find b (rearrange to b², then take the square
  root, 4; three marks). a and b are the parameters and y is built from them, so the root
  is always exact and only the positive root is asked for. Nothing is rounded: when a
  relation is declared every possible question is worked out once, and a relation whose
  result could need more than two decimal places is refused. The engine expression uses
  `(1/2)` and `sqrt(...)`, never a decimal; the second check works in whole numbers and
  finds the root by searching the allowed values for the one whose square fits. A decimal
  relation is one step harder, capped at difficulty 4 (5 is kept for questions with several
  separate steps), and a relation that could have one half as an answer is
  refused (every hint shows the 0.5 of the equation, and a hint must not show the answer).
  2 relations, 6 templates, 30 items:

  | Relation                                                                                             | Leaf                 | Tier |
  | ---------------------------------------------------------------------------------------------------- | -------------------- | ---- |
  | kinetic energy = 0.5 × mass × speed²                                                                 | `gcse-physics-1-1-1` | both |
  | energy transferred in stretching = 0.5 × spring constant × extension² (extension to 1 decimal place) | `gcse-physics-1-1-1` | both |

  Uniform acceleration (`services/maths/app/templates/gcse_physics_motion.py`, 2026-12-15):
  final velocity² − initial velocity² = 2 × acceleration × distance, in two look-alike
  families: a car that starts from rest (the question says so and never shows a zero;
  difficulty 2, 2, 3) and a car already moving that speeds up by at least 2 m/s (3, 3, 4).
  Each asks for the acceleration, the distance or the final velocity (three marks, with an
  exact square root). The velocities and the acceleration are drawn as whole numbers and
  the distance is worked out; a draw is allowed only if the distance is a whole number of
  metres from 4 to 200, so nothing is rounded. No answer is 2, because every hint shows the
  2 of the equation and a hint must not show the answer. Slowing down (braking) and finding
  the initial velocity are later work. 2 families, 6 templates, 30 items on leaf
  `gcse-physics-3-4-4` (both tiers).

  Squared term with no half (`gcse_physics_squares.py`, `WHOLE_SQUARES`, 2026-12-15): the
  squared-term template takes a switch, `half=False`, for y = b² × a. The first relation is
  power = current² × resistance, the second form of the DfE electrical power line, on leaf
  `gcse-physics-6-4-1` (both tiers): find the power (difficulty 2), the resistance (3) or the
  current by an exact square root (4, three marks). Whole amperes (2 to 10) and ohms (2 to
  40), so every answer is a whole number, at most 4000 W. No half is shown or worked with, so
  the one-half guard does not apply. One look-alike family
  (`power-current-squared-three-ways`), 3 templates, 15 items. The 30 items with a half are
  unchanged. The current and the resistance are never the same number (`apart=True`), so no
  answer can be copied from its question, and no two items of a template share an answer: a
  template may set `distinct_answers`, and the generator then skips a seed whose answer an
  earlier item already has, just as it skips a repeated question.

  Braking to rest (`services/maths/app/templates/gcse_physics_braking.py`, 2026-12-15): a car
  brakes with a uniform deceleration until it comes to rest. The same DfE equation with a final
  velocity of zero and a negative acceleration (the deceleration definition) gives initial
  velocity² = 2 × deceleration × distance. Three ways of asking: the distance the car travels
  while braking (difficulty 3), the initial velocity by an exact square root (4, three
  marks) and the deceleration (3). Initial velocity 4 to 30 m/s, deceleration 1 to 8 m/s² (given as a positive number),
  distance a whole number of metres from 4 to 200. The question never shows a zero or a minus
  sign; the working explains both. No answer is 2 or a number the question gives, the
  answers within a template are all different, and no question is another one run backwards
  (a later template refuses the pairs of numbers the family's earlier items use). A
  deceleration appears in at most two of a template's items. One look-alike family (`braking-to-rest`), 3
  templates, 15 items on leaf `gcse-physics-3-4-4`. Each item relies on two results: the
  uniform-acceleration equation and the deceleration definition (owner-approved). Finding
  the deceleration (owner's ruling, 2026-12-15): the answer is stored as a positive number
  and the item lists the same number with a minus sign in `answer.also_accept` (F53), so
  −4 m/s² is also marked right, with the note "A deceleration is written as a positive
  number: 4 m/s², not −4 m/s²." The second check allows exactly that one extra value and
  that note, and none on the other two templates. These questions never give the same
  number twice, and an initial velocity appears in at most two of them.

  Slowing down (`services/maths/app/templates/gcse_physics_slowing.py`, 2026-12-15): a car
  slows from one velocity to another without stopping, so initial velocity² − final
  velocity² = 2 × deceleration × distance. Three ways of asking: the distance (difficulty 3),
  the deceleration (3; its negative is also marked right, with the same note as for braking)
  and the final velocity by an exact square root (4, three marks). Initial velocity 6 to 30
  m/s, final velocity at least 2 m/s and at least 2 m/s lower, deceleration 1 to 8 m/s²,
  distance a whole number of metres from 4 to 200. Its own look-alike family
  (`slowing-down`), 3 templates, 15 items on leaf `gcse-physics-3-4-4`. The braking rules
  apply (no minus sign or zero in a question, no answer of 2 or of a given number, no number
  given twice, different answers, no question another run backwards, a given number in at
  most two of a template's items), and no question uses an (initial velocity, deceleration)
  pair that a braking item uses.

  Speeding up, a fourth way (2026-12-16): the family of the car that is already moving also
  asks for the initial velocity, by an exact square root (difficulty 4, three marks; 1
  template, 5 items; `INITIAL_TEMPLATES` in `gcse_physics_motion.py`). The family's name,
  `speeding-up-three-ways`, is historical: it now has four ways of asking, and the name is
  kept so the fifteen approved items are not touched. The newer rules apply to this
  template only (no answer of 2 or of a given number, no number given twice, different
  answers, a given number in at most two items); it also never repeats the numbers of one
  of the family's earlier items, or of a slowing-down item run the other way.

  Two equal products (`services/maths/app/templates/gcse_physics_balances.py`, 2026-12-23):
  DfE equations of the form a × b = c × d. Three of the four numbers are drawn and the fourth
  is worked out; a draw is allowed only if the answer is exact (whole, or one decimal place for
  a current), of a sensible size and not a number the question gives, and no number is given
  twice. Each of the four quantities is asked for in its own situation, two questions each, so
  the owner has 24 to read, not 60. The second check works in whole tenths. 3 relations, 12
  templates, 24 items, each relation its own look-alike family (`<slug>-four-ways`):

  | Relation                                                               | Leaf                 | Tier                  |
  | ---------------------------------------------------------------------- | -------------------- | --------------------- |
  | primary p.d. × primary current = secondary p.d. × secondary current    | `gcse-physics-6-4-3` | Higher; also Combined |
  | primary p.d. ÷ secondary p.d. = primary turns ÷ secondary turns        | `gcse-physics-7-5-1` | Higher; separate-only |
  | gas: initial pressure × initial volume = final pressure × final volume | `gcse-physics-8-3-2` | both; separate-only   |

  The transformer power equation is on the DfE's Combined Science list as well (Appendix 1, page
  38); the other two are not. So its questions sit on the national grid topic, which both courses
  share, on that topic's Higher learning point, and also cite the Combined line (owner and lead,
  2026-12-23). They were first written under `gcse-physics-7-5-1`: a template's numbers are drawn
  from its id, so `drawn_as` in `core.Template` keeps the old id for the draw and the approved
  numbers did not change.

  Every transformer power question says the transformer is 100% efficient, and every gas
  question says that no gas escapes and the temperature stays the same: the equations hold only
  then. The words fit the numbers ("lowers", "raises", "pushed in", "expands"). A number of
  turns is a count: its unit is the word "turns", which a student may leave off, and it has no
  units check. Difficulty 3 where a current may be a decimal, else 2.

  One decimal place (2026-12-15, lead ruling: realistic sizes matter). A factor may be given
  to one decimal place (`places=1`, values in tenths, never a whole number). Nothing is ever
  rounded and no answer carries a tolerance: at most two of the three factors may be
  decimals, so the product always ends within two decimal places, and a relation that could
  need more is refused when it is declared. The engine expression is written in fractions,
  the second check works in whole tenths and hundredths, and a decimal relation is one
  difficulty step harder. The force on a conductor is the first relation to use them.

  Batches 1 to 4 and the decimals batch, all 2026-12-08.

- **One decimal place (decimals batch).** A `Quantity` with `places=1` takes its values in
  tenths (never a whole number, so nothing is shown as 3.0). Values are exact fractions
  everywhere: no floats, no rounding, and the engine expression is written in fractions
  (`(7/10) * 20`). An answer must be exact and end within two decimal places, written with a
  leading digit and no trailing zero (0.7, 62.9, 1.25); anything else is refused. The recheck
  works in whole tenths and hundredths. Decimal relations are one difficulty step harder (2 for
  substitute, 3 for rearrange).

- **Division form (batch 3).** Where the DfE writes the relation as a = y ÷ b, the `Relation`
  is marked `quotient`: the numbers are still a, b and their product y, but the explanation
  starts from the DfE's line, finding a is the substitution, and y and b are the
  rearrangements.

- **Exact values, SI units, no rounding.** Every parameter is a whole number of at least 1 (of
  units, or of tenths for a one-decimal quantity), and y is the product, so every answer is
  exact and nothing divides by zero. Unit conversions and rounding (the design below) are not
  built yet.
- **Sources.** Each item cites its topic leaf's DfE bullet (supports the question) and the DfE
  Appendix 1 equation (supports the answer), both copied from the tree and from
  `content/standard-results/gcse-physics.json`, never typed in the template. It names that
  standard result in `relies_on`, so it cannot be verified until the result is.
- **Three checks on every instance:** the maths engine (`verify.expression`), the template's
  `recheck` (reads the numbers back from the question text; multiplies by repeated addition, or
  divides and multiplies back, in exact fractions), and the units checker
  (`exact.quantity`, `pnpm content:exact-check`).
- Every question says which unit to answer in, and a guard test fails if one does not.
- `core.make_item` now copies a template's `relies_on` and `exact` onto the item.

## GCSE Chemistry, percentage yield (S8, 2026-12-08)

`app/templates/gcse_chemistry.py`, course `gcse-chemistry`
(`python -m app.templates.build --course gcse-chemistry`, part of `pnpm content:templates`), into
`content/items/gcse-chemistry/templated/`; preview: `docs/TEMPLATE_PREVIEW_CHEMISTRY.md`.

- percentage yield = actual yield ÷ theoretical yield × 100 (DfE-C8.7.1, a separate-science
  leaf), asked three ways: 3 templates, 15 draft items.
- The DfE states no chemistry formulas, so the formula is a **definition** standard result
  (`gcse-chemistry-result-percentage-yield`), signed off by the owner on 2026-12-08. Each item
  names it in `relies_on` and cites only its DfE leaf.
- Parameters: a whole-number percentage from 10 to 95 in fives, and a theoretical yield from 4
  to 200 g in fours, so the actual yield is exact to one decimal place and never above the
  theoretical yield. Exact fractions, no rounding, as in physics.
- The answer for a percentage has the unit `%` and `exact.quantity: "ratio"`.
- `recheck` reads the numbers back and confirms percentage × theoretical = 100 × actual in whole
  tenths of a gram, by repeated addition.

### Second batch (S8, 2026-12-10): concentration, moles and gas volume

Seven more templates, 35 draft items, in the same file and folder. They reuse the physics relation
template (`gcse_physics._template`, y = a × b) with a chemistry source, so the arithmetic, the
exact decimals and the independent recheck are the ones physics already uses.

| Relation                                                    | DfE leaf                      | Asked for                   | Relies on (all signed off 2026-12-08)                                        |
| ----------------------------------------------------------- | ----------------------------- | --------------------------- | ---------------------------------------------------------------------------- |
| concentration = mass of solute ÷ volume of solution (g/dm³) | DfE-C7.3.5 (mass: DfE-C7.7.3) | concentration, mass, volume | `gcse-chemistry-result-concentration-mass`                                   |
| amount in moles = mass ÷ relative formula mass              | DfE-C7.3.2                    | amount, mass                | `gcse-chemistry-result-moles-mass`                                           |
| volume of gas = amount of gas × molar gas volume (24 dm³)   | DfE-C7.4.1                    | volume, amount              | `gcse-chemistry-result-gas-volume`, `gcse-chemistry-result-molar-gas-volume` |

- No substance is named and no formula is shown: a compound's name, formula or equation is a
  chemistry fact that needs its own source and the owner's approval (lead's ruling 2026-12-10).
  The questions say "a substance", "a solute" and "a gas", and a relative formula mass is given
  as a number.
- A relative formula mass has no unit and the molar gas volume is the constant 24 dm³, so neither
  is ever the unknown; that is why two of the relations are asked two ways, not three.
- Volumes are in dm³ only, so no unit is converted. Amounts and volumes have one decimal place.
- The units checker gained `mass_concentration` (g/dm³; the dimension of density).
- Third batch (2026-12-10): concentration = amount of solute ÷ volume of solution in mol/dm³
  (DfE-C7.5.1, a separate-science leaf), asked three ways: 3 templates, 15 draft items, relying
  on `gcse-chemistry-result-concentration-moles`. Both given numbers have one decimal place
  (0.2 to 1.9 mol/dm³, 0.5 to 2.9 dm³), so an amount of solute can have two.
- Fourth batch (2026-12-11): relative formula mass from a formula (DfE-C7.2.3, both tiers): 3
  templates, 15 draft items, in three sets by size of formula. Each question states one
  owner-approved row of `content/fact-tables/gcse-chemistry.json` word for word, gives the
  relative atomic masses from owner-approved results and asks for the exact sum. No name, formula
  or mass is written in the code: `formula_row` reads only a row that is verified, not held and
  approved by the owner, and `atomic_mass` only a verified result that names its element's
  symbol. Each item names its row in `relies_on_facts` and relies on the definition and each
  mass used. The sets are by number of atoms in the formula (two, three, four or more), and all
  21 formula rows can be drawn; the four with chlorine were added once the owner approved the
  chlorine result naming its symbol (2026-12-11). The answer has no unit, so there is no units
  check.
- Fifth batch (2026-12-11): atom economy (DfE-C8.7.4, a separate-science leaf): 3 templates, 12
  draft items. Each question states one owner-approved balanced equation row word for word
  (`equation_row`; all 8 rows are used, named in `relies_on_facts`), names one product as the
  desired product by its formula and gives the relative atomic masses. The desired product is
  counted as many times as the equation shows, like each reactant. Three sets: one product
  (always 100%; 3 items, the easy level, their own look-alike family `atom-economy-one-product`,
  with a hint that says why without giving the number), two products with whole-number answers (4 items), and two products
  rounded "to 1 decimal place", said in the question and recorded as `decimal_places` (5 of 6
  questions). Rounding is exact: the engine checks the fraction and its half-up rounding, the
  recheck confirms by whole-number comparison that the answer is within half a step, and no
  answer sits on a boundary. The exact checkers also confirm that each equation balances
  (`exact.chemical_equation`). A template may now set `count` when it has fewer different
  questions than its course asks for.
- Sixth batch (2026-12-16): concentration by mass with the volume given in cm³ (DfE-C7.3.5,
  Higher): 2 templates, 10 draft items, in `gcse_chemistry_volumes.py`, look-alike family
  `concentration-volume-in-cm3`. Two steps: change the volume to dm³ (1 dm³ = 1000 cm³), then
  use concentration = mass of solute ÷ volume of solution. Asked for the concentration and for
  the mass of solute (difficulty 3: one step more than with the volume in dm³). The
  concentration is a whole even number (2 to 80 g/dm³) and the volume a multiple of 50 cm³
  (100 to 500), so a mass ends within one decimal place; nothing is rounded. The working shows
  the conversion. No answer is a number the question, the hint or the working shows; answers
  within a template differ; neither template reuses the other's numbers; a given number
  appears in at most two items. The second check confirms 1000 × mass = concentration ×
  volume in cm³, in whole tenths of a gram. A third template (2026-12-16) asks for the volume
  in cm³: volume in dm³ = mass of solute ÷ concentration, then × 1000 (1 template, 5 items;
  the family is 3 templates, 15 items). The unit wanted is in the usual ending only. It comes
  last, so the first ten items are unchanged.
- **Finding the mass of solute is for both tiers** (owner, 2026-12-30): `for_both_tiers` in
  `gcse_chemistry.py` puts those two templates (volume in dm³ and in cm³, 10 items) on DfE-C7.7.3,
  which both tiers share. `drawn_as` keeps the numbers they had. The other ways of asking stay on
  DfE-C7.3.5, which is Higher.
- **Concentration in mol/dm³ with the volume in cm³** (2026-12-16, leaf 7.5.1, Higher,
  separate sciences only; family `molar-concentration-volume-in-cm3`): the same three ways of
  asking with the amount of solute in moles, from the same template code in
  `gcse_chemistry_volumes.py` (`MOLAR_TEMPLATES`; 3 templates, 15 draft items, difficulty 3,
  two marks). A concentration has one decimal place at most (0.2 to 2 mol/dm³ in even
  tenths), a volume is a whole number of cm³ (100 to 500 in fifties) and an amount of solute
  has two decimal places at most. Nothing is rounded. No draw repeats the numbers of the
  existing mol/dm³ items that give the volume in dm³. Within a template no item shares one
  given number with another while the other is a whole multiple (the same question scaled
  up; lead, 2026-12-16). The 15 g/dm³ items are byte-identical
  after the code was shared (a test checks it).

## Later

- Fresh numbers per student at run time (the engine serves a new seed per attempt, marked against
  its own computed answer): `docs/BACKLOG.md` T1.
- More templates for thin Algebra and Number topics.

## Design: physics and chemistry calculation templates (not built)

> Design only (T1, 2026-11-26). Nothing here is a product fact until it is built and recorded in
> `project_memory/`. **Update 2026-12-08 (S8):** a first, simpler slice is built (section "GCSE
> Physics, first calculations" above): whole numbers in SI units, equations from the DfE
> Appendix 1 as standard results rather than a board equation sheet (decision 0014 rules out
> AQA's sheet), and citations taken from the topic tree rather than from hand-written items.
> `QuantityParam`, `pint`, unit conversions, rounding and chemistry below are still not built.

The same idea carries over to science calculations: an answer built from the parameters and
cross-checked independently before anything is written. Science adds three things maths does
not have: **units**, **data that must come from the board** (equations, constants, relative
atomic masses) and **rounding to the data given**.

### Before any science template is written

1. **Sourced data first.** A template may only use an equation from a verified equation sheet
   (`content/equation-sheets/`, checked by `scripts/verify/exact/equation-sheet.mjs`) and
   constants or relative atomic masses from a cited board data sheet stored as content. No
   template carries a hand-typed constant or equation. If the board's sheet is not sourced
   yet, the template waits.
2. **A topic with items.** The citation rule is the same as for maths: reuse a quote, location
   and SHA-256 already used by items in the same topic (the citation-reuse test). So a topic
   needs hand-written, quote-checked items first.
3. **The libraries.** Add `pint` (units, BSD-3-Clause) and `chempy` (equation balancing,
   BSD-2-Clause) to `services/maths/requirements.txt` with pinned versions, as recommended in
   `docs/research/specialist-tools-2026-11.md`. Neither may read untrusted input: templates only
   feed them our own parameters, never student text.

### Parameters

- **`QuantityParam(name, low, high, step, unit)`**: a measured value, for example a mass from 0.5
  to 20.0 kg in steps of 0.5. Values are held as exact fractions (`Fraction`), never floats, so
  rounding is decided exactly. `pint` is created with `UnitRegistry(non_int_type=Fraction)` so
  unit conversions stay exact too.
- **Given-data precision** comes from `step` (0.5 kg is given to 1 decimal place), and is what
  the "give your answer to N significant figures" wording is based on.
- **Rules** add physical sense on top of the maths rules: an efficiency no more than 1, a
  speed well below the speed of light, a concentration a solution could really have, an answer
  that does not round to 0 at the accuracy asked for. Each rule is a plain-English `Rule`, as
  now.
- **Contexts** (a car, a kettle, a lift) come from a short reviewed list per template. Each
  context names the quantity it uses, so a context cannot be paired with a quantity it does
  not fit.

### Writing an item

- `write` takes the equation by its sheet id (`exact.equation_sheet` on the item, written as the
  sheet writes it), rearranges it with SymPy for the unknown, converts every given value to SI
  base units with `pint` (kJ to J, g to kg, cm³ to dm³), substitutes, and rounds half up to the
  significant figures asked for.
- Items are `numeric` with `answer.unit`, `answer.significant_figures` (or `decimal_places`) and
  `exact.quantity` (for example `energy`). The existing units check
  (`scripts/verify/exact/units.mjs`) then confirms the unit has that dimension.
- The worked steps (in the explanation, since `numeric` items have no `steps` field) follow the
  usual order: equation, unit conversions, substitution, rearrangement, value, rounding. Every
  number in them comes from the same exact computation.
- Units and symbols are written the way the board's equation sheet writes them, read from the
  sheet, not chosen by the template.

### Chemistry specifics

- **Balanced equations**: `exact.chemical_equation` is checked by
  `scripts/verify/exact/chemistry.mjs` (atoms, charge, lowest terms). The template balances with
  ChemPy's `balance_stoichiometry`. That gives two independent balancers, which must agree.
- **Relative formula mass**: ChemPy may parse a formula and count atoms, but its atomic masses
  are not the board's. Masses always come from the board's cited data table. A test fails if any
  value in the template does not match that table.
- First candidates, once sourced: moles from mass and Mr, reacting masses from a balanced
  equation, concentration in mol/dm³ or g/dm³, and percentage yield.

### The cross-check

A science instance is written only if all of these agree:

1. the maths engine content checks (`value` with `significant_figures` or `decimal_places`);
2. the exact checks: units (`exact.quantity`), the equation sheet (`exact.equation_sheet`) and,
   for chemistry, the balanced equation;
3. the template's `recheck`. It reads the numbers and units back from the question text,
   converts them by hand to SI with a small table of prefixes (not `pint`), and recomputes with
   the sheet equation solved by SymPy. It also checks that the dimensions of the formula give
   the answer unit (`pint` dimensionality).

### Risks and rulings

- **Rounding of intermediate values.** Settled (owner, decision 0010, 2026-11-26): follow the exam boards' "awrt" (answers which round to) convention. Accept
  a final answer within the range that rounding the intermediate values to the item's stated
  accuracy can produce. The template computes that range exactly for each instance, never as a
  blanket percentage, and the recheck recomputes it independently.
- **Board conventions differ** (constants, units such as m/s or m s⁻¹, "show that" questions).
  Templates are per board and per specification, never shared across boards.
- **Required practicals and graphs** are out of scope for calculation templates.

### Tasks (when the owner approves scaling up)

1. Source one board's physics equation sheet and data sheet, and one chemistry data table, as
   verified content.
2. Add `QuantityParam`, the `pint` and `chempy` dependencies, and a units-aware recheck helper,
   with tests that a wrong unit, a wrong prefix and a wrong rounding are each caught.
3. Pilot: 3 physics templates (for example kinetic energy, density, power) and 2 chemistry
   templates (moles from mass, concentration), 5 instances each, through the usual pipeline and
   the owner's review queue.
