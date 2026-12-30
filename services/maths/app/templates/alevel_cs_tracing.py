"""A-Level Computer Science templates (OCR H446). Strand 3: algorithm tracing, specification
2.3.1 (e) and (f).

Answers are written with the CS engine (``app.cs.tracers``). Each template's ``recheck`` reads the
question text back and recomputes the answer with its own short implementation (not
``app.cs.tracers``), so the two must agree.

Every question states the exact procedure it depends on (left-to-right passes, when a bubble sort
stops, the pivot rule, the midpoint rule, positions numbered from 0, how a circular queue wraps),
so no answer relies on a convention the specification leaves open. A list answer is written with
commas, and the question says so.

Citations (lead ruling 2026-12-01): OCR is cited by location only, with no quoted text. The quoted
support is the DfE subject content for computer science (Open Government Licence v3.0).
"""

import re

from app.cs import tracers
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template


def _numbers(text: str) -> list[int]:
    return [int(x) for x in re.findall(r"-?\d+", text)]


def _commas(values) -> str:
    return ", ".join(str(v) for v in values)


def _match(pattern: str, prompt: str):
    m = re.fullmatch(pattern, prompt, flags=re.S)
    if not m:
        raise ValueError(f"the question does not read as expected: {prompt!r}")
    return m


def _same(item: dict, expected: str) -> list[str]:
    given = item["answer"]["accepted"][0]
    return [] if given == expected else [f"answer {given!r}, recomputed {expected!r}"]


def _ordinal(n: int) -> str:
    return {1: "first", 2: "second", 3: "third", 4: "fourth"}[n]


def _list(p, n=6) -> list[int]:
    return [p[f"x{i}"] for i in range(n)]


def _distinct(n=6):
    return Rule("the numbers are all different", lambda p: len(set(_list(p, n))) == n)


def _xs(n=6, low=2, high=60):
    return [IntParam(f"x{i}", low, high) for i in range(n)]


# ---- 2.3.1 (f) sorts ----

BUBBLE = ("A bubble sort puts this list into ascending order. In each pass it goes from left to "
          "right, comparing each pair of neighbouring items and swapping them if the left one is "
          "larger.")


def _write_bubble_pass(p):
    data, k = _list(p), p["k"]
    run = tracers.bubble_sort(data)
    after = run.passes[k - 1]
    return {
        "prompt": f"{BUBBLE} List: {_commas(data)}. What is the list after pass {k}? Give the "
                  "items separated by commas.",
        "answer": {"accepted": [_commas(after)]},
        "hint": "Work through one pass at a time, writing the list down after each pass.",
        "explanation": "Pass by pass: " + "; ".join(
            f"after pass {i + 1}, {_commas(x)}" for i, x in enumerate(run.passes[:k])) + ".",
    }


def _own_bubble(data):
    data, passes = list(data), []
    while True:
        swapped = False
        for i in range(len(data) - 1):
            if data[i] > data[i + 1]:
                data[i], data[i + 1] = data[i + 1], data[i]
                swapped = True
        passes.append(list(data))
        if not swapped:
            return passes


def _check_bubble_pass(p, item):
    m = _match(re.escape(BUBBLE) + r" List: ([\d, ]+)\. What is the list after pass (\d)\? Give "
               r"the items separated by commas\.", item["prompt"])
    passes = _own_bubble(_numbers(m.group(1)))
    return _same(item, _commas(passes[int(m.group(2)) - 1]))


def _write_bubble_count(p):
    data = _list(p)
    run = tracers.bubble_sort(data)
    n = len(run.passes)
    return {
        "prompt": f"{BUBBLE} It stops after the first pass that makes no swaps. List: "
                  f"{_commas(data)}. How many passes does it make, counting that last pass?",
        "answer": {"accepted": [str(n), f"{n} passes"]},
        "hint": "Write the list down after each pass and stop at the first pass with no swaps.",
        "explanation": "Pass by pass: " + "; ".join(
            f"after pass {i + 1}, {_commas(x)}" for i, x in enumerate(run.passes))
        + f". Pass {n} makes no swaps, so there are {n} passes.",
    }


def _check_bubble_count(p, item):
    m = _match(re.escape(BUBBLE) + r" It stops after the first pass that makes no swaps\. List: "
               r"([\d, ]+)\. How many passes does it make, counting that last pass\?",
               item["prompt"])
    data = _numbers(m.group(1))
    if data != _list(p):
        return ["the list in the question is not the drawn one"]
    return _same(item, str(len(_own_bubble(data))))


INSERTION = ("An insertion sort puts this list into ascending order. Pass 1 inserts the second "
             "item into its place among the items before it, pass 2 the third item, and so on.")


def _write_insertion(p):
    data, k = _list(p), p["k"]
    run = tracers.insertion_sort(data)
    return {
        "prompt": f"{INSERTION} List: {_commas(data)}. What is the list after pass {k}? Give the "
                  "items separated by commas.",
        "answer": {"accepted": [_commas(run.passes[k - 1])]},
        "hint": "After each pass, the items from the start up to the one just inserted are in "
                "order; the rest have not moved yet.",
        "explanation": "Pass by pass: " + "; ".join(
            f"after pass {i + 1}, {_commas(x)}" for i, x in enumerate(run.passes[:k])) + ".",
    }


def _check_insertion(p, item):
    m = _match(re.escape(INSERTION) + r" List: ([\d, ]+)\. What is the list after pass (\d)\? "
               r"Give the items separated by commas\.", item["prompt"])
    data, k = _numbers(m.group(1)), int(m.group(2))
    return _same(item, _commas(sorted(data[:k + 1]) + data[k + 1:]))


QUICK = ("A quick sort uses the first item as the pivot. Items smaller than the pivot go before "
         "it and all the others go after it, each group keeping the order it had.")


def _write_quick(p):
    data = _list(p)
    run = tracers.quick_sort(data)
    pivot, less, more = run.partitions[0]
    after = less + [pivot] + more
    return {
        "prompt": f"{QUICK} List: {_commas(data)}. What is the list after the first partition? "
                  "Give the items separated by commas.",
        "answer": {"accepted": [_commas(after)]},
        "hint": "Pick out the items smaller than the first item, keeping their order, then the "
                "rest.",
        "explanation": f"The pivot is {pivot}. Smaller: {_commas(less) or 'none'}. The others: "
                       f"{_commas(more) or 'none'}. So the list is {_commas(after)}.",
    }


def _check_quick(p, item):
    m = _match(re.escape(QUICK) + r" List: ([\d, ]+)\. What is the list after the first "
               r"partition\? Give the items separated by commas\.", item["prompt"])
    data = _numbers(m.group(1))
    pivot = data[0]
    return _same(item, _commas([x for x in data[1:] if x < pivot] + [pivot]
                               + [x for x in data[1:] if x >= pivot]))


# ---- 2.3.1 (f) binary search and shortest distance ----

BINARY = ("A binary search looks for {target} in this list, which is in ascending order. "
          "Positions are numbered from 0. It starts with low = 0 and high = the last position, "
          "looks at the item at mid = (low + high) DIV 2, and then moves low to mid + 1 or high "
          "to mid - 1 until it finds the item or low is greater than high.")


def _sorted_list(p):
    return sorted(_list(p, p["n"]))


def _write_binary(p):
    data = _sorted_list(p)
    target = data[p["t"] % len(data)] if p["found"] == 1 else p["miss"]
    run = tracers.binary_search(data, target)
    seen = [step[3] for step in run.steps]
    result = (f"finds {target} at position {run.index}" if run.index >= 0
              else "stops without finding it")
    return {
        "prompt": BINARY.format(target=target) + f" List: {_commas(data)}. Which items does it "
                  "look at, in order? Give them separated by commas.",
        "answer": {"accepted": [_commas(seen)]},
        "hint": "Keep track of low, high and mid at every step.",
        "explanation": "Step by step: " + "; ".join(
            f"low {lo}, high {hi}, mid {mid}, item {v}" for lo, hi, mid, v in run.steps)
        + f". It {result}.",
    }


def _check_binary(p, item):
    m = _match(r"A binary search looks for (\d+) in this list.*? List: ([\d, ]+)\. Which items "
               r"does it look at, in order\? Give them separated by commas\.", item["prompt"])
    if "mid = (low + high) DIV 2" not in item["prompt"]:
        return ["the midpoint rule is not stated"]
    target, data = int(m.group(1)), _numbers(m.group(2))
    if data != _sorted_list(p):
        return ["the list in the question is not the drawn one"]
    low, high, seen = 0, len(data) - 1, []
    while low <= high:
        mid = (low + high) // 2
        seen.append(data[mid])
        if data[mid] == target:
            break
        if data[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return _same(item, _commas(seen))


EDGES = [("A", "B"), ("A", "C"), ("B", "C"), ("B", "D"), ("C", "D"), ("C", "E"), ("D", "E"),
         ("D", "F"), ("E", "F")]


def _edges(p) -> dict:
    return {edge: p[f"w{i}"] for i, edge in enumerate(EDGES)}


def _write_distance(p):
    edges, end = _edges(p), "DEF"[p["end"]]
    run = tracers.dijkstra(edges, "A")
    listed = ", ".join(f"{a}-{b} {w}" for (a, b), w in edges.items())
    path = run.path_to(end)
    return {
        "prompt": f"A graph has nodes A to F. Its edges can be used in either direction, with "
                  f"these weights: {listed}. What is the length of the shortest path from A to "
                  f"{end}?",
        "answer": {"accepted": [str(run.distances[end])]},
        "hint": "Keep the shortest distance found so far to each node, starting from A, and "
                "update it whenever a shorter route turns up.",
        "explanation": f"The shortest path is {'-'.join(path)}, of length "
                       f"{run.distances[end]}.",
    }


def _paths_of_length(edges, start: str, end: str, length: int) -> list[list[str]]:
    """Every simple path from ``start`` to ``end`` whose weights add up to ``length``, by
    trying every route (not app.cs.tracers)."""
    graph = {}
    for a, b, w in edges:
        graph.setdefault(a, []).append((b, w))
        graph.setdefault(b, []).append((a, w))
    found = []

    def walk(path, total):
        if total > length:
            return
        if path[-1] == end:
            if total == length:
                found.append(list(path))
            return
        for nxt, w in sorted(graph.get(path[-1], [])):
            if nxt not in path:
                walk(path + [nxt], total + w)
    walk([start], 0)
    return found


def _check_distance(p, item):
    m = _match(r"A graph has nodes A to F\. Its edges can be used in either direction, with these "
               r"weights: (.+)\. What is the length of the shortest path from (A) to ([A-F])\?",
               item["prompt"])
    edges = [(a, b, int(w)) for a, b, w in re.findall(r"([A-F])-([A-F]) (\d+)", m.group(1))]
    if {(a, b): w for a, b, w in edges} != _edges(p):
        return ["the weights in the question are not the drawn ones"]
    dist = {"A": 0}
    for _ in range(len(edges)):  # relax every edge, both ways (Bellman-Ford)
        for a, b, w in edges:
            for x, y in ((a, b), (b, a)):
                if x in dist and dist[x] + w < dist.get(y, float("inf")):
                    dist[y] = dist[x] + w
    end = m.group(3)
    errors = _same(item, str(dist[end]))
    # The path the explanation names (lead, 2026-12-01): along the graph's edges from A to the end
    # node, of the stated length, which is the shortest, and the only path of that length.
    named = re.search(r"The shortest path is ([A-F](?:-[A-F])+), of length (\d+)\.",
                      item.get("explanation", ""))
    if not named:
        return errors + ["the explanation does not name the path and its length"]
    nodes, stated = named.group(1).split("-"), int(named.group(2))
    weight = {frozenset((a, b)): w for a, b, w in edges}
    steps = list(zip(nodes, nodes[1:]))
    if nodes[0] != "A" or nodes[-1] != end or any(frozenset(s) not in weight for s in steps):
        return errors + [f"{named.group(1)} is not a path from A to {end} along the edges"]
    if sum(weight[frozenset(s)] for s in steps) != stated or stated != dist[end]:
        return errors + [f"{named.group(1)} does not have the shortest length {dist[end]}"]
    if _paths_of_length(edges, "A", end, stated) != [nodes]:
        return errors + [f"{named.group(1)} is not the only path of length {stated}"]
    return errors


def _unique_shortest(p) -> bool:
    """Only one shortest path, so the explanation's path is the path."""
    edges, end = _edges(p), "DEF"[p["end"]]
    best = tracers.dijkstra(edges, "A").distances[end]
    graph = {}
    for (a, b), w in edges.items():
        graph.setdefault(a, []).append((b, w))
        graph.setdefault(b, []).append((a, w))
    count = 0

    def walk(node, length, seen):
        nonlocal count
        if length > best:
            return
        if node == end:
            count += length == best
            return
        for nxt, w in graph[node]:
            if nxt not in seen:
                walk(nxt, length + w, seen | {nxt})
    walk("A", 0, {"A"})
    return count == 1


# ---- 2.3.1 (e) stacks, queues and trees ----

def _stack_ops(p) -> list:
    """Pushes and pops from the drawn numbers: each bit of ``pattern`` says push (1) or pop (0)."""
    ops, values = [], iter(_list(p))
    for i in range(8):
        if p["pattern"] >> (7 - i) & 1:
            value = next(values, None)
            if value is None:
                break
            ops.append(("push", value))
        else:
            ops.append(("pop",))
    return ops


def _stack_ok(p) -> bool:
    run = tracers.stack(_stack_ops(p), 5)
    pops = sum(1 for op in _stack_ops(p) if op[0] == "pop")
    return not run.errors and bool(run.contents) and pops >= 2


def _write_stack(p):
    ops = _stack_ops(p)
    run = tracers.stack(ops, 5)
    words = ", ".join(f"push {op[1]}" if op[0] == "push" else "pop" for op in ops)
    return {
        "prompt": "A stack can hold 5 items and starts empty. A push adds an item to the top and "
                  f"a pop removes the item at the top. It carries out these operations: {words}. "
                  "Which items are in the stack now, from bottom to top? Give them separated by "
                  "commas.",
        "answer": {"accepted": [_commas(run.contents)]},
        "hint": "Write the stack down after each operation, with the top at the right.",
        "explanation": f"The pops remove {_commas(run.removed)}, in that order. The stack is left "
                       f"holding {_commas(run.contents)}, bottom to top.",
    }


def _check_stack(p, item):
    m = _match(r"A stack can hold 5 items and starts empty\. A push adds an item to the top and a "
               r"pop removes the item at the top\. It carries out these operations: (.+)\. Which "
               r"items are in the stack now, from bottom to top\? Give them separated by commas\.",
               item["prompt"])
    contents = []
    for op, value in re.findall(r"(push|pop) ?(\d*)", m.group(1)):
        if op == "push":
            contents.append(int(value))
        else:
            contents.pop()
    return _same(item, _commas(contents))


def _queue_ops(p) -> list:
    ops, values = [], iter(_list(p, 8))
    for i in range(10):
        if p["pattern"] >> (9 - i) & 1:
            value = next(values, None)
            if value is None:
                break
            ops.append(("enqueue", value))
        else:
            ops.append(("dequeue",))
    return ops


def _queue_ok(p) -> bool:
    ops = _queue_ops(p)
    run = tracers.queue(ops, p["size"])
    enqueues = sum(op[0] == "enqueue" for op in ops)
    return not run.errors and enqueues > p["size"]  # so the rear pointer wraps round


def _write_queue(p):
    ops, size = _queue_ops(p), p["size"]
    run = tracers.queue(ops, size)
    words = ", ".join(f"enqueue {op[1]}" if op[0] == "enqueue" else "dequeue" for op in ops)
    return {
        "prompt": f"A circular queue is stored in an array with {size} positions, numbered 0 to "
                  f"{size - 1}. The front pointer starts at 0 and the rear pointer at -1. An "
                  "enqueue moves the rear pointer on one place and stores the item there; a "
                  "dequeue removes the item at the front and moves the front pointer on one "
                  f"place. Moving on from position {size - 1} goes back to 0. It carries out "
                  f"these operations: {words}. What are the front and rear pointers now? Give "
                  "them as front, rear, separated by commas.",
        "answer": {"accepted": [_commas([run.front, run.rear])]},
        "hint": "Keep both pointers written down and update one of them at each operation.",
        "explanation": f"After {sum(o[0] == 'enqueue' for o in ops)} enqueues and "
                       f"{sum(o[0] == 'dequeue' for o in ops)} dequeues, wrapping round after "
                       f"position {size - 1}, the front pointer is {run.front} and the rear "
                       f"pointer is {run.rear}.",
    }


def _check_queue(p, item):
    m = _match(r"A circular queue is stored in an array with (\d) positions.*?It carries out "
               r"these operations: (.+)\. What are the front and rear pointers now\? Give them as "
               r"front, rear, separated by commas\.", item["prompt"])
    size, front, rear = int(m.group(1)), 0, -1
    if size != p["size"]:
        return ["the queue size in the question is not the drawn one"]
    for op in re.findall(r"enqueue \d+|dequeue", m.group(2)):
        if op == "dequeue":
            front = (front + 1) % size
        else:
            rear = (rear + 1) % size
    return _same(item, _commas([front, rear]))


ORDERS = {1: ("pre", "visits a node, then its left subtree, then its right subtree"),
          2: ("in", "visits a node's left subtree, then the node, then its right subtree"),
          3: ("post", "visits a node's left subtree, then its right subtree, then the node")}


def _write_tree(p):
    values = _list(p, 7)
    order, rule = ORDERS[p["order"]]
    tree = tracers.BinarySearchTree(values)
    walked = {"pre": tree.pre_order, "in": tree.in_order, "post": tree.post_order}[order]()
    a = "an" if order == "in" else "a"
    return {
        "prompt": "Numbers are added to an empty binary search tree, smaller values going to the "
                  "left and larger values to the right, inserted in this order: "
                  f"{_commas(values)}. {a.capitalize()} {order}-order traversal {rule}. What does {a} "
                  f"{order}-order traversal of the tree output? Give the numbers separated by "
                  "commas.",
        "answer": {"accepted": [_commas(walked)]},
        "hint": "Draw the tree first, one insertion at a time, then walk it.",
        "explanation": f"The root is {values[0]}. Walking the tree {order}-order gives "
                       f"{_commas(walked)}.",
    }


def _depth(node) -> int:
    return 0 if node is None else 1 + max(_depth(node[1]), _depth(node[2]))


def _tree_ok(p) -> bool:
    values = _list(p, 7)
    tree = tracers.BinarySearchTree(values)
    order = ORDERS[p["order"]][0]
    walked = {"pre": tree.pre_order, "in": tree.in_order, "post": tree.post_order}[order]()
    return _depth(tree.root) <= 4 and walked != values and (order == "in"
                                                            or walked != sorted(values))


def _check_tree(p, item):
    m = _match(r"Numbers are added to an empty binary search tree, smaller values going to the "
               r"left and larger values to the right, inserted in this order: ([\d, ]+)\. An? "
               r"(pre|in|post)-order traversal .+\. What does an? (pre|in|post)-order traversal of "
               r"the tree output\? Give the numbers separated by commas\.", item["prompt"])
    tree = None

    def insert(node, value):
        if node is None:
            return [value, None, None]
        side = 1 if value < node[0] else 2
        node[side] = insert(node[side], value)
        return node

    def walk(node, order):
        if node is None:
            return []
        left, right = walk(node[1], order), walk(node[2], order)
        return {"pre": [node[0]] + left + right, "in": left + [node[0]] + right,
                "post": left + right + [node[0]]}[order]
    for value in _numbers(m.group(1)):
        tree = insert(tree, value)
    return _same(item, _commas(walk(tree, m.group(3))))


# ---- facts (decision 0009): procedures the questions state that no quoted source states ----

def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


BUBBLE_FACT = _fact(
    "A bubble sort makes passes through the list, comparing neighbouring items and swapping them "
    "when they are out of order; it can stop after a pass that makes no swaps.",
    "How does a bubble sort work, and when can it stop?")
INSERTION_FACT = _fact(
    "An insertion sort takes each item in turn, from the second onwards, and inserts it into its "
    "place among the items before it, which are already in order.",
    "How does an insertion sort work?")
QUICK_FACT = _fact(
    "A quick sort picks a pivot and partitions the list into the items before the pivot and the "
    "items after it, then sorts each part the same way.",
    "How does a quick sort partition a list?")
BINARY_FACT = _fact(
    "A binary search on an ordered list looks at the middle item, then discards the half that "
    "cannot hold the target, until it finds the item or nothing is left.",
    "How does a binary search work?")
SHORTEST_FACT = _fact(
    "Dijkstra's algorithm finds the shortest path from a start node by repeatedly visiting the "
    "unvisited node with the smallest known distance and updating its neighbours' distances.",
    "How does Dijkstra's algorithm find shortest paths?")
STACK_FACT = _fact(
    "A stack is last in, first out: a push adds an item to the top and a pop removes the item "
    "at the top.",
    "How do push and pop work on a stack?")
QUEUE_FACT = _fact(
    "A queue is first in, first out; in a circular queue the front and rear pointers move on one "
    "place at each dequeue and enqueue, wrapping from the last position back to the first.",
    "How do the front and rear pointers of a circular queue change?")
TREE_FACT = _fact(
    "In a binary search tree, smaller values go to the left of a node and larger values to the "
    "right. A pre-order traversal visits the node, then the left subtree, then the right; "
    "in-order visits left, node, right; post-order visits left, right, node.",
    "How are values placed in a binary search tree, and in what order do pre-order, in-order and "
    "post-order traversals visit the nodes?")


# ---- the templates ----

ENGINE_NOTE = ("Template cross-check: the CS engine (services/maths/app/cs/tracers) wrote the "
               "answer, and the template's recheck read the question text back and recomputed it "
               "by a second method (its own short implementation of the stated procedure); the "
               "two agreed.")


# Lead ruling 2026-12-01: a record that says exactly what the recheck established, where it
# checks more than the answer (tied to the check by tests).
DISTANCE_NOTE = (ENGINE_NOTE + " The recheck established that the answer is the shortest distance "
                 "from A, and that the path the explanation names runs along the graph's edges "
                 "from A to the end node, has that length, and is the only path with that length.")
NOTES = {"shortest-distance": (DISTANCE_NOTE, 2), "tree-traversal": (ENGINE_NOTE, 2)}


def _t(slug, letter, write, recheck, params, rules=(), difficulty=2, seconds=120, facts=()):
    topic = f"alevel-cs-ocr-2-3-1-{letter}"

    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return Template(
        id=f"{topic}-{slug}", version=NOTES.get(slug, (None, 1))[1], topic=topic, learning_point=f"{topic}-lp-{slug}",
        type="short_answer", difficulty=difficulty, expected_seconds=seconds, marks=1,
        source_ref=f"OCR H446 specification 2.3.1({letter})",
        citations=(sources.ocr_location(topic), dict(sources.FOLLOWING_ALGORITHMS)),
        params=tuple(params), rules=tuple(rules), write=written, recheck=recheck,
        engine_tool="revisionden-cs-engine", engine_note=NOTES.get(slug, (ENGINE_NOTE,))[0])


def _pass_exists(p) -> bool:
    passes = tracers.bubble_sort(_list(p)).passes
    return len(passes) > p["k"] and passes[p["k"] - 1] != _list(p)


TEMPLATES = [
    _t("bubble-sort-pass", "f", _write_bubble_pass, _check_bubble_pass,
       _xs() + [IntParam("k", 1, 3)],
       [_distinct(), Rule("pass k changes the list and is not the last pass", _pass_exists)],
       facts=(BUBBLE_FACT,)),
    _t("bubble-sort-pass-count", "f", _write_bubble_count, _check_bubble_count, _xs(),
       [_distinct(), Rule("it takes at least 3 passes",
                          lambda p: len(tracers.bubble_sort(_list(p)).passes) >= 3)],
       facts=(BUBBLE_FACT,)),
    _t("insertion-sort-pass", "f", _write_insertion, _check_insertion,
       _xs() + [IntParam("k", 2, 4)],
       [_distinct(), Rule("the pass moves an item",
                          lambda p: tracers.insertion_sort(_list(p)).passes[p["k"] - 1]
                          != tracers.insertion_sort(_list(p)).passes[p["k"] - 2])],
       facts=(INSERTION_FACT,)),
    _t("quick-sort-partition", "f", _write_quick, _check_quick, _xs(),
       [_distinct(), Rule("the pivot has items on both sides",
                          lambda p: min(_list(p)[1:]) < p["x0"] < max(_list(p)[1:]))],
       facts=(QUICK_FACT,)),
    _t("binary-search-steps", "f", _write_binary, _check_binary,
       _xs(12, 1, 99) + [IntParam("n", 9, 12), IntParam("t", 0, 11), IntParam("found", 1, 2),
                         IntParam("miss", 1, 99)],
       [_distinct(12),
        Rule("a missing target is really missing",
             lambda p: p["found"] == 1 or p["miss"] not in _sorted_list(p)),
        Rule("it looks at 3 or more items",
             lambda p: len(tracers.binary_search(
                 _sorted_list(p), _sorted_list(p)[p["t"] % p["n"]] if p["found"] == 1
                 else p["miss"]).steps) >= 3)],
       difficulty=3, seconds=150, facts=(BINARY_FACT,)),
    _t("shortest-distance", "f", _write_distance, _check_distance,
       [IntParam(f"w{i}", 1, 9) for i in range(len(EDGES))] + [IntParam("end", 0, 2)],
       [Rule("there is only one shortest path", _unique_shortest),
        Rule("the shortest path is not the direct edge",
             lambda p: len(tracers.dijkstra(_edges(p), "A").path_to("DEF"[p["end"]])) >= 3)],
       difficulty=3, seconds=180, facts=(SHORTEST_FACT,)),
    _t("stack-contents", "e", _write_stack, _check_stack,
       _xs() + [IntParam("pattern", 0, 255)],
       [Rule("no operation fails, and the stack is not empty at the end", _stack_ok)],
       facts=(STACK_FACT,)),
    _t("circular-queue-pointers", "e", _write_queue, _check_queue,
       _xs(8) + [IntParam("pattern", 0, 1023), IntParam("size", 4, 5)],
       [Rule("no operation fails, and the rear pointer wraps round", _queue_ok)],
       difficulty=3, seconds=150, facts=(QUEUE_FACT,)),
    _t("tree-traversal", "e", _write_tree, _check_tree,
       _xs(7, 1, 99) + [IntParam("order", 1, 3)],
       [_distinct(7), Rule("the tree is at most 4 levels deep and the traversal is not just the "
                           "insertion order", _tree_ok)],
       difficulty=3, seconds=150, facts=(TREE_FACT,)),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 2.3.1 (f)
    "cs-bubble-sort": ("bubble-sort-pass", "bubble-sort-pass-count"),
}
