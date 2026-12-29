// The rules a diagram in content/diagrams/ keeps (docs/DIAGRAMS.md), used by content validation.
import { DIAGRAM_LIMITS, parseDiagram } from '../../../packages/core/src/diagram.ts';

/** What is wrong with a diagram file's drawing and words. */
export function diagramErrors(diagram) {
  const errors = parseDiagram(diagram.svg).problems.map((p) => `drawing: ${p}`);
  if (diagram.alt.trim().length > DIAGRAM_LIMITS.maxAlt) {
    errors.push(`alt is longer than ${DIAGRAM_LIMITS.maxAlt} characters`);
  }
  return errors;
}

const wordsIn = (node) =>
  typeof node === 'string' ? node : node.children.map(wordsIn).join(node.tag === 'text' ? '' : ' ');

/** The words of every label but the small ones (numbers along a scale and notes). */
function labels(node) {
  if (typeof node === 'string') return [];
  if (node.tag !== 'text') return node.children.flatMap(labels);
  return node.attrs.class.includes('d-small') ? [] : [wordsIn(node)];
}

const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The text on its own: 10 is in "10 cm", not in "110", "10.5" or "3.10". */
const holds = (text, words) =>
  new RegExp(`(?<![\\p{L}\\d.])${literal(words)}(?![\\p{L}\\d]|\\.\\d)`, 'iu').test(text);

/** Every way an item's answer is written in its file. */
function answersOf({ type, answer = {}, options = [], back }) {
  if (type === 'multiple_choice') return [options[answer.option]];
  if (type === 'flashcard') return [back];
  return [answer.value, ...(answer.accepted ?? []), ...(answer.solutions ?? [])];
}

/**
 * How a question and its diagram disagree: the diagram may not give the answer away (in a label or
 * in its words, unless the question itself says it), and must be as far through checking as the
 * question is.
 */
export function pairErrors(item, diagram) {
  const errors = [];
  const { root } = parseDiagram(diagram.svg);
  const asked = item.prompt ?? item.front ?? '';
  for (const answer of answersOf(item).filter(Boolean).map(String)) {
    if (holds(asked, answer)) continue;
    if (root && labels(root).some((label) => holds(label, answer))) {
      errors.push(`diagram ${diagram.id} shows the answer (${answer}) in a label`);
    }
    if (holds(diagram.alt, answer)) {
      errors.push(`diagram ${diagram.id} gives the answer (${answer}) in its alt`);
    }
  }
  const status = diagram.verification.status;
  if (status === 'quarantined' || status === 'retired') {
    errors.push(`diagram ${diagram.id} is ${status}`);
  } else if (item.verification?.status === 'verified' && status !== 'verified') {
    errors.push(`a verified item needs a verified diagram, and ${diagram.id} is ${status}`);
  }
  return errors;
}
