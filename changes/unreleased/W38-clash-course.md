### What's new

- When a child has Combined Science and one separate science, the Subjects page's "Pick one" notice now always explains it from Combined Science's side.

### Fixed

- "Pick one" notice (W38, from the #738 review): in a one-to-one clash, such as Combined Science and Biology, the course was chosen by the longest `clashesWith` list, so the server's order decided it and Biology could be named as the course, losing the "already covers" line. The course is now the clashing subject that GET /v1/subjects says draws on others; ties go to the lower id, and the old rule stands in only until that list loads.
