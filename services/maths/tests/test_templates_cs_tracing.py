"""A-Level Computer Science templates (OCR H446), strand 3: algorithm tracing, 2.3.1 (e) and (f).

Answers come from the CS engine (app/cs/tracers). These tests read each question back and
recompute the answer with their own short implementations, not app/cs/tracers.

Citations (lead ruling 2026-12-01): OCR is cited by location only, with no quoted text, and the
quoted support is the DfE subject content for computer science (Open Government Licence).
"""
import re

import pytest

from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.core import GenerationError, generate, make_item

NOW = "2026-12-01T00:00:00Z"
TRACING = [t for t in TEMPLATES if t.topic in ("alevel-cs-ocr-2-3-1-e", "alevel-cs-ocr-2-3-1-f")]
SLUGS = {
    "e": {"stack-contents", "circular-queue-pointers", "tree-traversal"},
    "f": {"bubble-sort-pass", "bubble-sort-pass-count", "insertion-sort-pass",
          "quick-sort-partition", "binary-search-steps", "shortest-distance"},
}
DFE_URL = ("https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/"
           "A_level_computer_science_subject_content.pdf")


def _slug(template):
    return template.id[len(template.topic) + 1:]


def _numbers(text):
    return [int(x) for x in re.findall(r"-?\d+", text)]


def _after(prompt, label):
    return _numbers(re.search(label + r"([\d, ]+)", prompt).group(1))


def test_every_tracing_point_has_its_templates():
    found = {}
    for t in TRACING:
        found.setdefault(t.topic[-1], set()).add(_slug(t))
    assert found == SLUGS


def test_strand_three_adds_about_sixty_items():
    assert len(TRACING) * build.COURSES["alevel-cs"].count >= 56


@pytest.mark.parametrize("template", TRACING, ids=lambda t: t.id)
def test_ocr_is_cited_by_location_only_and_the_dfe_content_is_quoted(template):
    item = make_item(template, 1, NOW)
    ocr = [c for c in item["citations"] if "ocr.org.uk" in c["url"]]
    dfe = [c for c in item["citations"] if c["url"] == DFE_URL]
    assert len(ocr) == 1 and "quote" not in ocr[0] and "retrieved_at" not in ocr[0]
    assert ocr[0]["location"] and "2.3.1" in ocr[0]["location"]
    assert len(dfe) == 1 and dfe[0]["source_type"] == "dfe_subject_content"
    assert dfe[0]["quote"] == "following and writing algorithms"
    assert "page 2" in dfe[0]["location"]
    assert item["source_ref"] == f"OCR H446 specification 2.3.1({template.topic[-1]})"


@pytest.mark.parametrize("template", TRACING, ids=lambda t: t.id)
def test_every_item_lists_the_procedure_it_states_as_a_fact(template):
    for item in generate(template, 7, NOW):
        assert item["facts"] and item["needs_human_approval"] is True


def _bubble(items):
    data, passes = list(items), []
    while True:
        swapped = False
        for i in range(len(data) - 1):
            if data[i] > data[i + 1]:
                data[i], data[i + 1], swapped = data[i + 1], data[i], True
        passes.append(list(data))
        if not swapped:
            return passes


def _template(slug):
    return next(t for t in TRACING if _slug(t) == slug)


def _answer_list(item):
    return _numbers(item["answer"]["accepted"][0])


def test_a_bubble_sort_pass_is_recomputed():
    for item in generate(_template("bubble-sort-pass"), 7, NOW):
        k = int(re.search(r"after pass (\d)", item["prompt"]).group(1))
        assert _answer_list(item) == _bubble(_after(item["prompt"], "List: "))[k - 1]


def test_the_number_of_bubble_sort_passes_counts_the_pass_with_no_swaps():
    for item in generate(_template("bubble-sort-pass-count"), 7, NOW):
        assert "no swaps" in item["prompt"]
        passes = _bubble(_after(item["prompt"], "List: "))
        assert item["answer"]["accepted"][0] == str(len(passes))


def test_an_insertion_sort_pass_is_recomputed():
    for item in generate(_template("insertion-sort-pass"), 7, NOW):
        k = int(re.search(r"after pass (\d)", item["prompt"]).group(1))
        data = _after(item["prompt"], "List: ")
        expected = sorted(data[:k + 1]) + data[k + 1:]
        assert _answer_list(item) == expected


def test_a_quick_sort_partition_keeps_each_group_in_order():
    for item in generate(_template("quick-sort-partition"), 7, NOW):
        data = _after(item["prompt"], "List: ")
        pivot = data[0]
        expected = [x for x in data[1:] if x < pivot] + [pivot] + [x for x in data[1:]
                                                                   if x >= pivot]
        assert _answer_list(item) == expected


def test_binary_search_steps_use_the_stated_midpoint():
    for item in generate(_template("binary-search-steps"), 7, NOW):
        assert "(low + high) DIV 2" in item["prompt"] and "numbered from 0" in item["prompt"]
        data = _after(item["prompt"], "List: ")
        target = int(re.search(r"looks for (\d+)", item["prompt"]).group(1))
        low, high, seen = 0, len(data) - 1, []
        while low <= high:
            mid = (low + high) // 2
            seen.append(data[mid])
            if data[mid] == target:
                break
            low, high = (mid + 1, high) if data[mid] < target else (low, mid - 1)
        assert _answer_list(item) == seen


def test_a_shortest_distance_is_recomputed_by_relaxing_every_edge():
    for item in generate(_template("shortest-distance"), 7, NOW):
        edges = [(a, b, int(w)) for a, b, w in re.findall(r"([A-F])-([A-F]) (\d+)",
                                                          item["prompt"])]
        start, end = re.search(r"from ([A-F]) to ([A-F])", item["prompt"]).groups()
        dist = {start: 0}
        for _ in range(6):
            for a, b, w in edges:
                for x, y in ((a, b), (b, a)):
                    if x in dist and dist[x] + w < dist.get(y, 10 ** 9):
                        dist[y] = dist[x] + w
        assert item["answer"]["accepted"] == [str(dist[end])]


def test_a_stack_holds_its_items_bottom_to_top():
    for item in generate(_template("stack-contents"), 7, NOW):
        contents = []
        for op, value in re.findall(r"(push|pop)\s?(\d*)", item["prompt"].split("operations:")[1]):
            if op == "push":
                contents.append(int(value))
            else:
                contents.pop()
        assert _answer_list(item) == contents


def test_circular_queue_pointers_wrap_round():
    for item in generate(_template("circular-queue-pointers"), 7, NOW):
        size = int(re.search(r"(\d) positions", item["prompt"]).group(1))
        front, rear = 0, -1
        for op in re.findall(r"enqueue \d+|dequeue", item["prompt"].split("operations:")[1]):
            if op == "dequeue":
                front = (front + 1) % size
            else:
                rear = (rear + 1) % size
        assert _answer_list(item) == [front, rear]


def _insert(tree, value):
    if tree is None:
        return [value, None, None]
    side = 1 if value < tree[0] else 2
    tree[side] = _insert(tree[side], value)
    return tree


def _walk(tree, order):
    if tree is None:
        return []
    left, right = _walk(tree[1], order), _walk(tree[2], order)
    return {"pre": [tree[0]] + left + right, "in": left + [tree[0]] + right,
            "post": left + right + [tree[0]]}[order]


def test_a_tree_traversal_is_recomputed():
    for item in generate(_template("tree-traversal"), 7, NOW):
        order = re.search(r"(pre|in|post)-order traversal", item["prompt"]).group(1)
        tree = None
        for value in _after(item["prompt"], "inserted in this order: "):
            tree = _insert(tree, value)
        assert _answer_list(item) == _walk(tree, order)


def test_every_list_answer_says_how_to_write_it():
    for template in TRACING:
        for item in generate(template, 7, NOW):
            if "," in item["answer"]["accepted"][0]:
                assert "separated by commas" in item["prompt"], item["id"]


def test_a_wrong_list_is_caught():
    from dataclasses import replace
    template = _template("bubble-sort-pass")

    def write(p):
        q = template.write(p)
        return {**q, "answer": {"accepted": ["1, 2, 3"]}}
    with pytest.raises(GenerationError):
        make_item(replace(template, write=write), 1, NOW)


def test_a_tree_question_is_not_a_chain_or_a_copy_of_the_input():
    for item in generate(_template("tree-traversal"), 7, NOW):
        values = _after(item["prompt"], "inserted in this order: ")
        assert _answer_list(item) != values, item["id"]


# Model check, 2026-12-01: "4 passes" is a right answer to "How many passes does it make?".
def test_a_pass_count_also_accepts_the_word_passes():
    for item in generate(_template("bubble-sort-pass-count"), 7, NOW):
        n = item["answer"]["accepted"][0]
        assert f"{n} passes" in item["answer"]["accepted"], item["id"]


# Lead, 2026-12-01: the path the explanation names is proved by the recheck (a path along the
# graph's edges, of the stated length, which is the shortest, and the only one of that length), and
# the engine record says exactly that.
DISTANCE = next(t for t in TEMPLATES if t.id.endswith("shortest-distance"))


def _checked(seed, change):
    from app.templates.core import cross_check, draw_params
    return cross_check(DISTANCE, draw_params(DISTANCE, seed),
                       change(make_item(DISTANCE, seed, NOW)))


def test_the_shortest_distance_record_says_the_named_path_is_checked():
    for item in generate(DISTANCE, 7, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["notes"].endswith(
            "The recheck established that the answer is the shortest distance from A, and that the "
            "path the explanation names runs along the graph's edges from A to the end node, has "
            "that length, and is the only path with that length.")


def _named(item):
    return re.search(r"The shortest path is ([A-F](?:-[A-F])+), of length (\d+)\.",
                     item["explanation"])


def test_a_wrong_named_path_is_caught():
    def other_path(item):
        item = dict(item)
        m = _named(item)
        nodes = m.group(1).split("-")
        # swap in a different route: drop a middle node if there is one, else add a detour
        wrong = nodes[:1] + nodes[2:] if len(nodes) > 2 else nodes[:1] + ["B"] + nodes[1:]
        item["explanation"] = item["explanation"].replace(m.group(1), "-".join(wrong))
        return item
    for seed in range(1, 8):
        assert _checked(seed, other_path), seed


def test_a_wrong_stated_length_is_caught():
    def longer(item):
        item = dict(item)
        m = _named(item)
        item["explanation"] = item["explanation"].replace(
            f"of length {m.group(2)}", f"of length {int(m.group(2)) + 1}")
        return item
    for seed in range(1, 8):
        assert _checked(seed, longer), seed


def test_the_path_count_finds_a_tie():
    from app.templates.alevel_cs_tracing import _paths_of_length
    square = [("A", "B", 1), ("B", "D", 1), ("A", "C", 1), ("C", "D", 1)]
    assert _paths_of_length(square, "A", "D", 2) == [["A", "B", "D"], ["A", "C", "D"]]
    assert _paths_of_length(square[:2], "A", "D", 2) == [["A", "B", "D"]]
