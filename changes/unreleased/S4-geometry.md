### Added

- S4 (Geometry): 270 draft GCSE Maths Higher items for 1MA1 Geometry and measures, G1 to G25 (`content/items/gcse-maths-higher/geometry/`), 9 to 13 a topic, each with a hint, an explanation and a cited specification point; shapes are described in words or coordinates, so no diagrams. Quote check, maths engine and schema pass for all; blind answer and adversarial review by OpenAI; 81 need individual approval (definitions, decision 0008) and 101 list standard facts for the fact-check stage.

### Changed

- S4 (Geometry, decision 0013): the 270 Geometry items cite Pearson by location only and quote the DfE GCSE mathematics subject content (Open Government Licence) instead; all 289 Geometry entries pass the quote check against the DfE PDF. Three formula quotes stop before their symbols (π, squares), which the PDF text renders differently.

### Fixed

- S4 (Geometry, the same guards as the Ratio fix for Codex on #442): g3-0103 to g3-0106 and g3-0114 now accept an angle typed with ° (`answer.unit`), and g18-0106 and g18-0111 ask for "the size of the angle" rather than "in degrees", since the marker does not yet read "degrees" as °. The changed items passed the quote check and blind answer again; g3-0105's review still flags the co-interior angle fact as uncited, as before.
- S4 (Geometry, Codex on #452): g17-0106, g17-0107 (subject V), g17-0109 (subject A), g2-0106 and g2-0107 (reasons) now say which letter the answer is, or why none; the changed items passed the quote check and blind answer again, and the review again for all but g2-0106 (its hint's perpendicular-line fact flagged as uncited this run).
- S4 guard test (Copilot on #447): a short answer with any number among its accepted forms ("42" beside "forty-two") now counts as a number answer, so the subject guard still applies to it.
