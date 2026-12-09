# Biology fact rows: the two-model check, run record (2026-12-09)

**Draft. Nothing here is verified.** These are model checks only; a row is "curriculum-cited,
human-approved" only once the lead has recorded the owner's approval
(`docs/design/biology-curriculum-cited-rows.md`).

## What was run

- Tool: `pnpm content:fact-rows --paid` at commit `e9adcc8` (the hard-cap fix, #710), unchanged.
- Rows: all 123 curriculum-route rows in `biology-fact-rows.json`, in three runs on 2026-12-09
  from 13:22 UTC: 1 row (to confirm both providers accept the output limit), 19 rows, 103 rows.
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
`biology-fact-rows.spend.json` (246 charges, all settled, none held or unresolved).

|                             | US$        |
| --------------------------- | ---------- |
| OpenAI                      | 0.2089     |
| Google                      | 0.6557     |
| **Total, of the $5.00 cap** | **0.8645** |

About $0.007 a row. The dearest single call was $0.0190.

## Results

- 115 of 123 rows: both models said "correct" and "in scope".
- 8 rows go back to the owner. Both checks sit on each row in `biology-fact-rows.json`.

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

## What happens to the eight

- **Row 121: dropped** (lead ruling, 2026-12-09). Both models said the fact is correct but not
  under its DfE line, which is about how diseases spread. The DfE biology subject content has no
  line on how pathogens make a person ill, so the row has no scope citation. It sits under
  `dropped` in the data file.
- **Rows 9, 12, 64, 67, 117, 122, 138: not decided.** They stay draft, with their failed checks,
  until the lead rules. Row 138 is the only one where a model challenged the fact itself (an
  antibody is specific to an antigen, not to a kind of pathogen); any rewording needs the owner,
  and a reworded or re-cited row is checked again from scratch.
