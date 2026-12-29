import { createElement, type ReactNode } from 'react';
import {
  parseDiagram,
  type Diagram,
  type DiagramNode,
  type DiagramSource,
} from '@revisionden/core';
import './diagram.css';

const PROPS: Record<string, string> = { class: 'className', 'text-anchor': 'textAnchor' };

/** One shape or label, drawn from what core read: no markup from content ever reaches the page. */
function draw(node: DiagramNode | string, key: number): ReactNode {
  if (typeof node === 'string') return node;
  const props = Object.fromEntries(
    Object.entries(node.attrs).map(([name, value]) => [PROPS[name] ?? name, value]),
  );
  return createElement(node.tag, { key, ...props }, ...node.children.map(draw));
}

/**
 * A diagram drawn by code from a question's own numbers (docs/DIAGRAMS.md). The look gives it its
 * colours and font (diagram.css). A screen reader hears its words as one picture. Should a drawing
 * ever break the rules, its words are shown instead, so the question can still be answered.
 */
export function DiagramFigure({ diagram }: { diagram: Diagram }) {
  const { root } = parseDiagram(diagram.svg);
  if (!root) return <p className="diagram diagram--words">{diagram.alt}</p>;
  return (
    <div className="diagram">
      <svg role="img" aria-label={diagram.alt} viewBox={root.attrs.viewBox}>
        {root.children.map(draw)}
      </svg>
    </div>
  );
}

/** The one way a question or card shows its diagram, as `ShownProgram` is for its program. */
export function ShownDiagram({ of }: { of: DiagramSource }) {
  return of.diagram ? <DiagramFigure diagram={of.diagram} /> : null;
}
