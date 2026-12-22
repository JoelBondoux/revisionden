/** J18 number line previews. Integer ticks keep tenths, thousandths and fifteenths exact. */
export const topics = ['n1', 'p3', 'a22'] as const;
export type Topic = (typeof topics)[number];
export type Choice = { tick: number; side: 'left' | 'right'; closed: boolean };
interface Task {
  source: string;
  prompt: string;
  min: number;
  max: number;
  start: number;
  target: number;
  scale: 'units' | 'decimal' | 'fraction' | 'tenths';
  // Points from the comparison prompt, labelled on the line.
  points?: readonly number[];
  region?: Omit<Choice, 'tick'>;
  feedback: string;
}
const probability = { min: 0, max: 10, scale: 'tenths' } as const;
const inequality = { min: 0, max: 10, start: 0, scale: 'units' } as const;
type Sequence = readonly [Task, Task, Task];
export const lessons: Record<Topic, Sequence> = {
  n1: [
    {
      source: 'gcse-maths-h-n1-0009',
      prompt: 'Which is larger, −3 or −7?',
      min: -10,
      max: 0,
      start: -5,
      target: -3,
      scale: 'units',
      points: [-7, -3],
      feedback: '−3 is further right than −7. It’s closer to zero.',
    },
    {
      source: 'gcse-maths-h-n1-0010',
      prompt: 'Which is smaller, 0.45 or 0.405?',
      min: 0,
      max: 10,
      start: 5,
      target: 1,
      scale: 'decimal',
      points: [1, 10],
      feedback: '0.405 is smaller. Compare 0.405 with 0.450.',
    },
    {
      source: 'gcse-maths-h-n1-0011',
      prompt: 'Which is larger, 2/3 or 0.6?',
      min: 5,
      max: 15,
      start: 7,
      target: 10,
      scale: 'fraction',
      points: [9, 10],
      feedback: '2/3 is larger. Its decimal begins 0.666… so it lies to the right of 0.6.',
    },
  ],
  p3: [
    {
      ...probability,
      source: 'gcse-maths-h-p3-0110',
      prompt: 'Where does an impossible event go?',
      start: 5,
      target: 0,
      feedback: 'At 0, the event can’t happen.',
    },
    {
      ...probability,
      source: 'gcse-maths-h-p3-0109',
      prompt: 'Where does a certain event go?',
      start: 0,
      target: 10,
      feedback: 'At 1, the event is certain.',
    },
    {
      ...probability,
      source: 'gcse-maths-h-p3-0102',
      prompt: 'Where is an even chance?',
      start: 10,
      target: 5,
      feedback: '0.5 is halfway between 0 and 1. An even chance!',
    },
  ],
  a22: [
    {
      ...inequality,
      source: 'gcse-maths-h-a22-0110',
      prompt: 'Solve 2x > 10',
      target: 5,
      region: { side: 'right', closed: false },
      feedback:
        'The arrow points right to values greater than 5. The hollow dot means 5 stays out.',
    },
    {
      ...inequality,
      source: 'gcse-maths-h-a22-0101',
      prompt: 'Solve 3x − 5 < 16',
      target: 7,
      region: { side: 'left', closed: false },
      feedback: 'The arrow points left to values less than 7. The hollow dot means 7 stays out.',
    },
    {
      ...inequality,
      source: 'gcse-maths-h-a22-0102',
      prompt: 'Solve 7 − 2x ≥ 1',
      target: 3,
      region: { side: 'left', closed: true },
      feedback: 'The arrow points left to smaller values. The filled dot means 3 is included.',
    },
  ],
};
/** The number-line topic behind a GCSE Maths Higher topic id, if it has one. */
export const lineTopicOf = (topicId: string): Topic | undefined =>
  topics.find((t) => topicId === 'gcse-maths-h-' + t);
/** The items a topic's number line shows unmarked, so they never come back as marked help. */
export function shownSources(topicId: string): string[] {
  const topic = lineTopicOf(topicId);
  return topic ? lessons[topic].map((task) => task.source) : [];
}
export function label(task: Task, tick: number) {
  switch (task.scale) {
    case 'decimal':
      return String((400 + tick * 5) / 1000);
    case 'fraction':
      return tick === 9 ? '0.6' : tick === 10 ? '2/3' : tick === 15 ? '1' : tick + '/15';
    case 'tenths':
      return String(tick / 10);
    case 'units':
      return String(tick).replace('-', '−');
  }
}
export function judge(task: Task, answer: Choice) {
  if (answer.tick !== task.target) return 'position';
  if (task.region && task.region.side !== answer.side) return 'direction';
  if (task.region && task.region.closed !== answer.closed) return 'endpoint';
  return 'correct';
}
