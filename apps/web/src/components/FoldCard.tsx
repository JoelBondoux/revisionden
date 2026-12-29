import { useEffect, useId, useState, type ReactNode } from 'react';

interface FoldCardProps {
  title: string;
  /** A short extra beside the title while folded or open: a count, or "2 new". */
  note?: string;
  /** Something inside needs the reader: the card opens by itself. */
  attention?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * A card whose heading opens and closes it, for parts most people rarely need. It starts folded,
 * so a long page stays short, and opens by itself when `attention` says something is waiting.
 */
export function FoldCard({ title, note, attention = false, className, children }: FoldCardProps) {
  const [open, setOpen] = useState(attention);
  const headingId = useId();
  useEffect(() => {
    if (attention) setOpen(true);
  }, [attention]);
  return (
    <section
      className={['card fold-card', className ?? ''].filter(Boolean).join(' ')}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="card__title fold-card__title">
        <button
          type="button"
          className="fold-card__button"
          aria-expanded={open}
          onClick={() => setOpen((is) => !is)}
        >
          <span>{title}</span> {note && <span className="fold-card__note">{note}</span>}
          <svg
            className="fold-card__chevron"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <polyline points="5 9 12 16 19 9" />
          </svg>
        </button>
      </h2>
      {open && <div className="fold-card__body">{children}</div>}
    </section>
  );
}
