// A diagram drawn with a question (docs/DIAGRAMS.md): a small, strict subset of SVG. The app reads
// it with this parser and draws each shape itself, so nothing outside the lists below can ever
// reach a page. Colours, fonts and line widths come from the app through the class names, so a
// diagram follows every look, dark mode and the dyslexia font. Used by content validation (which
// imports this file directly, so it imports nothing), the API and the app.

export const DIAGRAM_LIMITS = {
  /** Every diagram is this wide, so its labels come out the same size on every question. */
  width: 320,
  minHeight: 80,
  maxHeight: 320,
  /** Characters of SVG. */
  maxLength: 20000,
  /** Characters of the words that describe it. */
  maxAlt: 400,
} as const;

/** What a shape is drawn as. */
export const SHAPE_CLASSES = [
  'd-line',
  'd-thin',
  'd-dash',
  'd-accent',
  'd-shape',
  'd-shape-2',
  'd-green',
  'd-white',
  'd-solid',
  'd-accent-solid',
] as const;
/** How big a label is; `d-ask` is added to the one the question asks for. */
export const LABEL_CLASSES = ['d-label', 'd-small'] as const;
const CLASSES = new Set<string>([...SHAPE_CLASSES, ...LABEL_CLASSES, 'd-ask']);

const SHAPES: Record<string, readonly string[]> = {
  line: ['x1', 'y1', 'x2', 'y2'],
  path: ['d'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  polyline: ['points'],
  polygon: ['points'],
};
const TAGS: Record<string, readonly string[]> = {
  svg: ['viewBox'],
  g: ['transform'],
  text: ['x', 'y', 'text-anchor', 'transform', 'class'],
  tspan: ['x', 'y', 'dx', 'dy', 'class'],
  ...Object.fromEntries(
    Object.entries(SHAPES).map(([tag, own]) => [tag, [...own, 'transform', 'class']]),
  ),
};

/** The words and the drawing sent with a question or a card. */
export interface Diagram {
  svg: string;
  /** Everything the drawing shows, in words: for screen readers and read aloud. */
  alt: string;
}

/** Anything that may carry a diagram: a question or a card. */
export interface DiagramSource {
  diagram?: Diagram;
}

export interface DiagramNode {
  tag: string;
  attrs: Record<string, string>;
  children: (DiagramNode | string)[];
}

const NUMBER = '-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
const IS_NUMBER = new RegExp(`^${NUMBER}$`);
const IS_POINTS = new RegExp(`^${NUMBER}(?:[ ,]+${NUMBER})+$`);
const IS_PATH = /^[Mm][MmLlHhVvCcSsQqTtAaZz\d\s,.-]*$/;
const TURN = `(?:translate|rotate|scale)\\(${NUMBER}(?:[ ,]+${NUMBER}){0,2}\\)`;
const IS_TRANSFORM = new RegExp(`^${TURN}(?: ${TURN})*$`);
const TOKEN = /<(\/?)([A-Za-z]+)((?:\s+[A-Za-z][\w:-]*="[^"<>]*")*)\s*(\/?)>|([^<]+)/y;
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };

/** What is wrong with one attribute's value, or null. */
function valueProblem(name: string, value: string): string | null {
  switch (name) {
    case 'viewBox': {
      const { width, minHeight, maxHeight } = DIAGRAM_LIMITS;
      const height = Number(/^0 0 (\d+) (\d+)$/.exec(value)?.[2]);
      const fits = value === `0 0 ${width} ${height}` && height >= minHeight && height <= maxHeight;
      return fits ? null : `viewBox must be "0 0 ${width} H", H from ${minHeight} to ${maxHeight}`;
    }
    case 'class': {
      const unknown = value.split(' ').find((name) => !CLASSES.has(name));
      return unknown === undefined ? null : `class ${unknown} is not a diagram class`;
    }
    case 'd':
      return IS_PATH.test(value) ? null : 'd is not a path';
    case 'points':
      return IS_POINTS.test(value) ? null : 'points are not pairs of numbers';
    case 'transform':
      return IS_TRANSFORM.test(value) ? null : 'transform may only translate, rotate or scale';
    case 'text-anchor':
      return /^(?:start|middle|end)$/.test(value) ? null : 'text-anchor is start, middle or end';
    default:
      return IS_NUMBER.test(value) ? null : `${name} is not a number`;
  }
}

function readAttrs(tag: string, text: string, problems: string[]): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const [, name, value] of text.matchAll(/([A-Za-z][\w:-]*)="([^"]*)"/g)) {
    if (!TAGS[tag]!.includes(name!)) problems.push(`${tag}: ${name} is not allowed`);
    else if (Object.hasOwn(attrs, name!)) problems.push(`${tag}: ${name} is given twice`);
    else {
      const problem = valueProblem(name!, value!);
      if (problem) problems.push(`${tag}: ${problem}`);
      attrs[name!] = value!;
    }
  }
  const classes = (attrs.class ?? '').split(' ');
  const needs = tag in SHAPES ? SHAPE_CLASSES : tag === 'text' ? LABEL_CLASSES : null;
  if (needs && !needs.some((name) => classes.includes(name))) {
    problems.push(`${tag} needs a class: ${needs.join(', ')}`);
  }
  if (tag === 'svg' && attrs.viewBox === undefined) problems.push('svg needs a viewBox');
  return attrs;
}

/** Reads a drawing. `root` is only given when nothing at all is wrong with it. */
export function parseDiagram(svg: string): { root?: DiagramNode; problems: string[] } {
  if (svg.length > DIAGRAM_LIMITS.maxLength) {
    return { problems: [`longer than ${DIAGRAM_LIMITS.maxLength} characters`] };
  }
  const problems: string[] = [];
  const top: DiagramNode = { tag: '', attrs: {}, children: [] };
  const open: DiagramNode[] = [top];
  const source = svg.trim();
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < source.length) {
    const at = TOKEN.lastIndex;
    const token = TOKEN.exec(source);
    if (!token) return { problems: [...problems, `cannot be read from character ${at + 1}`] };
    const [, closing, tag, attrText, empty, words] = token;
    const parent = open.at(-1)!;
    if (words !== undefined) {
      if (parent.tag === 'text' || parent.tag === 'tspan') {
        if (/&(?!(?:amp|lt|gt|quot);)/.test(words)) problems.push('write & as &amp;');
        parent.children.push(words.replace(/&(?:amp|lt|gt|quot);/g, (e) => ENTITIES[e]!));
      } else if (words.trim() !== '') problems.push('words outside a label');
    } else if (closing) {
      if (parent.tag !== tag) return { problems: [...problems, `${parent.tag} is not closed`] };
      open.pop();
    } else if (!Object.hasOwn(TAGS, tag!)) {
      return { problems: [...problems, `${tag} is not allowed`] };
    } else {
      if ((tag === 'svg') !== (open.length === 1)) problems.push('must be one svg');
      const node = { tag: tag!, attrs: readAttrs(tag!, attrText!, problems), children: [] };
      parent.children.push(node);
      if (!empty) open.push(node);
    }
  }
  if (open.length > 1) problems.push(`${open.at(-1)!.tag} is not closed`);
  if (top.children.length !== 1) problems.push('must be one svg');
  return problems.length > 0 ? { problems } : { root: top.children[0] as DiagramNode, problems };
}

/** What is wrong with a drawing, in words (empty when it keeps to the rules). */
export const diagramProblems = (svg: string): string[] => parseDiagram(svg).problems;
