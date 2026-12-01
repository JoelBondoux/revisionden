/**
 * Test-only: evaluates a plain-notation expression in x at sample points, so the LaTeX tests can
 * check values without SymPy (CI's script job has none). Only digits, x, + - * / ^, brackets,
 * sqrt() and pi are allowed, and multiplication must be written as "*": anything else is null.
 */
export const SAMPLES = [0.7, 1.3, 2.9];

export function evaluate(expression, x) {
  const text = String(expression)
    .replace(/^\s*[a-z]\s*=\s*/i, '')
    .replace(/\bsqrt\(/g, 'S(')
    .replace(/\bpi\b/g, 'P')
    .replace(/\^/g, '**');
  if (/[^\d\s.+\-*/()xSP]/.test(text)) return null;
  try {
    const value = Function('x', 'S', 'P', `"use strict"; return (${text});`)(x, Math.sqrt, Math.PI);
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/** True when both expressions give the same value at every sample point. */
export function sameValueAt(a, b) {
  return SAMPLES.every((x) => {
    const p = evaluate(a, x);
    const q = evaluate(b, x);
    return p !== null && q !== null && Math.abs(p - q) < 1e-9;
  });
}

/** A fake maths engine for the expression check: same value at the sample points. */
export const evaluatingMaths = async (checks) =>
  checks.map((c) => ({ id: c.id, ok: sameValueAt(c.expression, c.answer) }));
