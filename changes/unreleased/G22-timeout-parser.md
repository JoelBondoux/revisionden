### Fixed

- The workflow time-limit check (`scripts/workflow-timeouts.test.mjs`) now sees job ids with capitals
  or underscores, `jobs:` and job lines that end in a comment, and `.yaml` workflow files, and fails
  if a workflow has no jobs block it can read. Before, such a job was skipped and passed with no
  limit (G22).
