"""GCSE Physics uniform-acceleration templates (S8): the DfE Appendix 1 equation
final velocity² − initial velocity² = 2 x acceleration x distance.

Decision 0014: built from the DfE subject content only (Open Government Licence v3.0); no AQA
document is read or cited. Two families: an object that starts from rest, and one that is
already moving and speeds up (never one that slows down: braking is a later piece of work).
Each asks for the acceleration, the distance or the final velocity.

Nothing is ever rounded. The velocities and the acceleration are drawn as whole numbers and the
distance is worked out from them; a draw is allowed only if the distance is a whole number of
metres within the family's range. So when the final velocity is the unknown its square root is
exact by construction, and only the positive root is asked for.

The answer is checked twice: by the maths engine (the item's ``verify`` expression) and by
``recheck``, which reads the numbers back out of the question text and works in whole numbers
by a different route: repeated addition, division checked by multiplying back, and for the
root a search through the allowed velocities for the one whose square fits.
"""

import re
from dataclasses import dataclass

from app.templates.core import IntParam, Rule, Template
from app.templates.gcse_physics import Source, _leaf, _result, _times

_WHOLE = r"[1-9]\d*"
_EQUATION = "final velocity² − initial velocity² = 2 × acceleration × distance"
# What each unknown is called, its unit, how the unit is said and its name in the units checker.
_ASKED = {
    "a": ("acceleration", "m/s²", "metres per second squared (m/s²)", "acceleration"),
    "s": ("distance", "m", "metres (m)", "length"),
    "v": ("final velocity", "m/s", "metres per second (m/s)", "velocity"),
}
# The most raw draws a family may have: each is looked at once when it is declared.
_MOST = 5000
_FEWEST = 20


@dataclass(frozen=True)
class Motion:
    """One family of questions. ``moving`` is False for an object that starts from rest: its
    questions say so and never show a zero. Velocities are in metres per second, the
    acceleration in metres per second squared and the distance in metres."""

    slug: str
    topic: str
    result: str
    family: str
    moving: bool
    ask: dict
    thing: str = "car"  # what moves, as the questions call it
    top_velocity: int = 20
    top_acceleration: int = 5
    low_distance: int = 4
    top_distance: int = 200

    def __post_init__(self):
        raw = len(self.params()[0].values()) if self.moving else 1
        raw *= self.top_velocity * self.top_acceleration
        if raw > _MOST:
            raise ValueError(f"{self.slug}: too many possible questions to check")
        for unknown in _ASKED:
            if len(self.draws(unknown)) < _FEWEST:
                raise ValueError(f"{self.slug}: too few allowed questions when finding {unknown}")

    def params(self) -> tuple:
        """The whole-number parameters: u (only when already moving), v and a."""
        start = (IntParam("u", 2, 10),) if self.moving else ()
        return start + (IntParam("v", 3, self.top_velocity),
                        IntParam("a", 1, self.top_acceleration))

    def distance(self, p: dict) -> int | None:
        """The distance for one draw, or None if it is not a whole number of metres."""
        u = p.get("u", 0)
        change = p["v"] * p["v"] - u * u
        if change <= 0 or change % (2 * p["a"]):
            return None
        return change // (2 * p["a"])

    def allows(self, p: dict, unknown: str) -> bool:
        """A draw is allowed if the object speeds up by an obvious amount, the distance is a
        whole number in range, and the answer is not 2 (which every hint shows)."""
        if self.moving and p["v"] - p["u"] < 2:
            return False
        s = self.distance(p)
        if s is None or not self.low_distance <= s <= self.top_distance:
            return False
        return {"a": p["a"], "s": s, "v": p["v"]}[unknown] != 2

    def draws(self, unknown: str) -> list[dict]:
        """Every allowed draw for one unknown (a short, finite list)."""
        found = [{}]
        for param in self.params():
            found = [{**p, param.name: value} for p in found for value in param.values()]
        return [p for p in found if self.allows(p, unknown)]


def _source(rel: Motion) -> Source:
    leaf = _leaf(rel.topic)
    citations = ({**leaf["citations"][0], "supports": ["question"]},
                 _result(rel.result)["citations"][0])
    return Source("physics", leaf, citations, (rel.result,))


def _pattern(sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its whole numbers back."""
    escaped = re.escape(sentence)
    for key in ("u", "v", "a", "s"):
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{_WHOLE})")
    return re.compile(escaped)


def _template(rel: Motion, unknown: str) -> Template:
    src = _source(rel)
    name, unit, unit_words, kind = _ASKED[unknown]
    sentence = rel.ask[unknown] + f" Give your answer in {unit_words}."
    rest = f"The {rel.thing} starts from rest, so initial velocity² is 0 and "

    def values(p: dict) -> dict:
        return {"u": p.get("u", 0), "v": p["v"], "a": p["a"], "s": rel.distance(p)}

    def write(p: dict) -> dict:
        n = values(p)
        answer = str(n[unknown])
        # The change in velocity squared, as it is written and as the engine reads it.
        change = f"({n['v']}² − {n['u']}²)" if rel.moving else f"{n['v']}²"
        change_e = f"({n['v']}**2 - {n['u']}**2)" if rel.moving else f"{n['v']}**2"
        words = "(final velocity² − initial velocity²)" if rel.moving else "final velocity²"
        lead = _EQUATION + (". " + rest if not rel.moving else ", so ")
        if unknown in ("a", "s"):
            other = "s" if unknown == "a" else "a"
            other_name = _ASKED[other][0]
            sum_ = f"{change} ÷ (2 × {n[other]})"
            expression = f"{change_e} / (2 * {n[other]})"
            form = f"{name} = {words} ÷ (2 × {other_name})"
            working = f"{lead}{form} = {sum_} = {answer} {unit}"
            hint = f"Use the equation {_EQUATION}, then rearrange it to make {name} the subject."
            marks = [f"M1 for {sum_}", f"A1 for {answer}"]
        else:
            square = n["v"] * n["v"]
            if rel.moving:
                sum_ = f"{n['u']}² + 2 × {n['a']} × {n['s']}"
                expression = f"sqrt({n['u']}**2 + 2 * {n['a']} * {n['s']})"
                form = "final velocity² = initial velocity² + 2 × acceleration × distance"
            else:
                sum_ = f"2 × {n['a']} × {n['s']}"
                expression = f"sqrt(2 * {n['a']} * {n['s']})"
                form = "final velocity² = 2 × acceleration × distance"
            working = (f"{lead}{form} = {sum_} = {square}, "
                       f"so final velocity = √{square} = {answer} {unit}")
            hint = (f"Use the equation {_EQUATION}, rearrange it to find final velocity², "
                    "then take the square root.")
            marks = [f"M1 for {sum_}", f"M1 for √{square}", f"A1 for {answer}"]
        return {
            "prompt": sentence.format(**n),
            "answer": {"value": answer, "unit": unit},
            "verify": {"expression": expression},
            "mark_scheme": marks,
            "hint": hint,
            "explanation": working[0].upper() + working[1:] + ".",
            "exact": {"quantity": kind},
            "relies_on": list(src.relies_on),
        }

    pattern = _pattern(sentence)

    def recheck(p: dict, item: dict) -> list[str]:
        match = pattern.fullmatch(item["prompt"])
        if not match:
            return ["the question is not in the expected words"]
        given = {key: int(text) for key, text in match.groupdict().items()}
        expected = values(p)
        errors = []
        if given != {key: expected[key] for key in given}:
            errors.append("the question's numbers are not the parameters")
        start = _times(given["u"], given["u"]) if rel.moving else 0
        answer = None
        if unknown in ("a", "s"):
            other = "s" if unknown == "a" else "a"
            change = _times(given["v"], given["v"]) - start
            divisor = _times(2, given[other])
            answer, left_over = divmod(change, divisor)
            if left_over or _times(answer, divisor) != change:
                errors.append("dividing and multiplying back do not agree")
        else:
            square = start + _times(_times(2, given["a"]), given["s"])
            for candidate in range(1, rel.top_velocity + 1):
                if _times(candidate, candidate) == square:
                    answer = candidate
                    break
            if answer is None:
                errors.append("no allowed velocity has a square that fits: a root is never rounded")
        value = item["answer"]["value"]
        if answer is not None and (not re.fullmatch(_WHOLE, value) or int(value) != answer):
            errors.append(f"answer {value!r} is not {answer}")
        if item["answer"].get("unit") != unit:
            errors.append(f"the answer's unit is not {unit}")
        return errors

    # From rest: 2, 2, 3. Already moving: 3, 3, 4 (lead, 2026-12-15). The root is the hardest.
    difficulty = {"a": 2, "s": 2, "v": 3}[unknown] + (1 if rel.moving else 0)
    return Template(
        id=f"{rel.topic}-{rel.slug}-find-{name.replace(' ', '-')}",
        version=1,
        topic=rel.topic,
        learning_point=f"{rel.topic}-lp-{rel.slug}-rearrange",
        type="numeric",
        difficulty=difficulty,
        expected_seconds=150 if unknown == "v" else 120,
        marks=3 if unknown == "v" else 2,
        source_ref=f"DfE GCSE {src.subject} subject content {src.leaf['spec_ref'][0]}",
        citations=src.citations,
        params=rel.params(),
        rules=(Rule("the object speeds up over a whole number of metres, and the answer is "
                    "not 2", lambda p: rel.allows(p, unknown)),),
        write=write,
        recheck=recheck,
        tags=("calculation", "rearrange"),
        look_alike=rel.family,
    )


_TOPIC = "gcse-physics-3-4-4"
_RESULT = "gcse-physics-result-uniform-acceleration"

MOTIONS = (
    Motion(
        slug="uniform-acceleration-from-rest", topic=_TOPIC, result=_RESULT,
        family="speeding-up-from-rest-three-ways", moving=False,
        # From rest there are fewer whole-number distances, so the car may reach thirty metres
        # per second (a motorway speed) to leave enough different questions.
        top_velocity=30,
        ask={
            "a": ("A car starts from rest and speeds up along a straight road with uniform "
                  "acceleration. It reaches {v} m/s after travelling {s} m. Calculate the "
                  "acceleration of the car."),
            "s": ("A car starts from rest and speeds up along a straight road with a uniform "
                  "acceleration of {a} m/s² until it reaches {v} m/s. Calculate the distance "
                  "the car travels."),
            "v": ("A car starts from rest and speeds up along a straight road with a uniform "
                  "acceleration of {a} m/s² over a distance of {s} m. Calculate the final "
                  "velocity of the car."),
        },
    ),
    Motion(
        slug="uniform-acceleration", topic=_TOPIC, result=_RESULT,
        family="speeding-up-three-ways", moving=True,
        ask={
            "a": ("A car travelling along a straight road speeds up from {u} m/s to {v} m/s "
                  "with uniform acceleration over a distance of {s} m. Calculate the "
                  "acceleration of the car."),
            "s": ("A car travelling along a straight road speeds up from {u} m/s to {v} m/s "
                  "with a uniform acceleration of {a} m/s². Calculate the distance the car "
                  "travels while it speeds up."),
            "v": ("A car travelling along a straight road at {u} m/s speeds up with a uniform "
                  "acceleration of {a} m/s² over a distance of {s} m. Calculate the final "
                  "velocity of the car."),
        },
    ),
)

TEMPLATES = [_template(rel, unknown) for rel in MOTIONS for unknown in ("a", "s", "v")]
