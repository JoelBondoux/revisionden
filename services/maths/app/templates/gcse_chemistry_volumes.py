"""GCSE Chemistry (S8): concentration with the volume of solution given in cm³.

Decision 0014: built from the DfE subject content only; no AQA document is read or cited. The
items rely on owner-approved definitions in content/standard-results/gcse-chemistry.json:
1 dm³ = 1000 cm³, and a concentration definition. Two families share one template:

- by mass: concentration in g/dm³ = mass of solute in g ÷ volume of solution in dm³;
- by amount: concentration in mol/dm³ = amount of solute in mol ÷ volume of solution in dm³.

No substance is named. Three ways of asking in each: the concentration, the solute (its mass
or amount), and the volume of solution in cm³ (worked out in dm³, then changed to cm³).

Nothing is ever rounded. The parameters are whole numbers of each quantity's smallest shown
step: a concentration (whole g/dm³, or tenths of a mol/dm³) and a volume that is a multiple of
50 cm³. A draw is allowed only if the solute ends within its family's decimal places (one for
a mass, two for an amount).

The answer is checked twice: by the maths engine (the item's ``verify`` expression, written in
whole numbers and fractions) and by ``recheck``, which reads the numbers back out of the
question text and confirms, in whole steps and by repeated addition only, that
1000 x solute = concentration x volume in cm³.
"""

import re
from dataclasses import dataclass
from fractions import Fraction

from app.templates import gcse_chemistry
from app.templates.core import IntParam, Rule, Template, draw_params, generate
from app.templates.gcse_chemistry import _leaf, for_both_tiers
from app.templates.gcse_physics import _show, _times

# How a number with a given count of decimal places must be written: plain and exact, no
# leading zeros, no trailing zero.
_PLACES = {
    0: r"[1-9]\d*",
    1: r"(?:0|[1-9]\d*)(?:\.[1-9])?",
    2: r"(?:0|[1-9]\d*)(?:\.\d|\.\d[1-9])?",
}
_GIVEN = {"c": ("m", "v"), "m": ("c", "v"), "v": ("c", "m")}
# The most raw draws a family may have: each is looked at once when it is declared.
_MOST = 5000
_FEWEST = 20
_NOW = "2026-12-16T00:00:00Z"


@dataclass(frozen=True)
class Volumes:
    """One family of questions. ``c`` is the concentration and ``m`` the solute (its mass or
    its amount), each drawn or worked out in whole steps of ``10 ** -places``; ``v`` is the
    volume in cm³, a multiple of 50. ``avoid`` holds (concentration steps, volume in cm³)
    pairs that another family's items already use."""

    slug: str
    topic: str
    results: tuple
    family: str
    ask: dict
    solute: str = "mass of solute"
    solute_unit: str = "g"
    solute_words: str = "grams (g)"
    solute_kind: str = "mass"
    solute_places: int = 1
    unit: str = "g/dm³"
    unit_words: str = "grams per cubic decimetre (g/dm³)"
    kind: str = "mass_concentration"
    places: int = 0  # decimal places of the concentration
    low_concentration: int = 2  # in steps of 10 ** -places, as are the next two
    top_concentration: int = 80
    step: int = 2
    low_volume: int = 100
    top_volume: int = 500
    low_solute: Fraction = Fraction(1)  # the solute is more than this
    top_solute: Fraction = Fraction(40)  # and no more than this
    avoid: frozenset = frozenset()
    count: int = 5  # how many items each way of asking gets
    most_alike: int = 2  # how many of a template's items may share a given number
    # Refuse an item that shares one given number with an earlier item of its template while
    # the other is a whole multiple: the same question scaled up (lead, 2026-12-16).
    no_scaled: bool = False

    def __post_init__(self):
        c, v = (len(param.values()) for param in self.params())
        if c * v > _MOST:
            raise ValueError(f"{self.slug}: too many possible questions to check")
        for unknown in self.ask:
            if len(self.draws(unknown)) < _FEWEST:
                raise ValueError(f"{self.slug}: too few allowed questions when finding {unknown}")

    def asked(self, unknown: str) -> tuple:
        """What an unknown is called, its unit, how the unit is said, its name in the units
        checker and how many decimal places its number may have."""
        return {
            "c": ("concentration", self.unit, self.unit_words, self.kind, self.places),
            "m": (self.solute, self.solute_unit, self.solute_words, self.solute_kind,
                  self.solute_places),
            "v": ("volume of solution", "cm³", "cubic centimetres (cm³)", "volume", 0),
        }[unknown]

    def params(self) -> tuple:
        """The whole-number parameters: the concentration c, in its steps, and the volume v
        in cm³."""
        return (IntParam("c", self.low_concentration, self.top_concentration, step=self.step),
                IntParam("v", self.low_volume, self.top_volume, step=50))

    def concentration(self, p: dict) -> Fraction:
        return Fraction(p["c"], 10 ** self.places)

    def mass(self, p: dict) -> Fraction:
        """The exact solute (a mass or an amount) for one draw."""
        return self.concentration(p) * p["v"] / 1000

    def allows(self, p: dict, unknown: str) -> bool:
        """A draw is allowed if the solute is in range and ends within its decimal places,
        the answer is not a number the question gives or the hint and the working show (1,
        1000, the volume in dm³), no number is given twice, and no other family's item uses
        the same concentration and volume."""
        solute = self.mass(p)
        if ((solute * 10 ** self.solute_places).denominator != 1
                or not self.low_solute < solute <= self.top_solute
                or (p["c"], p["v"]) in self.avoid):
            return False
        numbers = {"c": self.concentration(p), "v": Fraction(p["v"]), "m": solute}
        given = [numbers[key] for key in _GIVEN[unknown]]
        answer = numbers[unknown]
        shown = (*given, Fraction(1), Fraction(1000), Fraction(p["v"], 1000))
        return answer not in shown and len(set(given)) == len(given)

    def draws(self, unknown: str) -> list[dict]:
        """Every allowed draw for one unknown (a short, finite list)."""
        c, v = self.params()
        found = [{"c": x, "v": z} for x in c.values() for z in v.values()]
        return [p for p in found if self.allows(p, unknown)]


def _pattern(rel: Volumes, sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its numbers back."""
    escaped = re.escape(sentence)
    for key in ("c", "m", "v"):
        written = _PLACES[rel.asked(key)[4]]
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{written})")
    return re.compile(escaped)


def _exact(value: Fraction, places: int) -> str:
    """A number as the engine reads it: whole, or a fraction over its own step in brackets
    (forty-five tenths is (45/10): written as it is shown, not in lowest terms)."""
    if value.denominator == 1:
        return str(value.numerator)
    return f"({(value * 10 ** places).numerator}/{10 ** places})"


def _template(rel: Volumes, unknown: str, taken: frozenset = frozenset()) -> Template:
    """``taken`` holds the (concentration, volume) draws this template must never make: the
    family's earlier items, and the draws refused to keep its own given numbers apart."""
    leaf = _leaf(rel.topic)
    name, unit, unit_words, kind, places = rel.asked(unknown)
    written = _PLACES[places]
    sentence = rel.ask[unknown] + f" Give your answer in {unit_words}."
    equation = f"concentration = {rel.solute} ÷ volume of solution"
    named = equation[0].upper() + equation[1:]
    hint = f"First change the volume to dm³ (1 dm³ = 1000 cm³). Then use {equation}"

    def write(p: dict) -> dict:
        solute, strength = rel.mass(p), rel.concentration(p)
        n = {"c": _show(strength), "v": str(p["v"]), "m": _show(solute)}
        litres = _show(Fraction(p["v"], 1000))
        convert = f"1 dm³ = 1000 cm³, so {n['v']} cm³ = {n['v']} ÷ 1000 = {litres} dm³. "
        volume = f"({n['v']}/1000)"
        tip = hint
        if unknown == "v":
            sum_ = f"{n['m']} ÷ {n['c']}"
            expression = f"{_exact(solute, rel.solute_places)} / {_exact(strength, rel.places)} * 1000"
            working = (f"{named}, so volume of solution = {rel.solute} ÷ concentration = "
                       f"{sum_} = {litres} dm³. 1 dm³ = 1000 cm³, so {litres} dm³ = "
                       f"{litres} × 1000 = {n['v']} {unit}")
            sum_ = f"{sum_} = {litres}"
            tip = (f"Use {equation}, rearranged to make volume of solution the subject. That "
                   "gives the volume in dm³: then change it to cm³ (1 dm³ = 1000 cm³)")
            ending = "."
        elif unknown == "c":
            sum_ = f"{n['m']} ÷ {litres}"
            expression = f"{_exact(solute, rel.solute_places)} / {volume}"
            working = f"{convert}{named} = {sum_} = {n['c']} {unit}"
            ending = "."
        else:
            sum_ = f"{n['c']} × {litres}"
            expression = f"{_exact(strength, rel.places)} * {volume}"
            working = (f"{convert}{named}, so {rel.solute} = "
                       f"concentration × volume of solution = {sum_} = {n['m']} {unit}")
            ending = f", rearranged to make {rel.solute} the subject."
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

    pattern = _pattern(rel, sentence)
    scale_c, scale_m = 10 ** rel.places, 10 ** rel.solute_places

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        given = {key: Fraction(text) for key, text in match.groupdict().items()}
        expected = {"c": rel.concentration(p), "v": Fraction(p["v"]), "m": rel.mass(p)}
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        value = item["answer"]["value"]
        if not re.fullmatch(written, value):
            errors.append(f"answer {value!r} is not written as a plain exact number")
        else:
            full = {**given, unknown: Fraction(value)}
            # 1000 x solute = concentration x volume, each in whole steps of its own size.
            left = _times(_times(1000, scale_c), (full["m"] * scale_m).numerator)
            right = _times(_times((full["c"] * scale_c).numerator, full["v"].numerator), scale_m)
            if left != right:
                errors.append(f"answer {value!r} does not fit: 1000 × {rel.solute} is not "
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
        difficulty=3,  # a unit conversion as well: one step more than with the volume in dm³
        expected_seconds=120,
        marks=2,
        source_ref=f"DfE GCSE chemistry subject content {leaf['spec_ref'][0]}",
        citations=({**leaf["citations"][0], "supports": ["question"]},),
        params=rel.params(),
        rules=(Rule("the solute is in range and ends within its decimal places, the answer is "
                    "not shown in the question, the hint or the working, and these numbers "
                    "are not already used",
                    lambda p: rel.allows(p, unknown) and (p["c"], p["v"]) not in taken),),
        write=write,
        recheck=recheck,
        tags=("calculation", "convert"),
        look_alike=rel.family,
        distinct_answers=True,
        count=rel.count,
    )


def _scaled(one: dict, other: dict, given: tuple) -> bool:
    """Whether two items share one given number while the other is a whole multiple."""
    for same, differs in (given, given[::-1]):
        big, small = sorted((one[differs], other[differs]))[::-1]
        if one[same] == other[same] and (big / small).denominator == 1:
            return True
    return False


def _settled(rel: Volumes, unknown: str, taken: set) -> tuple[Template, list]:
    """One template and the draws its items use, with no given number in more than
    ``most_alike`` of them. Each round refuses one more of a finite list of draws, so it ends:
    with a template, or with an error once too few draws are left."""
    refused = set(taken)
    for _ in range(_MOST):
        template = _template(rel, unknown, frozenset(refused))
        used = [draw_params(template, item["template"]["seed"])
                for item in generate(template, rel.count, _NOW)]
        shown = [{"c": rel.concentration(p), "v": Fraction(p["v"]), "m": rel.mass(p)}
                 for p in used]
        extra = next((p for n, p in enumerate(used) for key in _GIVEN[unknown]
                      if [q[key] for q in shown[:n + 1]].count(shown[n][key]) > rel.most_alike),
                     None)
        if extra is None and rel.no_scaled:
            extra = next((p for n, p in enumerate(used)
                          if any(_scaled(shown[n], q, _GIVEN[unknown]) for q in shown[:n])), None)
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

# In the order of ``ask``; finding the mass of solute is for both tiers (owner, 2026-12-30).
TEMPLATES = [for_both_tiers(template) if unknown == "m" else template
             for unknown, template in zip(VOLUMES.ask, _family(VOLUMES))]


def _dm3_pairs(marker: str) -> frozenset:
    """The (concentration steps, volume in cm³) pairs of the existing items that give their
    volume in dm³ (in tenths): the same question in other units is not asked again."""
    return frozenset(
        (p["a"], p["b"] * 100)
        for template in gcse_chemistry.TEMPLATES if marker in template.id
        for p in (draw_params(template, item["template"]["seed"])
                  for item in generate(template, template.count or 5, _NOW)))


# By amount (2026-12-16): concentrations in even tenths of a mol/dm³, so the amount of solute
# always ends within two decimal places (lead: two allowed for the amount only).
MOLAR = Volumes(
    slug="concentration-moles-cm3", topic="gcse-chemistry-7-5-1",
    results=("gcse-chemistry-result-concentration-moles", "gcse-chemistry-result-dm3-cm3"),
    family="molar-concentration-volume-in-cm3",
    solute="amount of solute", solute_unit="mol", solute_words="moles (mol)",
    solute_kind="amount", solute_places=2,
    unit="mol/dm³", unit_words="moles per cubic decimetre (mol/dm³)", kind="concentration",
    places=1, low_concentration=2, top_concentration=20, step=2,
    low_solute=Fraction(1, 100), top_solute=Fraction(1),
    no_scaled=True,
    avoid=_dm3_pairs("-7-5-1-concentration-moles-find-"),
    ask={
        "c": ("{m} mol of a solute is dissolved to make {v} cm³ of solution. Calculate the "
              "concentration of the solution."),
        "m": ("A solution has a concentration of {c} mol/dm³. Calculate the amount of solute "
              "in {v} cm³ of the solution."),
        "v": ("A solution has a concentration of {c} mol/dm³ and contains {m} mol of solute. "
              "Calculate the volume of the solution."),
    },
)

MOLAR_TEMPLATES = _family(MOLAR)
