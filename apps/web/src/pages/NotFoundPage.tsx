import { ButtonLink } from '../components/Button';
import { PipFigure } from '../features/juice/pip';
import { usePipIsHere, useSetPipMood } from '../features/juice/pip/mood';
import { lookFor, outfitFor } from '../features/juice/pip/outfits';

export function NotFoundPage() {
  useSetPipMood('puzzled');
  // This page has no top bar of its own, so Pip is drawn here (PL13), and never twice.
  const pipIsHere = usePipIsHere();
  return (
    <div className="stack">
      {!pipIsHere && (
        <span className="lost-pip">
          <PipFigure
            outfit={outfitFor(null)}
            look={lookFor(new Date().toISOString().slice(0, 10))}
            pose="puzzled"
          />
        </span>
      )}
      <h1>Page not found</h1>
      <p>Pip sniffed everywhere but couldn&apos;t find this page.</p>
      <ButtonLink to="/">Back to the start</ButtonLink>
    </div>
  );
}
