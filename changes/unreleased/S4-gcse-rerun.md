### Changed

- Content verification (S4, lead request): blind answer and adversarial review re-run with `openai:gpt-5.4-2026-03-05` on the 172 GCSE Maths Higher items whose records had failed or were missing. The run used the stricter blind compare (#433), LaTeX reading (#510) and the location-aware reviewer (#507). 88 now pass both checks; 84 still go to individual review. Across the GCSE bank, items passing both checks went from 1,019 to 1,107 of 1,191. Only `verification` records changed; no question, answer or citation was edited.
