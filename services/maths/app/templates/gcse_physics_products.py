"""GCSE Physics three-factor templates (S8): the DfE Appendix 1 equations y = a x b x c.

Decision 0014: built from the DfE subject content only (Open Government Licence v3.0); no AQA
document is read or cited. Each relation gives four templates: find y (substitute) and find a,
b or c (rearrange). Every parameter is at least 1 in its own unit (whole numbers, or tenths for
a factor given to one decimal place), and y is always their product, so nothing is ever
divided by zero.

Nothing is ever rounded. Values are exact fractions; at most two factors may be given to one
decimal place, so the product always ends within two decimal places, and a relation that could
need more is refused when it is declared.

The answer is checked twice: by the maths engine (the item's ``verify`` expression) and by
``recheck``, which reads the numbers back out of the question text and works the answer out again
by a different route: in whole tenths and hundredths, by repeated addition, or by division
checked by multiplying back.
"""

import re
from dataclasses import dataclass, replace

from fractions import Fraction

from app.templates.core import Template
from app.templates.gcse_physics import (
    Quantity, Source, _fraction, _leaf, _param, _result, _show, _times,
)

_KEYS = ("y", "a", "b", "c")
_WHOLE = r"[1-9]\d*"
# A plain exact decimal: a leading digit, no leading zeros, at most two places, no trailing zero.
_PLAIN = r"(?:0|[1-9]\d*)(?:\.\d|\.\d[1-9])?"
# The largest product a relation may reach, counted in its smallest shown unit.
_LARGEST = 5_000_000


@dataclass(frozen=True)
class Product:
    """y = a x b x c, with one question sentence for each unknown ({y}, {a}, {b}, {c} are the
    numbers). ``family`` is the look-alike family the four templates share."""

    slug: str
    topic: str
    result: str
    family: str
    y: Quantity
    a: Quantity
    b: Quantity
    c: Quantity
    ask: dict

    def __post_init__(self):
        factors = (self.a, self.b, self.c)
        if self.y.places:
            raise ValueError(f"{self.slug}: the product's decimal places come from its factors")
        if any(q.places not in (0, 1) for q in factors) or self.places > 2:
            raise ValueError(f"{self.slug}: the product must end within two decimal places")
        if self.a.high * self.b.high * self.c.high > _LARGEST:
            raise ValueError(f"{self.slug}: the product is too large")

    @property
    def places(self) -> int:
        """How many decimal places the product can have: one for each decimal factor."""
        return self.a.places + self.b.places + self.c.places

    def scale(self, key: str) -> int:
        """How many of a quantity's smallest shown unit make one (1, 10 or 100)."""
        return 10 ** (self.places if key == "y" else getattr(self, key).places)


def _source(rel: Product) -> Source:
    leaf = _leaf(rel.topic)
    citations = ({**leaf["citations"][0], "supports": ["question"]},
                 _result(rel.result)["citations"][0])
    return Source("physics", leaf, citations, (rel.result,))


def _written(rel: Product, key: str) -> str:
    """How a quantity's number must be written: whole, or a plain exact decimal."""
    return _PLAIN if rel.scale(key) > 1 else _WHOLE


def _pattern(rel: Product, sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its numbers back."""
    escaped = re.escape(sentence)
    for key in _KEYS:
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{_written(rel, key)})")
    return re.compile(escaped)


def _units(rel: Product, key: str, text: str) -> int:
    """A written number as a whole count of its quantity's smallest shown unit."""
    scaled = Fraction(text) * rel.scale(key)
    if scaled.denominator != 1 or scaled <= 0:
        raise ValueError(f"{text} has too many decimal places")
    return scaled.numerator


def _template(rel: Product, unknown: str) -> Template:
    src = _source(rel)
    target: Quantity = getattr(rel, unknown)
    names = {key: getattr(rel, key).name for key in _KEYS}
    others = [key for key in ("a", "b", "c") if key != unknown]
    ending = f" Give your answer in {target.unit_words}."
    sentence = rel.ask[unknown] + ending
    equation = f"{names['y']} = {names['a']} × {names['b']} × {names['c']}"
    substitutes = unknown == "y"

    def values(p: dict) -> dict:
        v = {key: Fraction(p[key], rel.scale(key)) for key in ("a", "b", "c")}
        return {**v, "y": v["a"] * v["b"] * v["c"]}

    def write(p: dict) -> dict:
        exact = values(p)
        v = {key: _show(value) for key, value in exact.items()}
        e = {key: _fraction(value) for key, value in exact.items()}
        answer = v[unknown]
        if substitutes:
            expression = f"{e['a']} * {e['b']} * {e['c']}"
            sum_ = f"{v['a']} × {v['b']} × {v['c']}"
            working = f"{equation} = {sum_} = {answer} {target.unit}"
            hint = f"Use the equation {equation}."
        else:
            first, second = others
            expression = f"{e['y']} / ({e[first]} * {e[second]})"
            sum_ = f"{v['y']} ÷ ({v[first]} × {v[second]})"
            form = f"{names[unknown]} = {names['y']} ÷ ({names[first]} × {names[second]})"
            working = f"{equation}, so {form} = {sum_} = {answer} {target.unit}"
            hint = f"Use the equation {equation}, then rearrange it to make {target.name} the subject."
        return {
            "prompt": sentence.format(**v),
            "answer": {"value": answer, "unit": target.unit},
            "verify": {"expression": expression},
            "mark_scheme": [f"M1 for {sum_}", f"A1 for {answer}"],
            "hint": hint,
            "explanation": working[0].upper() + working[1:] + ".",
            "exact": {"quantity": target.kind},
            "relies_on": list(src.relies_on),
        }

    pattern = _pattern(rel, sentence)

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        # Work in whole tenths and hundredths, so the second method uses no fractions.
        given = {key: _units(rel, key, text) for key, text in match.groupdict().items()}
        expected = {key: value * rel.scale(key) for key, value in values(p).items()}
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        if substitutes:
            answer = _times(_times(given["a"], given["b"]), given["c"])
        else:
            divisor = _times(given[others[0]], given[others[1]])
            answer, left_over = divmod(given["y"], divisor)
            if left_over or _times(divisor, answer) != given["y"]:
                errors.append("dividing and multiplying back do not agree")
        value = item["answer"]["value"]
        if (not re.fullmatch(_written(rel, unknown), value)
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
        difficulty=(1 if substitutes else 2) + (1 if rel.places else 0),  # decimals: a step harder
        expected_seconds=75 if substitutes else 120,
        marks=2,
        source_ref=f"DfE GCSE {src.subject} subject content {src.leaf['spec_ref'][0]}",
        citations=src.citations,
        params=tuple(replace(_param(q), name=key)
                     for key, q in (("a", rel.a), ("b", rel.b), ("c", rel.c))),
        rules=(),
        write=write,
        recheck=recheck,
        tags=("calculation", kind),
        look_alike=rel.family,
    )


# The gravitational field strength is given as a number for "a planet": the value on a named
# planet is a fact that would need its own source, so no planet is named (lead, 2026-12-15).
PRODUCTS = (
    Product(
        slug="gpe", topic="gcse-physics-1-1-1",
        result="gcse-physics-result-gravitational-potential-energy",
        family="gpe-four-ways",
        y=Quantity("gravitational potential energy", "J", "joules (J)", "energy"),
        a=Quantity("mass", "kg", "kilograms (kg)", "mass", 2, 20, 2),
        b=Quantity("height", "m", "metres (m)", "length", 2, 12),
        c=Quantity("gravitational field strength", "N/kg", "newtons per kilogram (N/kg)",
                   "gravitational_field_strength", 2, 20, 2),
        ask={
            "y": ("On a planet, an object of mass {a} kg is raised through a height of {b} m. "
                  "The gravitational field strength is {c} N/kg. Calculate the gravitational "
                  "potential energy gained by the object."),
            "a": ("On a planet, an object gains {y} J of gravitational potential energy when "
                  "it is raised through a height of {b} m. The gravitational field strength "
                  "is {c} N/kg. Calculate the mass of the object."),
            "b": ("On a planet, an object of mass {a} kg gains {y} J of gravitational "
                  "potential energy when it is raised. The gravitational field strength is "
                  "{c} N/kg. Calculate the height the object is raised through."),
            "c": ("On a planet, an object of mass {a} kg gains {y} J of gravitational "
                  "potential energy when it is raised through a height of {b} m. Calculate "
                  "the gravitational field strength."),
        },
    ),
    # No material is named: a named material's specific heat capacity is a fact that would
    # need its own source.
    Product(
        slug="heat-capacity", topic="gcse-physics-8-4-2",
        result="gcse-physics-result-specific-heat-capacity",
        family="heat-capacity-four-ways",
        y=Quantity("change in thermal energy", "J", "joules (J)", "energy"),
        a=Quantity("mass", "kg", "kilograms (kg)", "mass", 2, 10),
        b=Quantity("specific heat capacity", "J/kg °C",
                   "joules per kilogram per degree Celsius (J/kg °C)",
                   "specific_heat_capacity", 100, 900, 100),
        c=Quantity("change in temperature", "°C", "degrees Celsius (°C)", "temperature",
                   5, 30, 5),
        ask={
            "y": ("A block has a mass of {a} kg. The specific heat capacity of its material "
                  "is {b} J/kg °C. Calculate the change in thermal energy of the block when "
                  "its temperature rises by {c} °C."),
            "a": ("The specific heat capacity of a block's material is {b} J/kg °C. The "
                  "thermal energy of the block changes by {y} J when its temperature rises "
                  "by {c} °C. Calculate the mass of the block."),
            "b": ("A block has a mass of {a} kg. Its thermal energy changes by {y} J when "
                  "its temperature rises by {c} °C. Calculate the specific heat capacity of "
                  "the block's material."),
            "c": ("A block has a mass of {a} kg. The specific heat capacity of its material "
                  "is {b} J/kg °C. The thermal energy of the block changes by {y} J. "
                  "Calculate the change in temperature of the block."),
        },
    ),
    # Higher tier (the leaf says so). The equation holds only for a conductor at right angles
    # to the field, so every question says so. The flux density and the length are in tenths
    # (lead ruling 2026-12-15: sizes a school experiment could have).
    Product(
        slug="conductor", topic="gcse-physics-7-2-4",
        result="gcse-physics-result-force-on-conductor",
        family="conductor-four-ways",
        y=Quantity("force", "N", "newtons (N)", "force"),
        a=Quantity("magnetic flux density", "T", "tesla (T)", "magnetic_flux_density",
                   1, 9, 1, places=1),
        b=Quantity("current", "A", "amperes (A)", "current", 2, 10),
        c=Quantity("length", "m", "metres (m)", "length", 1, 9, 1, places=1),
        ask={
            "y": ("A wire carries a current at right angles to a magnetic field. The magnetic "
                  "flux density is {a} T, the current is {b} A and the length of wire in the "
                  "field is {c} m. Calculate the force on the wire."),
            "a": ("A wire carries a current of {b} A at right angles to a magnetic field. The "
                  "length of wire in the field is {c} m and the force on the wire is {y} N. "
                  "Calculate the magnetic flux density."),
            "b": ("A wire carries a current at right angles to a magnetic field of magnetic "
                  "flux density {a} T. The length of wire in the field is {c} m and the force "
                  "on the wire is {y} N. Calculate the current in the wire."),
            "c": ("A wire carries a current of {b} A at right angles to a magnetic field of "
                  "magnetic flux density {a} T. The force on the wire is {y} N. Calculate the "
                  "length of wire in the field."),
        },
    ),
    # Higher tier and separate science only (the leaf says so). No liquid and no planet is
    # named: a liquid's density and a planet's field strength are facts that would each need
    # their own source, so both are given as numbers.
    Product(
        slug="liquid-pressure", topic="gcse-physics-2-5-3",
        result="gcse-physics-result-liquid-column-pressure",
        family="liquid-pressure-four-ways",
        y=Quantity("pressure", "Pa", "pascals (Pa)", "pressure"),
        a=Quantity("height", "m", "metres (m)", "length", 2, 12),
        b=Quantity("density", "kg/m³", "kilograms per cubic metre (kg/m³)", "density",
                   800, 1300, 100),
        c=Quantity("gravitational field strength", "N/kg", "newtons per kilogram (N/kg)",
                   "gravitational_field_strength", 2, 20, 2),
        ask={
            "y": ("On a planet, a column of liquid is {a} m high. The density of the liquid is "
                  "{b} kg/m³ and the gravitational field strength is {c} N/kg. Calculate the "
                  "pressure due to the column of liquid."),
            "a": ("On a planet, the pressure due to a column of liquid is {y} Pa. The density "
                  "of the liquid is {b} kg/m³ and the gravitational field strength is {c} "
                  "N/kg. Calculate the height of the column."),
            "b": ("On a planet, the pressure due to a column of liquid {a} m high is {y} Pa. "
                  "The gravitational field strength is {c} N/kg. Calculate the density of the "
                  "liquid."),
            "c": ("On a planet, the pressure due to a column of liquid {a} m high is {y} Pa. "
                  "The density of the liquid is {b} kg/m³. Calculate the gravitational field "
                  "strength."),
        },
    ),
)

TEMPLATES = [_template(rel, unknown) for rel in PRODUCTS for unknown in _KEYS]
