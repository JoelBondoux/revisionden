"""Everyday maths notation rewritten into the engine's input form, before any parsing.

Matches the typed-answer normaliser in ``packages/core/src/answer-normalise.ts``:

- the unicode minus and dashes (− – — ‒) are a minus;
- × · ⋅ are a times sign, and so is x or X between two numbers (``1.5x10^11``); anywhere
  else x is the letter x;
- superscript digits and the superscript minus are a power (``10⁻³`` is ``10^-3``);
- a thousands separator (comma, space, thin or non-breaking space) is dropped only between
  groups of exactly three digits, the same separator each time (``30,000``, ``38 700``).
  Anything else, such as ``30,00`` or the list ``x = 3, x = -4``, is left as written;
- √ is a square root: of the bracket after it (``√(x + 1)``), else of the number or the one
  letter after it (``2√2`` is ``2sqrt(2)``) (F27, as phone keyboards type it);
- one ± in one equation is its two solutions (``x = ±√5`` is ``x = sqrt(5) or x = -sqrt(5)``);
  anywhere else ± is left as written, so the line cannot be read.
"""

import re

DASHES = re.compile(r"[−–—‒]")
TIMES = re.compile(r"[×·⋅]")
TIMES_X = re.compile(r"(\d)\s*[xX]\s*(?=\.?\d)")
SUPERSCRIPT = re.compile(r"[⁻⁰¹²³⁴-⁹]+")
SUPERSCRIPT_DIGITS = str.maketrans("⁻⁰¹²³⁴⁵⁶⁷⁸⁹",
                                   "-0123456789")
ROOT_BRACKET = re.compile(r"√\s*\(")
ROOT_ATOM = re.compile(r"√\s*(\d+(?:\.\d+)?|\.\d+|[A-Za-z])")
UNARY_PLUS = re.compile(r"([=(]\s*)\+\s*")
THOUSANDS = re.compile(r"(?<![\d.,])(\d{1,3})([,    ])(\d{3}(?:\2\d{3})*)(?![\d,])")


def _without_separators(match: re.Match) -> str:
    return match.group(1) + match.group(3).replace(match.group(2), "")


def _plus_or_minus(text: str) -> str:
    """``L = A ± B`` as ``L = A + B or L = A - B``; anything else is left alone."""
    if text.count("±") != 1 or text.count("=") != 1 or re.search(r"\bor\b|,", text):
        return text
    left, right = (side.strip() for side in text.split("="))
    if "±" not in right or not left:
        return text
    halves = (f"{left} = {right.replace('±', sign)}" for sign in ("+", "-"))
    # A leading plus (``= +sqrt(5)``, ``(+ 3``) is dropped: the plus half reads as written.
    return " or ".join(UNARY_PLUS.sub(r"\1", half) for half in halves)


def normalise(text: str) -> str:
    """The text with everyday notation rewritten (see the module notes)."""
    text = DASHES.sub("-", text)
    text = SUPERSCRIPT.sub(lambda m: "^" + m.group(0).translate(SUPERSCRIPT_DIGITS), text)
    text = TIMES.sub("*", text)
    text = TIMES_X.sub(r"\1*", text)
    text = THOUSANDS.sub(_without_separators, text)
    # After the separators go, so a grouped number under a root stays one number (√1 225).
    text = ROOT_BRACKET.sub("sqrt(", text)
    text = ROOT_ATOM.sub(r"sqrt(\1)", text)
    return _plus_or_minus(text)
