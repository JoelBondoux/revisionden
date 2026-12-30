import { useRef, useState, type PointerEvent } from 'react';
import { Button } from '../../components';
import { boxBetween, type Box, type ReportPhoto, type Trim } from './photo';

interface Props {
  photo: ReportPhoto;
  busy: boolean;
  onRead: (trim: Trim, boxes: readonly Box[]) => void;
}

const percent = (n: number) => `${n * 100}%`;

/** Hide names before a report photo is sent: cut off the ends, and black out anything else. */
export function CoverStep({ photo, busy, onRead }: Props) {
  const [trim, setTrim] = useState<Trim>({ top: 0, bottom: 0 });
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [draft, setDraft] = useState<Box | null>(null);
  const [covered, setCovered] = useState(false);
  const corner = useRef<{ x: number; y: number } | null>(null);

  const at = (event: PointerEvent<HTMLDivElement>) => {
    const area = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - area.left) / area.width,
      y: (event.clientY - area.top) / area.height,
    };
  };
  // Any change to what is hidden needs a fresh look before sending.
  const cut = (end: keyof Trim, value: string) => {
    setTrim((old) => ({ ...old, [end]: Number(value) }));
    setCovered(false);
  };

  return (
    <div className="stack">
      <p>
        Hide your child&apos;s name, teachers&apos; names and the school before the photo is read.
        Hide any comments too. The dark parts are never sent.
      </p>
      <label className="school-report__field">
        Cut off the top
        <input
          type="range"
          min={0}
          max={60}
          value={trim.top}
          onChange={(e) => cut('top', e.target.value)}
        />
      </label>
      <div
        data-testid="cover-area"
        className={`school-report__photo${drawing ? ' school-report__photo--drawing' : ''}`}
        onPointerDown={(event) => {
          if (!drawing) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          corner.current = at(event);
        }}
        onPointerMove={(event) => {
          if (corner.current) setDraft(boxBetween(corner.current, at(event)));
        }}
        onPointerUp={(event) => {
          const box = corner.current && boxBetween(corner.current, at(event));
          corner.current = null;
          setDraft(null);
          if (!box) return;
          setBoxes((old) => [...old, box]);
          setCovered(false);
        }}
        onPointerCancel={() => {
          corner.current = null;
          setDraft(null);
        }}
      >
        <img
          src={photo.url}
          width={photo.width}
          height={photo.height}
          alt="Your photo of the report"
          draggable={false}
        />
        <span className="school-report__cover" style={{ top: 0, height: `${trim.top}%` }} />
        <span className="school-report__cover" style={{ bottom: 0, height: `${trim.bottom}%` }} />
        {[...boxes, ...(draft ? [draft] : [])].map((box, i) => (
          <span
            key={i}
            className="school-report__cover"
            style={{
              left: percent(box.x),
              top: percent(box.y),
              width: percent(box.width),
              height: percent(box.height),
            }}
          />
        ))}
      </div>
      <label className="school-report__field">
        Cut off the bottom
        <input
          type="range"
          min={0}
          max={30}
          value={trim.bottom}
          onChange={(e) => cut('bottom', e.target.value)}
        />
      </label>
      <div className="school-report__actions">
        <Button variant="secondary" aria-pressed={drawing} onClick={() => setDrawing(!drawing)}>
          Black out an area
        </Button>
        {boxes.length > 0 && (
          <Button
            variant="secondary"
            onClick={() => {
              setBoxes((old) => old.slice(0, -1));
              setCovered(false);
            }}
          >
            Undo last box
          </Button>
        )}
      </div>
      {drawing && <p className="secondary-text">Drag across the photo to black out a name.</p>}
      <label className="school-report__tick">
        <input type="checkbox" checked={covered} onChange={(e) => setCovered(e.target.checked)} />
        <span>I&apos;ve checked: all names and the school are covered</span>
      </label>
      <p className="secondary-text">
        The covered photo is read by Anthropic&apos;s Claude, an AI service that may process it in
        the US. We don&apos;t keep the photo.
      </p>
      <Button block disabled={!covered || busy} onClick={() => onRead(trim, boxes)}>
        {busy ? 'Reading…' : 'Read the grades'}
      </Button>
    </div>
  );
}
