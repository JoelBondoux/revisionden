"""More Karnaugh map forms on OCR H446 1.4.3 (b), toward 10 families (lead: topics furthest
below 10 first).

Two new kinds of question, each its own look-alike family and its own opening: the fewest groups
that cover every 1 in a three-letter map, and which product term one named group gives. Every map
states its row and column order. These tests read each map back on their own, search every set of
groups themselves, and break items the way each engine-record statement rules out, expecting the
recheck to catch it.
"""
import re
from itertools import combinations, permutations, product

import pytest

from app.templates.alevel_cs import LOOK_ALIKE, TEMPLATES
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-15T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-4-3-b"
FORMS = {"kmap-fewest-groups": "cs-kmap-fewest-groups", "kmap-group-term": "cs-kmap-group-term"}
RECORDS = {
    "kmap-fewest-groups": "no fewer valid groups cover every 1 in the map, and the groups the "
                          "explanation gives are valid, hold only 1s and cover every 1.",
    "kmap-group-term": "the named cells form one valid group of 1s (a rectangle of 2 or 4 cells, "
                       "wrapping round the edges allowed) that no larger group of 1s contains, the "
                       "marked option, and no other option, is 1 on exactly those cells, and the "
                       "number of 1s the explanation gives is right.",
}
GRAY = ["00", "01", "11", "10"]
ROWS = list(product((0, 1), repeat=3))
MAP = (r"The rows are A; the columns are BC in the order 00, 01, 11, 10\. A = 0: ([01 ]+); "
       r"A = 1: ([01 ]+)\.")


def _template(slug):
    return next((t for t in TEMPLATES if t.id == f"{TOPIC}-{slug}"), None)


def _slug(template):
    return template.id[len(TOPIC) + 1:]


NEW = [t for t in (_template(s) for s in FORMS) if t is not None]


def _recheck(template, seed, change):
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def _opening(prompt):
    masked = re.sub(r"\b[01]{4,}\b", "#", prompt)
    masked = re.sub(r"\b[0-9A-F]{2,}\b", "#", masked)
    masked = re.sub(r"\d+", "#", masked).lower()
    return " ".join(masked.split()[:6])


def _ones(prompt):
    """The cells holding 1, as (A, B, C), read from the map."""
    row0, row1 = re.search(MAP, prompt).groups()
    ones = set()
    for a, row in ((0, row0), (1, row1)):
        for col, v in zip(GRAY, row.split()):
            if v == "1":
                ones.add((a, int(col[0]), int(col[1])))
    return frozenset(ones)


def _groups():
    """Every valid group: the cells that agree with some choice of fixed letters."""
    out = []
    for spec in product((0, 1, None), repeat=3):
        out.append(frozenset(r for r in ROWS if all(s is None or r[k] == s
                                                    for k, s in enumerate(spec))))
    return out


def _fewest(ones):
    inside = [g for g in _groups() if g <= ones]
    for n in range(1, 9):
        if any(frozenset().union(*c) == ones for c in combinations(inside, n)):
            return n


_SYMMETRIES = [(p, f) for p in permutations(range(3)) for f in product((0, 1), repeat=3)]


def _canonical(*cell_sets):
    """The smallest form of the cell sets under renaming and flipping the letters, so a map and
    its mirror image or letter swap count as the same."""
    def move(cells, p, f):
        return tuple(sorted(tuple(r[p[k]] ^ f[k] for k in range(3)) for r in cells))
    return min(tuple(move(s, p, f) for s in cell_sets) for p, f in _SYMMETRIES)


def _wraps(group):
    """True when the group joins the first and last columns (BC = 00 and BC = 10)."""
    cols = {(b, c) for _, b, c in group}
    return (0, 0) in cols and (1, 0) in cols and (0, 1) not in cols


def test_the_two_forms_exist_each_in_its_own_family():
    assert len(NEW) == len(FORMS)
    for template in NEW:
        assert template.look_alike == FORMS[_slug(template)]
        assert LOOK_ALIKE[FORMS[_slug(template)]] == (_slug(template),)


def test_every_karnaugh_and_simplifying_question_kind_opens_differently():
    on_topic = [t for t in TEMPLATES if t.topic == TOPIC]
    families = {}
    for t in on_topic:
        families.setdefault(_opening(make_item(t, 1, NOW)["prompt"]), set()).add(t.look_alike)
    assert len(on_topic) == 5
    assert all(len(f) == 1 for f in families.values()), families
    assert {_opening(make_item(t, 1, NOW)["prompt"]) for t in NEW}.isdisjoint(
        {_opening(make_item(t, 1, NOW)["prompt"]) for t in on_topic if t not in NEW})


@pytest.mark.parametrize("slug", FORMS)
def test_every_item_states_the_map_order_cites_ocr_declares_the_rules_and_waits(slug):
    for item in generate(_template(slug), 7, NOW):
        assert re.search(MAP, item["prompt"]) and "\n" not in item["prompt"]
        ocr = item["citations"][0]
        assert ocr["source_type"] == "location" and "1.4.3(b)" in ocr["location"]
        statements = [f["statement"] for f in item["facts"]]
        assert any(s.startswith("In a Karnaugh map") for s in statements)
        assert any(s.startswith("In OCR's Boolean notation") for s in statements)
        assert item["needs_human_approval"] is True


@pytest.mark.parametrize("slug", FORMS)
def test_each_engine_record_says_exactly_what_its_recheck_established(slug):
    for item in generate(_template(slug), 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert engine["notes"].endswith("The recheck established that " + RECORDS[slug])


# ---- kmap-fewest-groups ----

def test_the_answer_is_the_fewest_groups_found_by_searching_every_set():
    answers = set()
    for item in generate(_template("kmap-fewest-groups"), 7, NOW):
        n = _fewest(_ones(item["prompt"]))
        assert item["answer"]["accepted"] == [str(n)], item["id"]
        answers.add(n)
    assert len(answers) >= 3, answers


def test_some_maps_need_a_group_that_wraps_round_the_edge():
    # Lead 2026-12-15: the count must not be learnable from simple adjacency.
    needing = 0
    for item in generate(_template("kmap-fewest-groups"), 7, NOW):
        ones = _ones(item["prompt"])
        n = _fewest(ones)
        inside = [g for g in _groups() if g <= ones]
        covers = [c for c in combinations(inside, n) if frozenset().union(*c) == ones]
        needing += all(any(_wraps(g) for g in c) for c in covers)
    assert needing >= 3, needing


def test_no_two_fewest_groups_maps_are_the_same_pattern_turned_or_relettered():
    shapes = [_canonical(_ones(i["prompt"])) for i in generate(_template("kmap-fewest-groups"), 7, NOW)]
    assert len(set(shapes)) == len(shapes)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_count_is_caught(seed):
    def more(item):
        return {**item, "answer": {"accepted": [str(int(item["answer"]["accepted"][0]) + 1)]}}
    assert _recheck(_template("kmap-fewest-groups"), seed, more)


@pytest.mark.parametrize("seed", range(1, 6))
def test_an_explanation_group_that_is_not_valid_or_misses_a_one_is_caught(seed):
    def drop_group(item):
        text = re.sub(r"set of groups is (.+?), which", lambda m: "set of groups is "
                      + m.group(1).split(", ")[0] + ", which", item["explanation"], count=1)
        assert text != item["explanation"]
        return {**item, "explanation": text}

    template = _template("kmap-fewest-groups")
    item = make_item(template, seed, NOW)
    if item["answer"]["accepted"] != ["1"]:
        assert _recheck(template, seed, drop_group)

    def bad_term(item):
        text = item["explanation"].replace("set of groups is ", "set of groups is A ∧ ¬A, ", 1)
        assert text != item["explanation"]
        return {**item, "explanation": text}
    assert _recheck(template, seed, bad_term)


# ---- kmap-group-term ----

GROUP = r"The group is the cells (.+)\."
CELL = r"A = ([01]), BC = ([01]{2})"


def _named(prompt):
    return frozenset((int(a), int(bc[0]), int(bc[1]))
                     for a, bc in re.findall(CELL, re.search(GROUP, prompt).group(1)))


def _value(term, row):
    values = dict(zip("ABC", row))
    for literal in term.split(" ∧ "):
        if literal.startswith("¬") and values[literal[1:]] or (
                not literal.startswith("¬") and not values[literal]):
            return 0
    return 1


def test_the_named_cells_are_one_valid_group_of_ones():
    for item in generate(_template("kmap-group-term"), 7, NOW):
        group = _named(item["prompt"])
        assert group in _groups() and len(group) in (2, 4), group
        assert group <= _ones(item["prompt"])


def test_exactly_one_option_is_one_on_exactly_the_group_and_it_is_marked():
    for item in generate(_template("kmap-group-term"), 7, NOW):
        group = _named(item["prompt"])
        same = [i for i, o in enumerate(item["options"])
                if {r for r in ROWS if _value(o, r)} == group]
        assert same == [item["answer"]["option"]], item["id"]


def test_the_options_are_every_sign_of_the_same_letters_so_none_stands_out():
    for item in generate(_template("kmap-group-term"), 7, NOW):
        letters = [frozenset(o.replace("¬", "").split(" ∧ ")) for o in item["options"]]
        flipped = {frozenset(o.split(" ∧ ")) for o in item["options"]}
        assert len(set(letters)) <= 2, item["options"]
        for o in item["options"]:  # each option's NOTs flipped one letter at a time is an option
            parts = o.split(" ∧ ")
            if len(parts) == 2:
                for k in range(2):
                    p = list(parts)
                    p[k] = p[k][1:] if p[k].startswith("¬") else "¬" + p[k]
                    assert frozenset(p) in flipped, item["options"]


def test_some_groups_wrap_round_the_edge_and_the_right_option_moves():
    groups = [_named(i["prompt"]) for i in generate(_template("kmap-group-term"), 7, NOW)]
    assert sum(_wraps(g) for g in groups) >= 3
    places = {i["answer"]["option"] for i in generate(_template("kmap-group-term"), 7, NOW)}
    assert len(places) >= 3, places


def test_no_two_group_questions_ask_about_the_same_cells():
    # Lead 2026-12-15: the same group with a different map around it still feels the same.
    groups = [_named(i["prompt"]) for i in generate(_template("kmap-group-term"), 7, NOW)]
    assert len(set(groups)) == len(groups), groups


def test_the_group_cells_are_listed_in_the_map_order():
    for item in generate(_template("kmap-group-term"), 7, NOW):
        listed = re.findall(CELL, re.search(GROUP, item["prompt"]).group(1))
        order = [(int(a), GRAY.index(bc)) for a, bc in listed]
        assert order == sorted(order), listed


def test_no_two_group_questions_are_the_same_map_and_group_turned_or_relettered():
    items = generate(_template("kmap-group-term"), 7, NOW)
    shapes = [_canonical(_ones(i["prompt"]), _named(i["prompt"])) for i in items]
    assert len(set(shapes)) == len(shapes)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_marked_option_is_caught(seed):
    def move(item):
        return {**item, "answer": {"option": (item["answer"]["option"] + 1) % 4}}
    assert _recheck(_template("kmap-group-term"), seed, move)


@pytest.mark.parametrize("seed", range(1, 6))
def test_cells_that_are_not_a_valid_group_are_caught(seed):
    # three cells are never a valid group
    def three(item):
        group = sorted(_named(item["prompt"]))
        extra = next(r for r in ROWS if r not in group)
        cells = [*group[:2], extra]
        text = " and ".join(f"A = {a}, BC = {b}{c}" for a, b, c in cells)
        prompt = re.sub(GROUP, f"The group is the cells {text}.", item["prompt"])
        return {**item, "prompt": prompt}
    assert _recheck(_template("kmap-group-term"), seed, three)


def test_each_group_is_as_large_as_its_map_allows():
    for item in generate(_template("kmap-group-term"), 7, NOW):
        group, ones = _named(item["prompt"]), _ones(item["prompt"])
        assert not any(group < g and g <= ones for g in _groups()), item["id"]


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_map_changed_outside_the_group_is_caught(seed):
    def flip_outside(item):
        group = _named(item["prompt"])
        row0, row1 = re.search(MAP, item["prompt"]).groups()
        rows = [row0.split(), row1.split()]
        a, col = next((a, k) for a in (0, 1) for k, bc in enumerate(GRAY)
                      if (a, int(bc[0]), int(bc[1])) not in group)
        rows[a][col] = "1" if rows[a][col] == "0" else "0"
        prompt = item["prompt"].replace(f"A = 0: {row0}; A = 1: {row1}.",
                                        f"A = 0: {' '.join(rows[0])}; A = 1: {' '.join(rows[1])}.")
        return {**item, "prompt": prompt}
    assert _recheck(_template("kmap-group-term"), seed, flip_outside)


def test_no_answer_slot_holds_more_than_two_of_the_seven():
    # Lead 2026-12-15: the right option was second in five of seven, so "pick B" would work.
    places = [i["answer"]["option"] for i in generate(_template("kmap-group-term"), 7, NOW)]
    assert max(places.count(k) for k in range(4)) <= 2, places
