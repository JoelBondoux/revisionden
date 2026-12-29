"""GCSE Physics slowing-down templates (S8): a car that slows from one velocity to another.

Decision 0014: built from the DfE subject content only (Open Government Licence v3.0); no AQA
document is read or cited. The DfE Appendix 1 equation final velocity² − initial velocity² =
2 x acceleration x distance with a negative acceleration (the deceleration definition) gives
initial velocity² − final velocity² = 2 x deceleration x distance. The car never comes to rest
here: that is the braking family (``gcse_physics_braking``), and no question here uses an
(initial velocity, deceleration) pair a braking item uses. Three ways of asking: the distance,
the deceleration and the final velocity.

The deceleration is stored as a positive number; the same number with a minus sign is also
marked right, with a note (owner ruling, 2026-12-15; ``answer.also_accept``, F53). No question
asks for a magnitude or size, and no question shows a minus sign.

Nothing is ever rounded. The two velocities and the deceleration are drawn as whole numbers
and the distance is worked out from them; a draw is allowed only if the distance is a whole
number of metres in range. So the root for the final velocity is exact by construction, and
only the positive root is asked for.

The answer is checked twice: by the maths engine (the item's ``verify`` expression) and by
``recheck``, which reads the numbers back out of the question text and works in whole numbers
by a different route: repeated addition, division checked by multiplying back, and for the
root a search through the allowed velocities for the one whose square fits.
"""

import re
from dataclasses import dataclass

from app.templates import gcse_physics_braking
from app.templates.core import IntParam, Rule, Template, draw_params, generate
from app.templates.gcse_physics import Source, _leaf, _result, _times

_WHOLE = r"[1-9]\d*"
_EQUATION = "final velocity² − initial velocity² = 2 × acceleration × distance"
_FORM = "initial velocity² − final velocity² = 2 × deceleration × distance"
# What each unknown is called, its unit, how the unit is said and its name in the units checker.
_ASKED = {
    "s": ("distance", "m", "metres (m)", "length"),
    "d": ("deceleration", "m/s²", "metres per second squared (m/s²)", "acceleration"),
    "v": ("final velocity", "m/s", "metres per second (m/s)", "velocity"),
}
# The numbers each question gives.
_GIVEN = {"s": ("u", "v", "d"), "d": ("u", "v", "s"), "v": ("u", "d", "s")}
# Shown with the mark when the deceleration is typed with a minus sign (owner, 2026-12-15).
_NOTE = "A deceleration is written as a positive number: {d} m/s², not −{d} m/s²."
# The most raw draws a family may have: each is looked at once when it is declared.
_MOST = 6000
_FEWEST = 20
_NOW = "2026-12-15T00:00:00Z"


def _pairs_of(templates, count: int) -> frozenset:
    """The (initial velocity, deceleration) pairs the items of some templates use."""
    return frozenset(
        (p["u"], p["d"])
        for template in templates
        for p in (draw_params(template, item["template"]["seed"])
                  for item in generate(template, count, _NOW)))


# No question here may use a pair a braking-to-rest item uses (lead, 2026-12-15).
BRAKING_PAIRS = _pairs_of(gcse_physics_braking.TEMPLATES, gcse_physics_braking.BRAKING.count)


@dataclass(frozen=True)
class Slowing:
    """One family of questions about a car that slows down without stopping. Velocities are
    in metres per second, the deceleration (a positive number) in metres per second squared
    and the distance in metres. ``avoid`` holds (initial velocity, deceleration) pairs that
    another family's items use."""

    slug: str
    topic: str
    results: tuple
    family: str
    ask: dict
    avoid: frozenset = frozenset()
    low_velocity: int = 6
    top_velocity: int = 30
    top_deceleration: int = 8
    low_distance: int = 4
    top_distance: int = 200
    count: int = 5  # how many items each way of asking gets
    most_alike: int = 2  # how many of a template's items may share a given number

    def __post_init__(self):
        u, v, d = (len(param.values()) for param in self.params())
        if u * v * d > _MOST:
            raise ValueError(f"{self.slug}: too many possible questions to check")
        for unknown in self.ask:
            if len(self.draws(unknown)) < _FEWEST:
                raise ValueError(f"{self.slug}: too few allowed questions when finding {unknown}")

    def params(self) -> tuple:
        """The whole-number parameters: the two velocities u and v and the deceleration d."""
        return (IntParam("u", self.low_velocity, self.top_velocity),
                IntParam("v", 2, max(2, self.top_velocity - 2)),
                IntParam("d", 1, self.top_deceleration))

    def distance(self, p: dict) -> int | None:
        """The distance for one draw, or None if the car does not slow down or the distance
        is not a whole number of metres."""
        change = p["u"] * p["u"] - p["v"] * p["v"]
        if change <= 0 or change % (2 * p["d"]):
            return None
        return change // (2 * p["d"])

    def allows(self, p: dict, unknown: str) -> bool:
        """A draw is allowed if the car slows by an obvious amount without stopping, the
        distance is a whole number in range, the answer is neither 2 (which every hint shows)
        nor a number the question gives, the question gives no number twice, and no other
        family's item uses the same initial velocity and deceleration."""
        if p["u"] - p["v"] < 2 or (p["u"], p["d"]) in self.avoid:
            return False
        s = self.distance(p)
        if s is None or not self.low_distance <= s <= self.top_distance:
            return False
        numbers = {**p, "s": s}
        given = [numbers[key] for key in _GIVEN[unknown]]
        answer = numbers[unknown]
        return answer != 2 and answer not in given and len(set(given)) == len(given)

    def draws(self, unknown: str) -> list[dict]:
        """Every allowed draw for one unknown (a short, finite list)."""
        found = [{}]
        for param in self.params():
            found = [{**p, param.name: value} for p in found for value in param.values()]
        return [p for p in found if self.allows(p, unknown)]


def _source(rel: Slowing) -> Source:
    leaf = _leaf(rel.topic)
    citations = ({**leaf["citations"][0], "supports": ["question"]},
                 *(_result(result)["citations"][0] for result in rel.results))
    return Source("physics", leaf, citations, rel.results)


def _pattern(sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its whole numbers back."""
    escaped = re.escape(sentence)
    for key in ("u", "v", "d", "s"):
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{_WHOLE})")
    return re.compile(escaped)


def _template(rel: Slowing, unknown: str, taken: frozenset = frozenset()) -> Template:
    """``taken`` holds the (u, v, d) draws the family's earlier items use, and the draws
    refused to keep this template's own given numbers apart: this template never draws them,
    so no question is another one run backwards."""
    src = _source(rel)
    name, unit, unit_words, kind = _ASKED[unknown]
    sentence = rel.ask[unknown] + f" Give your answer in {unit_words}."
    hint = (f"Use the equation {_EQUATION}. The car is slowing down, so its acceleration is "
            "negative. ")

    def values(p: dict) -> dict:
        return {**p, "s": rel.distance(p)}

    def write(p: dict) -> dict:
        n = values(p)
        answer = str(n[unknown])
        sign = (f"a deceleration of {n['d']} m/s² is an acceleration of −{n['d']} m/s²"
                if unknown != "d" else "the deceleration is its size")
        lead = (f"{_EQUATION}. The car is slowing down, so its acceleration is negative: "
                f"{sign}. So {_FORM}")
        change = f"({n['u']}² − {n['v']}²)"
        also = None
        if unknown in ("s", "d"):
            other = "d" if unknown == "s" else "s"
            sum_ = f"{change} ÷ (2 × {n[other]})"
            expression = f"({n['u']}**2 - {n['v']}**2) / (2 * {n[other]})"
            working = (f"{lead}, and {name} = (initial velocity² − final velocity²) ÷ "
                       f"(2 × {_ASKED[other][0]}) = {sum_} = {answer} {unit}")
            ending = f"Rearrange to make {name} the subject."
            marks = [f"M1 for {sum_}", f"A1 for {answer}"]
            if unknown == "d":
                also = [{"value": f"-{answer}", "note": _NOTE.format(d=answer)}]
        else:
            square = n["v"] * n["v"]
            sum_ = f"{n['u']}² − 2 × {n['d']} × {n['s']}"
            expression = f"sqrt({n['u']}**2 - 2 * {n['d']} * {n['s']})"
            working = (f"{lead}, so final velocity² = initial velocity² − 2 × deceleration × "
                       f"distance = {sum_} = {square}, so final velocity = √{square} = "
                       f"{answer} {unit}")
            ending = "Rearrange to find final velocity², then take the square root."
            marks = [f"M1 for {sum_}", f"M1 for √{square}", f"A1 for {answer}"]
        return {
            "prompt": sentence.format(**n),
            "answer": {"value": answer, "unit": unit, **({"also_accept": also} if also else {})},
            "verify": {"expression": expression},
            "mark_scheme": marks,
            "hint": hint + ending,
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
        start = _times(given["u"], given["u"])
        answer = None
        if unknown in ("s", "d"):
            other = "d" if unknown == "s" else "s"
            change = start - _times(given["v"], given["v"])
            divisor = _times(2, given[other])
            answer, left_over = divmod(change, divisor)
            if left_over or _times(answer, divisor) != change:
                errors.append("dividing and multiplying back do not agree")
        else:
            square = start - _times(_times(2, given["d"]), given["s"])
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
        # Compared as text, never worked out: only the deceleration may list one other value,
        # the stored answer with a minus sign, with exactly the agreed note.
        allowed = ([{"value": f"-{value}", "note": _NOTE.format(d=value)}]
                   if unknown == "d" else None)
        if item["answer"].get("also_accept") != allowed:
            errors.append("the also-accepted values are not the ones agreed")
        return errors

    return Template(
        id=f"{rel.topic}-{rel.slug}-find-{name.replace(' ', '-')}",
        version=1,
        topic=rel.topic,
        learning_point=f"{rel.topic}-lp-{rel.slug}-rearrange",
        type="numeric",
        # As for speeding up when already moving, with the sign to think about; the root is
        # the hardest. Never more than four.
        difficulty={"s": 3, "d": 3, "v": 4}[unknown],
        expected_seconds={"s": 120, "d": 120, "v": 150}[unknown],
        marks={"s": 2, "d": 2, "v": 3}[unknown],
        source_ref=f"DfE GCSE {src.subject} subject content {src.leaf['spec_ref'][0]}",
        citations=src.citations,
        params=rel.params(),
        rules=(Rule("the car slows without stopping over a whole number of metres, the answer "
                    "is neither 2 nor a number in the question, no number is given twice, and "
                    "these numbers are not already used",
                    lambda p: rel.allows(p, unknown)
                    and (p["u"], p["v"], p["d"]) not in taken),),
        write=write,
        recheck=recheck,
        tags=("calculation", "rearrange"),
        look_alike=rel.family,
        distinct_answers=True,
        count=rel.count,
    )


def _settled(rel: Slowing, unknown: str, taken: set) -> tuple[Template, list]:
    """One template and the draws its items use, with no given number in more than
    ``most_alike`` of them. The items are worked out (a few per template); if a given number
    turns up once too often that draw is refused and the items are worked out again. Each
    round refuses one more of a finite list of draws, so it ends: with a template, or with an
    error once too few draws are left."""
    refused = set(taken)
    for _ in range(_MOST):
        template = _template(rel, unknown, frozenset(refused))
        used = [draw_params(template, item["template"]["seed"])
                for item in generate(template, rel.count, _NOW)]
        shown = [{**p, "s": rel.distance(p)} for p in used]
        extra = next((p for n, p in enumerate(used) for key in _GIVEN[unknown]
                      if [q[key] for q in shown[:n + 1]].count(shown[n][key]) > rel.most_alike),
                     None)
        if extra is None:
            return template, used
        refused.add((extra["u"], extra["v"], extra["d"]))
    raise ValueError(f"{rel.slug}: the draws could not be settled")


def _family(rel: Slowing) -> list[Template]:
    """The family's templates, each refusing the draws its earlier ones' items use."""
    templates, taken = [], set()
    for unknown in rel.ask:
        template, used = _settled(rel, unknown, taken)
        templates.append(template)
        taken.update((p["u"], p["v"], p["d"]) for p in used)
    return templates


SLOWING = Slowing(
    slug="slowing-down", topic="gcse-physics-3-4-4",
    results=("gcse-physics-result-uniform-acceleration", "gcse-physics-result-deceleration"),
    family="slowing-down", avoid=BRAKING_PAIRS,
    ask={
        "s": ("A car travelling along a straight road slows from {u} m/s to {v} m/s with a "
              "uniform deceleration of {d} m/s². Calculate the distance the car travels while "
              "it slows down."),
        "d": ("A car travelling along a straight road slows from {u} m/s to {v} m/s with "
              "uniform deceleration over a distance of {s} m. Calculate the deceleration of "
              "the car."),
        "v": ("A car travelling along a straight road at {u} m/s slows with a uniform "
              "deceleration of {d} m/s² over a distance of {s} m. Calculate the final "
              "velocity of the car."),
    },
)

TEMPLATES = _family(SLOWING)
