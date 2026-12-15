"""GCSE Physics braking templates (S8): a car that brakes to rest with uniform deceleration.

Decision 0014: built from the DfE subject content only (Open Government Licence v3.0); no AQA
document is read or cited. The DfE Appendix 1 equation final velocity² − initial velocity² =
2 x acceleration x distance, with a final velocity of zero and a negative acceleration (the
deceleration definition), gives initial velocity² = 2 x deceleration x distance. Three ways
of asking: the distance travelled while braking, the initial velocity, and the deceleration.
The deceleration is stored as a positive number; the same number with a minus sign is also
marked right, with a note (owner ruling, 2026-12-15; ``answer.also_accept``, F53). No question
asks for a magnitude or size, which is the only wording that would require a positive answer.

Nothing is ever rounded. The initial velocity and the deceleration are drawn as whole numbers
and the distance is worked out from them; a draw is allowed only if the distance is a whole
number of metres in range. So the root for the initial velocity is exact by construction, and
only the positive root is asked for. The question never shows a zero or a minus sign: the car
"comes to rest" and the deceleration is given as a positive number.

The answer is checked twice: by the maths engine (the item's ``verify`` expression) and by
``recheck``, which reads the numbers back out of the question text and works in whole numbers
by a different route: repeated addition, division checked by multiplying back, and for the
root a search through the allowed velocities for the one whose square fits.
"""

import re
from dataclasses import dataclass

from app.templates.core import IntParam, Rule, Template, draw_params, generate
from app.templates.gcse_physics import Source, _leaf, _result, _times

_WHOLE = r"[1-9]\d*"
_EQUATION = "final velocity² − initial velocity² = 2 × acceleration × distance"
# What each unknown is called, its unit, how the unit is said and its name in the units checker.
_ASKED = {
    "s": ("distance", "m", "metres (m)", "length"),
    "u": ("initial velocity", "m/s", "metres per second (m/s)", "velocity"),
    "d": ("deceleration", "m/s²", "metres per second squared (m/s²)", "acceleration"),
}
# Shown with the mark when the deceleration is typed with a minus sign (owner, 2026-12-15).
_NOTE = "A deceleration is written as a positive number: {d} m/s², not −{d} m/s²."
# The most raw draws a family may have: each is looked at once when it is declared.
_MOST = 5000
_FEWEST = 20


@dataclass(frozen=True)
class Braking:
    """One family of questions about a car that brakes to rest. The initial velocity is in
    metres per second, the deceleration (a positive number) in metres per second squared and
    the distance in metres. ``results`` are the standard results every item relies on."""

    slug: str
    topic: str
    results: tuple
    family: str
    ask: dict
    low_velocity: int = 4
    top_velocity: int = 30
    top_deceleration: int = 8
    low_distance: int = 4
    top_distance: int = 200
    count: int = 5  # how many items each way of asking gets
    most_alike: int = 2  # how many of a template's items may share a given number

    def __post_init__(self):
        if self.top_velocity * self.top_deceleration > _MOST:
            raise ValueError(f"{self.slug}: too many possible questions to check")
        for unknown in self.ask:
            if len(self.draws(unknown)) < _FEWEST:
                raise ValueError(f"{self.slug}: too few allowed questions when finding {unknown}")

    def params(self) -> tuple:
        """The whole-number parameters: the initial velocity u and the deceleration d."""
        return (IntParam("u", self.low_velocity, self.top_velocity),
                IntParam("d", 1, self.top_deceleration))

    def distance(self, p: dict) -> int | None:
        """The distance for one draw, or None if it is not a whole number of metres."""
        square = p["u"] * p["u"]
        return None if square % (2 * p["d"]) else square // (2 * p["d"])

    def allows(self, p: dict, unknown: str) -> bool:
        """A draw is allowed if the distance is a whole number in range, the answer is
        neither 2 (which every hint shows) nor a number the question gives, and the question
        does not give one number twice."""
        s = self.distance(p)
        if s is None or not self.low_distance <= s <= self.top_distance:
            return False
        numbers = {"u": p["u"], "d": p["d"], "s": s}
        answer = numbers.pop(unknown)
        # Finding the deceleration, the velocity and the distance are both given: never the
        # same number twice ("at 10 m/s ... after travelling 10 m").
        if unknown == "d" and p["u"] == s:
            return False
        return answer != 2 and answer not in numbers.values()

    def draws(self, unknown: str) -> list[dict]:
        """Every allowed draw for one unknown (a short, finite list)."""
        u, d = self.params()
        found = [{"u": x, "d": z} for x in u.values() for z in d.values()]
        return [p for p in found if self.allows(p, unknown)]


def _source(rel: Braking) -> Source:
    leaf = _leaf(rel.topic)
    citations = ({**leaf["citations"][0], "supports": ["question"]},
                 *(_result(result)["citations"][0] for result in rel.results))
    return Source("physics", leaf, citations, rel.results)


def _pattern(sentence: str) -> re.Pattern:
    """The sentence as a pattern that reads its whole numbers back."""
    escaped = re.escape(sentence)
    for key in ("u", "d", "s"):
        escaped = escaped.replace(re.escape("{" + key + "}"), rf"(?P<{key}>{_WHOLE})")
    return re.compile(escaped)


def _template(rel: Braking, unknown: str, taken: frozenset = frozenset()) -> Template:
    """``taken`` holds the (initial velocity, deceleration) pairs the family's earlier items
    use, and the draws refused to keep its own decelerations apart: this template never
    draws them, so no question is another one run backwards."""
    src = _source(rel)
    name, unit, unit_words, kind = _ASKED[unknown]
    sentence = rel.ask[unknown] + f" Give your answer in {unit_words}."
    form = "initial velocity² = 2 × deceleration × distance"
    hint = (f"Use the equation {_EQUATION}. The car comes to rest, so its final velocity is "
            "zero, and it is slowing down, so its acceleration is negative. ")

    def values(p: dict) -> dict:
        return {"u": p["u"], "d": p["d"], "s": rel.distance(p)}

    def write(p: dict) -> dict:
        n = values(p)
        answer = str(n[unknown])
        lead = (f"{_EQUATION}. The car comes to rest, so final velocity² is 0, and a "
                f"deceleration of {n['d']} m/s² is an acceleration of −{n['d']} m/s². So {form}")
        also = None
        if unknown == "d":
            # The deceleration is the unknown, so the working cannot quote its value first.
            lead = (f"{_EQUATION}. The car comes to rest, so final velocity² is 0, and it is "
                    "slowing down, so its acceleration is negative: the deceleration is its "
                    f"size. So {form}")
            sum_ = f"{n['u']}² ÷ (2 × {n['s']})"
            expression = f"{n['u']}**2 / (2 * {n['s']})"
            working = (f"{lead}, and deceleration = initial velocity² ÷ (2 × distance) = "
                       f"{sum_} = {answer} {unit}")
            ending = "Rearrange to make deceleration the subject."
            marks = [f"M1 for {sum_}", f"A1 for {answer}"]
            also = [{"value": f"-{answer}", "note": _NOTE.format(d=answer)}]
        elif unknown == "s":
            sum_ = f"{n['u']}² ÷ (2 × {n['d']})"
            expression = f"{n['u']}**2 / (2 * {n['d']})"
            working = (f"{lead}, and distance = initial velocity² ÷ (2 × deceleration) = "
                       f"{sum_} = {answer} {unit}")
            ending = "Rearrange to make distance the subject."
            marks = [f"M1 for {sum_}", f"A1 for {answer}"]
        else:
            square = n["u"] * n["u"]
            sum_ = f"2 × {n['d']} × {n['s']}"
            expression = f"sqrt(2 * {n['d']} * {n['s']})"
            working = (f"{lead} = {sum_} = {square}, so initial velocity = √{square} = "
                       f"{answer} {unit}")
            ending = "Rearrange to find initial velocity², then take the square root."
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
        answer = None
        if unknown in ("s", "d"):
            other = "d" if unknown == "s" else "s"
            square = _times(given["u"], given["u"])
            divisor = _times(2, given[other])
            answer, left_over = divmod(square, divisor)
            if left_over or _times(answer, divisor) != square:
                errors.append("dividing and multiplying back do not agree")
        else:
            square = _times(_times(2, given["d"]), given["s"])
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
        # Two ideas before the sum (rest, and the sign), so one step harder than speeding up
        # from rest; the root is the hardest (lead, 2026-12-15).
        difficulty={"s": 3, "u": 4, "d": 3}[unknown],
        expected_seconds={"s": 120, "u": 150, "d": 120}[unknown],
        marks={"s": 2, "u": 3, "d": 2}[unknown],
        source_ref=f"DfE GCSE {src.subject} subject content {src.leaf['spec_ref'][0]}",
        citations=src.citations,
        params=rel.params(),
        rules=(Rule("the car stops over a whole number of metres, the answer is neither 2 nor "
                    "a number in the question, and the family has not used these numbers",
                    lambda p: rel.allows(p, unknown) and (p["u"], p["d"]) not in taken),),
        write=write,
        recheck=recheck,
        tags=("calculation", "rearrange"),
        look_alike=rel.family,
        distinct_answers=True,
        count=rel.count,
    )


BRAKING = Braking(
    slug="braking-to-rest", topic="gcse-physics-3-4-4",
    results=("gcse-physics-result-uniform-acceleration", "gcse-physics-result-deceleration"),
    family="braking-to-rest",
    ask={
        "s": ("A car travelling along a straight road at {u} m/s brakes with a uniform "
              "deceleration of {d} m/s² until it comes to rest. Calculate the distance the "
              "car travels while braking."),
        "u": ("A car travelling along a straight road brakes with a uniform deceleration of "
              "{d} m/s² and comes to rest after travelling {s} m. Calculate the initial "
              "velocity of the car."),
        "d": ("A car travelling along a straight road at {u} m/s brakes with uniform "
              "deceleration and comes to rest after travelling {s} m. Calculate the "
              "deceleration of the car."),
    },
)



def _settled(rel: Braking, unknown: str, taken: set) -> tuple[Template, list]:
    """One template and the draws its items use, with no deceleration (or, when finding the
    deceleration, no initial velocity) in more than ``most_alike`` of them. The items are
    worked out (a few per template); if one turns up once too often that draw is refused and
    the items are worked out again. Each
    round refuses one more of a finite list of draws, so it ends: with a template, or with
    an error once too few draws are left."""
    refused = set(taken)
    for _ in range(_MOST):
        template = _template(rel, unknown, frozenset(refused))
        used = [draw_params(template, item["template"]["seed"])
                for item in generate(template, rel.count, "2026-12-15T00:00:00Z")]
        # The given number kept apart: the deceleration, or the initial velocity where the
        # deceleration is the answer (and so already different every time).
        key = "u" if unknown == "d" else "d"
        seen = [p[key] for p in used]
        extra = next((p for n, p in enumerate(used)
                      if seen[:n + 1].count(p[key]) > rel.most_alike), None)
        if extra is None:
            return template, used
        refused.add((extra["u"], extra["d"]))
    raise ValueError(f"{rel.slug}: the draws could not be settled")


def _family(rel: Braking) -> list[Template]:
    """The family's templates, each refusing the draws its earlier ones' items use, so no
    question is another one run backwards."""
    templates, taken = [], set()
    for unknown in rel.ask:
        template, used = _settled(rel, unknown, taken)
        templates.append(template)
        taken.update((p["u"], p["d"]) for p in used)
    return templates


TEMPLATES = _family(BRAKING)
