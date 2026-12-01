/**
 * F27: a line of typed working the maths engine could not read. It is not a wrong answer and
 * nothing was recorded; the student retypes that line and checks again.
 */
export function UnreadableLineNote({ line }: { line: number }) {
  return (
    <p role="alert" className="feedback feedback--wrong">
      We couldn&apos;t read line {line + 1} of your working, so it&apos;s not marked. Check it for
      typing slips: powers like x^2, square roots like √5 or sqrt(5), times as * or ×. Then press
      Check again.
    </p>
  );
}

/**
 * The 0-based row of the working box that holds sent line `index`: blank rows are not sent for
 * marking (see `toAnswer`), so the engine's index skips them. Unchanged if it is not found.
 */
export function typedRow(text: string, index: number): number {
  let sent = -1;
  const rows = text.split('\n');
  for (let row = 0; row < rows.length; row++) {
    if (rows[row]!.trim() === '') continue;
    sent += 1;
    if (sent === index) return row;
  }
  return index;
}
