### Added

- Maths engine: lines of working and the final answer are checked in complex mode
  (`domain: "complex"` on the expected answer), and `/check-working` reports
  `final_answer_form_ok` when a complex form was asked, so "right value, wrong form" can be told
  apart from wrong. Complex items may now carry model-solution steps.
