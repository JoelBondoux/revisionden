# Biology fact rows: the two-model check, run record (2026-12-09)

**Draft. Nothing here is verified.** These are model checks only; a row is "curriculum-cited,
human-approved" only once the lead has recorded the owner's approval
(`docs/design/biology-curriculum-cited-rows.md`).

## What was run

- Tool: `pnpm content:fact-rows --paid` at commit `e9adcc8` (the hard-cap fix, #710), unchanged.
- Rows: all 123 curriculum-route rows in `biology-fact-rows.json`, in three runs on 2026-12-09
  from 13:22 UTC: 1 row (to confirm both providers accept the output limit), 19 rows, 103 rows.
  A fourth run re-checked rows 12 and 117 after they were re-cited, and a fifth re-checked row
  138 after the owner reworded it (see below).
- Models, as each provider reported them: `gpt-5.4-2026-03-05` (OpenAI) and
  `gemini-3.1-pro-preview` (Google). `gemini-2.5-pro` was not used because it has no listed price
  (lead ruling, 2026-12-09).
- Output limit: 6,000 tokens a call. Budget: US$5 in total for biology (the owner's cap).
- No call failed and none was retried. Both providers accepted the output limit.

## Prices used

Read by the lead on 2026-12-09 from the providers' own pages; the tool's copy is
`biology-fact-rows.prices.json`.

| Model                  | Input, per 1M tokens | Output, per 1M tokens | Source                                                                                                                                                                |
| ---------------------- | -------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| gpt-5.4-2026-03-05     | $2.50                | $15.00                | <https://developers.openai.com/api/docs/pricing>, Standard tier, row "gpt-5.4 (<272K context length)". Every input token priced in full (no cached discount assumed). |
| gemini-3.1-pro-preview | $2.00                | $12.00                | <https://aistudio.google.com/docs/pricing>, Standard paid tier, prompts of 200k tokens or fewer; the output price includes thinking tokens.                           |

## Spend

Counted from the token use each provider reported; every charge is in
`biology-fact-rows.spend.json` (252 charges, all settled, none held or unresolved).

|                             | US$        |
| --------------------------- | ---------- |
| OpenAI                      | 0.2137     |
| Google                      | 0.6737     |
| **Total, of the $5.00 cap** | **0.8874** |

About $0.007 a row. The dearest single call was $0.0190.

## Results

First check of the 123 rows:

- 115 rows: both models said "correct" and "in scope".
- 8 rows went back. The rule needs both models to say "correct" and "in scope", so a split does
  not pass. The table gives both reasons for each.

| Row | Statement                                                                                                           | OpenAI                                                                                                                                                                                                                                                                                                                        | Google                                                                                                                                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 9   | Plant cells have a cell wall made of cellulose; animal cells have no cell wall.                                     | fail: not under the quoted DfE line: At GCSE level this is taught as correct: plant cells have a cellulose cell wall and animal cells do not; however, the quoted line lists examples such as nucleus, genetic material, plasmids, mitochondria, chloroplasts and cell membranes, and does not specifically cover cell walls. | pass: The cell wall is a main sub-cellular structure of plant cells, so learning its composition and absence in animal cells falls directly under the requirement to understand eukaryotic cell structures.                                                                                                              |
| 12  | Magnification equals the size of the image divided by the real size of the object.                                  | fail: not under the quoted DfE line: This is the standard GCSE formula for magnification, but it is a general microscopy/calculation fact rather than content about how electron microscopy improved understanding of sub-cellular structures.                                                                                | fail: not under the quoted DfE line: The quoted line relates to the conceptual impact of electron microscopes on biological knowledge (such as discovering organelles due to higher resolution), whereas the statement provides a mathematical formula that falls under a different quantitative curriculum requirement. |
| 64  | An effective exchange surface has a large surface area and a thin wall, which gives a short distance for diffusion. | pass: This is a standard GCSE description of features of exchange surfaces, and it fits under teaching about why multicellular organisms need specialised exchange surfaces because large surface area and thin walls help diffusion when surface area:volume ratio is limiting.                                              | fail: not under the quoted DfE line: The curriculum line focuses on why multicellular organisms need exchange surfaces based on their decreasing surface area to volume ratio, rather than the specific structural adaptations that make these surfaces effective.                                                       |
| 67  | In the small intestine, villi increase the surface area for absorbing digested food.                                | pass: GCSE biology teaches that villi in the small intestine increase surface area to absorb digested food molecules, and this is a standard example of an exchange surface linked to surface area:volume considerations in multicellular organisms.                                                                          | fail: not under the quoted DfE line: The statement describes a specific anatomical adaptation for absorption in the digestive system rather than explaining the general need for exchange surfaces in terms of surface area to volume ratio.                                                                             |
| 117 | A person whose immune system is weakened is more likely to catch communicable diseases.                             | fail: not under the quoted DfE line: People with weakened immune systems are generally more susceptible to communicable diseases, but this is about risk factors and immune defence rather than describing interactions between different types of disease.                                                                   | pass: The statement correctly provides a key example of how different diseases interact, specifically how an immune-suppressing condition increases susceptibility to infectious diseases.                                                                                                                               |
| 122 | Viruses reproduce inside cells and damage them.                                                                     | fail: not under the quoted DfE line: At GCSE level it is correct that viruses reproduce only inside living cells and can damage those cells; however, this statement is about what viruses do in the body, not about how communicable diseases are spread, so it does not fall under the quoted line.                         | fail: not under the quoted DfE line: The quoted line relates to the transmission of diseases between organisms, whereas the statement describes how viruses reproduce and cause damage within a host.                                                                                                                    |
| 138 | An antibody is specific: it works against one kind of pathogen and not against others.                              | fail: verdict incorrect: GCSE courses usually teach that an antibody is specific to one antigen, not to one whole kind of pathogen, because different pathogens can share antigens and one pathogen can have several antigens; this is part of explaining how the immune system defends the body against disease.             | pass: Explaining the role of the immune system includes describing how white blood cells produce specific antibodies to target specific pathogens.                                                                                                                                                                       |
| 121 | Bacteria can reproduce quickly inside the body and may release toxins that make a person feel ill.                  | fail: not under the quoted DfE line: At GCSE level this is a correct description of how some bacterial pathogens cause disease, but the quoted curriculum line is about how communicable diseases are spread, not about how bacteria reproduce or produce toxins once inside the body.                                        | fail: not under the quoted DfE line: The statement explains how bacteria cause symptoms once inside the body, whereas the quoted curriculum line specifically focuses on how diseases are transmitted (spread) between organisms.                                                                                        |

## What happened to the eight (lead's rulings, 2026-12-09)

For each, the DfE document itself (the cited PDF, same checksum) was read for a better-fitting
line. A re-cited row is checked again from scratch, once.

| Row | Outcome                                                                                                                                                                                                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 9   | **Dropped.** The only other DfE mention of the cell wall is as a plant defence, which does not cover the statement.                                                                                                                                                                            |
| 12  | **Re-cited and passed both checks.** New line: Appendix 4, list of apparatus and techniques, Biology item 7 (page 50), which names magnification and microscopes.                                                                                                                              |
| 64  | **Dropped.** The other candidate lines (diffusion into and out of cells; the key idea about adapted structures) are broader, not better fitting.                                                                                                                                               |
| 67  | **Dropped.** The other candidate lines (substances transported into organisms; the key idea about adapted structures) are broader, not better fitting.                                                                                                                                         |
| 117 | **Re-cited and passed both checks.** New line: "explain the role of the immune system of the human body in defence against disease" (page 12).                                                                                                                                                 |
| 121 | **Dropped.** No DfE line covers how pathogens make a person ill.                                                                                                                                                                                                                               |
| 122 | **Dropped.** Same case as 121.                                                                                                                                                                                                                                                                 |
| 138 | **Reworded by the owner and passed both checks.** One model said an antibody is specific to an antigen, not to a kind of pathogen. The owner chose the new wording (decision relayed by the lead, 2026-12-09): "An antibody is specific: it works against one antigen and not against others." |

Where things stand: of the 123 curriculum-route rows, **118 have passed both checks** and 5 are
dropped. Dropped rows sit under `dropped` in the data file with their
reasons, so a stating source found later can bring one back under the official route. A re-cited or reworded row keeps its earlier citation or wording, and its failed checks, under
`superseded`. The data file now holds 171
rows.

## Second batch, 2026-12-28

Thirteen statements from the owner's reviews of question sets 4 to 7, in the owner's approved wording:
ten new, and three rewordings (draft rows 51, 53 and 109).

- **OpenAI** (`gpt-5.4-2026-03-05`) through the tool, with `--provider openai`. All thirteen were judged
  correct. Two were judged outside the DfE line cited, were re-cited once and then passed: "Plant cell
  walls contain cellulose." and "Transpiration is usually slower in humid air."
- **Gemini** by hand. The API returned HTTP 402 (payment required), so the owner pasted the tool's two
  questions and the thirteen statements, in one message with no mention of any approval, into the
  Gemini app. The app's model name was not stated. These checks are recorded with the tool
  `gemini:app-by-hand`. All thirteen were judged correct; the same two were judged outside the line.
- **Outcome.** Eleven rows passed both and are verified (draft rows 51, 53 and 177 to 185). The other two were not
  re-cited a second time. The cell wall statement is **dropped** (also row 9's case above). Draft row
  109 goes **back to its earlier wording** and stays an unusable draft.
- **Spend.** The record stands at US$1.0870 of US$5.00. That counts US$0.1729 for two failed calls at
  their worst case: one that never left the machine and the Gemini call that was refused.

## Third batch, 2026-12-28

Twenty-six new statements on the nervous system, reflexes, the eye and photosynthesis (draft rows 186
to 211), in the owner's approved wording. The owner amended five of them before approving: draft rows
191, 195, 196, 210 and 211.

- **Official sources first.** Seven are stated by a page we may cite, so they needed no model check:
  rows 186 to 189 (SEER Training Modules) and 197, 201 and 202 (MedlinePlus). The MedlinePlus pages
  quoted carry no copyright label (checked 2026-12-28). Its encyclopedia pages were not used.
- **OpenAI** (`gpt-5.4-2026-03-05`) through the tool, with `--provider openai`: the other nineteen all
  passed first time. No call failed.
- **Gemini** by hand, as for the second batch: the owner pasted the tool's two questions and the
  nineteen statements into the Gemini app, with no mention of any approval. All nineteen passed. The
  app's model name was not stated.
- **Limiting factors.** Row 211 defines a limiting factor for both tiers, so it is cited to the line on
  the effect of each factor, not to the Higher-only line on factors working together.
- **Spend.** US$0.0322. The record stands at US$1.1192 of US$5.00.

## Fourth batch, 2026-12-29

Twenty-eight new statements on light in the eye, photosynthesis, the brain, hormones and homeostasis
(draft rows 212 to 239), in the owner's approved wording.

- **Before approval.** The owner showed the draft statements to GPT and to Gemini in their apps. The
  owner then approved changes to draft rows 219, 226, 233, 234 and 237. Those readings were advice and
  are not recorded as checks; Gemini was asked again, as below, on the final wording with the DfE lines.
- **Official sources first.** Eight are stated by a page we may cite, so they needed no model check:
  rows 229, 230, 232, 235 and 238 (SEER Training Modules), 222 (National Cancer Institute), 236
  (MedlinePlus) and 234 (MedlinePlus and SEER). The MedlinePlus pages quoted carry no copyright label
  (checked 2026-12-29). Its encyclopedia pages were not used.
- **OpenAI** (`gpt-5.4-2026-03-05`) through the tool, with `--provider openai`: the other twenty all
  passed first time. No call failed.
- **Gemini** by hand, as for the earlier batches: the owner was given the tool's two questions and the
  twenty statements to paste into the Gemini app, with no mention of any approval. All twenty passed.
  The app's model name was not stated.
- **Spend.** US$0.0340. The record stands at US$1.1532 of US$5.00.
