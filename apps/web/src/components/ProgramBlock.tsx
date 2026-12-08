import {
  programLines,
  programTitle,
  type ProgramLanguage,
  type ProgramSource,
} from '@revisionden/core';
import './program-block.css';

/**
 * W29: a program shown with a question (A-Level Computer Science program tracing). A real code
 * block: monospace, indentation kept, lines numbered from 1 (explanations refer to them). A long
 * line scrolls sideways and a long program scrolls up and down, both inside the block, so the
 * page never scrolls sideways and the answer and its button stay on one screen. Screen readers
 * hear "Program, N lines" and the lines, not the numbers; read aloud reads it in words
 * (`programToSpeech`).
 */
export function ProgramBlock({ code, language }: { code: string; language?: ProgramLanguage }) {
  const lines = programLines(code);
  const title = programTitle(language);
  const name = `${title}, ${lines.length} ${lines.length === 1 ? 'line' : 'lines'}`;
  const block = (
    // A scrollable region must be reachable by keyboard to be scrolled (WCAG 2.1.1).
    <section className="program" role="region" aria-label={name} tabIndex={0}>
      <pre className="program__code">
        <code>
          {lines.map((line, i) => (
            <span className="program__line" key={i}>
              <span className="program__number" aria-hidden="true">
                {i + 1}
              </span>
              <span className="program__text">{line}</span>
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </section>
  );
  if (!language) return block;
  // The caption stays put while the code scrolls; the region's name already says it.
  return (
    <div className="program-figure">
      <p className="program__caption" aria-hidden="true">
        {title}
      </p>
      {block}
    </div>
  );
}

/**
 * The one way a question or card shows its program (W29, lead): every surface uses this, and
 * read aloud uses `programSpeech` on the same source, so what is shown is what is read.
 */
export function ShownProgram({ of }: { of: ProgramSource }) {
  return of.code ? <ProgramBlock code={of.code} language={of.codeLanguage} /> : null;
}
