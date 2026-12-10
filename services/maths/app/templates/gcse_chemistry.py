"""GCSE Chemistry calculation templates (S8): percentage yield, then three relations of the form
y = a x b (concentration in g/dm³, moles from mass, gas volume at room temperature and pressure).

Decision 0014 and the lead's rulings of 2026-12-08: built from the DfE subject content only; no
AQA document is read or cited. The DfE states no chemistry formulas, so the formula is a
definition in content/standard-results/gcse-chemistry.json that the items rely on (signed off by
the owner on 2026-12-08). The items stay draft until their own checks are complete.

percentage yield = actual yield ÷ theoretical yield × 100, asked three ways. The parameters are a
whole-number percentage below 100 and a whole-number theoretical yield, chosen so the actual yield
is exact to one decimal place. Values are exact fractions: nothing is rounded.

The answer is checked twice: by the maths engine (the item's ``verify`` expression, written in
fractions) and by ``recheck``, which reads the numbers back from the question and confirms, in
whole tenths of a gram and by repeated addition only, that percentage × theoretical = 100 × actual.

The second batch (2026-12-10) reuses the physics relation template unchanged, with a chemistry
source: each item cites only its DfE leaf and relies on the owner-approved results named in
``_RELATIONS``. No substance is ever named and no formula is shown: a compound's name or formula
is a chemistry fact that needs its own source. A relative formula mass is given as a number and
has no unit, and the molar gas volume is always 24 dm³, so neither is ever the unknown.
The third batch (2026-12-10) adds concentration in mol/dm³ in the same way.
"""

import re
from dataclasses import dataclass
from fractions import Fraction

from app.templates.core import IntParam, Template
from app.templates.gcse_physics import _DECIMAL, _fraction, _hundredths, _pattern, _show, _times
from app.templates.gcse_physics import _REPO, json
from app.templates.gcse_physics import Quantity, Relation, Source
from app.templates.gcse_physics import _template as _relation_template

_TREE = _REPO / "content/topic-trees/gcse-chemistry-aqa.json"
_TOPIC = "gcse-chemistry-8-7-1"
_RESULT = "gcse-chemistry-result-percentage-yield"
_EQUATION = "percentage yield = actual yield ÷ theoretical yield × 100"


@dataclass(frozen=True)
class _Ask:
    """One unknown: its name, unit, how the answer is asked for, and the sentence."""

    key: str  # y = percentage yield, a = actual yield, b = theoretical yield
    name: str
    unit: str
    kind: str
    ending: str
    sentence: str
    rearranged: str


_ASKS = (
    _Ask("y", "percentage yield", "%", "ratio", " Give your answer as a percentage (%).",
         "The theoretical yield of a product is {b} g. The actual yield is {a} g. "
         "Calculate the percentage yield.", ""),
    _Ask("a", "actual yield", "g", "mass", " Give your answer in grams (g).",
         "The theoretical yield of a product is {b} g. The percentage yield is {y}%. "
         "Calculate the actual yield.",
         "actual yield = percentage yield × theoretical yield ÷ 100"),
    _Ask("b", "theoretical yield", "g", "mass", " Give your answer in grams (g).",
         "The actual yield of a product is {a} g. The percentage yield is {y}%. "
         "Calculate the theoretical yield.",
         "theoretical yield = actual yield × 100 ÷ percentage yield"),
)


def _leaf(topic: str) -> dict:
    def leaves(nodes):
        for node in nodes:
            yield from leaves(node["children"]) if "children" in node else [node]

    return next(n for n in leaves(json.loads(_TREE.read_text())["topics"]) if n["id"] == topic)


def _values(p: dict) -> dict:
    percent, theoretical = Fraction(p["percent"]), Fraction(p["theoretical"])
    return {"y": percent, "b": theoretical, "a": percent * theoretical / 100}


def _template(ask: _Ask) -> Template:
    substitutes = ask.key == "y"

    def write(p: dict) -> dict:
        v = _values(p)
        shown = {key: _show(value) for key, value in v.items()}
        answer = shown[ask.key]
        if ask.key == "y":
            expression = f"{_fraction(v['a'])} / {_fraction(v['b'])} * 100"
            sum_ = f"{shown['a']} ÷ {shown['b']} × 100"
        elif ask.key == "a":
            expression = f"{_fraction(v['y'])} * {_fraction(v['b'])} / 100"
            sum_ = f"{shown['y']} × {shown['b']} ÷ 100"
        else:
            expression = f"{_fraction(v['a'])} * 100 / {_fraction(v['y'])}"
            sum_ = f"{shown['a']} × 100 ÷ {shown['y']}"
        space = "" if ask.unit == "%" else " "
        if substitutes:
            working = f"{_EQUATION} = {sum_} = {answer}{space}{ask.unit}"
            hint = f"Use the equation {_EQUATION}."
        else:
            working = f"{_EQUATION}, so {ask.rearranged} = {sum_} = {answer}{space}{ask.unit}"
            hint = f"Use the equation {_EQUATION}, then rearrange it to make {ask.name} the subject."
        return {
            "prompt": ask.sentence.format(**shown) + ask.ending,
            "answer": {"value": answer, "unit": ask.unit},
            "verify": {"expression": expression},
            "mark_scheme": [f"M1 for {sum_}", f"A1 for {answer}"],
            "hint": hint,
            "explanation": working[0].upper() + working[1:] + ".",
            "exact": {"quantity": ask.kind},
            "relies_on": [_RESULT],
        }

    pattern = _pattern(ask.sentence + ask.ending)

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        given = {key: Fraction(text) for key, text in match.groupdict().items()}
        expected = _values(p)
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        value = item["answer"]["value"]
        if not re.fullmatch(_DECIMAL, value):
            return errors + [f"answer {value!r} is not a plain exact decimal"]
        full = {**given, ask.key: Fraction(value)}
        # percentage × theoretical = 100 × actual, in whole tenths of a gram, by adding only.
        percent = _hundredths(full["y"], 0)
        left = _times(percent, _hundredths(full["b"], 1))
        right = _times(100, _hundredths(full["a"], 1))
        if left != right:
            errors.append(f"answer {value!r} does not fit: percentage × theoretical is not "
                          "100 × actual")
        if not 0 < full["y"] <= 100 or full["a"] > full["b"]:
            errors.append("a yield above 100% is not a fair question")
        if item["answer"].get("unit") != ask.unit:
            errors.append(f"the answer's unit is not {ask.unit}")
        return errors

    leaf = _leaf(_TOPIC)
    kind = "substitute" if substitutes else "rearrange"
    return Template(
        id=f"{_TOPIC}-yield-find-{ask.name.replace(' ', '-')}",
        version=1,
        topic=_TOPIC,
        learning_point=f"{_TOPIC}-lp-yield-{kind}",
        type="numeric",
        difficulty=2 if substitutes else 3,
        expected_seconds=75 if substitutes else 100,
        marks=2,
        source_ref=f"DfE GCSE chemistry subject content {leaf['spec_ref'][0]}",
        citations=({**leaf["citations"][0], "supports": ["question"]},),
        params=(IntParam("percent", 10, 95, step=5), IntParam("theoretical", 4, 200, step=4)),
        rules=(),
        write=write,
        recheck=recheck,
        tags=("calculation", kind),
    )


_GRAMS = dict(unit="g", unit_words="grams (g)", kind="mass")
_DM3 = dict(unit="dm³", unit_words="cubic decimetres (dm³)", kind="volume")
_MOLES = dict(unit="mol", unit_words="moles (mol)", kind="amount")
_TENTHS = dict(step=1, places=1)

# Each relation, the unknowns it is asked for, and the results it relies on (all signed off).
_RELATIONS = (
    (Relation(
        slug="concentration-mass", topic="gcse-chemistry-7-3-5",
        result="gcse-chemistry-result-concentration-mass", quotient=True,
        y=Quantity("mass of solute", **_GRAMS),
        a=Quantity("concentration", "g/dm³", "grams per cubic decimetre (g/dm³)",
                   "mass_concentration", 2, 80),
        b=Quantity("volume of solution", low=1, high=29, **_DM3, **_TENTHS),
        ask_y=("A solution has a concentration of {a} g/dm³. Calculate the mass of solute in "
               "{b} dm³ of the solution."),
        ask_a=("{y} g of a solute is dissolved to make {b} dm³ of solution. Calculate the "
               "concentration of the solution."),
        ask_b=("A solution has a concentration of {a} g/dm³ and contains {y} g of solute. "
               "Calculate the volume of the solution."),
    ), ("y", "a", "b"), ()),
    (Relation(
        slug="moles-mass", topic="gcse-chemistry-7-3-2",
        result="gcse-chemistry-result-moles-mass", quotient=True,
        y=Quantity("mass", **_GRAMS),
        a=Quantity("amount in moles", low=1, high=29, **_MOLES, **_TENTHS),
        b=Quantity("relative formula mass", "", "", "ratio", 18, 160, 2),
        ask_y=("A sample contains {a} mol of a substance. The relative formula mass of the "
               "substance is {b}. Calculate the mass of the sample."),
        ask_a=("A sample of a substance has a mass of {y} g. The relative formula mass of the "
               "substance is {b}. Calculate the amount of the substance in the sample."),
        ask_b="",
    ), ("y", "a"), ()),
    (Relation(
        slug="gas-volume", topic="gcse-chemistry-7-4-1",
        result="gcse-chemistry-result-gas-volume",
        y=Quantity("volume of gas", **_DM3),
        a=Quantity("amount of gas", low=1, high=49, **_MOLES, **_TENTHS),
        b=Quantity("molar gas volume", low=24, high=24, **_DM3),
        ask_y=("The molar gas volume at room temperature and pressure is {b} dm³. Calculate "
               "the volume of {a} mol of a gas at room temperature and pressure."),
        ask_a=("The molar gas volume at room temperature and pressure is {b} dm³. A sample of "
               "a gas has a volume of {y} dm³ at room temperature and pressure. Calculate the "
               "amount of gas in the sample."),
        ask_b="",
    ), ("y", "a"), ("gcse-chemistry-result-molar-gas-volume",)),
    # Third batch (2026-12-10). Both given numbers have one decimal place, so the amount of
    # solute can have two; the smallest product is two tenths of five tenths, a tenth of a mole.
    (Relation(
        slug="concentration-moles", topic="gcse-chemistry-7-5-1",
        result="gcse-chemistry-result-concentration-moles", quotient=True,
        y=Quantity("amount of solute", **_MOLES),
        a=Quantity("concentration", "mol/dm³", "moles per cubic decimetre (mol/dm³)",
                   "concentration", 2, 19, **_TENTHS),
        b=Quantity("volume of solution", low=5, high=29, **_DM3, **_TENTHS),
        ask_y=("A solution has a concentration of {a} mol/dm³. Calculate the amount of solute "
               "in {b} dm³ of the solution."),
        ask_a=("{y} mol of a solute is dissolved to make {b} dm³ of solution. Calculate the "
               "concentration of the solution."),
        ask_b=("A solution has a concentration of {a} mol/dm³ and contains {y} mol of solute. "
               "Calculate the volume of the solution."),
    ), ("y", "a", "b"), ()),
)


def _source(rel: Relation, also: tuple) -> Source:
    leaf = _leaf(rel.topic)
    return Source("chemistry", leaf, ({**leaf["citations"][0], "supports": ["question"]},),
                  (rel.result, *also))


TEMPLATES = [_template(ask) for ask in _ASKS]
TEMPLATES += [_relation_template(rel, unknown, _source(rel, also))
              for rel, unknowns, also in _RELATIONS for unknown in unknowns]
