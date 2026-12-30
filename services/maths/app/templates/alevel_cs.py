"""A-Level Computer Science templates (OCR H446). Strand 1: data
representation, specification 1.4.1 (b) to (i). Strand 2 (Boolean algebra, 1.4.3) is in
``alevel_cs_boolean`` and joins ``TEMPLATES`` at the end of this file.

Answers are written with the CS engine (``app.cs.bases``, ``app.cs.floating``). Each template's
``recheck`` reads the question text back and recomputes the answer by a second method (place
values, Python's own integer conversions, digit tables), so the two must agree.

Citations (lead ruling 2026-12-01): the topic leaf's OCR citation by location only, and a quoted
line from the DfE subject content (``alevel_cs_sources``); the answer is backed by the engine. Every question states the conventions it depends on (bit widths, two's
complement, the floating point format), so no item relies on a choice the specification leaves
open.
"""

import dataclasses
import re
from itertools import permutations
from decimal import Decimal
from fractions import Fraction

from app.cs import bases, floating
from app.templates import alevel_cs_boolean
from app.templates import alevel_cs_tracing
from app.templates import alevel_cs_programs
from app.templates import alevel_cs_scheduling
from app.templates import alevel_cs_sql
from app.templates import alevel_cs_compression
from app.templates import alevel_cs_structures
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

_PLACES = [128, 64, 32, 16, 8, 4, 2, 1]
_HEX = "0123456789ABCDEF"
def _fp_format(m_bits: int, e_bits: int) -> str:
    return (f"In this floating point format the mantissa is {m_bits} bits and the exponent is "
            f"{e_bits} bits, both in two's complement, with the binary point after the first bit "
            "of the mantissa.")


FP_FORMAT = _fp_format(8, 4)


def _topic(letter: str) -> str:
    return f"alevel-cs-ocr-1-4-1-{letter}"


def _short(prompt: str, accepted: list[str], hint: str, explanation: str) -> dict:
    return {"prompt": prompt, "answer": {"accepted": accepted}, "hint": hint,
            "explanation": explanation}


def _facts(facts: list[dict]) -> dict:
    return {"facts": [dict(f) for f in facts]} if facts else {}


def _numeric(prompt: str, value: str, expression: str, hint: str, explanation: str) -> dict:
    """A denary answer, marked by value (1.1250 is 1.125). The maths engine re-evaluates
    ``expression`` (a place-value sum) and compares it with the answer: a third check."""
    return {"prompt": prompt, "answer": {"value": value}, "verify": {"expression": expression},
            "hint": hint, "explanation": explanation}


def _hex_forms(text: str) -> list[str]:
    """How a student may write a hexadecimal answer (case and spaces are ignored in marking)."""
    return [text, f"0{text}", f"0x{text}"]


def _plural(n: int, word: str) -> str:
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


def _signed(n: int) -> str:
    return f"({n})" if n < 0 else str(n)


def _list(words: list[str]) -> str:
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


def _nibbles(bits: str) -> str:
    return " ".join(bits[i:i + 4] for i in range(0, len(bits), 4))


def _match(pattern: str, prompt: str):
    m = re.fullmatch(pattern, prompt)
    if not m:
        raise ValueError(f"the question does not read as expected: {prompt!r}")
    return m


def _answer_errors(item: dict, expected: str) -> list[str]:
    if "value" in item["answer"]:
        given = item["answer"]["value"]
        if Fraction(given) != Fraction(expected):
            return [f"answer {given!r}, recomputed {expected!r}"]
        return []
    accepted = item["answer"]["accepted"]
    if accepted[0] != expected:
        return [f"answer {accepted[0]!r}, recomputed {expected!r}"]
    return []


# ---- second methods (independent of app.cs) ----

def _by_division(n: int, base: int, width: int = 0) -> str:
    digits = ""
    while n:
        digits = _HEX[n % base] + digits
        n //= base
    return (digits or "0").rjust(width, "0")


def _place_value(bits: str) -> int:
    return sum(p for p, b in zip(_PLACES[-len(bits):], bits) if b == "1")


def _signed_place_value(bits: str) -> int:
    return -int(bits[0]) * 2 ** (len(bits) - 1) + _place_value(bits[1:])


def _mantissa_value(bits: str) -> Fraction:
    return -int(bits[0]) + sum(Fraction(int(b), 2 ** i) for i, b in enumerate(bits[1:], 1))


def _fp_value(m: str, e: str) -> Fraction:
    return _mantissa_value(m) * Fraction(2) ** _signed_place_value(e)


def _decimal(value: Fraction) -> str:
    """A dyadic fraction as an exact decimal, without trailing zeros."""
    text = format(Decimal(value.numerator) / Decimal(value.denominator), "f")
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return "0" if text in ("-0", "") else text


def _places(value: Fraction) -> int:
    text = _decimal(value)
    return len(text.split(".")[1]) if "." in text else 0


# ---- 1.4.1 (b) positive integers in binary ----

def _write_den_bin(p):
    n = p["n"]
    bits = bases.to_binary(n, 8)
    used = [str(v) for v, b in zip(_PLACES, bits) if b == "1"]
    under = "that place value" if len(used) == 1 else "each of those place values"
    zeros = " Keep the leading zeros so there are 8 bits." if bits[0] == "0" else ""
    return _short(
        f"Write the denary number {n} as an 8-bit unsigned binary number.",
        [bits, _nibbles(bits)],
        "Write the place values 128, 64, 32, 16, 8, 4, 2, 1 and take the biggest ones that fit.",
        f"{n} = {' + '.join(used)}. Put a 1 under {under} and a 0 under the "
        f"others: {bits}.{zeros}")


def _check_den_bin(p, item):
    n = int(_match(r"Write the denary number (\d+) as an 8-bit unsigned binary number\.",
                   item["prompt"]).group(1))
    return _answer_errors(item, _by_division(n, 2, 8))


def _write_bin_den(p):
    n = p["n"]
    bits = bases.to_binary(n, 8)
    used = [str(v) for v, b in zip(_PLACES, bits) if b == "1"]
    return _numeric(
        f"What is the 8-bit unsigned binary number {bits} in denary?",
        str(n), " + ".join(used),
        "Write 128, 64, 32, 16, 8, 4, 2, 1 above the bits and add the place values that have a 1.",
        f"The 1s are under {_list(used)}. {' + '.join(used)} = {n}.")


def _check_bin_den(p, item):
    bits = _match(r"What is the 8-bit unsigned binary number ([01]{8}) in denary\?",
                  item["prompt"]).group(1)
    return _answer_errors(item, str(_place_value(bits)))


# ---- more forms on 1.4.1 (b) (lead 2026-12-15): each asks a different thing ----

def _bin_largest_options(p) -> list[int]:
    """Four 8-bit values: the largest and the next share their left-hand four bits, so the
    right-hand four decide; the other two are smaller. ``order`` picks one of the 24 orders."""
    top, runner = p["hi"] * 16 + max(p["l1"], p["l2"]), p["hi"] * 16 + min(p["l1"], p["l2"])
    return list(list(permutations([top, runner, p["o1"], p["o2"]]))[p["order"]])


def _write_bin_largest(p):
    values = _bin_largest_options(p)
    texts = [bases.to_binary(v, 8) for v in values]
    best = values.index(max(values))
    return {
        "prompt": f"Which of these 8-bit unsigned binary numbers has the largest value: "
                  f"{', '.join(texts[:-1])} or {texts[-1]}?",
        "options": texts,
        "answer": {"option": best},
        "hint": "Compare the bits from the left: the first place where they differ decides.",
        "explanation": f"In denary they are {_list([str(v) for v in values])}, so {texts[best]} "
                       "is the largest.",
    }


def _check_bin_largest(p, item):
    listed = _match(r"Which of these 8-bit unsigned binary numbers has the largest value: "
                    r"([01]{8}), ([01]{8}), ([01]{8}) or ([01]{8})\?", item["prompt"]).groups()
    options = item["options"]
    if list(listed) != options:
        return ["the options are not the numbers the question lists"]
    values = [_place_value(o) for o in options]
    if len(set(values)) != len(values):
        return ["two options have the same value"]
    errors = []
    if item["answer"]["option"] != values.index(max(values)):
        errors.append("the marked option is not the largest")
    said = _explained(item, r"^In denary they are (.+), so ([01]{8}) is the largest\.$")
    if not said or [int(x) for x in re.split(r", | and ", said.group(1))] != values \
            or said.group(2) != options[values.index(max(values))]:
        errors.append("the explanation's denary values or choice are wrong")
    return errors


def _write_bin_leftmost(p):
    bits = bases.to_binary(p["n"], 8)
    place = _PLACES[bits.index("1")]
    return _numeric(
        f"In the 8-bit unsigned binary number {bits}, what is the leftmost 1 worth in denary?",
        str(place), str(place),
        "Each place is worth twice the place to its right, and the right-hand place is worth one.",
        f"The leftmost 1 in {bits} is in the {place}s place, so it is worth {place}.")


def _check_bin_leftmost(p, item):
    bits = _match(r"In the 8-bit unsigned binary number ([01]{8}), what is the leftmost 1 worth "
                  r"in denary\?", item["prompt"]).group(1)
    if bits.count("1") < 2:
        return ["the number has no other 1 to the right of the leftmost"]
    place = 2 ** (7 - bits.index("1"))
    errors = _answer_errors(item, str(place))
    said = _explained(item, r"^The leftmost 1 in ([01]{8}) is in the (\d+)s place, so it is worth "
                            r"(\d+)\.$")
    if not said or said.groups() != (bits, str(place), str(place)):
        errors.append("the explanation's place value is wrong")
    return errors


def _bits_needed_n(p) -> int:
    """A number that needs exactly ``k`` bits, from ``r``."""
    low, high = 2 ** (p["k"] - 1), 2 ** p["k"]
    return low + p["r"] % (high - low)


def _write_bits_needed(p):
    n = _bits_needed_n(p)
    bits = bases.to_binary(n)
    k = len(bits)
    return _short(
        f"How many bits are needed to write the denary number {n} in unsigned binary?",
        [str(k), _plural(k, "bit")],
        "Each extra bit doubles the place value, so it roughly doubles how far the bits reach.",
        f"{k - 1} bits reach only {'1' * (k - 1)}, which is {2 ** (k - 1) - 1}, so {n} needs "
        f"{k} bits: {bits}.")


def _check_bits_needed(p, item):
    n = int(_match(r"How many bits are needed to write the denary number (\d+) in unsigned "
                   r"binary\?", item["prompt"]).group(1))
    bits = _by_division(n, 2)
    k = len(bits)
    errors = _answer_errors(item, str(k))
    said = _explained(item, r"^(\d+) bits reach only ([01]+), which is (\d+), so (\d+) needs "
                            r"(\d+) bits: ([01]+)\.$")
    expected = (str(k - 1), "1" * (k - 1), str(sum(2 ** i for i in range(k - 1))), str(n), str(k), bits)
    if not said or said.groups() != expected:
        errors.append("the explanation's reach, count or binary form is wrong")
    return errors


# ---- further forms on 1.4.1 (b) (lead 2026-12-15: toward 10 families), each its own family ----

def _count_ones_text(n: int, bits: str) -> str:
    parts = " + ".join(str(v) for v, b in zip(_PLACES, bits) if b == "1")
    k = bits.count("1")
    return (f"{n} = {parts}, so in 8-bit binary it is {bits}, which has {k} "
            f"{'1' if k == 1 else '1s'}.")


def _write_count_ones(p):
    bits = bases.to_binary(p["n"], 8)
    return _short(
        f"How many 1s are there when {p['n']} is written as an 8-bit binary number?",
        [str(bits.count("1"))],
        "Write the number as a sum of place values, largest first, then count how many you used.",
        _count_ones_text(p["n"], bits))


def _check_count_ones(p, item):
    n = int(_match(r"How many 1s are there when (\d+) is written as an 8-bit binary number\?",
                   item["prompt"]).group(1))
    bits = _by_division(n, 2, 8)
    if len(bits) != 8:
        return [f"{n} does not fit in 8 bits"]
    errors = _answer_errors(item, str(bits.count("1")))
    if item.get("explanation") != _count_ones_text(n, bits):
        errors.append("the explanation's place values, binary form or count are wrong")
    return errors


def _next_text(x: str, n: int, y: str) -> str:
    return f"{x} is {n} in denary; {n} + 1 = {n + 1}, which is {y} in 8-bit binary."


def _write_bin_next(p):
    x = bases.to_binary(p["n"], 8)
    y = bases.add_unsigned(x, "00000001").result
    return _short(
        f"In 8-bit binary, what number comes straight after {x}? Give the answer as 8 bits.",
        [y, _nibbles(y)],
        "Add 1 to the rightmost bit and carry wherever a column goes past 1.",
        _next_text(x, p["n"], y))


def _check_bin_next(p, item):
    x = _match(r"In 8-bit binary, what number comes straight after ([01]{8})\? Give the answer "
               r"as 8 bits\.", item["prompt"]).group(1)
    n = _place_value(x)
    if n == 255:
        return ["11111111 has no next number in 8 bits"]
    y = _by_division(n + 1, 2, 8)
    errors = _answer_errors(item, y)
    if item.get("explanation") != _next_text(x, n, y):
        errors.append("the explanation's denary values or binary form are wrong")
    return errors


# ---- 1.4.1 (c) negative numbers ----

def _write_den_twos(p):
    n = p["n"]
    positive = bases.to_binary(-n, 8)
    flipped = "".join("1" if b == "0" else "0" for b in positive)
    bits = bases.to_twos_complement(n, 8)
    return _short(
        f"Write the denary number {n} as an 8-bit two's complement binary number.",
        [bits, _nibbles(bits)],
        "Write the positive number in 8 bits, flip every bit, then add 1.",
        f"{-n} in 8 bits is {positive}. Flip every bit: {flipped}. Add 1: {bits}. Check: the "
        f"first bit is worth -128, and -128 + {n + 128} = {n}.")


def _check_den_twos(p, item):
    n = int(_match(r"Write the denary number (-\d+) as an 8-bit two's complement binary number\.",
                   item["prompt"]).group(1))
    return _answer_errors(item, _by_division(n + 256, 2, 8))


def _write_twos_den(p):
    n = p["n"]
    bits = bases.to_twos_complement(n, 8)
    rest = n + 128
    places = [str(v) for v, b in zip(_PLACES[1:], bits[1:]) if b == "1"]
    return _numeric(
        f"The 8-bit two's complement binary number {bits} represents which denary number?",
        str(n), " + ".join(["-128", *places]),
        "In 8-bit two's complement the first bit is worth -128; the others keep their usual "
        "place values.",
        f"The first bit is 1, worth -128. The other bits {bits[1:]} are worth {rest}. "
        f"-128 + {rest} = {n}.")


def _check_twos_den(p, item):
    bits = _match(r"The 8-bit two's complement binary number ([01]{8}) represents which denary "
                  r"number\?", item["prompt"]).group(1)
    return _answer_errors(item, str(_signed_place_value(bits)))


def _write_sign_mag(p):
    n = p["n"]
    bits = bases.to_sign_magnitude(n, 8)
    return _short(
        f"Write the denary number {n} in 8-bit sign and magnitude binary.",
        [bits, _nibbles(bits)],
        "The first bit is the sign (1 for negative); the other 7 bits are the size of the number.",
        f"The number is negative, so the sign bit is 1. {-n} in 7 bits is {bits[1:]}. "
        f"Together: {bits}.")


def _check_sign_mag(p, item):
    n = int(_match(r"Write the denary number (-\d+) in 8-bit sign and magnitude binary\.",
                   item["prompt"]).group(1))
    return _answer_errors(item, "1" + _by_division(-n, 2, 7))


# ---- 1.4.1 (d) addition and subtraction ----

def _write_add(p):
    a, b = p["a"], p["b"]
    x, y = bases.to_binary(a, 8), bases.to_binary(b, 8)
    total = bases.add_unsigned(x, y)
    return _short(
        f"Add the 8-bit unsigned binary numbers {x} and {y}. Give the answer as 8 bits.",
        [total.result, _nibbles(total.result)],
        "Add column by column from the right: 1 + 1 = 0 carry 1, and 1 + 1 + 1 = 1 carry 1.",
        f"Working from the right, the carries go into the columns marked 1 in {total.carries}. "
        f"The sum is {total.result}. Check in denary: {a} + {b} = {a + b}.")


def _check_add(p, item):
    m = _match(r"Add the 8-bit unsigned binary numbers ([01]{8}) and ([01]{8})\. Give the answer "
               r"as 8 bits\.", item["prompt"])
    return _answer_errors(item, format(int(m.group(1), 2) + int(m.group(2), 2), "08b"))


# ---- more forms on 1.4.1 (d) (lead 2026-12-15): each asks a different thing ----

def _write_missing_addend(p):
    a, b = p["a"], p["b"]
    x, y = bases.to_binary(a, 8), bases.to_binary(b, 8)
    total = bases.add_unsigned(x, y).result
    return _short(
        f"{x} plus which 8-bit unsigned binary number makes {total}? Give the answer as 8 bits.",
        [y, _nibbles(y)],
        "Change both numbers to denary, subtract, then change the difference back to binary.",
        f"{total} is {a + b} and {x} is {a} in denary; {a + b} - {a} = {b}, which is {y} in "
        "8-bit binary.")


def _check_missing_addend(p, item):
    x, total = _match(r"([01]{8}) plus which 8-bit unsigned binary number makes ([01]{8})\? Give "
                      r"the answer as 8 bits\.", item["prompt"]).groups()
    vx, vt = _place_value(x), _place_value(total)
    if vt <= vx:
        return ["the total is not larger than the first number"]
    expected = _by_division(vt - vx, 2, 8)
    errors = _answer_errors(item, expected)
    said = _explained(item, r"^([01]{8}) is (\d+) and ([01]{8}) is (\d+) in denary; (\d+) - (\d+) "
                            r"= (\d+), which is ([01]{8}) in 8-bit binary\.$")
    if not said or said.groups() != (total, str(vt), x, str(vx), str(vt), str(vx), str(vt - vx),
                                     expected):
        errors.append("the explanation's denary values, difference or binary form is wrong")
    return errors


def _write_carries(p):
    x, y = bases.to_binary(p["a"], 8), bases.to_binary(p["b"], 8)
    added = bases.add_unsigned(x, y)
    count = added.carries.count("1") + int(added.carry_out)
    return _short(
        f"When the 8-bit unsigned binary numbers {x} and {y} are added, how many columns carry a "
        "1 into the next column?",
        [str(count)],
        "Add column by column from the right and keep track of each carry.",
        f"The sum is {added.result}. The carries into the columns, written in place, are "
        f"{added.carries}: {_plural(count, 'column')} {'carries' if count == 1 else 'carry'} a 1.")


def _check_carries(p, item):
    x, y = _match(r"When the 8-bit unsigned binary numbers ([01]{8}) and ([01]{8}) are added, how "
                  r"many columns carry a 1 into the next column\?", item["prompt"]).groups()
    carry, into, digits = 0, "", ""
    for a, b in zip(reversed(x), reversed(y)):
        into = str(carry) + into
        column = int(a) + int(b) + carry
        digits = str(column % 2) + digits
        carry = column // 2
    if carry:
        return ["the sum does not fit in 8 bits"]
    count = into.count("1")
    errors = _answer_errors(item, str(count))
    said = _explained(item, r"^The sum is ([01]{8})\. The carries into the columns, written in "
                            r"place, are ([01]{8}): (\d+) columns? carr")
    if not said or said.groups() != (digits, into, str(count)):
        errors.append("the explanation's carries, sum or count is wrong")
    return errors


# ---- further forms on 1.4.1 (d) (lead 2026-12-15, second set): new families only ----

def _missing_sub_text(x: str, r: str, a: int, res: int, y: str) -> str:
    return (f"{x} is {a} and {r} is {res} in denary; {a} - {_signed(res)} = {a - res}, which is "
            f"{y} in 8-bit two's complement.")


def _write_missing_subtrahend(p):
    a, b = p["a"], p["b"]
    x, y = bases.to_twos_complement(a, 8), bases.to_twos_complement(b, 8)
    r = bases.subtract_twos_complement(x, y).result
    return _short(
        f"{x} minus which 8-bit two's complement number gives {r}? Give the answer as 8 bits.",
        [y, _nibbles(y)],
        "Change both numbers to denary, take the result away from the first number, then write "
        "the answer in two's complement.",
        _missing_sub_text(x, r, a, a - b, y))


def _check_missing_subtrahend(p, item):
    x, r = _match(r"([01]{8}) minus which 8-bit two's complement number gives ([01]{8})\? Give "
                  r"the answer as 8 bits\.", item["prompt"]).groups()
    vx, vr = _signed_place_value(x), _signed_place_value(r)
    value = vx - vr
    if not -128 <= value <= 127:
        return [f"{value} does not fit in 8 bits"]
    expected = format(value % 256, "08b")
    errors = _answer_errors(item, expected)
    if item.get("explanation") != _missing_sub_text(x, r, vx, vr, expected):
        errors.append("the explanation's denary values, subtraction or bits are wrong")
    return errors


_COLUMNS = ("1s", "2s", "4s", "8s", "16s", "32s", "64s", "128s")


def _borrows_text(result: str, borrows: str) -> str:
    names = [_COLUMNS[i] for i, bit in enumerate(reversed(borrows)) if bit == "1"]
    joined = names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]
    return (f"The difference is {result}. Working from the right, the {joined} "
            f"{'column borrows' if len(names) == 1 else 'columns borrow'} from the column to "
            f"the left, so {_plural(len(names), 'column')} "
            f"{'borrows' if len(names) == 1 else 'borrow'}.")


def _write_borrows(p):
    x, y = bases.to_binary(p["a"], 8), bases.to_binary(p["b"], 8)
    diff = bases.subtract_unsigned(x, y)
    return _short(
        f"When the 8-bit unsigned binary number {y} is taken from {x}, how many columns have to "
        "borrow from the column to their left?",
        [str(diff.borrows.count("1"))],
        "Subtract column by column from the right, and note each column whose top bit is too "
        "small.",
        _borrows_text(diff.result, diff.borrows))


def _check_borrows(p, item):
    y, x = _match(r"When the 8-bit unsigned binary number ([01]{8}) is taken from ([01]{8}), how "
                  r"many columns have to borrow from the column to their left\?",
                  item["prompt"]).groups()
    borrow, digits, marks = 0, "", ""
    for a, b in zip(reversed(x), reversed(y)):
        column = int(a) - int(b) - borrow
        borrow = 1 if column < 0 else 0
        digits, marks = str(column % 2) + digits, str(borrow) + marks
    if borrow:
        return ["the second number is larger, so the difference is negative"]
    errors = _answer_errors(item, str(marks.count("1")))
    if item.get("explanation") != _borrows_text(digits, marks):
        errors.append("the explanation's difference or borrowing columns are wrong")
    return errors


def _write_sub(p):
    a, b = p["a"], p["b"]
    x, y = bases.to_twos_complement(a, 8), bases.to_twos_complement(b, 8)
    neg = bases.negate(y)
    diff = bases.subtract_twos_complement(x, y)
    return _short(
        f"Using 8-bit two's complement, subtract {y} from {x}. Give the answer as 8 bits.",
        [diff.result, _nibbles(diff.result)],
        "Negate the number being subtracted (flip its bits and add 1), then add it to the other. "
        "Ignore any carry out of the 8th bit.",
        f"Negate {y}: {neg}. Add {x} + {neg} = {diff.result}, ignoring any carry out of the "
        f"8th bit. Check in denary: {a} - {_signed(b)} = {a - b}.")


def _check_sub(p, item):
    m = _match(r"Using 8-bit two's complement, subtract ([01]{8}) from ([01]{8})\. Give the "
               r"answer as 8 bits\.", item["prompt"])
    value = _signed_place_value(m.group(2)) - _signed_place_value(m.group(1))
    if not -128 <= value <= 127:
        return [f"{value} does not fit in 8 bits"]
    return _answer_errors(item, format(value % 256, "08b"))


# ---- 1.4.1 (e) and (f) hexadecimal ----

# Decision 0009 and the lead's ruling (2026-12-01): the digit facts a hexadecimal item relies on
# are declared, each with a cs_base engine proof (app/cs/facts.py), and wait for individual review.
HEX_FOUR_BITS = {
    "statement": "Each hexadecimal digit stands for exactly 4 bits: the largest digit, F, is 1111.",
    "ask": "How many bits does one hexadecimal digit stand for?",
    "engine": {"kind": "cs_base", "value": "F", "from_base": 16, "to_base": 2, "result": "1111"},
}
HEX_PLACES = {
    "statement": "In hexadecimal the place values, from the right, are 1, 16 and 256: hexadecimal "
                 "100 is 256 in denary.",
    "ask": "What are the place values of the first three hexadecimal digits, from the right?",
    "engine": {"kind": "cs_base", "value": "100", "from_base": 16, "to_base": 10, "result": "256"},
}


def _digit_bits(digit: str) -> dict:
    bits = format(int(digit, 16), "04b")
    return {
        "statement": f"The hexadecimal digit {digit} is {bits} in 4-bit binary.",
        "ask": f"What is the hexadecimal digit {digit} in 4-bit binary?",
        "engine": {"kind": "cs_base", "value": digit, "from_base": 16, "to_base": 2,
                   "result": bits},
    }


def _letter_value(digit: str) -> dict:
    value = str(int(digit, 16))
    return {
        "statement": f"The hexadecimal digit {digit} stands for {value} in denary.",
        "ask": f"What does the hexadecimal digit {digit} stand for in denary?",
        "engine": {"kind": "cs_base", "value": digit, "from_base": 16, "to_base": 10,
                   "result": value},
    }


def _letters(text: str) -> list[dict]:
    return [_letter_value(d) for d in sorted(set(text) & set("ABCDEF"))]


# A hint that says "A to F are 10 to 15" relies on all six (model check, 2026-12-01).
ALL_LETTERS = [_letter_value(d) for d in "ABCDEF"]

def _write_den_hex(p):
    n = p["n"]
    text = bases.to_hex(n)
    q, r = divmod(n, 16)
    steps = f"{n} ÷ 16 = {q} remainder {r}"
    if q >= 16:
        steps += f"; {q} ÷ 16 = {q // 16} remainder {q % 16}"
    return _short(
        f"Write the denary number {n} in hexadecimal.",
        _hex_forms(text),
        "Divide by 16 and keep the remainders; 10 to 15 are written A to F.",
        f"{steps}. Reading the digits from the last division: {text}.") | _facts(ALL_LETTERS)


def _check_den_hex(p, item):
    n = int(_match(r"Write the denary number (\d+) in hexadecimal\.", item["prompt"]).group(1))
    return _answer_errors(item, _by_division(n, 16))


def _write_hex_add(p):
    a, b = p["a"], p["b"]
    ha, hb, total = bases.to_hex(a), bases.to_hex(b), a + b
    ht = bases.to_hex(total)
    return _short(
        f"Add the hexadecimal numbers {ha} and {hb}. Give the answer in hexadecimal.",
        _hex_forms(ht),
        "Add the right-hand digits first; a column worth sixteen or more carries one into the "
        "next column. Or change both numbers to denary, add, and change back.",
        f"{ha} is {a} and {hb} is {b} in denary; {a} + {b} = {total}, which is {ht} in "
        "hexadecimal.") | _facts(ALL_LETTERS)


def _hex_value(text: str) -> int:
    value = 0
    for digit in text:
        value = value * 16 + _HEX.index(digit)
    return value


def _hex_column_sum(a: str, b: str) -> str:
    """The sum written out column by column, carrying 1 whenever a column reaches 16."""
    digits, carry = "", 0
    for x, y in zip(reversed(a.rjust(2, "0")), reversed(b.rjust(2, "0"))):
        column = _HEX.index(x) + _HEX.index(y) + carry
        digits = _HEX[column % 16] + digits
        carry = column // 16
    return ("1" if carry else "") + digits.lstrip("0") or "0"


def _check_hex_add(p, item):
    a, b = _match(r"Add the hexadecimal numbers ([0-9A-F]{2}) and ([0-9A-F]{2})\. Give the answer "
                  r"in hexadecimal\.", item["prompt"]).groups()
    va, vb, total = _hex_value(a), _hex_value(b), _hex_column_sum(a, b)
    errors = _answer_errors(item, total)
    said = _explained(item, r"^([0-9A-F]{2}) is (\d+) and ([0-9A-F]{2}) is (\d+) in denary; (\d+) "
                            r"\+ (\d+) = (\d+), which is ([0-9A-F]+) in hexadecimal\.$")
    if not said:
        return errors + ["the explanation does not give both values, their sum and its hex"]
    g = said.groups()
    if (g[0], g[2], g[7]) != (a, b, total) or [int(x) for x in (g[1], g[3], g[4], g[5], g[6])] != [
            va, vb, va, vb, va + vb]:
        errors.append("the explanation's denary values or sum are wrong")
    return errors


def _write_hex_missing(p):
    a, b = p["a"], p["b"]
    ha, hb, total = bases.to_hex(a), bases.to_hex(b), a + b
    ht = bases.to_hex(total)
    return _short(
        f"In hexadecimal, {ha} plus which number makes {ht}? Give the answer in hexadecimal.",
        _hex_forms(hb),
        "Subtract: take the smaller number from the larger, borrowing sixteen from the next "
        "column when a digit is too small. Or work in denary and change back.",
        f"{ht} is {total} and {ha} is {a} in denary; {total} - {a} = {b}, which is {hb} in "
        "hexadecimal.") | _facts(ALL_LETTERS)


def _hex_column_difference(big: str, small: str) -> str:
    """big - small written out column by column, borrowing 16 when a digit is too small."""
    digits, borrow = "", 0
    for x, y in zip(reversed(big), reversed(small)):
        column = _HEX.index(x) - _HEX.index(y) - borrow
        borrow = 1 if column < 0 else 0
        digits = _HEX[column + 16 * borrow] + digits
    return digits.lstrip("0") or "0"


def _check_hex_missing(p, item):
    a, total = _match(r"In hexadecimal, ([0-9A-F]{2}) plus which number makes ([0-9A-F]{2})\? "
                      r"Give the answer in hexadecimal\.", item["prompt"]).groups()
    b = _hex_column_difference(total, a)
    errors = _answer_errors(item, b)
    said = _explained(item, r"^([0-9A-F]{2}) is (\d+) and ([0-9A-F]{2}) is (\d+) in denary; (\d+) "
                            r"- (\d+) = (\d+), which is ([0-9A-F]+) in hexadecimal\.$")
    if not said:
        return errors + ["the explanation does not give both values, the difference and its hex"]
    g = said.groups()
    vt, va = _hex_value(total), _hex_value(a)
    if (g[0], g[2], g[7]) != (total, a, b) or [int(x) for x in (g[1], g[3], g[4], g[5], g[6])] != [
            vt, va, vt, va, vt - va]:
        errors.append("the explanation's denary values or difference are wrong")
    return errors


# ---- more forms on 1.4.1 (e) (lead 2026-12-10): each asks a different thing ----

def _largest_options(p) -> list[int]:
    """Four 2-digit values: the largest and the next share their first digit, so the second
    digit decides; the other two are smaller. ``order`` picks one of the 24 arrangements."""
    top, runner = p["hi"] * 16 + max(p["l1"], p["l2"]), p["hi"] * 16 + min(p["l1"], p["l2"])
    return list(list(permutations([top, runner, p["o1"], p["o2"]]))[p["order"]])


def _write_hex_largest(p):
    values = _largest_options(p)
    texts = [bases.to_hex(v) for v in values]
    best = values.index(max(values))
    return {
        "prompt": f"Which of these hexadecimal numbers has the largest value: "
                  f"{', '.join(texts[:-1])} or {texts[-1]}?",
        "options": texts,
        "answer": {"option": best},
        "hint": "Compare the left-hand digits first, then the right-hand digits; A to F are worth "
                "more than 9.",
        "explanation": f"In denary they are {_list([str(v) for v in values])}, so {texts[best]} "
                       "is the largest.",
    } | _facts(ALL_LETTERS)


def _check_hex_largest(p, item):
    listed = _match(r"Which of these hexadecimal numbers has the largest value: ([0-9A-F]{2}), "
                    r"([0-9A-F]{2}), ([0-9A-F]{2}) or ([0-9A-F]{2})\?", item["prompt"]).groups()
    options = item["options"]
    if list(listed) != options:
        return ["the options are not the numbers the question lists"]
    values = [_hex_value(o) for o in options]
    if len(set(values)) != len(values):
        return ["two options have the same value"]
    errors = []
    if item["answer"]["option"] != values.index(max(values)):
        errors.append("the marked option is not the largest")
    said = _explained(item, r"^In denary they are (.+), so ([0-9A-F]+) is the largest\.$")
    if not said or [int(x) for x in re.split(r", | and ", said.group(1))] != values \
            or said.group(2) != options[values.index(max(values))]:
        errors.append("the explanation's denary values or choice are wrong")
    return errors


def _write_hex_digit_value(p):
    text = bases.to_hex(p["n"])
    digit = text[p["pos"]]
    place = 16 ** (len(text) - 1 - p["pos"])
    value = int(digit, 16)
    return _numeric(
        f"In the hexadecimal number {text}, what is the digit {digit} worth in denary?",
        str(value * place), f"{value}*{place}",
        "Each place is worth 16 times the place to its right: 1, 16, 256.",
        f"In {text}, {digit} is in the {place}s place and stands for {value}, so it is worth "
        f"{value} × {place} = {value * place}.") | _facts([HEX_PLACES] + _letters(text))


def _check_hex_digit_value(p, item):
    text, digit = _match(r"In the hexadecimal number ([0-9A-F]{3}), what is the digit ([0-9A-F]) "
                         r"worth in denary\?", item["prompt"]).groups()
    if text.count(digit) != 1:
        return [f"the digit {digit} appears {text.count(digit)} times in {text}"]
    place = 16 ** (len(text) - 1 - text.index(digit))
    worth = _HEX.index(digit) * place
    errors = _answer_errors(item, str(worth))
    said = _explained(item, r"^In ([0-9A-F]+), ([0-9A-F]) is in the (\d+)s place and stands for "
                            r"(\d+), so it is worth (\d+) × (\d+) = (\d+)\.$")
    if not said or said.groups() != (text, digit, str(place), str(_HEX.index(digit)),
                                     str(_HEX.index(digit)), str(place), str(worth)):
        errors.append("the explanation's place, digit value or product is wrong")
    return errors


def _capacity(digits: int) -> dict:
    """k hexadecimal digits reach F...F, which is 16^k - 1: proved for this k by the engine."""
    text = "F" * digits
    value = str(16 ** digits - 1)
    return {
        "statement": f"The largest number {_plural(digits, 'hexadecimal digit')} can write is "
                     f"{text}, which is {value} in denary.",
        "ask": f"What is the largest number {_plural(digits, 'hexadecimal digit')} can write, in "
               "denary?",
        "engine": {"kind": "cs_base", "value": text, "from_base": 16, "to_base": 10,
                   "result": value},
    }


def _needed_n(p) -> int:
    """A number that needs exactly ``k`` hexadecimal digits, from ``r``."""
    low, high = 16 ** (p["k"] - 1), 16 ** p["k"]
    return low + p["r"] % (high - low)


def _write_hex_digits_needed(p):
    n = _needed_n(p)
    text = bases.to_hex(n)
    k = len(text)
    return _short(
        f"How many hexadecimal digits are needed to write the denary number {n}?",
        [str(k)],
        "Keep dividing by 16 until you reach 0. Each division gives one hexadecimal digit.",
        f"{_plural(k - 1, 'hexadecimal digit')} {'reaches' if k == 2 else 'reach'} only "
        f"{16 ** (k - 1) - 1} and {k} reach "
        f"{16 ** k - 1}, so {n} needs {k} ({text} in hexadecimal).") | _facts(
            [_capacity(d) for d in sorted({1, 2, 3, k - 1, k})] + [_letter_value("F")]
            + [f for f in _letters(text) if f["engine"]["value"] != "F"])


def _check_hex_digits_needed(p, item):
    n = int(_match(r"How many hexadecimal digits are needed to write the denary number (\d+)\?",
                   item["prompt"]).group(1))
    text = _by_division(n, 16)
    k = len(text)
    errors = _answer_errors(item, str(k))
    said = _explained(item, r"^(\d+) hexadecimal (?:digit reaches|digits reach) only (\d+) and (\d+) reach (\d+), so "
                            r"(\d+) needs (\d+) \(([0-9A-F]+) in hexadecimal\)\.$")
    expected = (str(k - 1), str(16 ** (k - 1) - 1), str(k), str(16 ** k - 1), str(n), str(k), text)
    if not said or said.groups() != expected:
        errors.append("the explanation's capacities, count or hexadecimal form is wrong")
    return errors


def _write_hex_bin(p):
    n = p["n"]
    text = bases.to_hex(n)
    bits = bases.hex_to_binary(text, 8)
    parts = ", ".join(f"{d} = {bases.to_binary(int(d, 16), 4)}" for d in text)
    return _short(
        f"Write the hexadecimal number {text} as an 8-bit binary number.",
        [bits, _nibbles(bits)],
        "Each hexadecimal digit is exactly 4 bits.",
        f"{parts}. Together: {bits}.") | _facts(
            [HEX_FOUR_BITS] + [_digit_bits(d) for d in sorted(set(text))])


_NIBBLE = {d: format(i, "04b") for i, d in enumerate(_HEX)}


def _check_hex_bin(p, item):
    text = _match(r"Write the hexadecimal number ([0-9A-F]{2}) as an 8-bit binary number\.",
                  item["prompt"]).group(1)
    return _answer_errors(item, "".join(_NIBBLE[d] for d in text))


def _write_bin_hex(p):
    n = p["n"]
    bits = bases.to_binary(n, 8)
    text = bases.binary_to_hex(bits)
    def digit(group: str) -> str:
        value = int(group, 2)
        return f"{group} = {value}" + (f" = {_HEX[value]}" if value > 9 else "")

    return _short(
        f"Write the 8-bit binary number {bits} in hexadecimal.",
        _hex_forms(text),
        "Split the bits into two groups of 4 and write each group as one hexadecimal digit.",
        f"{digit(bits[:4])} and {digit(bits[4:])}, so the answer is {text}.") | _facts(
            [HEX_FOUR_BITS] + _letters(text))


def _check_bin_hex(p, item):
    bits = _match(r"Write the 8-bit binary number ([01]{8}) in hexadecimal\.",
                  item["prompt"]).group(1)
    return _answer_errors(item, format(int(bits, 2), "X"))


def _write_hex_den(p):
    n = p["n"]
    text = bases.to_hex(n)
    terms = [f"{d} × {16 ** (len(text) - 1 - i)}" for i, d in enumerate(text)]
    values = [str(int(d, 16) * 16 ** (len(text) - 1 - i)) for i, d in enumerate(text)]
    return _numeric(
        f"What is the hexadecimal number {text} in denary?",
        str(n), " + ".join(terms).replace("×", "*").replace("A", "10").replace("B", "11")
        .replace("C", "12").replace("D", "13").replace("E", "14").replace("F", "15"),
        "The place values in hexadecimal are 256, 16 and 1; A to F are 10 to 15.",
        f"{' + '.join(terms)} = {' + '.join(values)} = {n}.") | _facts(
            [HEX_PLACES] + ALL_LETTERS)  # the hint states the place values and A to F


def _check_hex_den(p, item):
    text = _match(r"What is the hexadecimal number ([0-9A-F]{2,3}) in denary\?",
                  item["prompt"]).group(1)
    return _answer_errors(item, str(int(text, 16)))


# ---- 1.4.1 (g) and (h) floating point ----

def _fp(m: int, e: int) -> tuple[str, str]:
    return bases.to_twos_complement(m, 8), bases.to_twos_complement(e, 4)


def _normalised_int(m: int) -> bool:
    return 64 <= m <= 127 or -128 <= m <= -65


def _value_of(p, m="m", e="e") -> Fraction:
    return Fraction(p[m], 128) * Fraction(2) ** p[e]


def _write_fp_den(p):
    mantissa, exponent = _fp(p["m"], p["e"])
    mval = Fraction(p["m"], 128)
    value = _value_of(p)
    return _numeric(
        f"{FP_FORMAT} What denary number does the mantissa {mantissa} with exponent {exponent} "
        "represent?",
        _decimal(value), f"{p['m']}/128 * 2^({p['e']})",
        "Work out the exponent first. Then move the binary point in the mantissa that many places "
        "(right if positive, left if negative).",
        f"The exponent {exponent} is {p['e']}. The mantissa {mantissa} is {_decimal(mval)} "
        + ("(its first bit is 1, worth -1). " if mantissa[0] == "1" else
           "(its first bit is 0, so it is positive). ")
        + f"{_decimal(mval)} × 2^{p['e']} = {_decimal(value)}.")


def _num(text: str) -> Fraction:
    return Fraction(Decimal(text))


def _explained(item: dict, pattern: str):
    """The numbers an explanation states, read back for the recheck (lead, 2026-12-01)."""
    return re.search(pattern, item.get("explanation", ""))


def _check_fp_den(p, item):
    m = _match(re.escape(FP_FORMAT) + r" What denary number does the mantissa ([01]{8}) with "
               r"exponent ([01]{4}) represent\?", item["prompt"])
    errors = _answer_errors(item, _decimal(_fp_value(m.group(1), m.group(2))))
    said = _explained(item, r"The exponent ([01]{4}) is (-?\d+)\. The mantissa ([01]{8}) is "
                            r"(-?[\d.]+) .*?(-?[\d.]+) × 2\^(-?\d+) = (-?[\d.]+)\.$")
    if not said:
        return errors + ["the explanation does not state the exponent, mantissa and product"]
    e, mv = _signed_place_value(m.group(2)), _mantissa_value(m.group(1))
    if (said.group(1), said.group(3)) != (m.group(2), m.group(1)) or int(said.group(2)) != e:
        errors.append(f"the explanation's exponent {said.group(2)} is not {e}")
    if _num(said.group(4)) != mv or _num(said.group(5)) != mv or int(said.group(6)) != e:
        errors.append(f"the explanation's mantissa value {said.group(4)} is not {mv}")
    if _num(said.group(7)) != mv * Fraction(2) ** e:
        errors.append(f"the explanation's product {said.group(7)} is not {mv * Fraction(2) ** e}")
    return errors


def _write_den_fp(p):
    value = _value_of(p)
    mantissa, exponent = floating.encode(value, 8, 4)
    return _short(
        f"{FP_FORMAT} Write the denary number {_decimal(value)} as a normalised floating point "
        "number. Give the mantissa, then a space, then the exponent.",
        [f"{mantissa} {exponent}", f"{mantissa}, {exponent}"],
        "Write the number in binary, then move the point until the mantissa starts 01 (positive) "
        "or 10 (negative). The exponent counts how far the point moved.",
        f"A normalised mantissa starts 01 or 10. {_decimal(value)} = {_decimal(Fraction(p['m'], 128))}"
        f" × 2^{p['e']}, so the mantissa is {mantissa} and the exponent is {p['e']}, which is "
        f"{exponent} in 4-bit two's complement.")


def _fp_answer_errors(item: dict, value: Fraction) -> list[str]:
    parts = item["answer"]["accepted"][0].split()
    if len(parts) != 2 or not re.fullmatch(r"[01]{8}", parts[0]) or not re.fullmatch(
            r"[01]{4}", parts[1]):
        return [f"answer {item['answer']['accepted'][0]!r} is not an 8-bit mantissa and a 4-bit "
                "exponent"]
    mantissa, exponent = parts
    errors = []
    if mantissa[0] == mantissa[1]:
        errors.append(f"mantissa {mantissa} is not normalised")
    if _fp_value(mantissa, exponent) != value:
        errors.append(f"answer is worth {_fp_value(mantissa, exponent)}, not {value}")
    return errors


def _check_den_fp(p, item):
    m = _match(re.escape(FP_FORMAT) + r" Write the denary number (-?\d+(?:\.\d+)?) as a "
               r"normalised floating point number\. Give the mantissa, then a space, then the "
               r"exponent\.", item["prompt"])
    errors = _fp_answer_errors(item, Fraction(Decimal(m.group(1))))
    said = _explained(item, r"= (-?[\d.]+) × 2\^(-?\d+), so the mantissa is ([01]{8}) and the "
                            r"exponent is (-?\d+), which is ([01]{4}) in")
    if not said:
        return errors + ["the explanation does not state the mantissa value and power of 2"]
    mv, e = _num(said.group(1)), int(said.group(2))
    if mv * Fraction(2) ** e != _num(m.group(1)) or mv != _mantissa_value(said.group(3)):
        errors.append(f"the explanation's {said.group(1)} × 2^{e} is not {m.group(1)} with mantissa "
                      f"{said.group(3)}")
    if int(said.group(4)) != e or _signed_place_value(said.group(5)) != e:
        errors.append(f"the explanation's exponent {said.group(4)} ({said.group(5)}) is not {e}")
    return errors


def _write_normalise(p):
    k = p["k"]
    raw_m = p["m"] // 2 ** k   # an arithmetic shift right by k (the rules keep it exact)
    mantissa, exponent = _fp(raw_m, p["e"] + k)
    good_m, good_e = floating.normalise(mantissa, exponent)
    return _short(
        f"{FP_FORMAT} The mantissa {mantissa} with exponent {exponent} is not normalised. "
        "Normalise it. Give the mantissa, then a space, then the exponent.",
        [f"{good_m} {good_e}", f"{good_m}, {good_e}"],
        "Shift the mantissa left until its first two bits are different (01 or 10). Take one off "
        "the exponent for every place you shift.",
        f"Shift {mantissa} left {_plural(k, 'place')} to get {good_m}, which starts "
        f"{good_m[:2]}. The exponent goes down by {k}: {p['e'] + k} - {k} = {p['e']}, which is "
        f"{good_e}. The value is unchanged: {_decimal(_value_of(p))}.")


def _check_normalise(p, item):
    m = _match(re.escape(FP_FORMAT) + r" The mantissa ([01]{8}) with exponent ([01]{4}) is not "
               r"normalised\. Normalise it\. Give the mantissa, then a space, then the exponent\.",
               item["prompt"])
    if m.group(1)[0] != m.group(1)[1]:
        return ["the question's mantissa is already normalised"]
    errors = _fp_answer_errors(item, _fp_value(m.group(1), m.group(2)))
    said = _explained(item, r"Shift ([01]{8}) left (\d+) places? to get ([01]{8}), which starts "
                            r"([01]{2})\. The exponent goes down by (\d+): (-?\d+) - (\d+) = "
                            r"(-?\d+), which is ([01]{4})\. The value is unchanged: (-?[\d.]+)\.")
    if not said:
        return errors + ["the explanation does not state the shift, exponent and value"]
    k = int(said.group(2))
    before = _signed_place_value(m.group(2))
    if said.group(1) != m.group(1) or said.group(3) != (m.group(1)[k:] + "0" * k)[:8] \
            or said.group(4) != said.group(3)[:2]:
        errors.append(f"shifting {m.group(1)} left {k} does not give {said.group(3)}")
    if (int(said.group(5)), int(said.group(7))) != (k, k) or int(said.group(6)) != before \
            or int(said.group(8)) != before - k or _signed_place_value(said.group(9)) != before - k:
        errors.append("the explanation's exponent arithmetic is wrong")
    if _num(said.group(10)) != _fp_value(m.group(1), m.group(2)):
        errors.append(f"the explanation's value {said.group(10)} is not the question's value")
    return errors


def _write_fp_add(p):
    a, b = _fp(p["m"], p["e"]), _fp(p["m2"], p["e2"])
    va, vb = _value_of(p), _value_of(p, "m2", "e2")
    mantissa, exponent = floating.add(a, b, 8, 4)
    return _short(
        f"{FP_FORMAT} Add the floating point numbers with mantissa {a[0]}, exponent {a[1]} and "
        f"mantissa {b[0]}, exponent {b[1]}. Give the normalised answer: the mantissa, then a "
        "space, then the exponent.",
        [f"{mantissa} {exponent}", f"{mantissa}, {exponent}"],
        "Make the exponents the same (or convert both to denary), add, then normalise the result.",
        f"The first number is {_decimal(va)} and the second is {_decimal(vb)}. Their sum is "
        f"{_decimal(va + vb)}. Normalised, that is mantissa {mantissa} and exponent {exponent}.")


def _check_fp_add(p, item):
    m = _match(re.escape(FP_FORMAT) + r" Add the floating point numbers with mantissa ([01]{8}), "
               r"exponent ([01]{4}) and mantissa ([01]{8}), exponent ([01]{4})\. Give the "
               r"normalised answer: the mantissa, then a space, then the exponent\.",
               item["prompt"])
    va, vb = _fp_value(m.group(1), m.group(2)), _fp_value(m.group(3), m.group(4))
    errors = _fp_answer_errors(item, va + vb)
    said = _explained(item, r"The first number is (-?[\d.]+) and the second is (-?[\d.]+)\. Their "
                            r"sum is (-?[\d.]+)\.")
    if not said:
        return errors + ["the explanation does not state the two values and their sum"]
    if (_num(said.group(1)), _num(said.group(2)), _num(said.group(3))) != (va, vb, va + vb):
        errors.append(f"the explanation's values are not {va}, {vb} and {va + vb}")
    return errors


FP_SUB = (r"Work out A - B, where A has mantissa ([01]{8}) and exponent ([01]{4}), and B has "
          r"mantissa ([01]{8}) and exponent ([01]{4})\. ")


def _write_fp_sub(p):
    a, b = _fp(p["m"], p["e"]), _fp(p["m2"], p["e2"])
    va, vb = _value_of(p), _value_of(p, "m2", "e2")
    mantissa, exponent = floating.subtract(a, b, 8, 4)
    return _short(
        f"Work out A - B, where A has mantissa {a[0]} and exponent {a[1]}, and B has mantissa "
        f"{b[0]} and exponent {b[1]}. {FP_FORMAT} Give the normalised answer: the mantissa, then "
        "a space, then the exponent.",
        [f"{mantissa} {exponent}", f"{mantissa}, {exponent}"],
        "Change both numbers to denary (or line up their exponents), subtract, then normalise.",
        f"A is {_decimal(va)} and B is {_decimal(vb)}. A - B is {_decimal(va - vb)}. Normalised, "
        f"that is mantissa {mantissa} and exponent {exponent}.")


def _check_fp_sub(p, item):
    m = _match(FP_SUB + re.escape(FP_FORMAT) + r" Give the normalised answer: the mantissa, then "
               r"a space, then the exponent\.", item["prompt"])
    va, vb = _fp_value(m.group(1), m.group(2)), _fp_value(m.group(3), m.group(4))
    errors = _fp_answer_errors(item, va - vb)
    said = _explained(item, r"^A is (-?[\d.]+) and B is (-?[\d.]+)\. A - B is (-?[\d.]+)\.")
    if not said:
        return errors + ["the explanation does not state A, B and A - B"]
    if (_num(said.group(1)), _num(said.group(2)), _num(said.group(3))) != (va, vb, va - vb):
        errors.append(f"the explanation's values are not {va}, {vb} and {va - vb}")
    return errors


# ---- more forms on 1.4.1 (h) (lead 2026-12-10, ceiling 4): each its own family ----

FP_AB = (r"A has mantissa ([01]{8}) and exponent ([01]{4}), and B has mantissa ([01]{8}) and "
         r"exponent ([01]{4})")


def _ab_text(a, b) -> str:
    return (f"A has mantissa {a[0]} and exponent {a[1]}, and B has mantissa {b[0]} and exponent "
            f"{b[1]}")


def _shift_right(bits: str, places: int) -> str:
    """A two's complement mantissa moved right with no bits lost: copies of the sign bit fill in."""
    return bits[0] * places + bits


def _align_working(a, b):
    x, y = _signed_place_value(a[1]), _signed_place_value(b[1])
    letter, mine, d = ("A", a[0], y - x) if x < y else ("B", b[0], x - y)
    other, theirs = ("B", b[0]) if letter == "A" else ("A", a[0])
    return (f"A's exponent {a[1]} is {x} and B's exponent {b[1]} is {y}. {letter}'s exponent is "
            f"smaller by {d}, so {letter}'s mantissa moves {_plural(d, 'place')} right: {mine} becomes "
            f"{_shift_right(mine, d)}, while {other}'s mantissa {theirs} stays as it is, and both "
            f"numbers then have exponent {max(x, y)}."), \
        f"{letter} {d}"


def _write_fp_align(p):
    a, b = _fp(p["m"], p["e"]), _fp(p["m2"], p["e2"])
    # The engine's exponents (app.cs.bases), not the recheck's own decoder.
    x, y = bases.from_twos_complement(a[1]), bases.from_twos_complement(b[1])
    answer = f"{'A' if x < y else 'B'} {abs(x - y)}"
    explanation, _ = _align_working(a, b)
    return _short(
        f"Before adding A and B, where {_ab_text(a, b)}, the exponents are made equal by moving "
        "one mantissa to the right. Which number's mantissa is moved, and by how many places? "
        f"{FP_FORMAT} Give the letter, a space, then the number of places.",
        [answer, answer.replace(" ", ", ")],
        "Work out both exponents; the number with the smaller exponent is the one that moves.",
        explanation)


def _check_fp_align(p, item):
    m = _match(r"Before adding A and B, where " + FP_AB + r", the exponents are made equal by "
               r"moving one mantissa to the right\. Which number's mantissa is moved, and by how "
               r"many places\? " + re.escape(FP_FORMAT) + r" Give the letter, a space, then the "
               r"number of places\.", item["prompt"])
    a, b = (m.group(1), m.group(2)), (m.group(3), m.group(4))
    explanation, answer = _align_working(a, b)
    errors = _answer_errors(item, answer)
    if item.get("explanation") != explanation:
        errors.append("the explanation's exponents, shift or shifted mantissa are wrong")
    return errors


def _truncate(value: Fraction) -> tuple[str, str, Fraction]:
    """The recheck's own truncation: halve or double to a mantissa in [1/2, 1), keep 7 bits."""
    m, e = value, 0
    while not Fraction(1, 2) <= m < 1:
        m, e = (m / 2, e + 1) if m >= 1 else (m * 2, e - 1)
    kept = int(m * 128)
    return format(kept, "08b"), format(e % 16, "04b"), Fraction(kept, 128) * Fraction(2) ** e


def _write_fp_loss(p):
    a, b = _fp(p["m"], p["e"]), _fp(p["m2"], p["e2"])
    va, vb = _value_of(p), _value_of(p, "m2", "e2")
    exact = va + vb
    mantissa, exponent = floating.encode_truncated(exact, 8, 4)
    stored = floating.decode(mantissa, exponent)
    return _numeric(
        f"Add A and B, where {_ab_text(a, b)}. {FP_FORMAT} The exact sum is stored normalised in "
        "this format, with any mantissa bits that do not fit cut off. How much less than the "
        "exact sum is the stored value? Give the answer in denary.",
        _decimal(exact - stored),
        f"({p['m']}/128 * 2^({p['e']}) + {p['m2']}/128 * 2^({p['e2']})) - "
        f"{int(mantissa, 2)}/128 * 2^({bases.from_twos_complement(exponent)})",
        "Find the exact sum in denary, write it normalised, and see which bits do not fit in the "
        "mantissa.",
        f"A is {_decimal(va)} and B is {_decimal(vb)}, so the exact sum is {_decimal(exact)}. "
        f"Stored with the extra bits cut off it is mantissa {mantissa} and exponent {exponent}, "
        f"worth {_decimal(stored)}. {_decimal(exact)} - {_decimal(stored)} = "
        f"{_decimal(exact - stored)}.")


def _check_fp_loss(p, item):
    m = _match(r"Add A and B, where " + FP_AB + r"\. " + re.escape(FP_FORMAT) + r" The exact sum "
               r"is stored normalised in this format, with any mantissa bits that do not fit cut "
               r"off\. How much less than the exact sum is the stored value\? Give the answer in "
               r"denary\.", item["prompt"])
    va, vb = _fp_value(m.group(1), m.group(2)), _fp_value(m.group(3), m.group(4))
    if va <= 0 or vb <= 0:
        return ["only positive numbers are truncated in this question"]
    exact = va + vb
    mantissa, exponent, stored = _truncate(exact)
    errors = _answer_errors(item, _decimal(exact - stored))
    said = _explained(item, r"^A is ([\d.]+) and B is ([\d.]+), so the exact sum is ([\d.]+)\. "
                            r"Stored with the extra bits cut off it is mantissa ([01]{8}) and "
                            r"exponent ([01]{4}), worth ([\d.]+)\. ([\d.]+) - ([\d.]+) = "
                            r"([\d.]+)\.$")
    if not said:
        return errors + ["the explanation does not give the values, stored bits and difference"]
    g = said.groups()
    if [_num(g[i]) for i in (0, 1, 2, 5, 6, 7, 8)] != [va, vb, exact, stored, exact, stored,
                                                      exact - stored] or (g[3], g[4]) != (
            mantissa, exponent):
        errors.append("the explanation's values, stored bits or difference are wrong")
    return errors


def _write_fp_sum_denary(p):
    a, b = _fp(p["m"], p["e"]), _fp(p["m2"], p["e2"])
    va, vb = floating.decode(*a), floating.decode(*b)
    return _numeric(
        f"Give A + B in denary, where {_ab_text(a, b)}. {FP_FORMAT}",
        _decimal(va + vb),
        f"{p['m']}/128 * 2^({p['e']}) + {p['m2']}/128 * 2^({p['e2']})",
        "Work out each number's value from its mantissa and exponent, then add.",
        f"A is {_decimal(va)} and B is {_decimal(vb)}. A + B is {_decimal(va + vb)}.")


def _check_fp_sum_denary(p, item):
    m = _match(r"Give A \+ B in denary, where " + FP_AB + r"\. " + re.escape(FP_FORMAT),
               item["prompt"])
    va, vb = _fp_value(m.group(1), m.group(2)), _fp_value(m.group(3), m.group(4))
    errors = _answer_errors(item, _decimal(va + vb))
    said = _explained(item, r"^A is (-?[\d.]+) and B is (-?[\d.]+)\. A \+ B is (-?[\d.]+)\.$")
    if not said or [_num(x) for x in said.groups()] != [va, vb, va + vb]:
        errors.append("the explanation's values or sum are wrong")
    return errors


# ---- more forms on 1.4.1 (g) (lead 2026-12-11): each its own family ----

def _which_normalised_options(p) -> list[str]:
    good = bases.to_twos_complement(p["good"], 8)
    others = [bases.to_twos_complement(p[k], 8) for k in ("b1", "b2", "b3")]
    return list(list(permutations([good] + others))[p["order"]])


def _normal(bits: str) -> bool:
    return bits[0] != bits[1]


def _normalised_working(options: list[str]) -> str:
    good = next(o for o in options if _normal(o))
    rest = [o for o in options if o != good]
    return (f"A normalised mantissa's first two bits differ. {good} starts {good[:2]}, so it is "
            "normalised; " + _list([f"{o} starts {o[:2]}" for o in rest]) + ", so they are not.")


def _write_which_normalised(p):
    options = _which_normalised_options(p)
    best = [floating.is_normalised(o) for o in options].index(True)
    return {
        "prompt": f"Which one of these mantissas is normalised: {', '.join(options[:-1])} or "
                  f"{options[-1]}? {FP_FORMAT}",
        "options": options,
        "answer": {"option": best},
        "hint": "Look at the first two bits of each mantissa.",
        "explanation": _normalised_working(options),
    }


def _check_which_normalised(p, item):
    listed = _match(r"Which one of these mantissas is normalised: ([01]{8}), ([01]{8}), ([01]{8}) "
                    r"or ([01]{8})\? " + re.escape(FP_FORMAT), item["prompt"]).groups()
    options = item["options"]
    if list(listed) != options:
        return ["the options are not the mantissas the question lists"]
    normal = [_normal(o) for o in options]
    if normal.count(True) != 1:
        return [f"{normal.count(True)} options are normalised, not exactly one"]
    errors = [] if item["answer"]["option"] == normal.index(True) else [
        "the marked option is not the normalised one"]
    if item.get("explanation") != _normalised_working(options):
        errors.append("the explanation's first two bits or verdicts are wrong")
    return errors


def _largest_working(m_bits: int, e_bits: int) -> tuple[str, Fraction]:
    mbits, ebits = "0" + "1" * (m_bits - 1), "0" + "1" * (e_bits - 1)
    mv = 1 - Fraction(1, 2 ** (m_bits - 1))
    ev = 2 ** (e_bits - 1) - 1
    value = mv * Fraction(2) ** ev
    return (f"The largest mantissa is {mbits}, worth {_decimal(mv)}, and the largest exponent is "
            f"{ebits}, worth {ev}, so the largest number is {_decimal(mv)} × 2^{ev} = "
            f"{_decimal(value)}."), value


def _largest_fact(bits: int) -> dict:
    return _fact(
        f"The largest value a {bits}-bit two's complement integer can hold is 0 followed by "
        f"{bits - 1} ones, which is {2 ** (bits - 1) - 1}.",
        f"What is the largest value a {bits}-bit two's complement integer can hold?")


def _write_fp_largest(p):
    m_bits, e_bits = p["mb"], p["eb"]
    value = floating.decode("0" + "1" * (m_bits - 1), "0" + "1" * (e_bits - 1))
    explanation, _ = _largest_working(m_bits, e_bits)
    return _numeric(
        "What is the largest positive number this floating point format can hold? "
        f"{_fp_format(m_bits, e_bits)} Give the answer in denary.",
        _decimal(value),
        f"(2^{m_bits - 1} - 1)/2^{m_bits - 1} * 2^({2 ** (e_bits - 1) - 1})",
        "Use the largest positive mantissa and the largest positive exponent.",
        explanation) | _facts([MANTISSA_PLACES, _largest_fact(e_bits)])


def _check_fp_largest(p, item):
    m = _match(r"What is the largest positive number this floating point format can hold\? In "
               r"this floating point format the mantissa is (\d+) bits and the exponent is (\d+) "
               r"bits, both in two's complement, with the binary point after the first bit of the "
               r"mantissa\. Give the answer in denary\.", item["prompt"])
    m_bits, e_bits = int(m.group(1)), int(m.group(2))
    explanation, value = _largest_working(m_bits, e_bits)
    errors = _answer_errors(item, _decimal(value))
    if item.get("explanation") != explanation:
        errors.append("the explanation's largest mantissa, exponent or product is wrong")
    return errors


def _write_fp_compare(p):
    a, b = _fp(p["m"], p["e"]), _fp(p["m2"], p["e2"])
    va, vb = floating.decode(*a), floating.decode(*b)
    letter = "A" if va > vb else "B"
    return _short(
        f"Which is larger, A or B, where {_ab_text(a, b)}? {FP_FORMAT} Give the letter.",
        [letter],
        "Work out each number's value from its mantissa and its exponent; the bigger mantissa is "
        "not always the bigger number.",
        f"A is {_decimal(va)} and B is {_decimal(vb)}, so {letter} is larger.")


def _check_fp_compare(p, item):
    m = _match(r"Which is larger, A or B, where " + FP_AB + r"\? " + re.escape(FP_FORMAT)
               + r" Give the letter\.", item["prompt"])
    va, vb = _fp_value(m.group(1), m.group(2)), _fp_value(m.group(3), m.group(4))
    if va == vb:
        return ["A and B are worth the same"]
    letter = "A" if va > vb else "B"
    errors = _answer_errors(item, letter)
    said = _explained(item, r"^A is (-?[\d.]+) and B is (-?[\d.]+), so ([AB]) is larger\.$")
    if not said or (_num(said.group(1)), _num(said.group(2)), said.group(3)) != (va, vb, letter):
        errors.append("the explanation's values or choice are wrong")
    return errors


def _gap_working(mantissa: str, exponent: str) -> tuple[str, Fraction]:
    e = _signed_place_value(exponent)
    gap = Fraction(1, 128) * Fraction(2) ** e
    nxt = format(int(mantissa, 2) + 1, "08b")
    return (f"The next larger mantissa after {mantissa} is {nxt}, one unit of the last place "
            f"more; one unit of the last place is worth 1/128 = 0.0078125, and the exponent "
            f"{exponent} is {e}, so the gap is "
            f"0.0078125 × 2^{e} = {_decimal(gap)}."), gap


def _write_fp_gap(p):
    mantissa, exponent = _fp(p["m"], p["e"])
    nxt = bases.to_twos_complement(p["m"] + 1, 8)
    gap = floating.decode(nxt, exponent) - floating.decode(mantissa, exponent)
    explanation, _ = _gap_working(mantissa, exponent)
    return _numeric(
        f"What is the difference between the number with mantissa {mantissa} and exponent "
        f"{exponent} and the next larger number with the same exponent? {FP_FORMAT} Give the "
        "answer in denary.",
        _decimal(gap), f"1/128 * 2^({p['e']})",
        "The next larger mantissa is one unit of the last place more; work out what that unit is "
        "worth "
        "after the exponent moves the binary point.",
        explanation) | _facts([MANTISSA_PLACES, EXPONENT_PLACES])


def _check_fp_gap(p, item):
    m = _match(r"What is the difference between the number with mantissa ([01]{8}) and exponent "
               r"([01]{4}) and the next larger number with the same exponent\? "
               + re.escape(FP_FORMAT) + r" Give the answer in denary\.", item["prompt"])
    if m.group(1) == "01111111":
        return ["there is no larger mantissa with the same exponent"]
    explanation, gap = _gap_working(m.group(1), m.group(2))
    errors = _answer_errors(item, _decimal(gap))
    if item.get("explanation") != explanation:
        errors.append("the explanation's bit value, exponent or gap is wrong")
    return errors


def _encodable(value: Fraction) -> bool:
    try:
        floating.encode(value, 8, 4)
        return value != 0
    except ValueError:
        return False


# ---- 1.4.1 (i) shifts and masks ----

_SHIFTS = {1: ("logical", "left"), 2: ("logical", "right"), 3: ("arithmetic", "right")}
_OPS = {1: "AND", 2: "OR", 3: "XOR"}


def _write_shift(p):
    kind, direction = _SHIFTS[p["kind"]]
    bits = bases.to_binary(p["n"], 8)
    result = bases.shift(bits, p["k"], direction=direction, kind=kind)
    fill = ("copies of the sign bit" if kind == "arithmetic" else "0s")
    return _short(
        f"Apply {'an' if kind == 'arithmetic' else 'a'} {kind} shift {direction} by {_plural(p['k'], 'place')} to the 8-bit binary "
        f"number {bits}.",
        [result, _nibbles(result)],
        "Move every bit along; bits that fall off the end are lost. A logical shift fills the gap "
        "with 0s; an arithmetic shift right fills it with copies of the sign bit.",
        f"Moving {bits} {direction} by {_plural(p['k'], 'place')} loses "
        f"{_plural(p['k'], 'bit')} off the "
        f"{'left' if direction == 'left' else 'right'} and fills the gap with {fill}: {result}.")


def _check_shift(p, item):
    m = _match(r"Apply an? (logical|arithmetic) shift (left|right) by (\d) places? to the 8-bit "
               r"binary number ([01]{8})\.", item["prompt"])
    kind, direction, k, n = m.group(1), m.group(2), int(m.group(3)), int(m.group(4), 2)
    if direction == "left":
        value = (n << k) & 0xFF
    elif kind == "logical":
        value = n >> k
    else:
        value = ((n - 256 if n >= 128 else n) >> k) & 0xFF
    return _answer_errors(item, format(value, "08b"))


def _write_mask(p):
    op = _OPS[p["op"]]
    bits, mask = bases.to_binary(p["n"], 8), bases.to_binary(p["mask"], 8)
    result = bases.apply_mask(bits, mask, op)
    rule = {"AND": "1 only where both bits are 1", "OR": "1 where either bit is 1",
            "XOR": "1 where the bits are different"}[op]
    return _short(
        f"The 8-bit binary number {bits} is combined with the mask {mask} using {op}. What is "
        "the result?",
        [result, _nibbles(result)],
        f"Line the two numbers up and combine each pair of bits: {op} gives {rule}.",
        f"Bit by bit, {op} gives {rule}: {bits} {op} {mask} = {result}.")


def _check_mask(p, item):
    m = _match(r"The 8-bit binary number ([01]{8}) is combined with the mask ([01]{8}) using "
               r"(AND|OR|XOR)\. What is the result\?", item["prompt"])
    a, b = int(m.group(1), 2), int(m.group(2), 2)
    value = {"AND": a & b, "OR": a | b, "XOR": a ^ b}[m.group(3)]
    return _answer_errors(item, format(value, "08b"))


# ---- more forms on 1.4.1 (i) (lead 2026-12-15): each asks a different thing ----

_OPTIONS = ["AND", "OR", "XOR"]


def _all_ops(bits: str, mask: str) -> dict:
    return {op: bases.apply_mask(bits, mask, op) for op in _OPTIONS}


def _write_mask_which(p):
    op = _OPS[p["op"]]
    bits, mask = bases.to_binary(p["n"], 8), bases.to_binary(p["mask"], 8)
    outs = _all_ops(bits, mask)
    return {
        "prompt": f"Which operation turns the 8-bit binary number {bits} into {outs[op]} with the "
                  f"mask {mask}: AND, OR or XOR?",
        "options": list(_OPTIONS),
        "answer": {"option": _OPTIONS.index(op)},
        "hint": "Work out all three, bit by bit, and see which one matches.",
        "explanation": f"{bits} AND {mask} = {outs['AND']}, OR gives {outs['OR']} and XOR gives "
                       f"{outs['XOR']}, so the operation is {op}.",
    }


def _check_mask_which(p, item):
    bits, result, mask = _match(r"Which operation turns the 8-bit binary number ([01]{8}) into "
                                r"([01]{8}) with the mask ([01]{8}): AND, OR or XOR\?",
                                item["prompt"]).groups()
    if item["options"] != _OPTIONS:
        return ["the options are not AND, OR and XOR"]
    a, b = int(bits, 2), int(mask, 2)
    outs = {"AND": format(a & b, "08b"), "OR": format(a | b, "08b"), "XOR": format(a ^ b, "08b")}
    fits = [op for op in _OPTIONS if outs[op] == result]
    if len(fits) != 1:
        return [f"{len(fits)} operations give the stated result"]
    errors = []
    if item["answer"]["option"] != _OPTIONS.index(fits[0]):
        errors.append("the marked option is not the operation that gives the result")
    said = _explained(item, r"^([01]{8}) AND ([01]{8}) = ([01]{8}), OR gives ([01]{8}) and XOR "
                            r"gives ([01]{8}), so the operation is (AND|OR|XOR)\.$")
    if not said or said.groups() != (bits, mask, outs["AND"], outs["OR"], outs["XOR"], fits[0]):
        errors.append("the explanation's results or choice are wrong")
    return errors


def _shift_before_bits(p) -> str:
    """An 8-bit number whose bits shifted out by a logical shift of ``k`` are all 0s."""
    k, direction = p["k"], ("left", "right")[p["dir"]]
    n = p["n"] % 2 ** (8 - k)
    return bases.to_binary(n if direction == "left" else n << k, 8)


def _write_shift_before(p):
    k, direction = p["k"], ("left", "right")[p["dir"]]
    before = _shift_before_bits(p)
    after = bases.shift(before, k, direction=direction, kind="logical")
    back = "right" if direction == "left" else "left"
    return _short(
        f"An 8-bit register is given a logical shift {direction} by {_plural(k, 'place')} and "
        f"then holds {after}. The {_plural(k, 'bit')} shifted out "
        f"{'was a 0' if k == 1 else 'were 0s'}. What did it hold before the shift?",
        [before, _nibbles(before)],
        "Shift the bits back the other way and put back the bits that were lost.",
        f"Shifting {after} back {back} by {_plural(k, 'place')} and putting back the lost "
        f"{'0' if k == 1 else '0s'} shows that before the shift it held {before}.")


def _check_shift_before(p, item):
    m = _match(r"An 8-bit register is given a logical shift (left|right) by (\d) places? and then "
               r"holds ([01]{8})\. The \d bits? shifted out (?:was a 0|were 0s)\. What did it "
               r"hold before the shift\?", item["prompt"])
    direction, k, after = m.group(1), int(m.group(2)), int(m.group(3), 2)
    if direction == "left":
        if after % 2 ** k:
            return ["the low bits a left shift fills with 0s are not 0"]
        before = after >> k
    else:
        if after >> (8 - k):
            return ["the high bits a right shift fills with 0s are not 0"]
        before = (after << k) & 0xFF
    expected = format(before, "08b")
    errors = _answer_errors(item, expected)
    said = _explained(item, r"before the shift it held ([01]{8})\.$")
    if not said or said.group(1) != expected:
        errors.append("the explanation's earlier value is wrong")
    return errors


# ---- further forms on 1.4.1 (g) (lead 2026-12-15: toward 10 families), each its own family ----

def _missing_exp_text(mantissa: str, mval: Fraction, value: Fraction, e: int) -> str:
    return (f"The mantissa {mantissa} is worth {_decimal(mval)}; {_decimal(value)} ÷ "
            f"{_decimal(mval)} = {_decimal(Fraction(2) ** e)} = 2^{e}, so the exponent is {e}.")


def _write_fp_missing_exp(p):
    mantissa, exponent = _fp(p["m"], p["e"])
    value = floating.decode(mantissa, exponent)
    # the engine tries every 4-bit exponent and needs exactly one to give the value
    fits = [e for e in range(-8, 8)
            if floating.decode(mantissa, bases.to_twos_complement(e, 4)) == value]
    if fits != [p["e"]]:
        raise ValueError(f"the exponent is not unique: {fits}")
    return _short(
        f"A floating point number has mantissa {mantissa}. What exponent, in denary, makes it "
        f"worth {_decimal(value)}? {FP_FORMAT}",
        [str(p["e"])],
        "Work out what the mantissa alone is worth, then the power of two that scales it to the "
        "value.",
        _missing_exp_text(mantissa, floating.decode(mantissa, "0000"), value, p["e"]))


def _check_fp_missing_exp(p, item):
    mantissa, value = _match(r"A floating point number has mantissa ([01]{8})\. What exponent, "
                             r"in denary, makes it worth (-?[\d.]+)\? " + re.escape(FP_FORMAT),
                             item["prompt"]).groups()
    mval, target = _mantissa_value(mantissa), Fraction(value)
    if mval == 0:
        return ["a zero mantissa cannot be scaled to the value"]
    fits = [e for e in range(-8, 8) if mval * Fraction(2) ** e == target]
    if len(fits) != 1:
        return [f"{len(fits)} exponents give the value, not exactly one"]
    errors = _answer_errors(item, str(fits[0]))
    if item.get("explanation") != _missing_exp_text(mantissa, mval, target, fits[0]):
        errors.append("the explanation's mantissa value, ratio or power is wrong")
    return errors


_SAME_ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]


def _same_value_wrong_exponents(p) -> tuple[int, int]:
    """The two wrong options' exponents. Which set is drawn decides whether the right option's
    exponent is the largest, the middle or the smallest, so it never gives the answer away."""
    e, k = p["e"], p["k"]
    right = e + k
    return ((e, e - k), (e, right + 1), (right + 1, right + 2))[p["spread"]]


def _same_value_options(p) -> tuple[list[str], int]:
    m, e, k = p["m"], p["e"], p["k"]
    small = bases.to_twos_complement(m >> k, 8)
    right = f"{small} {bases.to_twos_complement(e + k, 4)}"
    wrong = [f"{small} {bases.to_twos_complement(x, 4)}" for x in _same_value_wrong_exponents(p)]
    order = _SAME_ORDERS[p["order"]]
    options = [([right] + wrong)[i] for i in order]
    return options, options.index(right)


def _same_value_text(number: str, value: Fraction, options, values, answer: str) -> str:
    listed = "; ".join(f"{o} is worth {_decimal(v)}" for o, v in zip(options, values))
    return (f"The number is worth {_decimal(value)}. {listed}, so the option worth "
            f"{_decimal(value)} is {answer}.")


def _write_fp_same_value(p):
    mantissa, exponent = _fp(p["m"], p["e"])
    value = floating.decode(mantissa, exponent)
    options, answer = _same_value_options(p)
    values = [floating.decode(*o.split()) for o in options]
    if values.count(value) != 1:
        raise ValueError("not exactly one option has the same value")
    return {
        "prompt": f"Which of these is worth the same as the floating point number with mantissa "
                  f"{mantissa} and exponent {exponent}: {options[0]}, {options[1]} or "
                  f"{options[2]}? Each option is a mantissa, then an exponent. {FP_FORMAT}",
        "options": options,
        "answer": {"option": answer},
        "hint": "Work out the value of the number, then of each option; a mantissa that is not "
                "normalised can still give the same value.",
        "explanation": _same_value_text(f"{mantissa} {exponent}", value, options, values,
                                        options[answer]),
    }


def _check_fp_same_value(p, item):
    m = _match(r"Which of these is worth the same as the floating point number with mantissa "
               r"([01]{8}) and exponent ([01]{4}): ([01]{8} [01]{4}), ([01]{8} [01]{4}) or "
               r"([01]{8} [01]{4})\? Each option is a mantissa, then an exponent\. "
               + re.escape(FP_FORMAT), item["prompt"])
    value = _fp_value(m.group(1), m.group(2))
    options = [m.group(3), m.group(4), m.group(5)]
    if item.get("options") != options:
        return ["the options are not the three the question gives"]
    values = [_fp_value(*o.split()) for o in options]
    if values.count(value) != 1:
        return [f"{values.count(value)} options have the same value, not exactly one"]
    answer = values.index(value)
    errors = ([] if item["answer"].get("option") == answer
              else ["the marked option is not the one with the same value"])
    expected = _same_value_text("", value, options, values, options[answer])
    if item.get("explanation") != expected:
        errors.append("the explanation's values are wrong")
    return errors


# ---- further forms on 1.4.1 (i) (lead 2026-12-15, second set): new families only ----

_BIT_NAMES = ("1s", "2s", "4s", "8s", "16s", "32s", "64s", "128s")
_DESIGN = {"AND": ("clears", "clears it"), "OR": ("sets", "sets it to 1"),
           "XOR": ("flips", "flips it")}


def _named_bits(places) -> str:
    names = [_BIT_NAMES[i] for i in places]
    return names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]


def _design_mask(op: str, places) -> str:
    """The mask, built place by place: AND keeps with 1 and clears with 0; OR and XOR leave a
    bit alone with 0 and act on it with 1."""
    target = "0" if op == "AND" else "1"
    other = "1" if op == "AND" else "0"
    return "".join(target if 7 - i in places else other for i in range(8))


def _design_text(op: str, places, mask: str) -> str:
    keep, act = ("1", "0") if op == "AND" else ("0", "1")
    where = "place" if len(places) == 1 else "places"
    return (f"With {op}, a {keep} in the mask leaves a bit unchanged and a {act} "
            f"{_DESIGN[op][1]}, so the mask has {f'a {act}' if len(places) == 1 else act + 's'} "
            f"in the {_named_bits(places)} {where} "
            f"and {keep}s elsewhere: {mask}.")


def _design_places(p) -> list[int]:
    return list(range(p["lo"], p["lo"] + p["w"]))


def _write_mask_design(p):
    op, places = _OPS[p["op"]], _design_places(p)
    mask = _design_mask(op, places)
    # the engine applies the mask to every byte and checks only the named bits change as asked
    for n in range(256):
        bits = bases.to_binary(n, 8)
        out = bases.apply_mask(bits, mask, op)
        for i in range(8):
            if 7 - i not in places and out[i] != bits[i]:
                raise ValueError("the mask changes a bit it should leave alone")
    return _short(
        f"Write the 8-bit mask that, used with {op}, {_DESIGN[op][0]} the {_named_bits(places)} "
        f"{'bit' if len(places) == 1 else 'bits'} of any 8-bit number and leaves the other bits "
        "unchanged.",
        [mask, _nibbles(mask)],
        "Decide, for this operation, which mask bit leaves a bit alone and which acts on it.",
        _design_text(op, places, mask))


def _check_mask_design(p, item):
    op, action, named = _match(r"Write the 8-bit mask that, used with (AND|OR|XOR), (clears|sets|"
                               r"flips) the ([\w, ]+?) bits? of any 8-bit number and leaves the "
                               r"other bits unchanged\.", item["prompt"]).groups()
    if _DESIGN[op][0] != action:
        return [f"{op} cannot {action} bits"]
    places = sorted(_BIT_NAMES.index(w) for w in re.split(r", | and ", named))
    given = item["answer"]["accepted"][0].replace(" ", "")
    errors = []
    # the recheck tries the given mask on every byte with Python's own operators
    fn = {"AND": lambda a, b: a & b, "OR": lambda a, b: a | b, "XOR": lambda a, b: a ^ b}[op]
    for n in range(256):
        out = fn(n, int(given, 2))
        for i in range(8):
            before, after = n >> i & 1, out >> i & 1
            want = before if i not in places else {"AND": 0, "OR": 1, "XOR": 1 - before}[op]
            if after != want:
                errors.append(f"the mask gives the wrong bit in the {_BIT_NAMES[i]} place")
                break
        if errors:
            break
    if item.get("explanation") != _design_text(op, places, given):
        errors.append("the explanation's rule, places or mask are wrong")
    return errors


def _which_way_text(x: str, y: str) -> tuple[str, str]:
    left = [format(int(x, 2) << k & 255, "08b") for k in (1, 2, 3)]
    right = [format(int(x, 2) >> k, "08b") for k in (1, 2, 3)]
    fits = [f"left {k}" for k, v in zip((1, 2, 3), left) if v == y] + \
        [f"right {k}" for k, v in zip((1, 2, 3), right) if v == y]
    answer = fits[0] if len(fits) == 1 else ""
    return (f"Shifted left by 1, 2 and 3 places, {x} gives {left[0]}, {left[1]} and {left[2]}; "
            f"shifted right it gives {right[0]}, {right[1]} and {right[2]}. Only {answer} gives "
            f"{y}."), answer


def _write_shift_which_way(p):
    direction = ("left", "right")[p["dir"]]
    x = bases.to_binary(p["n"], 8)
    y = bases.shift(x, p["k"], direction=direction, kind="logical")
    explanation, _ = _which_way_text(x, y)
    answer = f"{direction} {p['k']}"
    return _short(
        f"A logical shift of 1, 2 or 3 places turns the 8-bit number {x} into {y}. Which way was "
        "it shifted, and by how many places? Give left or right, a space, then the number of "
        "places.",
        [answer, answer.replace(" ", ", ")],
        "Try each direction and each number of places, and compare with the result.",
        explanation)


def _check_shift_which_way(p, item):
    x, y = _match(r"A logical shift of 1, 2 or 3 places turns the 8-bit number ([01]{8}) into "
                  r"([01]{8})\. Which way was it shifted, and by how many places\? Give left or "
                  r"right, a space, then the number of places\.", item["prompt"]).groups()
    explanation, answer = _which_way_text(x, y)
    if not answer:
        return ["not exactly one shift gives the result"]
    errors = _answer_errors(item, answer)
    if item.get("explanation") != explanation:
        errors.append("the explanation's shifted values are wrong")
    return errors


# ---- the templates ----

ENGINE_NOTE = ("Template cross-check: the CS engine (services/maths/app/cs) wrote the answer, and "
               "the template's recheck read the question text back and recomputed the answer by "
               "a second method (place values, Python's own conversions, digit tables or bit "
               "weights); the two agreed.")


def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


TWOS_PLACES = _fact(
    "In 8-bit two's complement the leftmost bit has place value -128 and the other bits keep "
    "their usual place values 64, 32, 16, 8, 4, 2 and 1.",
    "In 8-bit two's complement binary, what is the place value of each bit?")
TWOS_NEGATE = _fact(
    "To make the two's complement negative of a binary number, invert every bit and then add 1. "
    "This works for every value except the most negative (-128 in 8 bits), which has no positive "
    "partner in the same number of bits.",
    "How do you find the two's complement negative of a binary number?")
SIGN_MAGNITUDE = _fact(
    "In sign and magnitude binary the leftmost bit is the sign (1 for negative, 0 for positive) "
    "and the remaining bits give the size of the number.",
    "How does sign and magnitude binary show whether a number is negative, and its size?")
MANTISSA_PLACES = _fact(
    "In a two's complement mantissa with the binary point after the first bit, the first bit is "
    "worth -1 and the bits after the point are worth 1/2, 1/4, 1/8 and so on.",
    "In a two's complement fixed point mantissa with the binary point after the first bit, what "
    "is each bit worth?")
EXPONENT_PLACES = _fact(
    "In a 4-bit two's complement exponent the leftmost bit is worth -8 and the other bits are "
    "worth 4, 2 and 1.",
    "In a 4-bit two's complement exponent, what is each bit worth?")
NORMALISED = _fact(
    "A floating point number with a two's complement mantissa is normalised when the first two "
    "bits of the mantissa are different: 01 for a positive number, 10 for a negative number.",
    "How can you tell whether a floating point number with a two's complement mantissa is "
    "normalised?")
SHIFT_FILL = _fact(
    "In a logical shift the bits moved off the end are lost and the empty places are filled with "
    "0s; in an arithmetic shift right the empty places are filled with copies of the sign bit.",
    "When binary bits are shifted, what happens to the bits moved off the end, and what fills "
    "the empty places in a logical shift and in an arithmetic shift right?")
MASK_RULES = _fact(
    "Combining bits with AND gives 1 only where both bits are 1, with OR gives 1 where either bit "
    "is 1, and with XOR gives 1 where the two bits are different.",
    "For each pair of bits, what do AND, OR and XOR give?")


def _with_facts(write, facts):
    if not facts:
        return write

    def wrapped(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return wrapped


# Lead ruling 2026-12-01: where the recheck proves more than the answer, the record says exactly
# what (each statement is tied to its check by tests); those templates move to version 2.
FP_ESTABLISHED = {
    "floating-point-to-denary": "the answer is the value of the mantissa and exponent, and the "
                                "exponent's value, the mantissa's value and the product the "
                                "explanation states are right.",
    "denary-to-floating-point": "the answer is normalised and worth the number, and the mantissa "
                                "value, power of 2 and exponent bits the explanation states are "
                                "right.",
    "normalise-floating-point": "the answer is normalised and worth the same as the question's "
                                "number, and the shifted mantissa, the exponent arithmetic and the "
                                "value the explanation states are right.",
    "floating-point-addition": "the answer is normalised and worth the sum, and the two values and "
                               "their sum that the explanation states are right.",
    "floating-point-subtraction": "the answer is normalised and worth A - B, and the two values "
                                  "and their difference that the explanation states are right.",
}


# New forms record what their recheck established from the start, so they stay at version 1.
FORM_ESTABLISHED = {
    "fp-align-shift": "the number with the smaller exponent is the one named, the shift is the "
                      "difference of the exponents, and the exponent values and shifted mantissa "
                      "the explanation states are right.",
    "fp-precision-loss": "the answer is the exact sum minus the value stored with the extra "
                         "mantissa bits cut off, and the values, stored bits and difference the "
                         "explanation states are right.",
    "fp-sum-denary": "the answer is the sum of the two values, and the two values the "
                     "explanation states are right.",
    "fp-which-normalised": "exactly one listed mantissa has first two bits that differ, it is the "
                           "marked option, and the first two bits the explanation gives for each "
                           "mantissa are right.",
    "fp-largest-value": "the answer is the largest positive mantissa times 2 to the largest "
                        "exponent, and the mantissa, exponent and product the explanation states "
                        "are right.",
    "fp-compare": "the letter names the number worth more, and the two values the explanation "
                  "states are right.",
    "fp-precision-gap": "the answer is the last mantissa bit's worth after the exponent is "
                        "applied, and the exponent and gap the explanation states are right.",
    "fp-missing-exponent": "the answer is the only exponent that makes the mantissa worth the "
                           "stated value, and the mantissa's value, the ratio and the power the "
                           "explanation states are right.",
    "fp-same-value": "exactly one option is worth the same as the given number, it is the marked "
                     "option, and every value the explanation states is right.",
}


def _note(slug: str) -> str:
    if slug in FP_ESTABLISHED:
        return ENGINE_NOTE + " The recheck established that " + FP_ESTABLISHED[slug]
    if slug in FORM_ESTABLISHED:
        return ENGINE_NOTE + " The recheck established that " + FORM_ESTABLISHED[slug]
    return ENGINE_NOTE


# v2 (question bank review, 2026-12-30): clearer wording, and "5 bits" is accepted for 5.
VERSION = dict.fromkeys(
    ("denary-to-binary", "bits-needed", "twos-complement-subtraction", "hexadecimal-missing-addend",
     "hexadecimal-digits-needed", "fp-align-shift", "shifts"), 2)


def _t(slug, letter, write, recheck, params, rules=(), difficulty=1, seconds=60, marks=1,
       facts=(), kind="short_answer"):
    topic = _topic(letter)
    write = _with_facts(write, facts)
    return Template(
        id=f"{topic}-{slug}", version=VERSION.get(slug, 1) + (slug in FP_ESTABLISHED), topic=topic,
        learning_point=f"{topic}-lp-{slug}", type=kind, difficulty=difficulty, expected_seconds=seconds, marks=marks,
        source_ref=f"OCR H446 specification 1.4.1({letter})", citations=(sources.ocr_location(topic), dict(sources.NUMBER_REPRESENTATIONS)),
        params=tuple(params), rules=tuple(rules), write=write, recheck=recheck,
        engine_tool="revisionden-cs-engine", engine_note=_note(slug))


_N8 = IntParam("n", 1, 255)
_MANTISSA = IntParam("m", -128, 127)
_NORMALISED = Rule("the mantissa is normalised", lambda p: _normalised_int(p["m"]))
_NICE = Rule("the value has at most 4 decimal places", lambda p: _places(_value_of(p)) <= 4)

TEMPLATES = [
    _t("denary-to-binary", "b", _write_den_bin, _check_den_bin, [IntParam("n", 20, 255)]),
    _t("binary-to-denary", "b", _write_bin_den, _check_bin_den, [IntParam("n", 20, 255)],
       kind="numeric"),
    _t("binary-largest", "b", _write_bin_largest, _check_bin_largest,
       [IntParam("hi", 1, 15), IntParam("l1", 0, 15), IntParam("l2", 0, 15),
        IntParam("o1", 1, 255), IntParam("o2", 1, 255), IntParam("order", 0, 23)],
       [Rule("the two largest differ in their right-hand four bits", lambda p: p["l1"] != p["l2"]),
        Rule("the other two are smaller and different",
             lambda p: p["o1"] < p["hi"] * 16 and p["o2"] < p["hi"] * 16 and p["o1"] != p["o2"])],
       difficulty=1, seconds=45, kind="multiple_choice"),
    _t("binary-leftmost-one", "b", _write_bin_leftmost, _check_bin_leftmost,
       [IntParam("n", 4, 255)],
       [Rule("another 1 sits to the right of the leftmost",
             lambda p: format(p["n"], "b").count("1") >= 2)],
       difficulty=1, seconds=30, kind="numeric"),
    _t("bits-needed", "b", _write_bits_needed, _check_bits_needed,
       [IntParam("k", 4, 10), IntParam("r", 0, 511)], difficulty=2, seconds=60),
    _t("binary-count-ones", "b", _write_count_ones, _check_count_ones,
       [IntParam("n", 20, 255), IntParam("k", 2, 6)],
       [Rule("the number has the drawn count of 1s, two to six",
             lambda p: format(p["n"], "b").count("1") == p["k"])],
       difficulty=1, seconds=60),
    _t("binary-next", "b", _write_bin_next, _check_bin_next, [IntParam("n", 3, 254)],
       [Rule("the carry runs through at least two 1s", lambda p: p["n"] % 4 == 3)],
       difficulty=1, seconds=45),
    _t("denary-to-twos-complement", "c", _write_den_twos, _check_den_twos,
       [IntParam("n", -128, -1)], difficulty=2, seconds=90, facts=(TWOS_PLACES, TWOS_NEGATE)),
    _t("twos-complement-to-denary", "c", _write_twos_den, _check_twos_den,
       [IntParam("n", -128, -1)], difficulty=2, seconds=90, facts=(TWOS_PLACES,),
       kind="numeric"),
    _t("denary-to-sign-magnitude", "c", _write_sign_mag, _check_sign_mag,
       [IntParam("n", -127, -1)], difficulty=2, seconds=60, facts=(SIGN_MAGNITUDE,)),
    _t("binary-addition", "d", _write_add, _check_add,
       [IntParam("a", 17, 200), IntParam("b", 17, 200)],
       [Rule("the sum fits in 8 bits", lambda p: p["a"] + p["b"] <= 255)],
       difficulty=2, seconds=120),
    _t("binary-missing-addend", "d", _write_missing_addend, _check_missing_addend,
       [IntParam("a", 17, 200), IntParam("b", 17, 200)],
       [Rule("the total fits in 8 bits", lambda p: p["a"] + p["b"] <= 255),
        Rule("some column carries", lambda p: p["a"] & p["b"] != 0)],
       difficulty=3, seconds=120),
    _t("binary-carries", "d", _write_carries, _check_carries,
       [IntParam("a", 17, 200), IntParam("b", 17, 200)],
       [Rule("the sum fits in 8 bits", lambda p: p["a"] + p["b"] <= 255),
        Rule("at least two columns carry",
             lambda p: bases.add_unsigned(bases.to_binary(p["a"], 8),
                                          bases.to_binary(p["b"], 8)).carries.count("1") >= 2)],
       difficulty=2, seconds=90),
    _t("twos-missing-subtrahend", "d", _write_missing_subtrahend, _check_missing_subtrahend,
       [IntParam("a", -60, 60, exclude=(0,)), IntParam("b", -60, 60, exclude=(0,))],
       [Rule("the numbers are different", lambda p: p["a"] != p["b"])],
       difficulty=3, seconds=180, facts=(TWOS_NEGATE,)),
    _t("binary-borrows", "d", _write_borrows, _check_borrows,
       [IntParam("a", 17, 255), IntParam("b", 5, 200)],
       [Rule("the first number is larger", lambda p: p["a"] > p["b"]),
        Rule("at least two columns borrow",
             lambda p: bases.subtract_unsigned(bases.to_binary(p["a"], 8),
                                               bases.to_binary(p["b"], 8)).borrows.count("1") >= 2)],
       difficulty=2, seconds=120),
    _t("twos-complement-subtraction", "d", _write_sub, _check_sub,
       [IntParam("a", -60, 60, exclude=(0,)), IntParam("b", -60, 60, exclude=(0,))],
       [Rule("the numbers are different", lambda p: p["a"] != p["b"])],
       difficulty=3, seconds=180, marks=2, facts=(TWOS_NEGATE,)),
    _t("denary-to-hexadecimal", "e", _write_den_hex, _check_den_hex, [IntParam("n", 26, 4095)],
       [Rule("the answer uses a letter", lambda p: any(c in "ABCDEF" for c in format(p["n"],
                                                                                     "X")))],
       difficulty=2, seconds=90),
    _t("hexadecimal-addition", "e", _write_hex_add, _check_hex_add,
       [IntParam("a", 16, 239), IntParam("b", 16, 239)],
       [Rule("the sum fits in two hexadecimal digits", lambda p: p["a"] + p["b"] <= 255),
        Rule("the right-hand column carries", lambda p: p["a"] % 16 + p["b"] % 16 >= 16),
        Rule("a letter appears in the question or the answer",
             lambda p: any(c in "ABCDEF" for c in format(p["a"], "X") + format(p["b"], "X")
                           + format(p["a"] + p["b"], "X")))],
       difficulty=2, seconds=120, facts=ALL_LETTERS),
    _t("hexadecimal-missing-addend", "e", _write_hex_missing, _check_hex_missing,
       [IntParam("a", 16, 239), IntParam("b", 16, 239)],
       [Rule("the total fits in two hexadecimal digits", lambda p: p["a"] + p["b"] <= 255),
        Rule("the right-hand column borrows", lambda p: (p["a"] + p["b"]) % 16 < p["a"] % 16),
        Rule("a letter appears in the question or the answer",
             lambda p: any(c in "ABCDEF" for c in format(p["a"], "X") + format(p["b"], "X")
                           + format(p["a"] + p["b"], "X")))],
       difficulty=3, seconds=120, facts=ALL_LETTERS),
    _t("hexadecimal-largest", "e", _write_hex_largest, _check_hex_largest,
       [IntParam("hi", 2, 15), IntParam("l1", 0, 15), IntParam("l2", 0, 15),
        IntParam("o1", 16, 255), IntParam("o2", 16, 255), IntParam("order", 0, 23)],
       [Rule("the two largest differ in their second digit", lambda p: p["l1"] != p["l2"]),
        Rule("the other two are smaller and different",
             lambda p: p["o1"] < p["hi"] * 16 and p["o2"] < p["hi"] * 16 and p["o1"] != p["o2"]),
        Rule("a letter appears in an option",
             lambda p: any(c in "ABCDEF" for v in _largest_options(p) for c in format(v, "X")))],
       difficulty=1, seconds=45, facts=ALL_LETTERS, kind="multiple_choice"),
    _t("hexadecimal-digit-value", "e", _write_hex_digit_value, _check_hex_digit_value,
       [IntParam("n", 256, 4095), IntParam("pos", 0, 1)],
       [Rule("the digit asked about appears once and is not 0 or 1 (1 would be worth a place "
             "value the hint names)",
             lambda p: format(p["n"], "X").count(format(p["n"], "X")[p["pos"]]) == 1
             and format(p["n"], "X")[p["pos"]] not in "01"),
        Rule("a letter appears in the number", lambda p: any(c in "ABCDEF" for c in format(p["n"], "X")))],
       difficulty=2, seconds=60, kind="numeric"),
    _t("hexadecimal-digits-needed", "e", _write_hex_digits_needed, _check_hex_digits_needed,
       [IntParam("k", 2, 4), IntParam("r", 0, 61439)],
       [Rule("the count differs from the number of denary digits",
             lambda p: len(str(_needed_n(p))) != p["k"])],
       difficulty=2, seconds=60),
    _t("hexadecimal-to-binary", "f", _write_hex_bin, _check_hex_bin, [IntParam("n", 16, 255)]),
    _t("binary-to-hexadecimal", "f", _write_bin_hex, _check_bin_hex, [IntParam("n", 16, 255)]),
    _t("hexadecimal-to-denary", "f", _write_hex_den, _check_hex_den, [IntParam("n", 16, 4095)],
       [Rule("the number uses a letter, so it cannot be mistaken for denary",
             lambda p: any(c in "ABCDEF" for c in format(p["n"], "X")))],
       difficulty=2, seconds=90, kind="numeric"),
    _t("floating-point-to-denary", "g", _write_fp_den, _check_fp_den,
       [_MANTISSA, IntParam("e", -3, 6)], [_NORMALISED, _NICE], difficulty=3, seconds=180,
       marks=2, facts=(MANTISSA_PLACES,), kind="numeric"),
    _t("denary-to-floating-point", "g", _write_den_fp, _check_den_fp,
       [_MANTISSA, IntParam("e", -3, 6)], [_NORMALISED, _NICE], difficulty=4, seconds=240,
       marks=2, facts=(MANTISSA_PLACES, NORMALISED)),
    _t("normalise-floating-point", "g", _write_normalise, _check_normalise,
       [_MANTISSA, IntParam("e", -4, 3), IntParam("k", 1, 3)],
       [_NORMALISED, Rule("the shift right loses no bits", lambda p: p["m"] % 2 ** p["k"] == 0),
        Rule("the exponent stays in range", lambda p: p["e"] + p["k"] <= 7)],
       difficulty=4, seconds=180, marks=2, facts=(NORMALISED,)),
    _t("floating-point-addition", "h", _write_fp_add, _check_fp_add,
       [_MANTISSA, IntParam("e", -1, 4), IntParam("m2", -128, 127), IntParam("e2", -1, 4)],
       [_NORMALISED, Rule("the second mantissa is normalised",
                          lambda p: _normalised_int(p["m2"])),
        Rule("the sum can be held exactly",
             lambda p: _encodable(_value_of(p) + _value_of(p, "m2", "e2"))),
        Rule("the numbers are worth different amounts",
             lambda p: _value_of(p) != _value_of(p, "m2", "e2"))],
       difficulty=5, seconds=300, marks=3, facts=(MANTISSA_PLACES, NORMALISED)),
    _t("floating-point-subtraction", "h", _write_fp_sub, _check_fp_sub,
       [_MANTISSA, IntParam("e", -1, 4), IntParam("m2", -128, 127), IntParam("e2", -1, 4)],
       [_NORMALISED, Rule("the second mantissa is normalised",
                          lambda p: _normalised_int(p["m2"])),
        Rule("the difference can be held exactly and is not zero",
             lambda p: _encodable(_value_of(p) - _value_of(p, "m2", "e2"))),
        Rule("the exponents differ, so lining them up is part of the work",
             lambda p: p["e"] != p["e2"])],
       difficulty=5, seconds=300, marks=3, facts=(MANTISSA_PLACES, NORMALISED)),
    _t("fp-align-shift", "h", _write_fp_align, _check_fp_align,
       [_MANTISSA, IntParam("e", -3, 5), IntParam("m2", -128, 127), IntParam("e2", -3, 5)],
       [_NORMALISED, Rule("the second mantissa is normalised", lambda p: _normalised_int(p["m2"])),
        Rule("the exponents differ by 1 to 4", lambda p: 1 <= abs(p["e"] - p["e2"]) <= 4)],
       difficulty=3, seconds=90, facts=(EXPONENT_PLACES,)),
    _t("fp-precision-loss", "h", _write_fp_loss, _check_fp_loss,
       [IntParam("m", 64, 127), IntParam("e", -1, 4), IntParam("m2", 64, 127),
        IntParam("e2", -1, 4)],
       [Rule("the exponents differ", lambda p: p["e"] != p["e2"]),
        Rule("the exact sum needs more mantissa bits than fit",
             lambda p: not _encodable(_value_of(p) + _value_of(p, "m2", "e2"))),
        Rule("the sum's exponent fits in 4 bits",
             lambda p: _value_of(p) + _value_of(p, "m2", "e2") < 128)],
       difficulty=5, seconds=300, marks=2, kind="numeric",
       facts=(MANTISSA_PLACES, EXPONENT_PLACES, NORMALISED)),
    _t("fp-sum-denary", "h", _write_fp_sum_denary, _check_fp_sum_denary,
       [_MANTISSA, IntParam("e", -1, 4), IntParam("m2", -128, 127), IntParam("e2", -1, 4)],
       [_NORMALISED, Rule("the second mantissa is normalised", lambda p: _normalised_int(p["m2"])),
        Rule("the exponents differ", lambda p: p["e"] != p["e2"]),
        Rule("the sum is not zero", lambda p: _value_of(p) + _value_of(p, "m2", "e2") != 0)],
       difficulty=4, seconds=180, kind="numeric", facts=(MANTISSA_PLACES, EXPONENT_PLACES)),
    _t("fp-which-normalised", "g", _write_which_normalised, _check_which_normalised,
       [IntParam("good", -128, 127), IntParam("b1", 1, 63), IntParam("b2", -64, -1),
        IntParam("b3", -64, 63, exclude=(0,)), IntParam("order", 0, 23)],
       [Rule("the right answer is normalised", lambda p: _normalised_int(p["good"])),
        Rule("the other three differ", lambda p: len({p["b1"], p["b2"], p["b3"]}) == 3)],
       difficulty=2, seconds=60, kind="multiple_choice", facts=(NORMALISED,)),
    _t("fp-largest-value", "g", _write_fp_largest, _check_fp_largest,
       [IntParam("mb", 5, 8), IntParam("eb", 3, 5)], difficulty=3, seconds=120, kind="numeric"),
    _t("fp-compare", "g", _write_fp_compare, _check_fp_compare,
       [_MANTISSA, IntParam("e", -2, 4), IntParam("m2", -128, 127), IntParam("e2", -2, 4)],
       [_NORMALISED, Rule("the second mantissa is normalised", lambda p: _normalised_int(p["m2"])),
        Rule("the bigger mantissa is the smaller number",
             lambda p: (p["m"] > p["m2"]) != (_value_of(p) > _value_of(p, "m2", "e2"))
             and _value_of(p) != _value_of(p, "m2", "e2"))],
       difficulty=3, seconds=120, facts=(MANTISSA_PLACES, EXPONENT_PLACES)),
    _t("fp-missing-exponent", "g", _write_fp_missing_exp, _check_fp_missing_exp,
       [_MANTISSA, IntParam("e", -4, 5)], [_NORMALISED],
       difficulty=3, seconds=120, facts=(MANTISSA_PLACES, EXPONENT_PLACES)),
    _t("fp-same-value", "g", _write_fp_same_value, _check_fp_same_value,
       [IntParam("m", 64, 127), IntParam("e", -3, 4), IntParam("k", 1, 2), IntParam("order", 0, 5),
        IntParam("spread", 0, 2)],
       [Rule("the mantissa can move right without losing bits", lambda p: p["m"] % 2 ** p["k"] == 0),
        Rule("all three exponents fit in 4 bits",
             lambda p: all(-8 <= x <= 7 for x in (p["e"] + p["k"], *_same_value_wrong_exponents(p))))],
       difficulty=3, seconds=150, kind="multiple_choice",
       facts=(MANTISSA_PLACES, EXPONENT_PLACES, NORMALISED)),
    _t("fp-precision-gap", "g", _write_fp_gap, _check_fp_gap,
       [IntParam("m", 64, 126), IntParam("e", -3, 5)], difficulty=4, seconds=150,
       kind="numeric"),
    _t("shifts", "i", _write_shift, _check_shift,
       [IntParam("n", 1, 255), IntParam("k", 1, 3), IntParam("kind", 1, 3)],
       [Rule("the shift changes the number", lambda p: bases.shift(
           bases.to_binary(p["n"], 8), p["k"], direction=_SHIFTS[p["kind"]][1],
           kind=_SHIFTS[p["kind"]][0]) != bases.to_binary(p["n"], 8))],
       difficulty=2, seconds=90, facts=(SHIFT_FILL,)),
    _t("masks", "i", _write_mask, _check_mask,
       [IntParam("n", 1, 254), IntParam("mask", 1, 254), IntParam("op", 1, 3)],
       [Rule("the mask changes the number", lambda p: bases.apply_mask(
           bases.to_binary(p["n"], 8), bases.to_binary(p["mask"], 8), _OPS[p["op"]])
           != bases.to_binary(p["n"], 8))],
       difficulty=2, seconds=90, facts=(MASK_RULES,)),
    _t("mask-which-op", "i", _write_mask_which, _check_mask_which,
       [IntParam("n", 1, 254), IntParam("mask", 1, 254), IntParam("op", 1, 3)],
       [Rule("the three operations give three different results",
             lambda p: len(set(_all_ops(bases.to_binary(p["n"], 8),
                                        bases.to_binary(p["mask"], 8)).values())) == 3)],
       difficulty=2, seconds=90, facts=(MASK_RULES,), kind="multiple_choice"),
    _t("shift-before", "i", _write_shift_before, _check_shift_before,
       [IntParam("n", 1, 255), IntParam("k", 1, 3), IntParam("dir", 0, 1)],
       [Rule("the number is not all 0s", lambda p: "1" in _shift_before_bits(p))],
       difficulty=2, seconds=90, facts=(SHIFT_FILL,)),
    _t("mask-design", "i", _write_mask_design, _check_mask_design,
       [IntParam("op", 1, 3), IntParam("lo", 0, 6), IntParam("w", 1, 3)],
       [Rule("the named bits fit in 8 bits", lambda p: p["lo"] + p["w"] <= 8)],
       difficulty=3, seconds=120, facts=(MASK_RULES,)),
    _t("shift-which-way", "i", _write_shift_which_way, _check_shift_which_way,
       [IntParam("n", 1, 255), IntParam("k", 1, 3), IntParam("dir", 0, 1)],
       [Rule("exactly one shift gives the result",
             lambda p: bool(_which_way_text(bases.to_binary(p["n"], 8), bases.shift(
                 bases.to_binary(p["n"], 8), p["k"], direction=("left", "right")[p["dir"]],
                 kind="logical"))[1]))],
       difficulty=2, seconds=90, facts=(SHIFT_FILL,)),
]

# Strand 2: Boolean algebra (1.4.3), in its own module.
TEMPLATES += alevel_cs_boolean.TEMPLATES

# Strand 3: algorithm tracing (2.3.1 (e) and (f)), in its own module.
TEMPLATES += alevel_cs_tracing.TEMPLATES
# Strand 4: program tracing (2.2.1 (a) to (d), 1.2.4 (c)), in alevel_cs_programs.
TEMPLATES += alevel_cs_programs.TEMPLATES
TEMPLATES += alevel_cs_scheduling.TEMPLATES
TEMPLATES += alevel_cs_sql.TEMPLATES
# Strand 6a: run length encoding and dictionary coding (1.3.1 (b)), in alevel_cs_compression.
TEMPLATES += alevel_cs_compression.TEMPLATES
# Strand 6b: linked lists and hash tables (1.4.2 (c)), in alevel_cs_structures.
TEMPLATES += alevel_cs_structures.TEMPLATES

# Look-alike families (lead request 2026-12-10, owner bug: near-identical questions back to back).
# These templates sit on different learning points but their questions read alike (the same stem,
# a different task), so each family is spread by the app as if it were one learning point.
OWN_LOOK_ALIKE = {
    # 1.4.1 (b)
    "cs-bin-largest": ("binary-largest",),
    "cs-bin-leftmost-one": ("binary-leftmost-one",),
    "cs-bits-needed": ("bits-needed",),
    "cs-bin-count-ones": ("binary-count-ones",),
    "cs-bin-next": ("binary-next",),

    # 1.4.1 (g), 1.4.1 (h)
    "cs-floating-point": ("floating-point-to-denary", "denary-to-floating-point",
                          "normalise-floating-point", "floating-point-addition",
                          "floating-point-subtraction"),

    # 1.4.1 (d)
    "cs-bin-missing-addend": ("binary-missing-addend",),
    "cs-bin-carries": ("binary-carries",),
    "cs-twos-missing-subtrahend": ("twos-missing-subtrahend",),
    "cs-bin-borrows": ("binary-borrows",),

    # 1.4.1 (e)
    "cs-hex-missing-addend": ("hexadecimal-missing-addend",),
    "cs-hex-largest": ("hexadecimal-largest",),
    "cs-hex-digit-value": ("hexadecimal-digit-value",),
    "cs-hex-digits-needed": ("hexadecimal-digits-needed",),

    # 1.4.1 (g)
    "cs-fp-which-normalised": ("fp-which-normalised",),
    "cs-fp-largest": ("fp-largest-value",),
    "cs-fp-compare": ("fp-compare",),
    "cs-fp-gap": ("fp-precision-gap",),
    "cs-fp-missing-exponent": ("fp-missing-exponent",),
    "cs-fp-same-value": ("fp-same-value",),

    # 1.4.1 (h)
    "cs-fp-align": ("fp-align-shift",),
    "cs-fp-precision": ("fp-precision-loss",),
    "cs-fp-denary": ("fp-sum-denary",),

    # 1.4.1 (i)
    "cs-mask-which-op": ("mask-which-op",),
    "cs-shift-before": ("shift-before",),
    "cs-mask-design": ("mask-design",),
    "cs-shift-which-way": ("shift-which-way",),
}

# Each topic module declares its own families; no family may be declared twice.
LOOK_ALIKE = dict(OWN_LOOK_ALIKE)
for _module in (alevel_cs_boolean, alevel_cs_tracing, alevel_cs_programs, alevel_cs_scheduling,
                alevel_cs_sql, alevel_cs_compression, alevel_cs_structures):
    assert not set(_module.LOOK_ALIKE) & set(LOOK_ALIKE), "a look-alike family is declared twice"
    LOOK_ALIKE.update(_module.LOOK_ALIKE)
_FAMILY = {slug: family for family, slugs in LOOK_ALIKE.items() for slug in slugs}
TEMPLATES = [dataclasses.replace(t, look_alike=_FAMILY[t.slug]) if t.slug in _FAMILY else t
             for t in TEMPLATES]
assert set(_FAMILY) <= {t.slug for t in TEMPLATES}, "a look-alike slug names no template"
