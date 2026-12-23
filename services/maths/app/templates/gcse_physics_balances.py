"""GCSE Physics templates where two products are equal (S8): a x b = c x d.

Decision 0014: built from the DfE subject content only (Open Government Licence v3.0); no AQA
document is read or cited. Three equations of DfE Appendix 1 have this shape:

- transformer power: primary pd x primary current = secondary pd x secondary current. It holds
  only when no power is wasted, so every question says the transformer is 100% efficient;
- transformer turns: primary pd ÷ secondary pd = primary turns ÷ secondary turns, which is
  primary pd x secondary turns = secondary pd x primary turns;
- a gas: pressure x volume is constant for a given mass of gas at a constant temperature, so
  every question says that no gas escapes and the temperature stays the same.

Each quantity is asked for in its own situation, two questions each. Three numbers are drawn and
the fourth is worked out; a draw is allowed only if the fourth is exact (whole, or one decimal
place for a current), in a sensible range and not a number the question gives. Nothing is ever
rounded and no answer carries a tolerance.

The answer is checked twice: by the maths engine (the item's ``verify`` expression) and by
``recheck``, which reads the numbers back out of the question text and works in whole tenths by
repeated addition, then division checked by multiplying back.
"""

import re
from dataclasses import dataclass, field
from fractions import Fraction
from itertools import product

from app.templates.core import IntParam, Rule, Template
from app.templates.gcse_physics import (
    Quantity, Source, _fraction, _leaf, _result, _show, _times,
)

# The DfE's Combined Science subject content (Open Government Licence v3.0).
_COMBINED_PDF = {
    "title": "Combined science: GCSE subject content",
    "url": "https://assets.publishing.service.gov.uk/media/5cd2b8b4ed915d50b6c44ffa/"
           "Combined_science_GCSE_updated_May_2019.pdf",
    "retrieved_at": "2026-12-23",
    "sha256": "3449916da7a1be1d512521613422d773cd2a672d7b46bde7a74306ed39dd6c2c",
}
KEYS = ("a", "b", "c", "d")
# a x b = c x d: the number on the same side as each one.
_PARTNER = {"a": "b", "b": "a", "c": "d", "d": "c"}
# A plain exact number: a leading digit, no leading zeros, at most one decimal place, never .0.
_PLAIN = r"(?:0|[1-9]\d*)(?:\.[1-9])?"
# The most raw draws a way of asking may have: each is looked at once when it is declared.
_MOST = 100_000
_FEWEST = 20
_COUNT = 2  # questions for each way of asking: the owner reads every one


def _across(unknown: str) -> tuple[str, str]:
    """The two numbers on the other side of the equation from the unknown."""
    return ("c", "d") if unknown in ("a", "b") else ("a", "b")


def solve(unknown: str, given: dict) -> Fraction:
    """The exact fourth number."""
    first, second = _across(unknown)
    return given[first] * given[second] / given[_PARTNER[unknown]]


@dataclass(frozen=True)
class Range:
    """The numbers one given quantity may take, counted in tenths when ``places`` is 1."""

    low: int
    high: int
    step: int = 1
    places: int = 0


@dataclass(frozen=True)
class Way:
    """One way of asking: the unknown, its short name for the id, the question sentence, the
    range of each given number and of the answer, and which way the change goes: ``lowers`` is
    True when c is less than a (a lower secondary pd, a lower final pressure)."""

    unknown: str
    name: str
    ask: str
    given: dict
    answer: tuple[int, int]
    lowers: bool
    tenths: bool = False  # True where the answer may have one decimal place
    version: int = 1  # goes up when the wording changes
    _draws: list = field(init=False, repr=False, compare=False)

    def __post_init__(self):
        size = 1
        for param in self.params():
            size *= len(param.values())
        if size > _MOST:
            raise ValueError(f"{self.name}: too many possible questions to check")
        keys = [param.name for param in self.params()]
        every = (dict(zip(keys, draw))
                 for draw in product(*(param.values() for param in self.params())))
        object.__setattr__(self, "_draws", [p for p in every if self.allows(p)])
        if len(self._draws) < _FEWEST:
            raise ValueError(f"{self.name}: too few allowed questions")

    def params(self) -> tuple:
        return tuple(IntParam(key, r.low, r.high, step=r.step) for key, r in self.given.items())

    def draws(self) -> list[dict]:
        return self._draws

    def values(self, p: dict) -> dict:
        """All four numbers for one draw, as exact values."""
        given = {key: Fraction(p[key], 10 ** r.places) for key, r in self.given.items()}
        return {**given, self.unknown: solve(self.unknown, given)}

    def allows(self, p: dict) -> bool:
        n = self.values(p)
        answer = n[self.unknown]
        given = [n[key] for key in self.given]
        low, high = self.answer
        return ((answer * (10 if self.tenths else 1)).denominator == 1
                and Fraction(low, 10 if self.tenths else 1) <= answer <= high
                and answer not in given and len(set(given)) == len(given)
                and n["a"] != n["c"] and (n["c"] < n["a"]) == self.lowers)


@dataclass(frozen=True)
class Balance:
    """a x b = c x d. ``equation`` is the DfE's line as the working starts it and ``hint`` how
    the hint names it. ``point`` is the learning point where the topic declares its own,
    ``combined`` says where the DfE's Combined Science list has the equation, and ``drawn_as``
    is the topic the questions were first written under, whose numbers they keep."""

    slug: str
    topic: str
    result: str
    equation: str
    hint: str
    a: Quantity
    b: Quantity
    c: Quantity
    d: Quantity
    ways: tuple
    point: str = ""
    combined: str = ""
    drawn_as: str = ""


def _source(rel: Balance) -> Source:
    leaf = _leaf(rel.topic)
    equation = _result(rel.result)["citations"][0]
    citations = ({**leaf["citations"][0], "supports": ["question"]}, equation)
    if rel.combined:  # the same line, word for word, in the Combined Science document
        citations += ({**equation, **_COMBINED_PDF, "location": rel.combined},)
    return Source("physics", leaf, citations, (rel.result,))


def _pattern(sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its numbers back."""
    escaped = re.escape(sentence)
    for key in KEYS:
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{_PLAIN})")
    return re.compile(escaped)


def _tenths(text: str) -> int:
    """A written number as a whole number of tenths."""
    return (Fraction(text) * 10).numerator


def _template(rel: Balance, unknown: str) -> Template:
    way = next(w for w in rel.ways if w.unknown == unknown)
    src = _source(rel)
    target: Quantity = getattr(rel, unknown)
    names = {key: getattr(rel, key).name for key in KEYS}
    first, second = _across(unknown)
    under = _PARTNER[unknown]
    sentence = way.ask + f" Give your answer in {target.unit_words}."
    form = f"{names[unknown]} = {names[first]} × {names[second]} ÷ {names[under]}"

    def write(p: dict) -> dict:
        exact = way.values(p)
        v = {key: _show(value) for key, value in exact.items()}
        e = {key: _fraction(value) for key, value in exact.items()}
        answer = v[unknown]
        sum_ = f"{v[first]} × {v[second]} ÷ {v[under]}"
        working = f"{rel.equation}, so {form} = {sum_} = {answer} {target.unit}."
        question = {
            "prompt": sentence.format(**v),
            "answer": {"value": answer, "unit": target.unit},
            "verify": {"expression": f"{e[first]} * {e[second]} / {e[under]}"},
            "mark_scheme": [f"M1 for {sum_}", f"A1 for {answer}"],
            "hint": f"{rel.hint}, then rearrange it to make {names[unknown]} the subject.",
            "explanation": working[0].upper() + working[1:],
            "relies_on": list(src.relies_on),
        }
        if target.kind:  # a number of turns is a count: nothing for the units checker
            question["exact"] = {"quantity": target.kind}
        return question

    pattern = _pattern(sentence)

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        given = {key: _tenths(text) for key, text in match.groupdict().items()}
        expected = way.values(p)
        errors = []
        if given != {key: expected[key] * 10 for key in given}:
            errors.append("the question's numbers are not the parameters")
        if not given[under]:
            return errors + ["the question gives a zero"]
        # In tenths, answer x under = first x second, so dividing leaves the answer in tenths.
        total = _times(*sorted((given[first], given[second])))
        answer, left_over = divmod(total, given[under])
        if left_over or _times(*sorted((answer, given[under]))) != total:
            errors.append("dividing and multiplying back do not agree")
        value = item["answer"]["value"]
        if not re.fullmatch(_PLAIN, value) or _tenths(value) != answer:
            errors.append(f"answer {value!r} is not {_show(Fraction(answer, 10))}")
        if item["answer"].get("unit") != target.unit:
            errors.append(f"the answer's unit is not {target.unit}")
        return errors

    return Template(
        id=f"{rel.topic}-{rel.slug}-find-{way.name}",
        version=way.version,
        topic=rel.topic,
        learning_point=rel.point or f"{rel.topic}-lp-{rel.slug}-rearrange",
        type="numeric",
        # Always a rearrangement with three numbers; a decimal current is a step harder.
        difficulty=3 if way.tenths or any(r.places for r in way.given.values()) else 2,
        expected_seconds=120,
        marks=2,
        source_ref=f"DfE GCSE {src.subject} subject content {src.leaf['spec_ref'][0]}",
        citations=src.citations,
        params=way.params(),
        rules=(Rule("the answer is exact, in range and not a number in the question, no number "
                    "is given twice, and the change goes the way the question says", way.allows),),
        write=write,
        recheck=recheck,
        tags=("calculation", "rearrange"),
        look_alike=f"{rel.slug}-four-ways",
        distinct_answers=True,
        count=_COUNT,
        drawn_as=f"{rel.drawn_as}-{rel.slug}-find-{way.name}" if rel.drawn_as else None,
    )


_VOLTS = dict(unit="V", unit_words="volts (V)", kind="potential_difference")
_AMPS = dict(unit="A", unit_words="amperes (A)", kind="current")
_TURNS = dict(unit="turns", unit_words="turns", kind="")
_KPA = dict(unit="kPa", unit_words="kilopascals (kPa)", kind="pressure")
_CM3 = dict(unit="cm³", unit_words="cubic centimetres (cm³)", kind="volume")
_PRIMARY_PD = Quantity("potential difference across primary coil", **_VOLTS)
_SECONDARY_PD = Quantity("potential difference across secondary coil", **_VOLTS)
_POWER_LINE = ("potential difference across primary coil × current in primary coil = potential "
               "difference across secondary coil × current in secondary coil")
_TURNS_LINE = ("potential difference across primary coil ÷ potential difference across secondary "
               "coil = number of turns in primary coil ÷ number of turns in secondary coil")

BALANCES = (
    # Higher tier, separate and Combined Science (owner, 2026-12-23): the DfE lists it for both, so
    # it sits on the national grid topic, which both share, on that topic's Higher learning point.
    Balance(
        slug="transformer-power", topic="gcse-physics-6-4-3",
        point="gcse-physics-6-4-3-lp-higher", drawn_as="gcse-physics-7-5-1",
        combined="Appendix 1, Equations in physics, list (b) (page 38)",
        result="gcse-physics-result-transformer-power",
        equation=_POWER_LINE, hint=f"Use the equation {_POWER_LINE}",
        a=_PRIMARY_PD, b=Quantity("current in primary coil", **_AMPS),
        c=_SECONDARY_PD, d=Quantity("current in secondary coil", **_AMPS),
        ways=(
            Way("d", "secondary-current",
                "A transformer supplies a set of garden lights. The potential difference across "
                "its primary coil is {a} V and the current in its primary coil is {b} A. The "
                "potential difference across its secondary coil is {c} V. The transformer is "
                "100% efficient. Calculate the current in the secondary coil.",
                {"a": Range(200, 250, 10), "b": Range(1, 9, places=1), "c": Range(6, 36)},
                (5, 20), lowers=True, tenths=True),
            Way("b", "primary-current",
                "A battery charger contains a transformer that is 100% efficient. The "
                "transformer lowers the potential difference from {a} V to {c} V. The charger "
                "needs a current of {d} A in the secondary coil. Calculate the current in the "
                "primary coil.",
                {"a": Range(100, 250, 10), "c": Range(5, 24), "d": Range(15, 80, 5, places=1)},
                (1, 3), lowers=True, tenths=True),
            Way("c", "secondary-potential-difference",
                "A transformer beside a wind turbine raises the potential difference before the "
                "power is sent along a cable. The potential difference across the primary coil "
                "is {a} V, the current in the primary coil is {b} A and the current in the "
                "secondary coil is {d} A. The transformer is 100% efficient. Calculate the "
                "potential difference across the secondary coil.",
                {"a": Range(400, 800, 50), "b": Range(100, 400, 20), "d": Range(8, 30)},
                (5000, 33000), lowers=False),
            Way("a", "primary-potential-difference",
                "In a model of a power line, the transformer at the far end is treated as 100% "
                "efficient. Its secondary coil has a potential difference of {c} V across it and "
                "a current of {d} A in it. The current in its primary coil is {b} A. Calculate "
                "the potential difference across the primary coil.",
                {"c": Range(2, 12), "d": Range(5, 30, places=1), "b": Range(1, 9, places=1)},
                (10, 60), lowers=True),
        ),
    ),
    # Higher tier and separate science only (the leaf says so).
    Balance(
        slug="transformer-turns", topic="gcse-physics-7-5-1",
        result="gcse-physics-result-transformer-turns",
        equation=_TURNS_LINE, hint=f"Use the equation {_TURNS_LINE}",
        a=_PRIMARY_PD, b=Quantity("number of turns in secondary coil", **_TURNS),
        c=_SECONDARY_PD, d=Quantity("number of turns in primary coil", **_TURNS),
        ways=(
            Way("c", "secondary-potential-difference",
                "A transformer in a radio has {d} turns in its primary coil and {b} turns in its "
                "secondary coil. The potential difference across the primary coil is {a} V. "
                "Calculate the potential difference across the secondary coil.",
                {"d": Range(600, 2000, 50), "b": Range(20, 120, 5), "a": Range(200, 250, 10)},
                (5, 40), lowers=True),
            Way("a", "primary-potential-difference",
                "A doorbell works from the secondary coil of a transformer, which has {b} turns "
                "and a potential difference of {c} V across it. The primary coil has {d} turns. "
                "Calculate the potential difference across the primary coil.",
                {"b": Range(30, 90, 5), "c": Range(6, 16), "d": Range(500, 1500, 50)},
                (100, 250), lowers=True),
            Way("b", "secondary-turns",
                "An engineer is designing a transformer to change a potential difference of "
                "{a} V into one of {c} V. The primary coil will have {d} turns. Calculate the "
                "number of turns the secondary coil needs.",
                {"a": Range(300, 600, 20), "c": Range(15, 90, 5), "d": Range(800, 3000, 100)},
                (30, 500), lowers=True),
            Way("d", "primary-turns",
                "A student winds wire onto an iron core to make a transformer that raises a "
                "potential difference from {a} V to {c} V. The secondary coil has {b} turns. "
                "Calculate the number of turns in the primary coil.",
                {"a": Range(2, 6), "c": Range(5, 18), "b": Range(60, 300, 10)},
                (20, 150), lowers=False),
        ),
    ),
    # Separate science only, both tiers (the leaf says so).
    Balance(
        slug="gas-pressure-volume", topic="gcse-physics-8-3-2",
        result="gcse-physics-result-gas-pressure-volume",
        equation=("pressure × volume is constant, so initial pressure × initial volume = final "
                  "pressure × final volume"),
        hint=("For a fixed mass of gas at a constant temperature, pressure × volume is constant. "
              "Write initial pressure × initial volume = final pressure × final volume"),
        a=Quantity("initial pressure", **_KPA), b=Quantity("initial volume", **_CM3),
        c=Quantity("final pressure", **_KPA), d=Quantity("final volume", **_CM3),
        ways=(
            Way("c", "final-pressure",
                "A sealed syringe holds {b} cm³ of air at a pressure of {a} kPa. The plunger is "
                "pushed in slowly until the volume of the air is {d} cm³. No air escapes and the "
                "temperature of the air stays the same. Calculate the new pressure of the air.",
                {"b": Range(40, 100, 5), "a": Range(96, 108, 2), "d": Range(20, 80, 5)},
                (110, 400), lowers=False),
            Way("d", "final-volume",
                "Gas in a cylinder pushes a piston outwards and expands at constant temperature. "
                "At first its volume is {b} cm³ and its pressure is {a} kPa. At the end its "
                "pressure is {c} kPa. No gas escapes. Calculate the volume of the gas at the end.",
                {"b": Range(100, 400, 20), "a": Range(200, 600, 20), "c": Range(110, 300, 10)},
                (150, 900), lowers=True),
            Way("a", "initial-pressure",
                "A tap joins a flask of gas to an evacuated flask. When the tap is opened, the gas "
                "spreads out from a volume of {b} cm³ to a volume of {d} cm³, and its pressure "
                "becomes {c} kPa. No gas gets in or out, and the temperature of the gas stays "
                "the same. Calculate the pressure of the gas before the tap was opened.",
                {"b": Range(150, 500, 50), "d": Range(400, 1500, 50), "c": Range(40, 120, 5)},
                (100, 480), lowers=True, version=2),
            Way("b", "initial-volume",
                "Air trapped in a tube is squeezed into a smaller space at constant temperature. "
                "Its pressure rises from {a} kPa to {c} kPa and its volume becomes {d} cm³. No "
                "air escapes. Calculate the volume of the air before it was squeezed.",
                {"a": Range(100, 160, 5), "c": Range(150, 500, 10), "d": Range(12, 60, 2)},
                (20, 200), lowers=False),
        ),
    ),
)

TEMPLATES = [_template(rel, way.unknown) for rel in BALANCES for way in rel.ways]
