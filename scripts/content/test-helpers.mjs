// Builders for test content: citations and verification records.
import { TWO_RUN_PASS } from '../verify/record.mjs';

export function citation(overrides = {}) {
  return {
    source_type: 'dfe_subject_content',
    publisher: 'DfE',
    title: 'Mathematics: GCSE subject content and assessment objectives',
    document_ref: 'DFE-00233-2013',
    url: 'https://example.org/spec',
    location: 'Content reference A17',
    supports: ['question', 'answer'],
    ...overrides,
  };
}

/** A citation with a retrieved verbatim quote (needed once content is verified). */
export function quotedCitation(overrides = {}) {
  return citation({
    quote: 'solve linear equations in one unknown algebraically',
    retrieved_at: '2026-11-24',
    ...overrides,
  });
}

export function draft() {
  return { status: 'draft', version: 1, checks: [] };
}

const check = (name, tool) => ({
  name,
  result: 'pass',
  tool,
  tool_version: '1',
  at: '2026-11-24T12:00:00Z',
});

/**
 * A complete verified record (docs/VERIFICATION.md pipeline steps 1 to 7).
 * Maths items also get the maths-engine check. release: 'human-approval' or 'batch-sample'.
 */
export function verified({ maths = false, version = 1, release = 'human-approval' } = {}) {
  return {
    status: 'verified',
    version,
    reviewed_by: 'subject-specialist',
    checks: [
      check('grounded-writing', 'writer-model'),
      check('quote-check', 'revisionden-quote-check'),
      check('blind-answer', 'second-provider-model'),
      // A two-run review pass (docs/VERIFICATION.md); a single-run pass cannot be verified.
      {
        ...check('adversarial-review', 'review-model'),
        notes: `${TWO_RUN_PASS} | run 1 (r1): no problems found | run 2 (r2): no problems found`,
      },
      ...(maths ? [check('maths-engine', 'revisionden-maths')] : []),
      check('schema', 'revisionden-content-validate'),
      check(release, 'subject-specialist'),
    ],
  };
}
