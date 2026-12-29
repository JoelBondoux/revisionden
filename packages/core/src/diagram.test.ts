import { describe, expect, it } from 'vitest';
import { DIAGRAM_LIMITS, diagramProblems, parseDiagram } from './diagram';
import { FlashcardSchema, LearnItemSchema } from './learning-schemas';

const wrap = (inside: string, height = 200) => `<svg viewBox="0 0 320 ${height}">${inside}</svg>`;
const triangle = wrap(
  '<polygon class="d-shape" points="40,160 200,160 40,40"/>' +
    '<text class="d-label d-ask" x="130" y="90" text-anchor="middle">x &lt; 9</text>',
);

describe('a diagram drawn with a question', () => {
  it('is read into its shapes and labels, in order', () => {
    const { root, problems } = parseDiagram(triangle);
    expect(problems).toEqual([]);
    expect(root).toMatchObject({ tag: 'svg', attrs: { viewBox: '0 0 320 200' } });
    expect(root!.children).toEqual([
      { tag: 'polygon', attrs: { class: 'd-shape', points: '40,160 200,160 40,40' }, children: [] },
      {
        tag: 'text',
        attrs: { class: 'd-label d-ask', x: '130', y: '90', 'text-anchor': 'middle' },
        children: ['x < 9'],
      },
    ]);
  });

  it('may group and turn shapes, and split a label into parts', () => {
    const svg = wrap(
      '<g transform="translate(10 20) rotate(-90)">\n<line class="d-line" x1="0" y1="0" x2="9.5" y2="-3"/>\n' +
        '<text class="d-small" x="1" y="2">a<tspan dy="-4">2</tspan></text></g>',
    );
    expect(diagramProblems(svg)).toEqual([]);
  });

  it.each([
    ['a script', wrap('<script>alert(1)</script>'), /script is not allowed/],
    ['an event', wrap('<circle class="d-solid" onclick="x()"/>'), /onclick is not allowed/],
    ['a picture', wrap('<image href="https://example.org/a.png"/>'), /image is not allowed/],
    ['a link', wrap('<use href="#a"/>'), /use is not allowed/],
    ['its own colour', wrap('<circle class="d-solid" fill="red"/>'), /fill is not allowed/],
    ['its own style', wrap('<circle class="d-solid" style="fill:red"/>'), /style is not allowed/],
    ['an unknown class', wrap('<circle class="btn"/>'), /class btn is not a diagram class/],
    ['a shape with no class', wrap('<circle cx="1" cy="1" r="1"/>'), /circle needs a class/],
    ['a label with no size', wrap('<text x="1" y="1">a</text>'), /text needs a class/],
    ['a number that is not one', wrap('<circle class="d-solid" r="1e9px"/>'), /r is not a number/],
    ['a path that is not one', wrap('<path class="d-line" d="url(#a)"/>'), /d is not a path/],
    ['points that are not', wrap('<polygon class="d-line" points="a"/>'), /points are not/],
    ['a strange transform', wrap('<g transform="matrix(1)"></g>'), /transform/],
    ['a strange anchor', wrap('<text class="d-label" text-anchor="x">a</text>'), /text-anchor/],
    ['loose words', wrap('hello'), /words outside a label/],
    ['a comment', wrap('<!-- hi -->'), /cannot be read/],
    ['an unknown entity', wrap('<text class="d-label">&nbsp;</text>'), /write & as &amp;/],
    ['a tag left open', '<svg viewBox="0 0 320 200"><g></svg>', /is not closed/],
    ['a tag never closed', '<svg viewBox="0 0 320 200">', /is not closed/],
    ['two drawings', `${wrap('')}${wrap('')}`, /one svg/],
    ['no drawing', '', /one svg/],
    ['something else first', '<g></g>', /one svg/],
    ['an svg in an svg', wrap(wrap('')), /one svg/],
    ['a fixed size', '<svg viewBox="0 0 320 200" width="9"></svg>', /width is not allowed/],
    ['another width', '<svg viewBox="0 0 400 200"></svg>', /viewBox/],
    ['no viewBox', '<svg></svg>', /viewBox/],
    ['too tall a drawing', wrap('', DIAGRAM_LIMITS.maxHeight + 1), /viewBox/],
    ['the same attribute twice', wrap('<circle class="d-line" r="1" r="2"/>'), /r is given twice/],
  ])('refuses %s', (_what, svg, problem) => {
    expect(diagramProblems(svg).join('; ')).toMatch(problem);
    expect(parseDiagram(svg).root).toBeUndefined();
  });

  it('refuses a drawing too big to send with a question', () => {
    const svg = wrap('<circle class="d-solid" r="1"/>'.repeat(2000));
    expect(diagramProblems(svg)).toEqual([`longer than ${DIAGRAM_LIMITS.maxLength} characters`]);
  });
});

describe('a question or card with a diagram', () => {
  const item = {
    id: '00000000-0000-4000-8000-0000000000c1',
    topicId: 'demo',
    topicTitle: 'Demo',
    draft: true,
    type: 'numeric',
    prompt: 'Demo: work out x.',
  };
  const diagram = { svg: triangle, alt: 'Demo: a right-angled triangle.' };

  it('keeps the drawing and its words', () => {
    expect(LearnItemSchema.parse({ ...item, diagram })).toMatchObject({ diagram });
    expect(FlashcardSchema.shape.diagram.parse(diagram)).toEqual(diagram);
  });

  it('refuses a drawing with no words, words too long, or a drawing that breaks the rules', () => {
    for (const bad of [
      { ...diagram, alt: ' ' },
      { ...diagram, alt: 'a'.repeat(DIAGRAM_LIMITS.maxAlt + 1) },
      { ...diagram, svg: wrap('<script></script>') },
    ])
      expect(LearnItemSchema.safeParse({ ...item, diagram: bad }).success).toBe(false);
  });
});
