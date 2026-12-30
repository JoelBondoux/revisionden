# Reusable puzzle types (J18)

Eight puzzle types a builder can reuse across many topics. Each is one interaction with
the numbers supplied by a verified item, so one build serves many lessons. Topic ids and titles
come from `content/topic-trees/gcse-maths-edexcel-1ma1-higher.json`. "Fits" means the puzzle can
show the topic's idea; each lesson still needs its own verified items before it ships.

Every type follows the same rules:

- **Keyboard and screen reader.** Every drag has a button or slider that does the same thing. A
  live status line says what changed in words (for example "Level: 4 bags and 3 cubes balance 27
  cubes").
- **Tap targets** are at least 44 px.
- **Reduced motion.** Tilts and slides jump straight to the end state.
- **No colour-only states.** A tipped scale is said in words and drawn at an angle.
- **Nothing tracked per move.** Puzzle moves are not stored for each pupil. Only the normal
  questions afterwards count towards mastery, as they do today.
- **One screen.** The puzzle, its moves and the primary button are all visible at 390 × 844.

## 1. Balance scale

Bags (the unknown) and cubes (ones) on a two-pan scale. Moves act on both sides. A move made on
one side only tips the scale (the wrong-move state). For negatives, fractions or unknowns on both
sides, the lesson moves from the scale to move cards, as in puzzle 3 of `lesson.html`.

**Fits:**

- a17 Linear equations
- a21 Forming and solving equations from situations
- a5 Using and rearranging formulae (move cards only)

N3 was listed here but left out (AP14 plan): its items are order of operations, reciprocals and
cancelling, not inverse operations, so none fits a scale.

## 2. Number line slider

A marker dragged or slid along a number line with labelled ticks, plus optional shaded regions or
endpoints (open or closed).

**Fits:**

- n1 Ordering numbers and inequality symbols
- a22 Linear and quadratic inequalities (the linear ones)
- n15 Rounding and error intervals
- n16 Upper and lower bounds
- p3 Relative frequency and the probability scale

## 3. Area model

A rectangle split into tiles whose sides are the factors. The W8 pilot already builds this
(`area_model` item type, A4), and it is the one to reuse first.

**Fits:**

- a4 Simplifying, expanding and factorising (the pilot)
- a18 Quadratic equations (factorising step)
- n2 Four operations with integers, decimals and fractions (multiplying)

## 4. Bar model (fraction and ratio bars)

Equal-sized parts of a bar, which the pupil splits, shades or shares.

**Fits:**

- n2 Four operations with integers, decimals and fractions (fractions)
- r4 Ratio notation and simplest form
- r5 Dividing in a ratio
- n11 Fractions in ratio problems
- n12 Fractions and percentages as operators
- r9 Percentages and percentage change
- p2 Expected outcomes and fairness (AP15: the trials shared in the item's equally likely parts)

## 5. Line plotter

Points dragged on a coordinate grid, or a line whose gradient and intercept are set with two
sliders. The equation updates as the pupil moves.

**Fits:**

- a8 Coordinates in four quadrants
- a9 Straight-line graphs and y = mx + c
- a10 Gradients and intercepts of linear functions
- a12 Recognising and sketching standard graphs
- g7 Transformations and enlargement (AP14: the point moved to its image)
- g8 Combining transformations (AP14)

## 6. Angle turner

A ray turned about a point, with the angle read out in words and drawn as an arc.

**Fits:**

- g3 Angle facts and angles in polygons
- g15 Measuring, scale drawings and bearings

G1 was listed here but left out (AP14 plan): its items are symmetry and naming choices, not
angles to turn. G15 was left out in AP13: only two of its items fit a turner.

## 7. Outcome grid

Every outcome of two things happening (two dice, a coin and a dice, two spinners) in a grid of rows
and columns. The pupil taps the outcomes the question asks for (AP16).

**Fits:**

- p7 Possibility spaces and combined events
- p6, p8 and n5 (not built: each needs its own check for items that fit)

## 8. Frequency tree

A group split into two parts, then each part into two again, in boxes joined by lines (AP17). The
pupil sets each box's number, with a live sum under each split, taps the boxes the question
chooses from, then writes the probability as a fraction and simplifies it.

**Fits:**

- p9 Conditional probability (AP17: the items whose groups are counts)
- p1 Frequency trees (not built yet; three of its items describe a frequency tree in words)

## 9. Starter puzzles

Small answer areas for a real, marked question (AP18, switched off): **steps** (choose operations in
order), **sort** (two groups), **gap** (letter tiles), **place** (sizes on one scale), **build** (one
choice per row), **schedule** (processes on a time line) and **square** (completing the square, then
complex roots). Each is data in `packages/core/src/interactive/starter/`, so another question of the
same shape needs only its own entry, tested against the real item's marking.

**Does not fit:** a question that only asks for one recalled word.

## What a builder needs from content

The lesson can only use numbers that a verified item states:

- the item's prompt, steps and answer, for the moves and the target state;
- its hint, for the hint state.

New wording, such as a puzzle step's title, is interface text. It must not state a mathematical
fact that the item does not.
