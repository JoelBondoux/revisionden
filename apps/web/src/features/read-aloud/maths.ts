import {
  factorPairs,
  parsePowers,
  programLines,
  programTitle,
  starter,
  type DiagramSource,
  type ProgramLanguage,
  type Flashcard,
  type LearnItem,
  type ProgramSource,
  type PowerPart,
} from '@revisionden/core';

const UNIT_WORDS: Record<string, string> = {
  mm: 'millimetres',
  cm: 'centimetres',
  m: 'metres',
  km: 'kilometres',
};

type Rule = [RegExp, string | ((...m: string[]) => string)];

/** Square and cubic units: "28.27 cm^2" is "28.27 square centimetres". */
const UNIT_POWER: Rule = [
  /(^|\d\s*)(mm|cm|km|m)(\^2|²|\^3|³)(?![\w(])/g,
  (_, before: string, unit: string, power: string) =>
    `${before}${/2|²/.test(power) ? 'square' : 'cubic'} ${UNIT_WORDS[unit]}`,
];

/**
 * Powers written with ^ are read from the same parser the screen uses (`parsePowers`), so a
 * screen reader hears exactly the power that is shown raised (10^2.5, 10^−3, e^(x^2)).
 */
function speakPowers(parts: PowerPart[]): string {
  return parts
    .map((p) => {
      if (p.kind === 'text') return p.text;
      const only = p.parts.length === 1 && p.parts[0]!.kind === 'text' ? p.parts[0]!.text : null;
      if (only === '2') return ' squared ';
      if (only === '3') return ' cubed ';
      return ` to the power ${speakPowers(p.parts)} `;
    })
    .join('');
}

/** Rewrites, in order, after units and powers. Each turns written maths into words. */
const RULES: Rule[] = [
  [/²/g, ' squared'],
  [/³/g, ' cubed'],
  [/√\s*/g, 'the square root of '],
  [/π/g, ' pi '],
  [/\s\*\s|\*|×/g, ' times '],
  [/÷/g, ' divided by '],
  [/(\d)\s*\/\s*(\d)/g, '$1 over $2'],
  [/≤/g, ' is less than or equal to '],
  [/≥/g, ' is greater than or equal to '],
  [/</g, ' is less than '],
  [/>/g, ' is greater than '],
  [/±/g, ' plus or minus '],
  [/=/g, ' equals '],
  [/\+/g, ' plus '],
  [/\s[-−]\s/g, ' minus '],
  [/(^|[\s(])[-−](?=[\w(])/g, '$1minus '],
  [/−/g, ' minus '],
  [/°/g, ' degrees'],
];

/** Turns written maths ("x^2", "8^(2/3)", "√49", "cm^2") into words for read aloud. */
export function mathsToSpeech(text: string): string {
  let spoken = speakPowers(parsePowers(text.replace(UNIT_POWER[0], UNIT_POWER[1] as string)));
  for (const [pattern, replacement] of RULES) {
    spoken = spoken.replace(pattern, replacement as string);
  }
  return spoken
    .replace(/\s+/g, ' ')
    .replace(/\s+([?.,!:;)])/g, '$1')
    .trim();
}

/** Program symbols read as words first, before the maths rules (W29). */
const PROGRAM_RULES: Rule[] = [
  [/==/g, ' is equal to '],
  [/!=|<>|≠/g, ' is not equal to '],
  [/<=/g, ' is less than or equal to '],
  [/>=/g, ' is greater than or equal to '],
  [/←|<-/g, ' becomes '],
  [/%/g, ' mod '],
  [/\s\/\s/g, ' divided by '],
  // Brackets, quotes and colons are punctuation to the eye: read the words between them.
  [/[()[\]{}:;"'`]/g, ' '],
];

const TIMES = ['', 'indented', 'indented twice'];

/**
 * W37: in SQL, `*` means every column and `%` is a LIKE wildcard, so they are read as words
 * before the program and maths rules would make them "times" and "mod".
 */
const SQL_RULES: Rule[] = [
  [/\*/g, ' star '],
  [/%/g, ' wildcard '],
];

/** Languages whose leading spaces are layout, not indentation (LMC pads labels; SQL aligns clauses). */
const NO_INDENT: readonly (ProgramLanguage | undefined)[] = ['lmc', 'sql'];

function programLineToSpeech(line: string, language?: ProgramLanguage): string {
  if (line.trim() === '') return 'blank';
  let spoken = line;
  if (language === 'sql') {
    for (const [pattern, replacement] of SQL_RULES) {
      spoken = spoken.replace(pattern, replacement as string);
    }
  }
  for (const [pattern, replacement] of PROGRAM_RULES) {
    spoken = spoken.replace(pattern, replacement as string);
  }
  return mathsToSpeech(spoken);
}

/**
 * W29: a program read aloud. It is announced with its length, then read line by line in words,
 * with how far each line is indented (four spaces a level), never as a run of symbols.
 */
export function programToSpeech(code: string, language?: ProgramLanguage): string {
  const lines = programLines(code);
  const spoken = lines.map((line, i) => {
    // Little Man Computer pads its label column and SQL aligns its clauses: not indentation.
    const depth = NO_INDENT.includes(language)
      ? 0
      : Math.round((line.length - line.trimStart().length) / 4);
    const indent = depth === 0 ? '' : `, ${TIMES[depth] ?? `indented ${depth} times`}`;
    return `Line ${i + 1}${indent}: ${programLineToSpeech(line, language)}.`;
  });
  const count = `${lines.length} ${lines.length === 1 ? 'line' : 'lines'}`;
  return [`${programTitle(language)}, ${count}.`, ...spoken].join(' ');
}

/**
 * The one way read aloud says a question's or card's program (W29, lead): the same source as
 * `ShownProgram`, so a program on screen is always read, and only then.
 */
export function programSpeech(of: ProgramSource): string[] {
  return of.code ? [programToSpeech(of.code, of.codeLanguage)] : [];
}

/** How read aloud says a question's or card's diagram: its words, as a screen reader hears them. */
export function diagramSpeech(of: DiagramSource): string[] {
  return of.diagram ? [`Diagram: ${mathsToSpeech(of.diagram.alt)}`] : [];
}

/** What read aloud says for a card: its front, program and options (in the order shown), or its back. */
export function cardSpeechText(
  card: Pick<
    Flashcard,
    'front' | 'back' | 'sourceRef' | 'options' | 'code' | 'codeLanguage' | 'diagram'
  >,
  flipped: boolean,
  order?: readonly number[],
): string {
  if (flipped) return [card.back, card.sourceRef].filter(Boolean).join('. ');
  return [
    card.front,
    ...diagramSpeech(card),
    ...programSpeech(card),
    ...(order ?? []).map((i) => card.options![i]!),
  ].join('. ');
}

/**
 * What read aloud says for a question: the prompt, then any options or unit. Options are read in
 * the order shown (`order`, F22), so "Option 2" is the second one on screen.
 */
export function itemSpeechText(item: LearnItem, order?: readonly number[]): string {
  const shown = [...diagramSpeech(item), ...programSpeech(item)];
  if (item.type === 'flashcard') return [mathsToSpeech(item.front), ...shown].join(' ');
  const parts = [mathsToSpeech(item.prompt)];
  parts.push(...shown);
  // AP18: the puzzle on screen first, then the options or unit that "the usual way" shows.
  const puzzle = item.puzzle && starter.starterPuzzleOf(item.contentId);
  if (puzzle) parts.push(mathsToSpeech(starter.starterSpeech(puzzle)));
  if (puzzle && item.type === 'multiple_choice') parts.push('The usual way, choose an option.');
  if (item.type === 'multiple_choice') {
    const shown = order?.length === item.options.length ? order : item.options.map((_, i) => i);
    shown.forEach((index, i) =>
      parts.push(`Option ${i + 1}: ${mathsToSpeech(item.options[index]!)}.`),
    );
  }
  if (item.type === 'numeric' && item.unit) parts.push(`Answer in ${mathsToSpeech(item.unit)}.`);
  if (item.type === 'balance') parts.push('Keep both sides level.');
  if (item.type === 'area_model') {
    const pairs = factorPairs(item.quadratic.c).map(([p, q]) => `${p} and ${q}`);
    parts.push(`Choose two numbers: ${pairs.join(', or ')}.`);
  }
  return parts.join(' ');
}
