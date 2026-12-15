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
from dataclasses import dataclass, replace
from fractions import Fraction
from pathlib import Path

from app.templates.core import IntParam, Template

_REPO = Path(__file__).resolve().parents[4]
_TREE = _REPO / "content/topic-trees/gcse-physics-aqa.json"
_RESULTS = _REPO / "content/standard-results/gcse-physics.json"


@dataclass(frozen=True)
class Quantity:
    """One quantity in a relation: its name, unit and the numbers a question may use.

    ``places`` is 0 (whole numbers) or 1 (one decimal place). With one place, ``low``, ``high``
    and ``step`` count tenths, and whole numbers are left out so a value is never shown as 3.0.
    Values are exact fractions throughout."""

    name: str
    unit: str
    unit_words: str
    kind: str  # the quantity's name in the units checker (scripts/verify/exact/units.mjs)
    low: int = 1
    high: int = 1
    step: int = 1
    places: int = 0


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
    # Set where the leaf declares its learning points in the topic tree: an item must then
    # name one of them. Otherwise each relation gets a substitute and a rearrange point.
    learning_point: str = ""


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
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{_DECIMAL})")
    return re.compile(escaped)


# How a number is written: digits, then at most two decimal places with no trailing zero.
_DECIMAL = r"\d+(?:\.\d|\.\d[1-9])?"


def _show(value: Fraction) -> str:
    """An exact decimal with at most two places, no trailing zero and a leading digit."""
    hundredths = value * 100
    if hundredths.denominator != 1 or hundredths <= 0:
        raise ValueError(f"{value} does not end within two decimal places")
    whole, rest = divmod(hundredths.numerator, 100)
    return f"{whole}.{rest:02d}".rstrip("0").rstrip(".") if rest else str(whole)


def _fraction(value: Fraction) -> str:
    """The value for the engine, as a whole number or a fraction (never a decimal)."""
    return str(value.numerator) if value.denominator == 1 else f"({value.numerator}/{value.denominator})"


def _hundredths(value: Fraction, places: int) -> int:
    """The value as a whole number of tenths (places=1) or hundredths (places=2)."""
    scaled = value * 10 ** places
    if scaled.denominator != 1:
        raise ValueError(f"{value} has more than {places} decimal places")
    return scaled.numerator


def _param(q: Quantity) -> IntParam:
    exclude = tuple(v for v in range(q.low, q.high + 1, q.step) if v % 10 == 0) if q.places else ()
    return IntParam("x", q.low, q.high, exclude=exclude, step=q.step)


def _times(count: int, value: int) -> int:
    """count x value by repeated addition (no multiplication), for the recheck."""
    total = 0
    for _ in range(count):
        total += value
    return total


@dataclass(frozen=True)
class Source:
    """Where a relation's templates come from: the subject's name, the DfE leaf, the citations
    the items carry and the standard results they rely on."""

    subject: str
    leaf: dict
    citations: tuple
    relies_on: tuple


def _physics_source(rel: Relation) -> Source:
    leaf = _leaf(rel.topic)
    citations = ({**leaf["citations"][0], "supports": ["question"]},
                 _result(rel.result)["citations"][0])
    return Source("physics", leaf, citations, (rel.result,))


def _template(rel: Relation, unknown: str, source: Source | None = None) -> Template:
    src = source or _physics_source(rel)
    target: Quantity = getattr(rel, unknown)
    sentence: str = getattr(rel, f"ask_{unknown}")
    # A quantity with no unit (an efficiency) is answered as a plain decimal.
    ending = (f" Give your answer in {target.unit_words}." if target.unit
              else " Give your answer as a decimal.")
    measure = f" {target.unit}" if target.unit else ""
    forms = {
        "y": f"{rel.y.name} = {rel.a.name} × {rel.b.name}",
        "a": f"{rel.a.name} = {rel.y.name} ÷ {rel.b.name}",
        "b": f"{rel.b.name} = {rel.y.name} ÷ {rel.a.name}",
    }
    stated = "a" if rel.quotient else "y"  # the form the DfE gives
    equation = forms[stated]
    substitutes = unknown == stated

    def values(p: dict) -> dict:
        a = Fraction(p["a"], 10 ** rel.a.places)
        b = Fraction(p["b"], 10 ** rel.b.places)
        return {"a": a, "b": b, "y": a * b}

    def write(p: dict) -> dict:
        v = values(p)
        shown = {key: _show(value) for key, value in v.items()}
        answer = shown[unknown]
        if unknown == "y":
            expression = f"{_fraction(v['a'])} * {_fraction(v['b'])}"
            sum_ = f"{shown['a']} × {shown['b']}"
        else:
            divisor = "b" if unknown == "a" else "a"
            expression = f"{_fraction(v['y'])} / {_fraction(v[divisor])}"
            sum_ = f"{shown['y']} ÷ {shown[divisor]}"
        if substitutes:
            working = f"{equation} = {sum_} = {answer}{measure}"
            hint = f"Use the equation {equation}."
        else:
            working = f"{equation}, so {forms[unknown]} = {sum_} = {answer}{measure}"
            hint = f"Use the equation {equation}, then rearrange it to make {target.name} the subject."
        question = {
            "prompt": sentence.format(**shown) + ending,
            "answer": {"value": answer},
            "verify": {"expression": expression},
            "mark_scheme": [f"M1 for {sum_}", f"A1 for {answer}"],
            "hint": hint,
            "explanation": working[0].upper() + working[1:] + ".",
            "relies_on": list(src.relies_on),
        }
        if target.unit:  # the units checker confirms the unit measures this quantity
            question["answer"]["unit"] = target.unit
            question["exact"] = {"quantity": target.kind}
        return question

    pattern = _pattern(sentence + ending)

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        given = {key: Fraction(text) for key, text in match.groupdict().items()}
        expected = values(p)
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        # Work in whole tenths and hundredths, so the second method uses no fractions at all.
        if unknown == "y":
            product = _times(_hundredths(given["a"], 1), _hundredths(given["b"], 1))
            answer = Fraction(product, 100)
        else:
            divisor = given["b"] if unknown == "a" else given["a"]
            answer = given["y"] / divisor
            back = _times(_hundredths(divisor, 1), _hundredths(answer, 1))
            if back != _hundredths(given["y"], 2):
                errors.append("dividing and multiplying back do not agree")
        value = item["answer"]["value"]
        if not re.fullmatch(_DECIMAL, value) or Fraction(value) != answer:
            errors.append(f"answer {value!r} is not {answer}")
        if item["answer"].get("unit", "") != target.unit:
            errors.append(f"the answer's unit is not {target.unit}" if target.unit
                          else "the answer has a unit but an efficiency has none")
        return errors

    kind = "substitute" if substitutes else "rearrange"
    decimal = 1 if any(q.places for q in (rel.y, rel.a, rel.b)) else 0  # one step harder
    return Template(
        id=f"{rel.topic}-{rel.slug}-find-{target.name.replace(' ', '-')}",
        version=1,
        topic=rel.topic,
        learning_point=rel.learning_point or f"{rel.topic}-lp-{rel.slug}-{kind}",
        type="numeric",
        difficulty=(1 if substitutes else 2) + decimal,
        expected_seconds=60 if substitutes else 90,
        marks=2,
        source_ref=f"DfE GCSE {src.subject} subject content {src.leaf['spec_ref'][0]}",
        citations=src.citations,
        params=(replace(_param(rel.a), name="a"), replace(_param(rel.b), name="b")),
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

# One-decimal-place variants (2026-12-08): the same sentences with a small current, and springs.
_BY_SLUG = {rel.slug: rel for rel in RELATIONS}
_SMALL_CURRENT = Quantity("current", "A", "amperes (A)", "current", 1, 29, 1, places=1)
RELATIONS += (
    Relation(
        slug="spring", topic="gcse-physics-2-1-5",
        result="gcse-physics-result-spring-force",
        y=Quantity("force", "N", "newtons (N)", "force"),
        a=Quantity("extension", "m", "metres (m)", "length", 1, 9, 1, places=1),
        b=Quantity("spring constant", "N/m", "newtons per metre (N/m)", "spring_constant",
                   10, 200, 10),
        ask_y=("A spring has a spring constant of {b} N/m. Its extension is {a} m. "
               "Calculate the force exerted by the spring."),
        ask_a=("A spring has a spring constant of {b} N/m. It exerts a force of {y} N. "
               "Calculate the extension of the spring."),
        ask_b=("A spring exerts a force of {y} N when its extension is {a} m. "
               "Calculate the spring constant of the spring."),
    ),
    replace(_BY_SLUG["pd"], slug="pd-decimal", a=_SMALL_CURRENT),
    replace(_BY_SLUG["charge"], slug="charge-decimal", a=_SMALL_CURRENT),
)

# Sixth batch (2026-12-11, lead's go-ahead): the moment of a force, with the distance in tenths
# of a metre, and specific latent heat in kilojoules per kilogram. No material is named: a named
# material's specific latent heat is a fact that would need its own source.
RELATIONS += (
    Relation(
        slug="moment", topic="gcse-physics-2-4-1",
        result="gcse-physics-result-moment",
        y=Quantity("moment", "N m", "newton metres (N m)", "moment"),
        a=Quantity("force", "N", "newtons (N)", "force", 5, 60, 5),
        b=Quantity("distance", "m", "metres (m)", "length", 1, 9, 1, places=1),
        ask_y=("A force of {a} N acts at right angles to a spanner, {b} m from the pivot. "
               "Calculate the moment of the force about the pivot."),
        ask_a=("A force acts at right angles to a spanner, {b} m from the pivot. Its moment "
               "about the pivot is {y} N m. Calculate the force."),
        ask_b=("A force of {a} N acts at right angles to a spanner. Its moment about the pivot "
               "is {y} N m. Calculate the distance of the force from the pivot."),
    ),
    Relation(
        slug="latent-heat", topic="gcse-physics-8-4-2",
        result="gcse-physics-result-specific-latent-heat",
        y=Quantity("thermal energy", "kJ", "kilojoules (kJ)", "energy"),
        a=Quantity("mass", low=2, high=12, **_KG),
        b=Quantity("specific latent heat", "kJ/kg", "kilojoules per kilogram (kJ/kg)",
                   "specific_latent_heat", 50, 400, 10),
        ask_y=("A substance has a specific latent heat of {b} kJ/kg. Calculate the thermal "
               "energy needed to change the state of {a} kg of the substance, with no change "
               "in temperature."),
        ask_a=("A substance has a specific latent heat of {b} kJ/kg. {y} kJ of thermal energy "
               "changes the state of a sample of the substance, with no change in temperature. "
               "Calculate the mass of the sample."),
        ask_b=("{y} kJ of thermal energy changes the state of {a} kg of a substance, with no "
               "change in temperature. Calculate the specific latent heat of the substance."),
    ),
)

# Seventh batch (2026-12-15, lead's go-ahead): weight. The gravitational field strength is given
# as a number for "a planet": the value on a named planet is a fact that would need its own
# source, so no planet is named.
RELATIONS += (
    Relation(
        slug="weight", topic="gcse-physics-2-1-2",
        result="gcse-physics-result-gravity-force",
        y=Quantity("weight", "N", "newtons (N)", "weight"),
        a=Quantity("mass", low=2, high=60, step=2, **_KG),
        b=Quantity("gravitational field strength", "N/kg", "newtons per kilogram (N/kg)",
                   "gravitational_field_strength", 2, 25),
        ask_y=("The gravitational field strength at a planet's surface is {b} N/kg. Calculate "
               "the weight of an object of mass {a} kg there."),
        ask_a=("The gravitational field strength at a planet's surface is {b} N/kg. An object "
               "there has a weight of {y} N. Calculate the mass of the object."),
        ask_b=("An object of mass {a} kg has a weight of {y} N at a planet's surface. Calculate "
               "the gravitational field strength there."),
    ),
)

# Efficiency (2026-12-15, lead's go-ahead). The DfE gives the division, so finding the
# efficiency is the substitution. An efficiency is a decimal from one tenth to nine tenths with
# no unit; the input energy is a multiple of ten joules, so the output energy is a whole number.
RELATIONS += (
    Relation(
        slug="efficiency", topic="gcse-physics-1-2-4", quotient=True,
        result="gcse-physics-result-efficiency",
        learning_point="gcse-physics-1-2-4-lp-core",  # the leaf declares its learning points
        y=Quantity("output energy transfer", "J", "joules (J)", "energy"),
        a=Quantity("efficiency", "", "", "ratio", 1, 9, 1, places=1),
        b=Quantity("input energy transfer", "J", "joules (J)", "energy", 20, 500, 10),
        ask_a=("A machine has an input energy transfer of {b} J and an output energy transfer "
               "of {y} J. Calculate the efficiency of the machine."),
        ask_y=("A machine has an efficiency of {a}. Its input energy transfer is {b} J. "
               "Calculate the output energy transfer."),
        ask_b=("A machine has an efficiency of {a}. Its output energy transfer is {y} J. "
               "Calculate the input energy transfer."),
    ),
)

# Look-alike families (lead, 2026-12-11): one relation asked three ways reads alike, so its
# three templates share a family and the app does not serve them back to back.
_FAMILY = {"moment": "moment-three-ways", "latent-heat": "latent-heat-three-ways",
           "weight": "weight-three-ways", "efficiency": "efficiency-three-ways"}

TEMPLATES = [replace(_template(rel, unknown), look_alike=_FAMILY.get(rel.slug))
             for rel in RELATIONS for unknown in ("y", "a", "b")]
