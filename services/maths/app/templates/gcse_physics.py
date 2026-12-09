"""GCSE Physics calculation templates (S8): the DfE Appendix 1 equations of the form y = a x b.

Decision 0014: built from the DfE subject content only (Open Government Licence v3.0); no AQA
document is read or cited. Each relation gives three templates: find y (substitute), find a and
find b (rearrange). Every parameter is a whole number of at least 1, so every answer is an exact
whole number and nothing is ever divided by zero.

The answer is checked twice: by the maths engine (the item's ``verify`` expression) and by
``recheck``, which reads the numbers back out of the question text and works the answer out again
with exact fractions by a different route (repeated addition, or division checked by multiplying
back).
"""

import json
import re
from dataclasses import dataclass
from fractions import Fraction
from pathlib import Path

from app.templates.core import IntParam, Template

_REPO = Path(__file__).resolve().parents[4]
_TREE = _REPO / "content/topic-trees/gcse-physics-aqa.json"
_RESULTS = _REPO / "content/standard-results/gcse-physics.json"


@dataclass(frozen=True)
class Quantity:
    """One quantity in a relation: its name, unit and the whole numbers a question may use."""

    name: str
    unit: str
    unit_words: str
    kind: str  # the quantity's name in the units checker (scripts/verify/exact/units.mjs)
    low: int = 1
    high: int = 1
    step: int = 1


@dataclass(frozen=True)
class Relation:
    """y = a x b, with one question sentence for each unknown ({y}, {a}, {b} are the numbers).

    The numbers are always a, b and their product y; ``quotient`` only changes which form of
    the relation the explanation starts from."""

    slug: str
    topic: str
    result: str
    y: Quantity
    a: Quantity
    b: Quantity
    ask_y: str
    ask_a: str
    ask_b: str
    # True where the DfE writes the relation as a = y ÷ b (power = work done ÷ time): then
    # finding a is the substitution, and y and b are the rearrangements.
    quotient: bool = False


def _leaf(topic: str) -> dict:
    def leaves(nodes):
        for node in nodes:
            yield from leaves(node["children"]) if "children" in node else [node]

    return next(n for n in leaves(json.loads(_TREE.read_text())["topics"]) if n["id"] == topic)


def _result(result_id: str) -> dict:
    results = json.loads(_RESULTS.read_text())["results"]
    return next(r for r in results if r["id"] == result_id)


def _pattern(sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its numbers back."""
    escaped = re.escape(sentence)
    for key in ("y", "a", "b"):
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>\d+)")
    return re.compile(escaped)


def _times(count: int, value: int) -> int:
    """count x value by repeated addition (no multiplication), for the recheck."""
    total = 0
    for _ in range(count):
        total += value
    return total


def _template(rel: Relation, unknown: str) -> Template:
    target: Quantity = getattr(rel, unknown)
    sentence: str = getattr(rel, f"ask_{unknown}")
    ending = f" Give your answer in {target.unit_words}."
    forms = {
        "y": f"{rel.y.name} = {rel.a.name} × {rel.b.name}",
        "a": f"{rel.a.name} = {rel.y.name} ÷ {rel.b.name}",
        "b": f"{rel.b.name} = {rel.y.name} ÷ {rel.a.name}",
    }
    stated = "a" if rel.quotient else "y"  # the form the DfE gives
    equation = forms[stated]
    substitutes = unknown == stated

    def values(p: dict) -> dict:
        return {"a": p["a"], "b": p["b"], "y": p["a"] * p["b"]}

    def write(p: dict) -> dict:
        v = values(p)
        answer = v[unknown]
        if unknown == "y":
            expression, sum_ = f"{v['a']} * {v['b']}", f"{v['a']} × {v['b']}"
        else:
            divisor = v["b"] if unknown == "a" else v["a"]
            expression, sum_ = f"{v['y']} / {divisor}", f"{v['y']} ÷ {divisor}"
        if substitutes:
            working = f"{equation} = {sum_} = {answer} {target.unit}"
            hint = f"Use the equation {equation}."
        else:
            working = f"{equation}, so {forms[unknown]} = {sum_} = {answer} {target.unit}"
            hint = f"Use the equation {equation}, then rearrange it to make {target.name} the subject."
        return {
            "prompt": sentence.format(**v) + ending,
            "answer": {"value": str(answer), "unit": target.unit},
            "verify": {"expression": expression},
            "mark_scheme": [f"M1 for {sum_}", f"A1 for {answer}"],
            "hint": hint,
            "explanation": working[0].upper() + working[1:] + ".",
            "exact": {"quantity": target.kind},
            "relies_on": [rel.result],
        }

    pattern = _pattern(sentence + ending)

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        given = {key: int(text) for key, text in match.groupdict().items()}
        expected = values(p)
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        if unknown == "y":
            answer = Fraction(_times(given["a"], given["b"]))
        else:
            divisor = given["b"] if unknown == "a" else given["a"]
            answer = Fraction(given["y"], divisor)
            if _times(divisor, answer.numerator) != given["y"] * answer.denominator:
                errors.append("dividing and multiplying back do not agree")
        value = item["answer"]["value"]
        if not re.fullmatch(r"\d+", value) or Fraction(value) != answer:
            errors.append(f"answer {value!r} is not {answer}")
        if item["answer"].get("unit") != target.unit:
            errors.append(f"the answer's unit is not {target.unit}")
        return errors

    leaf = _leaf(rel.topic)
    result = _result(rel.result)
    kind = "substitute" if substitutes else "rearrange"
    return Template(
        id=f"{rel.topic}-{rel.slug}-find-{target.name.replace(' ', '-')}",
        version=1,
        topic=rel.topic,
        learning_point=f"{rel.topic}-lp-{rel.slug}-{kind}",
        type="numeric",
        difficulty=1 if substitutes else 2,
        expected_seconds=60 if substitutes else 90,
        marks=2,
        source_ref=f"DfE GCSE physics subject content {leaf['spec_ref'][0]}",
        citations=({**leaf["citations"][0], "supports": ["question"]}, result["citations"][0]),
        params=(IntParam("a", rel.a.low, rel.a.high, step=rel.a.step),
                IntParam("b", rel.b.low, rel.b.high, step=rel.b.step)),
        rules=(),
        write=write,
        recheck=recheck,
        tags=("calculation", kind),
    )


_KG = dict(unit="kg", unit_words="kilograms (kg)", kind="mass")
_M_PER_S = dict(unit="m/s", unit_words="metres per second (m/s)")
_METRES = dict(unit="m", unit_words="metres (m)", kind="length")
_AMPS = dict(unit="A", unit_words="amperes (A)", kind="current")
_VOLTS = dict(unit="V", unit_words="volts (V)", kind="potential_difference")

RELATIONS = (
    Relation(
        slug="newton2", topic="gcse-physics-3-2-2",
        result="gcse-physics-result-force-mass-acceleration",
        y=Quantity("force", "N", "newtons (N)", "force"),
        a=Quantity("mass", low=2, high=40, **_KG),
        b=Quantity("acceleration", "m/s²", "metres per second squared (m/s²)", "acceleration", 2, 9),
        ask_y=("The resultant force on a trolley of mass {a} kg makes it accelerate at "
               "{b} m/s². Calculate the resultant force."),
        ask_a=("A resultant force of {y} N makes a trolley accelerate at {b} m/s². "
               "Calculate the mass of the trolley."),
        ask_b=("A resultant force of {y} N acts on a trolley of mass {a} kg. "
               "Calculate the acceleration of the trolley."),
    ),
    Relation(
        slug="momentum", topic="gcse-physics-3-2-5",
        result="gcse-physics-result-momentum",
        y=Quantity("momentum", "kg m/s", "kilogram metres per second (kg m/s)", "momentum"),
        a=Quantity("mass", low=2, high=40, **_KG),
        b=Quantity("velocity", kind="velocity", low=2, high=9, **_M_PER_S),
        ask_y=("A trolley of mass {a} kg moves with a velocity of {b} m/s. "
               "Calculate the momentum of the trolley."),
        ask_a=("A trolley moving with a velocity of {b} m/s has a momentum of {y} kg m/s. "
               "Calculate the mass of the trolley."),
        ask_b=("A trolley of mass {a} kg has a momentum of {y} kg m/s. "
               "Calculate the velocity of the trolley."),
    ),
    Relation(
        slug="speed", topic="gcse-physics-3-4-4",
        result="gcse-physics-result-distance-speed-time",
        y=Quantity("distance travelled", **_METRES),
        a=Quantity("speed", kind="speed", low=2, high=12, **_M_PER_S),
        b=Quantity("time", "s", "seconds (s)", "time", 5, 120, 5),
        ask_y=("A cyclist travels at a steady speed of {a} m/s for {b} s. "
               "Calculate the distance travelled."),
        ask_a=("A cyclist travels {y} m in {b} s at a steady speed. "
               "Calculate the speed of the cyclist."),
        ask_b=("A cyclist travels {y} m at a steady speed of {a} m/s. "
               "Calculate the time taken."),
    ),
    Relation(
        slug="wave", topic="gcse-physics-4-3-1",
        result="gcse-physics-result-wave-speed",
        y=Quantity("wave speed", kind="speed", **_M_PER_S),
        a=Quantity("frequency", "Hz", "hertz (Hz)", "frequency", 2, 60),
        b=Quantity("wavelength", low=2, high=9, **_METRES),
        ask_y=("A wave has a frequency of {a} Hz and a wavelength of {b} m. "
               "Calculate the wave speed."),
        ask_a=("A wave travels at {y} m/s and has a wavelength of {b} m. "
               "Calculate the frequency of the wave."),
        ask_b=("A wave travels at {y} m/s and has a frequency of {a} Hz. "
               "Calculate the wavelength of the wave."),
    ),
    Relation(
        slug="work", topic="gcse-physics-2-2-1",
        result="gcse-physics-result-work-done",
        y=Quantity("work done", "J", "joules (J)", "work"),
        a=Quantity("force", "N", "newtons (N)", "force", 2, 50),
        b=Quantity("distance", low=2, high=20, **_METRES),
        ask_y=("A force of {a} N moves a box {b} m along the line of action of the force. "
               "Calculate the work done."),
        ask_a=("A force moves a box {b} m along the line of action of the force. "
               "The work done is {y} J. Calculate the force."),
        ask_b=("A force of {a} N moves a box along the line of action of the force. "
               "The work done is {y} J. Calculate the distance moved."),
    ),
    Relation(
        slug="charge", topic="gcse-physics-6-1-1",
        result="gcse-physics-result-charge-flow",
        y=Quantity("charge flow", "C", "coulombs (C)", "charge"),
        a=Quantity("current", low=2, high=12, **_AMPS),
        b=Quantity("time", "s", "seconds (s)", "time", 5, 120, 5),
        ask_y=("A current of {a} A flows in a circuit for {b} s. Calculate the charge flow."),
        ask_a=("A charge of {y} C flows in a circuit in {b} s. Calculate the current."),
        ask_b=("A current of {a} A flows in a circuit until the charge flow is {y} C. "
               "Calculate the time taken."),
    ),
    Relation(
        slug="pd", topic="gcse-physics-6-1-2",
        result="gcse-physics-result-potential-difference",
        y=Quantity("potential difference", **_VOLTS),
        a=Quantity("current", low=2, high=12, **_AMPS),
        b=Quantity("resistance", "Ω", "ohms (Ω)", "resistance", 2, 50),
        ask_y=("A current of {a} A flows through a resistor of resistance {b} Ω. "
               "Calculate the potential difference across the resistor."),
        ask_a=("The potential difference across a resistor of resistance {b} Ω is {y} V. "
               "Calculate the current through the resistor."),
        ask_b=("A current of {a} A flows through a resistor. The potential difference across "
               "the resistor is {y} V. Calculate the resistance of the resistor."),
    ),
    Relation(
        slug="electrical-power", topic="gcse-physics-6-4-1",
        result="gcse-physics-result-electrical-power",
        y=Quantity("power", "W", "watts (W)", "power"),
        a=Quantity("potential difference", low=2, high=24, **_VOLTS),
        b=Quantity("current", low=2, high=12, **_AMPS),
        ask_y=("The potential difference across a lamp is {a} V and the current through it "
               "is {b} A. Calculate the power of the lamp."),
        ask_a=("A lamp has a power of {y} W. The current through the lamp is {b} A. "
               "Calculate the potential difference across the lamp."),
        ask_b=("A lamp has a power of {y} W. The potential difference across the lamp is "
               "{a} V. Calculate the current through the lamp."),
    ),
    Relation(
        slug="energy-power-time", topic="gcse-physics-6-4-1",
        result="gcse-physics-result-energy-transferred",
        y=Quantity("energy transferred", "J", "joules (J)", "energy"),
        a=Quantity("power", "W", "watts (W)", "power", 5, 100, 5),
        b=Quantity("time", "s", "seconds (s)", "time", 2, 30),
        ask_y=("A heater has a power of {a} W. It is switched on for {b} s. "
               "Calculate the energy transferred."),
        ask_a=("A heater transfers {y} J of energy in {b} s. "
               "Calculate the power of the heater."),
        ask_b=("A heater with a power of {a} W transfers {y} J of energy. "
               "Calculate the time taken."),
    ),
    Relation(
        slug="power", topic="gcse-physics-1-1-3", quotient=True,
        result="gcse-physics-result-power-work-time",
        y=Quantity("work done", "J", "joules (J)", "work"),
        a=Quantity("power", "W", "watts (W)", "power", 5, 100, 5),
        b=Quantity("time", "s", "seconds (s)", "time", 2, 30),
        ask_a="A motor does {y} J of work in {b} s. Calculate the power of the motor.",
        ask_y=("A motor has a power of {a} W. Calculate the work done by the motor in "
               "{b} s."),
        ask_b=("A motor with a power of {a} W does {y} J of work. "
               "Calculate the time taken."),
    ),
    Relation(
        slug="acceleration", topic="gcse-physics-3-4-4", quotient=True,
        result="gcse-physics-result-acceleration",
        y=Quantity("change in velocity", kind="velocity", **_M_PER_S),
        a=Quantity("acceleration", "m/s²", "metres per second squared (m/s²)", "acceleration", 2, 9),
        b=Quantity("time", "s", "seconds (s)", "time", 2, 20),
        ask_a=("The velocity of a car changes by {y} m/s in {b} s. "
               "Calculate the acceleration of the car."),
        ask_y=("A car accelerates at {a} m/s² for {b} s. "
               "Calculate the change in velocity of the car."),
        ask_b=("A car accelerates at {a} m/s². Its velocity changes by {y} m/s. "
               "Calculate the time taken."),
    ),
    Relation(
        slug="density", topic="gcse-physics-8-4-1", quotient=True,
        result="gcse-physics-result-density",
        y=Quantity("mass", **_KG),
        a=Quantity("density", "kg/m³", "kilograms per cubic metre (kg/m³)", "density", 500, 1200, 50),
        b=Quantity("volume", "m³", "cubic metres (m³)", "volume", 2, 4),
        ask_a=("A block has a mass of {y} kg and a volume of {b} m³. "
               "Calculate the density of the block."),
        ask_y=("A block has a density of {a} kg/m³ and a volume of {b} m³. "
               "Calculate the mass of the block."),
        ask_b=("A block has a density of {a} kg/m³ and a mass of {y} kg. "
               "Calculate the volume of the block."),
    ),
    Relation(
        slug="pressure", topic="gcse-physics-2-3-1", quotient=True,
        result="gcse-physics-result-pressure",
        y=Quantity("force", "N", "newtons (N)", "force"),
        a=Quantity("pressure", "Pa", "pascals (Pa)", "pressure", 5, 200, 5),
        b=Quantity("area", "m²", "square metres (m²)", "area", 2, 20),
        ask_a=("A force of {y} N acts at right angles to a surface of area {b} m². "
               "Calculate the pressure on the surface."),
        ask_y=("The pressure on a surface of area {b} m² is {a} Pa. "
               "Calculate the force acting at right angles to the surface."),
        ask_b=("A force of {y} N acts at right angles to a surface. The pressure on the "
               "surface is {a} Pa. Calculate the area of the surface."),
    ),
    Relation(
        slug="energy-charge-pd", topic="gcse-physics-6-6-1",
        result="gcse-physics-result-energy-transferred",
        y=Quantity("energy transferred", "J", "joules (J)", "energy"),
        a=Quantity("charge flow", "C", "coulombs (C)", "charge", 2, 50),
        b=Quantity("potential difference", low=2, high=24, **_VOLTS),
        ask_y=("A charge of {a} C flows through a lamp. The potential difference across the "
               "lamp is {b} V. Calculate the energy transferred."),
        ask_a=("A lamp transfers {y} J of energy. The potential difference across the lamp "
               "is {b} V. Calculate the charge flow through the lamp."),
        ask_b=("A lamp transfers {y} J of energy when a charge of {a} C flows through it. "
               "Calculate the potential difference across the lamp."),
    ),
)

TEMPLATES = [_template(rel, unknown) for rel in RELATIONS for unknown in ("y", "a", "b")]
