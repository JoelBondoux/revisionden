/** The real items the starter puzzles answer, marked as the API marks them. For tests only. */
import { markMultipleChoice, markNumeric, markShortAnswer, type NumericKey } from '../../learning';
import indices from '../../../../../content/items/alevel-maths/pure/algebra-functions/b1.json';
import complex from '../../../../../content/items/alevel-further-maths/complex-numbers/b1.json';
import fcfs from '../../../../../content/items/alevel-computer-science/templated/alevel-cs-ocr-1-2-1-d-fcfs-finish.json';
import sjf from '../../../../../content/items/alevel-computer-science/templated/alevel-cs-ocr-1-2-1-d-sjf-order.json';
import roundRobin from '../../../../../content/items/alevel-computer-science/templated/alevel-cs-ocr-1-2-1-d-round-robin-finish.json';
import cells from '../../../../../content/items/gcse-biology/cells/gcse-biology-1-1-1.json';
import atoms from '../../../../../content/items/gcse-chemistry/atomic-structure/gcse-chemistry-1-1-1.json';
import units from '../../../../../content/items/gcse-computer-science/numbers/gcse-cs-ocr-1-2-3-a.json';
import vowels from '../../../../../content/items/gcse-french/vowel-sounds.json';
import gpe from '../../../../../content/items/gcse-physics/templated/gcse-physics-1-1-1-gpe-find-gravitational-potential-energy.json';
import field from '../../../../../content/items/gcse-physics/templated/gcse-physics-1-1-1-gpe-find-gravitational-field-strength.json';
import kinetic from '../../../../../content/items/gcse-physics/templated/gcse-physics-1-1-1-kinetic-energy-find-kinetic-energy.json';

export interface BankItem {
  id: string;
  topic: string;
  type: string;
  prompt: string;
  options?: string[];
  explanation: string;
  answer: Record<string, unknown>;
}

export const bank = [
  indices,
  complex,
  fcfs,
  sjf,
  roundRobin,
  cells,
  atoms,
  units,
  vowels,
  gpe,
  field,
  kinetic,
].flat() as unknown as BankItem[];

export function bankItem(id: string): BankItem {
  const item = bank.find((i) => i.id === id);
  if (!item) throw Error(`No item ${id}`);
  return item;
}

/** Whether the app marks this answer right for the item. */
export function isRight(id: string, answer: unknown): boolean {
  const item = bankItem(id);
  const key = item.answer as never;
  if (item.type === 'multiple_choice') return markMultipleChoice(key, answer).correct;
  if (item.type === 'short_answer') return markShortAnswer(key, answer).correct;
  if (item.type === 'numeric') return markNumeric(key as NumericKey, answer).correct;
  throw Error(`${item.type} is marked by the maths engine`);
}
