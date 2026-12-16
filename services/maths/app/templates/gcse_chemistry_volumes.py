"""GCSE Chemistry (S8): concentration by mass with the volume of solution given in cm³.

Decision 0014: built from the DfE subject content only; no AQA document is read or cited. The
items rely on two owner-approved definitions in content/standard-results/gcse-chemistry.json:
concentration in g/dm³ = mass of solute in g ÷ volume of solution in dm³, and 1 dm³ = 1000 cm³.
No substance is named. Three ways of asking: the concentration, the mass of solute, and the
volume of solution in cm³ (worked out in dm³, then changed to cm³).

Nothing is ever rounded. The concentration is a whole even number of g/dm³ and the volume a
multiple of 50 cm³, so the mass always ends within one decimal place.

The answer is checked twice: by the maths engine (the item's ``verify`` expression, written in
whole numbers and fractions) and by ``recheck``, which reads the numbers back out of the
question text and confirms, in whole tenths of a gram and by repeated addition only, that
1000 x mass = concentration x volume in cm³.
"""

import re
from dataclasses import dataclass
from fractions import Fraction

from app.templates.core import IntParam, Rule, Template, draw_params, generate
from app.templates.gcse_chemistry import _leaf
from app.templates.gcse_physics import _show, _times

_WHOLE = r"[1-9]\d*"
# A plain exact number with at most one decimal place: no leading zeros, no trailing zero.
_ONE_PLACE = r"(?:0|[1-9]\d*)(?:\.[1-9])?"
_EQUATION = "concentration = mass of solute ÷ volume of solution"
# What each unknown is called, its unit, how the unit is said, its name in the units checker
# and how its number must be written.
_ASKED = {
    "c": ("concentration", "g/dm³", "grams per cubic decimetre (g/dm³)", "mass_concentration",
          _WHOLE),
    "m": ("mass of solute", "g", "grams (g)", "mass", _ONE_PLACE),
    "v": ("volume of solution", "cm³", "cubic centimetres (cm³)", "volume", _WHOLE),
}
_GIVEN = {"c": ("m", "v"), "m": ("c", "v"), "v": ("c", "m")}
_WRITTEN = {"c": _WHOLE, "v": _WHOLE, "m": _ONE_PLACE}
# The most raw draws a family may have: each is looked at once when it is declared.
_MOST = 5000
_FEWEST = 20
_NOW = "2026-12-16T00:00:00Z"


@dataclass(frozen=True)
class Volumes:
    """One family of questions. The concentration is in g/dm³ (a whole even number), the
    volume in cm³ (a multiple of 50) and the mass in grams."""

    slug: str
    topic: str
    results: tuple
    family: str
    ask: dict
    top_concentration: int = 80
    low_volume: int = 100
    top_volume: int = 500
    top_mass: int = 40
    count: int = 5  # how many items each way of asking gets
    most_alike: int = 2  # how many of a template's items may share a given number

    def __post_init__(self):
        c, v = (len(param.values()) for param in self.params())
        if c * v > _MOST:
            raise ValueError(f"{self.slug}: too many possible questions to check")
        for unknown in self.ask:
            if len(self.draws(unknown)) < _FEWEST:
                raise ValueError(f"{self.slug}: too few allowed questions when finding {unknown}")

    def params(self) -> tuple:
        """The whole-number parameters: the concentration c and the volume v in cm³."""
        return (IntParam("c", 2, self.top_concentration, step=2),
                IntParam("v", self.low_volume, self.top_volume, step=50))

    def mass(self, p: dict) -> Fraction:
        """The exact mass of solute for one draw."""
        return Fraction(p["c"] * p["v"], 1000)

    def allows(self, p: dict, unknown: str) -> bool:
        """A draw is allowed if the mass is more than a gram and no more than the top mass,
        ends within one decimal place, and the answer is not a number the question gives or
        the hint and the working show (1, 1000, the volume in dm³); no number is given twice."""
        mass = self.mass(p)
        if (mass * 10).denominator != 1 or not 1 < mass <= self.top_mass:
            return False
        numbers = {"c": Fraction(p["c"]), "v": Fraction(p["v"]), "m": mass}
        given = [numbers[key] for key in _GIVEN[unknown]]
        answer = numbers[unknown]
        shown = (*given, Fraction(1), Fraction(1000), Fraction(p["v"], 1000))
        return answer not in shown and len(set(given)) == len(given)

    def draws(self, unknown: str) -> list[dict]:
        """Every allowed draw for one unknown (a short, finite list)."""
        c, v = self.params()
        found = [{"c": x, "v": z} for x in c.values() for z in v.values()]
        return [p for p in found if self.allows(p, unknown)]


def _pattern(sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its numbers back."""
    escaped = re.escape(sentence)
    for key, written in _WRITTEN.items():
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{written})")
    return re.compile(escaped)


def _template(rel: Volumes, unknown: str, taken: frozenset = frozenset()) -> Template:
    """``taken`` holds the (concentration, volume) draws this template must never make: the
    family's earlier items, and the draws refused to keep its own given numbers apart."""
    leaf = _leaf(rel.topic)
    name, unit, unit_words, kind, written = _ASKED[unknown]
    sentence = rel.ask[unknown] + f" Give your answer in {unit_words}."
    hint = f"First change the volume to dm³ (1 dm³ = 1000 cm³). Then use {_EQUATION}"

    def write(p: dict) -> dict:
        mass = rel.mass(p)
        n = {"c": str(p["c"]), "v": str(p["v"]), "m": _show(mass)}
        litres = _show(Fraction(p["v"], 1000))
        convert = f"1 dm³ = 1000 cm³, so {n['v']} cm³ = {n['v']} ÷ 1000 = {litres} dm³. "
        volume = f"({n['v']}/1000)"
        named = _EQUATION[0].upper() + _EQUATION[1:]
        tip = hint
        if unknown == "v":
            sum_ = f"{n['m']} ÷ {n['c']}"
            tenths = mass * 10
            top = f"({tenths.numerator}/10)" if mass.denominator != 1 else n["m"]
            expression = f"{top} / {n['c']} * 1000"
            working = (f"{named}, so volume of solution = mass of solute ÷ concentration = "
                       f"{sum_} = {litres} dm³. 1 dm³ = 1000 cm³, so {litres} dm³ = "
                       f"{litres} × 1000 = {n['v']} {unit}")
            sum_ = f"{sum_} = {litres}"
            tip = (f"Use {_EQUATION}, rearranged to make volume of solution the subject. That "
                   "gives the volume in dm³: then change it to cm³ (1 dm³ = 1000 cm³)")
            ending = "."
        elif unknown == "c":
            sum_ = f"{n['m']} ÷ {litres}"
            tenths = mass * 10
            top = f"({tenths.numerator}/10)" if mass.denominator != 1 else n["m"]
            expression = f"{top} / {volume}"
            working = f"{convert}{_EQUATION[0].upper()}{_EQUATION[1:]} = {sum_} = {n['c']} {unit}"
            ending = "."
        else:
            sum_ = f"{n['c']} × {litres}"
            expression = f"{n['c']} * {volume}"
            working = (f"{convert}{_EQUATION[0].upper()}{_EQUATION[1:]}, so mass of solute = "
                       f"concentration × volume of solution = {sum_} = {n['m']} {unit}")
            ending = ", rearranged to make mass of solute the subject."
        return {
            "prompt": sentence.format(**n),
            "answer": {"value": n[unknown], "unit": unit},
            "verify": {"expression": expression},
            "mark_scheme": [f"M1 for {sum_}", f"A1 for {n[unknown]}"],
            "hint": tip + ending,
            "explanation": working + ".",
            "exact": {"quantity": kind},
            "relies_on": list(rel.results),
        }

    pattern = _pattern(sentence)

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        given = {key: Fraction(text) for key, text in match.groupdict().items()}
        expected = {"c": Fraction(p["c"]), "v": Fraction(p["v"]), "m": rel.mass(p)}
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        value = item["answer"]["value"]
        if not re.fullmatch(written, value):
            errors.append(f"answer {value!r} is not written as a plain exact number")
        else:
            full = {**given, unknown: Fraction(value)}
            # 1000 x mass = concentration x volume, with the mass in whole tenths of a gram.
            tenths = (full["m"] * 10).numerator
            left = _times(100, tenths)
            right = _times(full["c"].numerator, full["v"].numerator)
            if left != right:
                errors.append(f"answer {value!r} does not fit: 1000 × mass is not "
                              "concentration × volume in cm³")
        if item["answer"].get("unit") != unit:
            errors.append(f"the answer's unit is not {unit}")
        if set(item["answer"]) != {"value", "unit"}:
            errors.append("the answer holds more than a value and a unit")
        return errors

    return Template(
        id=f"{rel.topic}-{rel.slug}-find-{name.replace(' ', '-')}",
        version=1,
        topic=rel.topic,
        learning_point=f"{rel.topic}-lp-{rel.slug}-convert",
        type="numeric",
        difficulty=3,  # a unit conversion first: one step more than with the volume in dm³
        expected_seconds=120,
        marks=2,
        source_ref=f"DfE GCSE chemistry subject content {leaf['spec_ref'][0]}",
        citations=({**leaf["citations"][0], "supports": ["question"]},),
        params=rel.params(),
        rules=(Rule("the mass is more than a gram and ends within one decimal place, the "
                    "answer is not shown in the question, the hint or the working, and these "
                    "numbers are not already used",
                    lambda p: rel.allows(p, unknown) and (p["c"], p["v"]) not in taken),),
        write=write,
        recheck=recheck,
        tags=("calculation", "convert"),
        look_alike=rel.family,
        distinct_answers=True,
        count=rel.count,
    )


def _settled(rel: Volumes, unknown: str, taken: set) -> tuple[Template, list]:
    """One template and the draws its items use, with no given number in more than
    ``most_alike`` of them. Each round refuses one more of a finite list of draws, so it ends:
    with a template, or with an error once too few draws are left."""
    refused = set(taken)
    for _ in range(_MOST):
        template = _template(rel, unknown, frozenset(refused))
        used = [draw_params(template, item["template"]["seed"])
                for item in generate(template, rel.count, _NOW)]
        shown = [{"c": Fraction(p["c"]), "v": Fraction(p["v"]), "m": rel.mass(p)} for p in used]
        extra = next((p for n, p in enumerate(used) for key in _GIVEN[unknown]
                      if [q[key] for q in shown[:n + 1]].count(shown[n][key]) > rel.most_alike),
                     None)
        if extra is None:
            return template, used
        refused.add((extra["c"], extra["v"]))
    raise ValueError(f"{rel.slug}: the draws could not be settled")


def _family(rel: Volumes) -> list[Template]:
    """The family's templates, each refusing the draws its earlier ones' items use."""
    templates, taken = [], set()
    for unknown in rel.ask:
        template, used = _settled(rel, unknown, taken)
        templates.append(template)
        taken.update((p["c"], p["v"]) for p in used)
    return templates


VOLUMES = Volumes(
    slug="concentration-mass-cm3", topic="gcse-chemistry-7-3-5",
    results=("gcse-chemistry-result-concentration-mass", "gcse-chemistry-result-dm3-cm3"),
    family="concentration-volume-in-cm3",
    ask={
        "c": ("{m} g of a solute is dissolved to make {v} cm³ of solution. Calculate the "
              "concentration of the solution."),
        "m": ("A solution has a concentration of {c} g/dm³. Calculate the mass of solute in "
              "{v} cm³ of the solution."),
        # Last, so the first two templates draw exactly as they did before it was added.
        "v": ("A solution has a concentration of {c} g/dm³ and contains {m} g of solute. "
              "Calculate the volume of the solution."),
    },
)

TEMPLATES = _family(VOLUMES)
