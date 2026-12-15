"""GCSE Physics squared-term templates (S8): the DfE Appendix 1 equations y = half x a x b²,
and y = b² x a with no half (power = current² x resistance).

Decision 0014: built from the DfE subject content only (Open Government Licence v3.0); no AQA
document is read or cited. Each relation gives three templates: find y (substitute), find a
(rearrange) and find b (rearrange, then take a square root).

Nothing is ever rounded. The parameters are a and b; y is built from them, so when b is the
unknown its square root is exact by construction, and only the positive root is asked for (a
speed, an extension). When a relation is declared every possible question is worked out once:
a relation whose result could need more than two decimal places is refused, not rounded.

The answer is checked twice: by the maths engine (the item's ``verify`` expression) and by
``recheck``, which reads the numbers back out of the question text and works in whole numbers
by a different route: repeated addition, division checked by multiplying back, and for the
root a search through the allowed values for the one whose square fits.
"""

import re
from dataclasses import dataclass, replace
from fractions import Fraction

from app.templates.core import Rule, Template
from app.templates.gcse_physics import (
    Quantity, Source, _fraction, _leaf, _param, _result, _show, _times,
)

_KEYS = ("y", "a", "b")
_WHOLE = r"[1-9]\d*"
# A plain exact decimal: a leading digit, no leading zeros, at most two places, no trailing zero.
_PLAIN = r"(?:0|[1-9]\d*)(?:\.\d|\.\d[1-9])?"
_HALF = Fraction(1, 2)
# The most questions a relation may have: each is worked out once when it is declared.
_MOST = 5000


@dataclass(frozen=True)
class Square:
    """y = half x a x b², with one question sentence for each unknown ({y}, {a}, {b} are the
    numbers). ``family`` is the look-alike family the three templates share. With ``half``
    false the relation is y = b² x a: no half is worked with or shown anywhere."""

    slug: str
    topic: str
    result: str
    family: str
    y: Quantity
    a: Quantity
    b: Quantity
    ask: dict
    half: bool = True
    # True where a and b must never show the same number, so that no answer can be copied
    # from the question (a resistor of 7 Ω carrying 7 A), and no two of a template's items
    # may share an answer.
    apart: bool = False

    def __post_init__(self):
        if self.y.places:
            raise ValueError(f"{self.slug}: the result's decimal places come from a and b")
        if any(q.places not in (0, 1) for q in (self.a, self.b)):
            raise ValueError(f"{self.slug}: a value has at most one decimal place")
        a, b = _param(self.a).values(), _param(self.b).values()
        if len(a) * len(b) > _MOST:
            raise ValueError(f"{self.slug}: too many possible questions to check")
        for x in a:
            for z in b:
                hundredths = self.energy(x, z) * 100
                if hundredths.denominator != 1:
                    raise ValueError(
                        f"{self.slug}: the result must end within two decimal places")
                # Every hint shows the equation, and so the half in it. A hint must not show
                # the answer, so no answer may be one half.
                if self.half and _HALF in (self.energy(x, z), Fraction(x, self.scale("a")),
                             Fraction(z, self.scale("b"))):
                    raise ValueError(f"{self.slug}: an answer of one half would be in the hint")

    def energy(self, a: int, b: int) -> Fraction:
        """The exact result for one draw of the parameters."""
        x, z = Fraction(a, self.scale("a")), Fraction(b, self.scale("b"))
        return (_HALF if self.half else 1) * x * z * z

    def scale(self, key: str) -> int:
        """How many of a quantity's smallest shown unit make one (the result: hundredths)."""
        return 100 if key == "y" else 10 ** getattr(self, key).places

    @property
    def decimal(self) -> bool:
        return bool(self.a.places or self.b.places)


def _source(rel: Square) -> Source:
    leaf = _leaf(rel.topic)
    citations = ({**leaf["citations"][0], "supports": ["question"]},
                 _result(rel.result)["citations"][0])
    return Source("physics", leaf, citations, (rel.result,))


def _written(rel: Square, key: str) -> str:
    """How a quantity's number must be written: whole, or a plain exact decimal."""
    return _PLAIN if rel.scale(key) > 1 else _WHOLE


def _pattern(rel: Square, sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its numbers back."""
    escaped = re.escape(sentence)
    for key in _KEYS:
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{_written(rel, key)})")
    return re.compile(escaped)


def _units(rel: Square, key: str, text: str) -> int:
    """A written number as a whole count of its quantity's smallest shown unit."""
    scaled = Fraction(text) * rel.scale(key)
    if scaled.denominator != 1 or scaled <= 0:
        raise ValueError(f"{text} has too many decimal places")
    return scaled.numerator


def _template(rel: Square, unknown: str) -> Template:
    src = _source(rel)
    target: Quantity = getattr(rel, unknown)
    names = {key: getattr(rel, key).name for key in _KEYS}
    half = _show(_HALF)
    ending = f" Give your answer in {target.unit_words}."
    sentence = rel.ask[unknown] + ending
    if rel.half:
        equation = f"{names['y']} = {half} × {names['a']} × {names['b']}²"
    else:
        equation = f"{names['y']} = {names['b']}² × {names['a']}"
    substitutes = unknown == "y"

    def values(p: dict) -> dict:
        a, b = Fraction(p["a"], rel.scale("a")), Fraction(p["b"], rel.scale("b"))
        return {"a": a, "b": b, "y": rel.energy(p["a"], p["b"])}

    def write(p: dict) -> dict:
        exact = values(p)
        v = {key: _show(value) for key, value in exact.items()}
        e = {key: _fraction(value) for key, value in exact.items()}
        answer = v[unknown]
        # What y is divided by to leave b² (with a) or a (with b²): written in brackets with
        # the half, bare without it.
        if rel.half:
            over = {k: (f"((1/2) * {e[k]}{p})", f"({half} × {v[k]}{q})", f"({half} × {names[k]}{q})")
                    for k, p, q in (("a", "", ""), ("b", "**2", "²"))}
        else:
            over = {k: (f"{e[k]}{p}", f"{v[k]}{q}", f"{names[k]}{q}")
                    for k, p, q in (("a", "", ""), ("b", "**2", "²"))}
        if unknown == "y":
            if rel.half:
                expression = f"(1/2) * {e['a']} * {e['b']}**2"
                sum_ = f"{half} × {v['a']} × {v['b']}²"
            else:
                expression = f"{e['b']}**2 * {e['a']}"
                sum_ = f"{v['b']}² × {v['a']}"
            working = f"{equation} = {sum_} = {answer} {target.unit}"
            hint = f"Use the equation {equation}."
            marks = [f"M1 for {sum_}", f"A1 for {answer}"]
        elif unknown == "a":
            expression = f"{e['y']} / {over['b'][0]}"
            sum_ = f"{v['y']} ÷ {over['b'][1]}"
            form = f"{names['a']} = {names['y']} ÷ {over['b'][2]}"
            working = f"{equation}, so {form} = {sum_} = {answer} {target.unit}"
            hint = f"Use the equation {equation}, then rearrange it to make {target.name} the subject."
            marks = [f"M1 for {sum_}", f"A1 for {answer}"]
        else:
            square = _show(exact["b"] * exact["b"])
            expression = f"sqrt({e['y']} / {over['a'][0]})"
            sum_ = f"{v['y']} ÷ {over['a'][1]}"
            form = f"{names['b']}² = {names['y']} ÷ {over['a'][2]}"
            working = (f"{equation}, so {form} = {sum_} = {square}, "
                       f"so {names['b']} = √{square} = {answer} {target.unit}")
            hint = (f"Use the equation {equation}, rearrange it to find {names['b']}², "
                    "then take the square root.")
            marks = [f"M1 for {sum_}", f"M1 for √{square}", f"A1 for {answer}"]
        return {
            "prompt": sentence.format(**v),
            "answer": {"value": answer, "unit": target.unit},
            "verify": {"expression": expression},
            "mark_scheme": marks,
            "hint": hint,
            "explanation": working[0].upper() + working[1:] + ".",
            "exact": {"quantity": target.kind},
            "relies_on": list(src.relies_on),
        }

    pattern = _pattern(rel, sentence)
    top = _param(rel.b).high  # the root search never looks past the largest allowed value

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        # Whole numbers only: twice the result (once, with no half), in hundredths, times the
        # scales of a and b² equals one hundred times a times b times b, each in its own
        # smallest unit.
        given = {key: _units(rel, key, text) for key, text in match.groupdict().items()}
        expected = {key: value * rel.scale(key) for key, value in values(p).items()}
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        scales = rel.scale("a") * rel.scale("b") * rel.scale("b")
        twice = 2 if rel.half else 1
        answer = None
        if unknown == "y":
            right = _times(100, _times(given["b"], _times(given["b"], given["a"])))
            answer, left_over = divmod(right, twice * scales)
            if left_over or _times(scales, _times(twice, answer)) != right:
                errors.append("dividing and multiplying back do not agree")
        elif unknown == "a":
            left = _times(scales, _times(twice, given["y"]))
            divisor = _times(100, _times(given["b"], given["b"]))
            answer, left_over = divmod(left, divisor)
            if left_over or _times(answer, divisor) != left:
                errors.append("dividing and multiplying back do not agree")
        else:
            left = _times(scales, _times(twice, given["y"]))
            for candidate in range(1, top + 1):
                if _times(100, _times(candidate, _times(candidate, given["a"]))) == left:
                    answer = candidate
                    break
            if answer is None:
                errors.append("no allowed value has a square that fits: a root is never rounded")
        value = item["answer"]["value"]
        if answer is not None and (
                not re.fullmatch(_written(rel, unknown), value)
                or Fraction(value) * rel.scale(unknown) != answer):
            errors.append(f"answer {value!r} is not {_show(Fraction(answer, rel.scale(unknown)))}")
        if item["answer"].get("unit") != target.unit:
            errors.append(f"the answer's unit is not {target.unit}")
        return errors

    kind = "substitute" if substitutes else "rearrange"
    return Template(
        id=f"{rel.topic}-{rel.slug}-find-{target.name.replace(' ', '-')}",
        version=1,
        topic=rel.topic,
        learning_point=f"{rel.topic}-lp-{rel.slug}-{kind}",
        type="numeric",
        # Squaring makes each a step harder than a plain product; the root is the hardest;
        # a decimal relation is one step harder again, up to four (five is kept for questions
        # with several separate steps).
        difficulty=min(4, {"y": 2, "a": 3, "b": 4}[unknown] + (1 if rel.decimal else 0)),
        expected_seconds={"y": 90, "a": 120, "b": 150}[unknown],
        marks=3 if unknown == "b" else 2,
        source_ref=f"DfE GCSE {src.subject} subject content {src.leaf['spec_ref'][0]}",
        citations=src.citations,
        params=tuple(replace(_param(q), name=key) for key, q in (("a", rel.a), ("b", rel.b))),
        rules=(Rule(f"the {names['b']} and the {names['a']} are different numbers",
                    lambda p: p["a"] != p["b"]),) if rel.apart else (),
        write=write,
        recheck=recheck,
        tags=("calculation", kind),
        look_alike=rel.family,
        distinct_answers=rel.apart,
    )


SQUARES = (
    Square(
        slug="kinetic-energy", topic="gcse-physics-1-1-1",
        result="gcse-physics-result-kinetic-energy",
        family="kinetic-energy-three-ways",
        y=Quantity("kinetic energy", "J", "joules (J)", "energy"),
        a=Quantity("mass", "kg", "kilograms (kg)", "mass", 2, 20),
        b=Quantity("speed", "m/s", "metres per second (m/s)", "speed", 2, 12),
        ask={
            "y": ("A trolley of mass {a} kg moves at a speed of {b} m/s. Calculate the "
                  "kinetic energy of the trolley."),
            "a": ("A trolley moving at a speed of {b} m/s has a kinetic energy of {y} J. "
                  "Calculate the mass of the trolley."),
            "b": ("A trolley of mass {a} kg has a kinetic energy of {y} J. Calculate the "
                  "speed of the trolley."),
        },
    ),
    # The extension is in tenths of a metre, up to four tenths, and the spring constant in
    # multiples of forty, so the energy always ends within one decimal place and no answer is
    # one half (which the hint would show).
    Square(
        slug="elastic-energy", topic="gcse-physics-1-1-1",
        result="gcse-physics-result-elastic-energy",
        family="elastic-energy-three-ways",
        y=Quantity("energy transferred in stretching", "J", "joules (J)", "energy"),
        a=Quantity("spring constant", "N/m", "newtons per metre (N/m)", "spring_constant",
                   40, 400, 40),
        b=Quantity("extension", "m", "metres (m)", "length", 1, 4, 1, places=1),
        ask={
            "y": ("A spring has a spring constant of {a} N/m. It is stretched until its "
                  "extension is {b} m. Calculate the energy transferred in stretching the "
                  "spring."),
            "a": ("A spring is stretched until its extension is {b} m. The energy transferred "
                  "in stretching it is {y} J. Calculate the spring constant of the spring."),
            "b": ("A spring has a spring constant of {a} N/m. The energy transferred in "
                  "stretching it is {y} J. Calculate the extension of the spring."),
        },
    ),
)

# No half: the second form of the DfE line "power = potential difference x current =
# (current)² x resistance". Whole amperes and ohms, so every answer is a whole number.
WHOLE_SQUARES = (
    Square(
        slug="power-current-squared", topic="gcse-physics-6-4-1", half=False, apart=True,
        result="gcse-physics-result-electrical-power",
        family="power-current-squared-three-ways",
        y=Quantity("power", "W", "watts (W)", "power"),
        a=Quantity("resistance", "Ω", "ohms (Ω)", "resistance", 2, 40),
        b=Quantity("current", "A", "amperes (A)", "current", 2, 10),
        ask={
            "y": ("A current of {b} A flows through a resistor of resistance {a} Ω. Calculate "
                  "the power of the resistor."),
            "a": ("A current of {b} A flows through a resistor. The power of the resistor is "
                  "{y} W. Calculate the resistance of the resistor."),
            "b": ("A resistor of resistance {a} Ω has a power of {y} W. Calculate the current "
                  "through the resistor."),
        },
    ),
)

TEMPLATES = [_template(rel, unknown) for rel in SQUARES for unknown in _KEYS]
WHOLE_TEMPLATES = [_template(rel, unknown) for rel in WHOLE_SQUARES for unknown in _KEYS]
