/**
 * Questions the owner had approved that were changed afterwards, so their old approval was taken
 * off. When the owner approves the new wording, record a `human-approval` check on the question
 * and delete its line here.
 */
export const AWAITING_APPROVAL = new Set([
  'alevel-maths-i2-0111',
  'alevel-maths-n3-0105',
  'gcse-physics-10-1-3-0102',
]);
