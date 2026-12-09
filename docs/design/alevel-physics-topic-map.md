# A-Level Physics topic map (design, S9)

> Design document (S9, 2026-12-09). Groundwork only: nothing here is shown to families. The data
> is `content/subjects/alevel-physics.json` and `content/topic-trees/alevel-physics-aqa.json`
> (draft), checked by `scripts/content/alevel-physics.test.mjs`. Source rules:
> `docs/research/alevel-physics-sources-terms-2026-12.md`.

## What the map is

The map is the **common core** of A-Level Physics: the content the Department for Education
requires of every exam board. It is built the way the GCSE science trees were (decision 0014):

- One leaf per bullet of the DfE "GCE AS and A level subject content for biology, chemistry,
  physics and psychology" (April 2014, Open Government Licence), in document order.
- The leaf's citation quotes the DfE bullet. A bullet that is a single word ("definition") is
  quoted with its heading, as the PDF text gives it ("momentum: • definition"). A bullet with a
  lost superscript is quoted as the text extracts ("mv 2 /r"). A few long bullets, and the maths skills that
  contain symbols, are quoted from a clean part.
- Titles are our own wording. `spec_ref` is our own numbering of the DfE order
  (`DfE-A3.39.2.1` = Appendix 3, paragraph 39, second group, first bullet; `DfE-A5a.3`;
  `DfE-A6c.C.2.4`, which keeps the DfE's own skill number C.2.4). It is not a board number.
- `board_spec_ref` is empty on every leaf. No AQA document was read; "AQA" and the code 7408 are
  labels. The code is the one already recorded in `docs/research/question-generation-2026-11.md`.
- Quote check (`pnpm content:quote-check --only alevel-physics-aqa`), 2026-12-09: pass, all 135
  quotes exact on their stated page.

## What is in it

| Topic                           | DfE pages  | Leaves  | AS and A-Level | A-Level only | Part A-Level only |
| ------------------------------- | ---------- | ------- | -------------- | ------------ | ----------------- |
| Foundations of physics          | 12         | 4       | 4              | 0            | 0                 |
| Vectors and scalars             | 12         | 4       | 4              | 0            | 0                 |
| Mechanics                       | 12 to 13   | 16      | 12             | 4            | 0                 |
| Mechanical properties of matter | 13         | 2       | 2              | 0            | 0                 |
| Electric circuits               | 13 to 14   | 13      | 10             | 3            | 0                 |
| Waves                           | 14         | 3       | 3              | 0            | 0                 |
| Matter                          | 14         | 5       | 0              | 5            | 0                 |
| Quantum and nuclear physics     | 14 to 15   | 11      | 3              | 8            | 0                 |
| Fields                          | 15         | 10      | 0              | 10           | 0                 |
| Practical skills                | 19, 20, 23 | 32      | 10             | 22           | 0                 |
| Mathematical skills             | 33 to 37   | 35      | 30             | 3            | 2                 |
| **Total**                       |            | **135** | **78**         | **55**       | **2**             |

The three parts:

- **Physics content** (DfE Appendix 3, paragraphs 37 to 45): 68 leaves in nine topics.
- **Practical skills** (Appendix 5a, 5b and the physics part of 5c): 32 leaves.
- **Mathematical skills** (Appendix 6c, skills C.0.1 to C.4.7): 35 leaves. The DfE's examples
  for each skill are not leaves.

## Common DfE content and board-dependent content

| Part of an AQA A-Level Physics course                                     | In the map?    | Why                                                                                                      |
| ------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------- |
| DfE common core (about 60 per cent of any specification, DfE paragraph 4) | Yes, all of it | Quoted from the DfE document                                                                             |
| The board's own additions to the core topics (the other 40 per cent)      | No             | Not in the DfE document; no AQA document is read                                                         |
| The board's optional topics                                               | No             | The DfE document names no options. Paragraph 5 only says the remainder allows "different areas of study" |
| The board's list of required practicals                                   | No             | The DfE requires "a minimum of 12 practical activities" and lists techniques, not the activities         |
| The board's data and formulae sheet                                       | No             | Not read. The equation list for sign-off is built from the DfE document instead                          |

**Open question for the lead (not guessed):** which optional topic the family's school teaches,
and whether a person will supply the board's section headings and required practicals by hand.
Until then the map says nothing about them, and questions written from it are "core" questions
that any board's student could meet.

## AS or A-Level only (provisional)

The DfE prints A-Level-only content in bold: Appendix 3, paragraph 35, says AS content "is shown
below in normal (non-bold) text", and Appendix 6 says of the maths skills "Those shown in bold
type would only be tested in the full A Level course". Paragraph 4 says A-Level includes all the
practical requirements in Appendix 5 "while for AS it would include those from Appendix 5a", so
5b and 5c are A-Level only.

Text extraction loses bold. The flags below were read from the PDF's font data on 2026-12-09
and **need a person's check against the page**, like the GCSE Higher-only flags. Two maths
skills are bold in part: C.0.5 ("exponential and logarithmic functions") and C.3.12 (the
exponential and squared sine and cosine graphs).

The tree schema now has fields for this flag (S5, #754): `a_level_only: true` on a leaf or on a
learning point, and a tree-level `level_flags` block (`status`: `provisional` or `checked`, and
`source`: where and how the flags were read). While `level_flags.status` is `provisional`, no
item in the tree can be verified, the same rule as `tier_flags` for Higher-only. Items carry no
flag of their own; they inherit their leaf's.

The tree now sets them (lead, 2026-12-09):

- the 55 "A-Level only" leaves below each carry `a_level_only: true`;
- `level_flags` is `status: provisional`, and its `source` says the flags are the DfE's bold
  type, read from the PDF's font data on 2026-12-09 and not yet checked by a person;
- the 2 leaves that are bold in part (C.0.5 and C.3.12) are **not** flagged: the flag sits on a
  whole leaf or on a learning point, and this tree has no learning points. They are listed
  here only, until those leaves have learning points.

The tables below are the list for the person's check; `scripts/content/alevel-physics.test.mjs`
holds the tree to it.

### Foundations of physics

| Reference   | Our title                       | Level (provisional) |
| ----------- | ------------------------------- | ------------------- |
| DfE-A3.37.1 | SI units and prefixes           | AS and A-Level      |
| DfE-A3.37.2 | The laws of motion              | AS and A-Level      |
| DfE-A3.37.3 | Estimating physical quantities  | AS and A-Level      |
| DfE-A3.37.4 | Limits of physical measurements | AS and A-Level      |

### Vectors and scalars

| Reference   | Our title                                            | Level (provisional) |
| ----------- | ---------------------------------------------------- | ------------------- |
| DfE-A3.38.1 | Telling vectors from scalars                         | AS and A-Level      |
| DfE-A3.38.2 | Resolving a vector into two perpendicular components | AS and A-Level      |
| DfE-A3.38.3 | Adding two vectors                                   | AS and A-Level      |
| DfE-A3.38.4 | Working with two perpendicular vectors               | AS and A-Level      |

### Mechanics

| Reference     | Our title                                               | Level (provisional) |
| ------------- | ------------------------------------------------------- | ------------------- |
| DfE-A3.39.1.1 | Kinematic equations in one dimension                    | AS and A-Level      |
| DfE-A3.39.1.2 | Graphs of accelerated motion                            | AS and A-Level      |
| DfE-A3.39.1.3 | Reading velocity-time and displacement-time graphs      | AS and A-Level      |
| DfE-A3.39.2.1 | Using F = ma with constant mass                         | AS and A-Level      |
| DfE-A3.39.2.2 | Motion in one and two dimensions under a constant force | AS and A-Level      |
| DfE-A3.39.2.3 | Independent perpendicular components and projectiles    | AS and A-Level      |
| DfE-A3.39.3.1 | Work done by a constant force, including at an angle    | AS and A-Level      |
| DfE-A3.39.3.2 | Gravitational potential and kinetic energy exchanges    | AS and A-Level      |
| DfE-A3.39.3.3 | Conservation of energy                                  | AS and A-Level      |
| DfE-A3.39.4.1 | Defining momentum                                       | AS and A-Level      |
| DfE-A3.39.4.2 | Conservation of momentum                                | AS and A-Level      |
| DfE-A3.39.4.3 | Momentum calculations in one dimension                  | AS and A-Level      |
| DfE-A3.39.5.1 | Radians and angular velocity                            | A-Level only        |
| DfE-A3.39.5.2 | Force and acceleration in circular motion               | A-Level only        |
| DfE-A3.39.6.1 | Describing simple harmonic motion                       | A-Level only        |
| DfE-A3.39.6.2 | Simple harmonic motion equations                        | A-Level only        |

### Mechanical properties of matter

| Reference   | Our title                                | Level (provisional) |
| ----------- | ---------------------------------------- | ------------------- |
| DfE-A3.40.1 | Stress, strain and the Young modulus     | AS and A-Level      |
| DfE-A3.40.2 | Force-extension graphs and energy stored | AS and A-Level      |

### Electric circuits

| Reference     | Our title                                  | Level (provisional) |
| ------------- | ------------------------------------------ | ------------------- |
| DfE-A3.41.1.1 | Current as rate of flow of charge          | AS and A-Level      |
| DfE-A3.41.2.1 | Emf and internal resistance                | AS and A-Level      |
| DfE-A3.41.2.2 | Potential difference as energy transferred | AS and A-Level      |
| DfE-A3.41.3.1 | Defining resistance                        | AS and A-Level      |
| DfE-A3.41.3.2 | Resistivity of a material                  | AS and A-Level      |
| DfE-A3.41.3.3 | Ohm’s law                                  | AS and A-Level      |
| DfE-A3.41.4.1 | Charge and energy conservation in circuits | AS and A-Level      |
| DfE-A3.41.4.2 | Series and parallel circuit rules          | AS and A-Level      |
| DfE-A3.41.4.3 | Power dissipated in a circuit              | AS and A-Level      |
| DfE-A3.41.4.4 | Potential dividers                         | AS and A-Level      |
| DfE-A3.41.5.1 | Defining capacitance                       | A-Level only        |
| DfE-A3.41.5.2 | Energy stored by a capacitor               | A-Level only        |
| DfE-A3.41.5.3 | Capacitor charge and discharge curves      | A-Level only        |

### Waves

| Reference   | Our title                                          | Level (provisional) |
| ----------- | -------------------------------------------------- | ------------------- |
| DfE-A3.42.1 | Polarisation and diffraction                       | AS and A-Level      |
| DfE-A3.42.2 | Path difference, phase, coherence and interference | AS and A-Level      |
| DfE-A3.42.3 | Superposition and stationary waves on graphs       | AS and A-Level      |

### Matter

| Reference     | Our title                                        | Level (provisional) |
| ------------- | ------------------------------------------------ | ------------------- |
| DfE-A3.43.1.1 | Ideal gases and pV = NkT                         | A-Level only        |
| DfE-A3.43.1.2 | Absolute zero of temperature                     | A-Level only        |
| DfE-A3.43.1.3 | Temperature and average molecular kinetic energy | A-Level only        |
| DfE-A3.43.2.1 | What internal energy is                          | A-Level only        |
| DfE-A3.43.2.2 | Energy needed for a temperature change           | A-Level only        |

### Quantum and nuclear physics

| Reference     | Our title                                              | Level (provisional) |
| ------------- | ------------------------------------------------------ | ------------------- |
| DfE-A3.44.1.1 | The photon model                                       | AS and A-Level      |
| DfE-A3.44.1.2 | Evidence for the photon model                          | AS and A-Level      |
| DfE-A3.44.1.3 | Wave-particle duality and particle diffraction         | AS and A-Level      |
| DfE-A3.44.2.1 | Nature, penetration and range of radioactive emissions | A-Level only        |
| DfE-A3.44.2.2 | Evidence for the nucleus                               | A-Level only        |
| DfE-A3.44.2.3 | Activity and half-life                                 | A-Level only        |
| DfE-A3.44.2.4 | Exponential decay from a constant decay probability    | A-Level only        |
| DfE-A3.44.2.5 | Nuclear changes in radioactive decay                   | A-Level only        |
| DfE-A3.44.3.1 | Fission and fusion                                     | A-Level only        |
| DfE-A3.44.3.2 | E = mc² in nuclear processes                           | A-Level only        |
| DfE-A3.44.3.3 | Mass difference and energy change calculations         | A-Level only        |

### Fields

| Reference     | Our title                                                  | Level (provisional) |
| ------------- | ---------------------------------------------------------- | ------------------- |
| DfE-A3.45.1.1 | What a force field is                                      | A-Level only        |
| DfE-A3.45.1.2 | Gravitational force and inverse square fields              | A-Level only        |
| DfE-A3.45.1.3 | Electric force and field of point charges                  | A-Level only        |
| DfE-A3.45.1.4 | Potential and potential energy in fields                   | A-Level only        |
| DfE-A3.45.1.5 | Uniform electric fields                                    | A-Level only        |
| DfE-A3.45.1.6 | Comparing electric and gravitational fields                | A-Level only        |
| DfE-A3.45.2.1 | Force on a wire and on a moving charge in a magnetic field | A-Level only        |
| DfE-A3.45.3.1 | Flux and electromagnetic induction: the ideas              | A-Level only        |
| DfE-A3.45.3.2 | The laws of Faraday and Lenz                               | A-Level only        |
| DfE-A3.45.3.3 | Induced emf and rate of change of flux linkage             | A-Level only        |

### Practical skills

| Reference  | Our title                                             | Level (provisional) |
| ---------- | ----------------------------------------------------- | ------------------- |
| DfE-A5a.1  | Solving problems in practical contexts                | AS and A-Level      |
| DfE-A5a.2  | Applying knowledge to practical contexts              | AS and A-Level      |
| DfE-A5a.3  | Judging experimental design and methods               | AS and A-Level      |
| DfE-A5a.4  | Presenting data                                       | AS and A-Level      |
| DfE-A5a.5  | Evaluating results with uncertainties and errors      | AS and A-Level      |
| DfE-A5a.6  | Identifying variables and controls                    | AS and A-Level      |
| DfE-A5a.7  | Plotting and reading graphs                           | AS and A-Level      |
| DfE-A5a.8  | Processing and analysing data                         | AS and A-Level      |
| DfE-A5a.9  | Margins of error, accuracy and precision              | AS and A-Level      |
| DfE-A5a.10 | Knowing how to use instruments and techniques         | AS and A-Level      |
| DfE-A5b.1  | Investigative approaches in practical work            | A-Level only        |
| DfE-A5b.2  | Using equipment safely and correctly                  | A-Level only        |
| DfE-A5b.3  | Following written instructions                        | A-Level only        |
| DfE-A5b.4  | Making and recording observations                     | A-Level only        |
| DfE-A5b.5  | Keeping records of experiments                        | A-Level only        |
| DfE-A5b.6  | Presenting information scientifically                 | A-Level only        |
| DfE-A5b.7  | Software and tools for data, research and reports     | A-Level only        |
| DfE-A5b.8  | Research skills, online and offline                   | A-Level only        |
| DfE-A5b.9  | Citing sources                                        | A-Level only        |
| DfE-A5b.10 | Using a wide range of instruments and techniques      | A-Level only        |
| DfE-A5c.1  | Analogue apparatus and reading between scale markings | A-Level only        |
| DfE-A5c.2  | Digital instruments, including multimeters            | A-Level only        |
| DfE-A5c.3  | Methods that make measurements more accurate          | A-Level only        |
| DfE-A5c.4  | Timing with a stopwatch or light gates                | A-Level only        |
| DfE-A5c.5  | Calipers and micrometers for small distances          | A-Level only        |
| DfE-A5c.6  | Building circuits from circuit diagrams               | A-Level only        |
| DfE-A5c.7  | Designing, building and checking circuits             | A-Level only        |
| DfE-A5c.8  | Signal generator and oscilloscope                     | A-Level only        |
| DfE-A5c.9  | Generating and measuring waves                        | A-Level only        |
| DfE-A5c.10 | Investigating light with a laser or light source      | A-Level only        |
| DfE-A5c.11 | Computer modelling, data loggers and data software    | A-Level only        |
| DfE-A5c.12 | Ionising radiation and detectors                      | A-Level only        |

### Mathematical skills

| Reference      | Our title                                                 | Level (provisional) |
| -------------- | --------------------------------------------------------- | ------------------- |
| DfE-A6c.C.0.1  | Units in calculations                                     | AS and A-Level      |
| DfE-A6c.C.0.2  | Decimal and standard form                                 | AS and A-Level      |
| DfE-A6c.C.0.3  | Ratios, fractions and percentages                         | AS and A-Level      |
| DfE-A6c.C.0.4  | Estimating results                                        | AS and A-Level      |
| DfE-A6c.C.0.5  | Powers, exponentials and logarithms on a calculator       | Part A-Level only   |
| DfE-A6c.C.0.6  | Sine, cosine and tangent on a calculator                  | AS and A-Level      |
| DfE-A6c.C.1.1  | Significant figures                                       | AS and A-Level      |
| DfE-A6c.C.1.2  | Arithmetic means                                          | AS and A-Level      |
| DfE-A6c.C.1.3  | Simple probability                                        | AS and A-Level      |
| DfE-A6c.C.1.4  | Order of magnitude calculations                           | AS and A-Level      |
| DfE-A6c.C.1.5  | Uncertainties and combining them                          | AS and A-Level      |
| DfE-A6c.C.2.1  | Symbols for equals, inequalities, proportion and change   | AS and A-Level      |
| DfE-A6c.C.2.2  | Changing the subject of an equation                       | AS and A-Level      |
| DfE-A6c.C.2.3  | Substituting values into equations                        | AS and A-Level      |
| DfE-A6c.C.2.4  | Solving equations, including quadratics                   | AS and A-Level      |
| DfE-A6c.C.2.5  | Logarithms for quantities over many orders of magnitude   | A-Level only        |
| DfE-A6c.C.3.1  | Moving between graphs, numbers and algebra                | AS and A-Level      |
| DfE-A6c.C.3.2  | Plotting two variables                                    | AS and A-Level      |
| DfE-A6c.C.3.3  | y = mx + c as a straight line                             | AS and A-Level      |
| DfE-A6c.C.3.4  | Slope and intercept of a straight-line graph              | AS and A-Level      |
| DfE-A6c.C.3.5  | Rate of change from a straight-line graph                 | AS and A-Level      |
| DfE-A6c.C.3.6  | Tangents to a curve as rate of change                     | AS and A-Level      |
| DfE-A6c.C.3.7  | Instantaneous and average rates of change                 | AS and A-Level      |
| DfE-A6c.C.3.8  | Area under a curve and what it means                      | AS and A-Level      |
| DfE-A6c.C.3.9  | Rates of change by graph or spreadsheet, without calculus | AS and A-Level      |
| DfE-A6c.C.3.10 | Reading logarithmic plots                                 | A-Level only        |
| DfE-A6c.C.3.11 | Testing exponential and power laws with log plots         | A-Level only        |
| DfE-A6c.C.3.12 | Sketching standard graph shapes                           | Part A-Level only   |
| DfE-A6c.C.4.1  | Angles in 2D and 3D structures                            | AS and A-Level      |
| DfE-A6c.C.4.2  | Drawing 2D and 3D forms                                   | AS and A-Level      |
| DfE-A6c.C.4.3  | Areas, circumferences, surface areas and volumes          | AS and A-Level      |
| DfE-A6c.C.4.4  | The theorem of Pythagoras and angles in a triangle        | AS and A-Level      |
| DfE-A6c.C.4.5  | Sine, cosine and tangent in physical problems             | AS and A-Level      |
| DfE-A6c.C.4.6  | Small angle approximations                                | AS and A-Level      |
| DfE-A6c.C.4.7  | Degrees and radians                                       | AS and A-Level      |

## Not done

- No questions, no standard results, nothing verified. The tree is `draft`.
- The app does not know the AS or A-Level-only split.
- Board-specific content, options and required practicals: open, see above.
