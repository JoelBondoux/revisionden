"""A-Level Computer Science templates (OCR H446). Strand 6b: linked lists and hash tables,
specification 1.4.2 (c) (creating, traversing, adding to and removing from data structures).

Every question states its conventions. A linked list is a table of 8 places numbered 0 to 7; the
question lists each used place's data and pointer in place order, gives the start pointer, and
says a pointer of null marks the end of the list; insert and delete questions say the items are
kept in alphabetical order, and insert questions say a new item goes in the lowest-numbered free
place. A hash table has 7 or 11 places; each key goes in place key MOD size, and if that place is
taken, in the next free place, wrapping from the last place to place 0.

The CS engine (``app.cs.structures``) gives each answer. Each template's ``recheck`` reads the
table back from the question and works the answer out by a second method (a pointer walk with its
own loop, the sorted order for neighbours, a fresh probe of each key), so the two must agree; it
also checks the working the explanation gives. Each template's engine record says exactly what its
recheck established.
"""

import re

from app.cs import structures
from app.cs.structures import LinkedList
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

TOPIC = "alevel-cs-ocr-1-4-2-c"
ENGINE = "services/maths/app/cs/structures"
WORDS = ("Ant", "Bat", "Bee", "Cat", "Cod", "Dog", "Eel", "Elk", "Fox", "Gnu", "Hen", "Owl", "Pig",
         "Ram", "Yak")
PLACES = 8
ITEMS = 4
KEYS = 5
SIZES = (7, 11)
NULL = "null"


def _note(established: str) -> str:
    return (f"Template cross-check: the CS engine ({ENGINE}) wrote the answer, and the template's "
            "recheck read the table back from the question and worked it out by a second method "
            "(its own pointer walk, the sorted order for neighbours, a fresh probe of each key); "
            "the two agreed. The recheck established that "
            f"{established}")


def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


LIST_FACT = _fact("In a linked list, each node holds its data and a pointer to the next node, and "
                  "following the pointers from the start pointer visits the nodes in list order.",
                  "How do you visit the nodes of a linked list in order?")
INSERT_FACT = _fact("To insert a node into a linked list, the new node's pointer is set to the node "
                    "that will follow it, and the pointer of the node before it is changed to point "
                    "to the new node.",
                    "Which pointers change when a node is inserted into a linked list?")
DELETE_FACT = _fact("To delete a node from a linked list, the pointer of the node before it is "
                    "changed to point to the node after it.",
                    "Which pointer changes when a node is deleted from a linked list?")
START_FACT = _fact("To insert a node at the front of a linked list, the new node's pointer is set to "
                   "the old first node and the start pointer is changed to point to the new node.",
                   "Which pointers change when a node is inserted at the front of a linked list?")
HASH_FACT = _fact("A hash table stores each key in the place its hash function gives; with linear "
                  "probing, a key whose place is taken goes in the next free place.",
                  "Where does linear probing put a key whose place in a hash table is taken?")
SEARCH_FACT = _fact("Searching a hash table that uses linear probing starts at the key's hashed "
                    "place and examines places in turn until it finds the key.",
                    "How does a search find a key in a hash table that uses linear probing?")


def _and(words) -> str:
    words = [str(w) for w in words]
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


def _ptr(p) -> str:
    return NULL if p is None else str(p)


# ---- the question's tables ----

def _order(p, sort: bool) -> list[str]:
    words = [WORDS[p[f"w{i}"]] for i in range(ITEMS)]
    return sorted(words) if sort else words


def _linked(p, sort: bool) -> LinkedList:
    order, places = _order(p, sort), [p[f"pos{i}"] for i in range(ITEMS)]
    nodes = {places[k]: (order[k], places[k + 1] if k + 1 < ITEMS else None)
             for k in range(ITEMS)}
    return LinkedList(nodes, start=places[0], size=PLACES)


def _list_sentence(ll: LinkedList) -> str:
    held = _and(f"place {i} holds {d} with pointer {_ptr(n)}"
                for i, (d, n) in sorted(ll.nodes.items()))
    return (f"A linked list is stored in a table of {PLACES} places, numbered 0 to {PLACES - 1}. "
            f"{held[0].upper()}{held[1:]}; the other places are free. The start pointer is "
            f"{ll.start}. A pointer of null marks the end of the list.")


def parse_list(prompt: str) -> LinkedList:
    """The linked list a question describes."""
    nodes = {int(i): (d, None if n == NULL else int(n))
             for i, d, n in re.findall(r"[Pp]lace (\d) holds (\w+) with pointer (\d|null)", prompt)}
    m = re.search(r"The start pointer is (\d)\.", prompt)
    if not nodes or not m:
        raise ValueError(f"the question describes no linked list: {prompt!r}")
    return LinkedList(nodes, start=int(m.group(1)), size=PLACES)


def _keys(p) -> list[int]:
    return [p[f"k{i}"] for i in range(KEYS)]


def _hash_sentence(keys, size) -> str:
    return (f"The keys {_and(keys)} are inserted in that order into a hash table of {size} places, "
            f"numbered 0 to {size - 1}. Each key goes in place key MOD {size}; if that place is "
            f"taken, the key goes in the next free place, wrapping from place {size - 1} to "
            "place 0.")


def parse_hash(prompt: str) -> tuple[list[int], int, int]:
    """The keys, the table size and the key a question asks about."""
    m = re.search(r"The keys (.+?) are inserted in that order into a hash table of (\d+) places",
                  prompt)
    t = re.search(r"(?:In which place is|A search for) (\d+) ", prompt)
    if not m or not t:
        raise ValueError(f"the question describes no hash table: {prompt!r}")
    return [int(k) for k in re.split(r", | and ", m.group(1))], int(m.group(2)), int(t.group(1))


# ---- second method: the recheck's own working ----

def _walk(nodes: dict, start) -> list[int]:
    seen, at = [], start
    while at is not None and at not in seen and len(seen) <= PLACES:
        seen.append(at)
        at = nodes[at][1]
    return seen


def _probe_path(table: list, key: int) -> list[int]:
    """Places a fresh probe examines from key MOD size until it reaches key or a free place."""
    size = len(table)
    path = [(key % size + step) % size for step in range(size)]
    out = []
    for at in path:
        out.append(at)
        if table[at] in (None, key):
            break
    return out


def _says(item, working) -> list[str]:
    head = item.get("explanation", "").rpartition(", so ")[0]
    return [] if head == working else [f"the explanation's working {head!r}, not {working!r}"]


def _ends(item, ending) -> list[str]:
    return ([] if item.get("explanation", "").endswith(ending)
            else ["the explanation does not end with the recomputed answer"])


def _answer_is(item, accepted) -> list[str]:
    got = item["answer"]["accepted"]
    return [] if got == accepted else [f"answer {got[0]!r}, recomputed {accepted[0]!r}"]


def _held(nodes, data) -> int:
    return next(i for i, (d, _) in nodes.items() if d == data)


# ---- the templates ----

def _visits(nodes, walk) -> str:
    return ("From the start pointer, the list visits "
            + _and(f"place {i} ({nodes[i][0]})" for i in walk) + ", whose pointer is null")


def _list_answers(items) -> dict:
    return {"accepted": [", ".join(items), ",".join(items)]}


def _write_traverse(p):
    ll = _linked(p, sort=False)
    order = ll.traverse()
    return {
        "prompt": f"{_list_sentence(ll)} List the items in the order the linked list holds them, "
                  "separated by commas.",
        "answer": _list_answers(order),
        "hint": "Start at the place the start pointer gives and follow each pointer in turn.",
        "explanation": f"{_visits(ll.nodes, ll._walk())}, so the order is {', '.join(order)}."}


def _check_traverse(p, item):
    ll = parse_list(item["prompt"])
    walk = _walk(ll.nodes, ll.start)
    order = [ll.nodes[i][0] for i in walk]
    return (_says(item, _visits(ll.nodes, walk)) + _answer_is(item, _list_answers(order)["accepted"])
            + _ends(item, f"so the order is {', '.join(order)}."))


ORDERED = "The items are kept in alphabetical order"


def _write_insert(p):
    ll = _linked(p, sort=True)
    new = WORDS[p["w4"]]
    question = (f"{_list_sentence(ll)} {ORDERED}, and a new item goes in the lowest-numbered free "
                f"place. {new} is added to the list.")
    order = ll.traverse()
    before = max(w for w in order if w < new)
    after = min(w for w in order if w > new)
    old = ll.nodes[_held(ll.nodes, before)][1]
    place = ll.insert_in_order(new)
    answer = ll.nodes[_held(ll.nodes, before)][1]
    return {
        "prompt": f"{question} What is the pointer in the place holding {before} afterwards?",
        "answer": {"accepted": [str(answer)]},
        "hint": "Find where the new item belongs in alphabetical order, then decide which "
                "pointers must change to link it in.",
        "explanation": f"{new} comes after {before} and before {after}, and the lowest-numbered "
                       f"free place is {place}; {new} goes there with pointer {old}, and "
                       f"{before}'s pointer changes from {old} to {place}, so the pointer in the "
                       f"place holding {before} is {answer}."}


def _check_insert(p, item):
    ll = parse_list(item["prompt"])
    new, before = re.search(r"(\w+) is added to the list\. What is the pointer in the place "
                            r"holding (\w+) afterwards\?", item["prompt"]).groups()
    order = sorted(d for d, _ in ll.nodes.values())
    after = min(w for w in order if w > new)
    free = min(i for i in range(PLACES) if i not in ll.nodes)
    old = ll.nodes[_held(ll.nodes, before)][1]
    errors = []
    if before != max(w for w in order if w < new):
        errors.append("the question asks about the wrong item")
    working = (f"{new} comes after {before} and before {after}, and the lowest-numbered free "
               f"place is {free}; {new} goes there with pointer {old}, and {before}'s pointer "
               f"changes from {old} to {free}")
    return (errors + _says(item, working) + _answer_is(item, [str(free)])
            + _ends(item, f"so the pointer in the place holding {before} is {free}."))


def _write_delete(p):
    ll = _linked(p, sort=True)
    question = f"{_list_sentence(ll)} {ORDERED}."
    order = ll.traverse()
    gone = order[p["d"]]
    before = order[p["d"] - 1]
    taken = ll.nodes[_held(ll.nodes, gone)][1]
    old = ll.nodes[_held(ll.nodes, before)][1]
    ll.delete(gone)
    answer = _ptr(ll.nodes[_held(ll.nodes, before)][1])
    return {
        "prompt": f"{question} {gone} is deleted from the list. What is the pointer in the "
                  f"place holding {before} afterwards?",
        "answer": {"accepted": [answer]},
        "hint": "Find the item before the one being deleted, and what the deleted item's pointer "
                "held.",
        "explanation": f"{gone} comes after {before}, and {gone}'s pointer is {_ptr(taken)}, so "
                       f"{before}'s pointer changes from {old} to {_ptr(taken)}, so the pointer "
                       f"in the place holding {before} is {answer}."}


def _check_delete(p, item):
    ll = parse_list(item["prompt"])
    gone, before = re.search(r"(\w+) is deleted from the list\. What is the pointer in the place "
                             r"holding (\w+) afterwards\?", item["prompt"]).groups()
    walk = _walk(ll.nodes, ll.start)
    order = [ll.nodes[i][0] for i in walk]
    errors = [] if order.index(gone) == order.index(before) + 1 else [
        "the question asks about the wrong item"]
    taken = _ptr(ll.nodes[_held(ll.nodes, gone)][1])
    old = ll.nodes[_held(ll.nodes, before)][1]
    working = (f"{gone} comes after {before}, and {gone}'s pointer is {taken}, so {before}'s "
               f"pointer changes from {old} to {taken}")
    return (errors + _says(item, working) + _answer_is(item, [taken])
            + _ends(item, f"so the pointer in the place holding {before} is {taken}."))


def _taken(table, path) -> str:
    return _and(f"place {at} holds {table[at]}" for at in path[:-1])


def _write_hash_place(p):
    keys, size = _keys(p), SIZES[p["sz"]]
    target = keys[p["t"]]
    before = structures.hash_insert(keys[:p["t"]], size)
    place = structures.hash_insert(keys, size).index(target)
    path = _probe_path(before, target)
    return {
        "prompt": f"{_hash_sentence(keys, size)} In which place is {target} stored?",
        "answer": {"accepted": [str(place)]},
        "hint": "Insert the keys one at a time, keeping track of which places are already taken.",
        "explanation": f"{target} MOD {size} is {target % size}; when {target} is inserted, "
                       f"{_taken(before, path)}, so {target} is stored in place {place}."}


def _check_hash_place(p, item):
    keys, size, target = parse_hash(item["prompt"])
    table: list = [None] * size
    for key in keys:
        path = _probe_path(table, key)
        if key == target:
            working = (f"{target} MOD {size} is {target % size}; when {target} is inserted, "
                       f"{_taken(table, path)}")
            return (_says(item, working) + _answer_is(item, [str(path[-1])])
                    + _ends(item, f"so {target} is stored in place {path[-1]}."))
        table[path[-1]] = key
    return [f"{target} is not one of the keys"]


def _write_hash_search(p):
    keys, size = _keys(p), SIZES[p["sz"]]
    target = keys[p["t"]]
    table = structures.hash_insert(keys, size)
    count = structures.probes(table, target)
    path = _probe_path(table, target)
    return {
        "prompt": f"{_hash_sentence(keys, size)} A search for {target} starts at place {target} MOD "
                  f"{size} and examines places in turn until it finds the key. How many places "
                  "does it examine?",
        "answer": {"accepted": [str(count)]},
        "hint": "Build the whole table first, then follow the search from the key's hashed place.",
        "explanation": f"{target} MOD {size} is {target % size}, and the search examines places "
                       f"{_and(path)}, finding {target} in the last of them, so it examines "
                       f"{count} places."}


def _check_hash_search(p, item):
    keys, size, target = parse_hash(item["prompt"])
    table: list = [None] * size
    for key in keys:
        table[_probe_path(table, key)[-1]] = key
    path = _probe_path(table, target)
    working = (f"{target} MOD {size} is {target % size}, and the search examines places "
               f"{_and(path)}, finding {target} in the last of them")
    return (_says(item, working) + _answer_is(item, [str(len(path))])
            + _ends(item, f"so it examines {len(path)} places."))



# ---- more forms toward 10 families (lead 2026-12-15: topics furthest below 10 first) ----

def _broken(p) -> LinkedList:
    """The alphabetical list with one pointer skipping the next item."""
    ll = _linked(p, sort=True)
    places = [p[f"pos{i}"] for i in range(ITEMS)]
    k = p["bad"]
    data, _ = ll.nodes[places[k]]
    ll.nodes[places[k]] = (data, places[k + 2] if k + 2 < ITEMS else None)
    return ll


def _wrong_pointer_explanation(order, places, bad, got, want) -> str:
    return (f"In alphabetical order the items are {_and(order)}, held in places {_and(places)}, "
            f"so each pointer should give the next of those places; place {bad} has pointer "
            f"{_ptr(got)}, not {_ptr(want)}, so the wrong pointer is in place {bad}.")


def _write_list_wrong_pointer(p):
    ll = _broken(p)
    right = _linked(p, sort=True)
    bad = p[f"pos{p['bad']}"]
    order = right.traverse()
    places = right._walk()
    return {
        "prompt": f"One pointer in the following linked list is wrong. {_list_sentence(ll)} "
                  f"{ORDERED}, so following the pointers should visit all {ITEMS} items in that order. Which "
                  "place holds the wrong pointer?",
        "answer": {"accepted": [str(bad)]},
        "hint": "Put the items in alphabetical order, then check that each pointer leads to the "
                "next one.",
        "explanation": _wrong_pointer_explanation(order, places, bad, ll.nodes[bad][1],
                                                  right.nodes[bad][1])}


def _check_list_wrong_pointer(p, item):
    ll = parse_list(item["prompt"])
    order = sorted(d for d, _ in ll.nodes.values())
    places = [_held(ll.nodes, d) for d in order]
    if ll.start != places[0]:
        return ["the start pointer does not give the first item"]
    want = {at: (places[k + 1] if k + 1 < len(places) else None) for k, at in enumerate(places)}
    wrong = [at for at in places if ll.nodes[at][1] != want[at]]
    if len(wrong) != 1:
        return [f"{len(wrong)} pointers break alphabetical order, not exactly one"]
    bad = wrong[0]
    expected = _wrong_pointer_explanation(order, places, bad, ll.nodes[bad][1], want[bad])
    return (_answer_is(item, [str(bad)])
            + ([] if item.get("explanation") == expected
               else [f"the explanation is not {expected!r}"]))


def _new_start_explanation(new, first, free, old) -> str:
    return (f"{new} comes before {first}, the first item, so it becomes the new first item; it "
            f"goes in the lowest-numbered free place, {free}, with pointer {old}, the old start "
            f"pointer, so the start pointer is {free}.")


def _write_list_new_start(p):
    ll = _linked(p, sort=True)
    new = WORDS[p["w4"]]
    question = (f"What is the start pointer after {new} is added to the following linked "
                f"list? {_list_sentence(ll)} {ORDERED}, and a new item goes in the lowest-numbered "
                "free place.")
    first, old = ll.traverse()[0], ll.start
    place = ll.insert_in_order(new)
    return {
        "prompt": question,
        "answer": {"accepted": [str(ll.start)]},
        "hint": "Work out where the new item comes in alphabetical order, and which place it "
                "goes in.",
        "explanation": _new_start_explanation(new, first, place, old)}


def _check_list_new_start(p, item):
    ll = parse_list(item["prompt"])
    new = re.search(r"What is the start pointer after (\w+) is added", item["prompt"]).group(1)
    walk = _walk(ll.nodes, ll.start)
    first = ll.nodes[walk[0]][0]
    if not all(new < d for d, _ in ll.nodes.values()):
        return ["the new item does not come first"]
    free = min(i for i in range(PLACES) if i not in ll.nodes)
    expected = _new_start_explanation(new, first, free, ll.start)
    return (_answer_is(item, [str(free)])
            + ([] if item.get("explanation") == expected
               else [f"the explanation is not {expected!r}"]))


def _placed(keys, size) -> dict:
    """Each key's place, inserting with the recheck's own probe."""
    table: list = [None] * size
    for key in keys:
        table[_probe_path(table, key)[-1]] = key
    return {k: table.index(k) for k in keys}


def _displaced_explanation(keys, size, at) -> str:
    away = [k for k in keys if at[k] != k % size]
    moved = _and(f"{k} MOD {size} is {k % size} but {k} is stored in place {at[k]}" for k in away)
    n = len(away)
    return (f"{moved[0].upper()}{moved[1:]}, so {n} {'key is' if n == 1 else 'keys are'} not "
            "stored there.")


def _write_hash_displaced(p):
    keys, size = _keys(p), SIZES[p["sz"]]
    table = structures.hash_insert(keys, size)
    at = {k: table.index(k) for k in keys}
    count = sum(at[k] != k % size for k in keys)
    return {
        "prompt": f"Linear probing moves some keys away from their hashed place. "
                  f"{_hash_sentence(keys, size)} How many of the keys are not stored in place "
                  f"key MOD {size}?",
        "answer": {"accepted": [str(count)]},
        "hint": "Insert the keys one at a time, noting each key that cannot go in its own place.",
        "explanation": _displaced_explanation(keys, size, at)}


def _check_hash_displaced(p, item):
    m = re.search(r"The keys (.+?) are inserted in that order into a hash table of (\d+) places",
                  item["prompt"])
    if not m:
        raise ValueError(f"the question describes no hash table: {item['prompt']!r}")
    keys, size = [int(k) for k in re.split(r", | and ", m.group(1))], int(m.group(2))
    at = _placed(keys, size)
    count = sum(at[k] != k % size for k in keys)
    expected = _displaced_explanation(keys, size, at)
    return (_answer_is(item, [str(count)])
            + ([] if item.get("explanation") == expected
               else [f"the explanation is not {expected!r}"]))


def _key_in_place_explanation(keys, at, place, key) -> str:
    return (f"Inserting in order, " + _and(f"{k} goes in place {at[k]}" for k in keys)
            + f", so place {place} holds {key}.")


def _write_hash_key_in_place(p):
    keys, size = _keys(p), SIZES[p["sz"]]
    table = structures.hash_insert(keys, size)
    key = keys[p["t"]]
    place = table.index(key)
    return {
        "prompt": f"Which key is stored in place {place} of the following hash table? "
                  f"{_hash_sentence(keys, size)}",
        "answer": {"accepted": [str(key)]},
        "hint": "Insert the keys one at a time, keeping track of which places are already taken.",
        "explanation": _key_in_place_explanation(keys, {k: table.index(k) for k in keys}, place,
                                                 key)}


def _check_hash_key_in_place(p, item):
    m = re.search(r"Which key is stored in place (\d+) of the following hash table\? The keys (.+?) "
                  r"are inserted in that order into a hash table of (\d+) places", item["prompt"])
    if not m:
        raise ValueError(f"the question does not read as expected: {item['prompt']!r}")
    place, size = int(m.group(1)), int(m.group(3))
    keys = [int(k) for k in re.split(r", | and ", m.group(2))]
    at = _placed(keys, size)
    held = [k for k in keys if at[k] == place]
    if len(held) != 1:
        return [f"place {place} holds no key"]
    expected = _key_in_place_explanation(keys, at, place, held[0])
    return (_answer_is(item, [str(held[0])])
            + ([] if item.get("explanation") == expected
               else [f"the explanation is not {expected!r}"]))


ESTABLISHED = {
    "list-traverse": "the items are in list order, and the places the explanation follows are the "
                     "ones the pointers give.",
    "list-insert": "the pointer is right, and the neighbours, the free place and the old pointer "
                   "the explanation gives are right.",
    "list-delete": "the pointer is right, and the item before and the pointer it takes over that "
                   "the explanation gives are right.",
    "hash-place": "the key is in that place, and every place the explanation says it tried and "
                  "found taken is right.",
    "hash-search": "the search examines that many places, and the places the explanation lists "
                   "are the ones it examines, in order.",
    "list-wrong-pointer": "exactly one place's pointer differs from the pointer alphabetical "
                          "order needs, that place is the answer, and the order and places the "
                          "explanation gives are right.",
    "list-new-start": "the new item comes before every item, the start pointer is the "
                      "lowest-numbered free place, and the old start pointer the explanation "
                      "gives is right.",
    "hash-displaced": "that many keys are stored away from their hashed place, and each key, "
                      "hashed place and stored place the explanation gives is right.",
    "hash-key-in-place": "that key is stored in that place, and the place the explanation gives "
                         "for every key is right.",
}


def _checked(write, recheck):
    def check(p, item):
        if item.get("prompt") != write(p)["prompt"]:
            return ["the question is not the one these parameters draw"]
        return recheck(p, item)
    return check


def _t(slug, write, recheck, params, rules, facts, difficulty=2, seconds=120):
    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return Template(
        id=f"{TOPIC}-{slug}", version=1, topic=TOPIC, learning_point=f"{TOPIC}-lp-{slug}",
        type="short_answer", difficulty=difficulty, expected_seconds=seconds, marks=1,
        source_ref="OCR H446 specification 1.4.2(c)",
        citations=(sources.ocr_location(TOPIC), dict(sources.DATA_STRUCTURES)),
        params=tuple(params), rules=tuple(rules), write=written,
        recheck=_checked(write, recheck), engine_tool="revisionden-cs-engine",
        engine_note=_note(ESTABLISHED[slug]))


def _p(name, low, high):
    return IntParam(name, low, high)


LIST_PARAMS = ([_p(f"w{i}", 0, len(WORDS) - 1) for i in range(ITEMS + 1)]
               + [_p(f"pos{i}", 0, PLACES - 1) for i in range(ITEMS)])
HASH_PARAMS = ([_p(f"k{i}", 10, 99) for i in range(KEYS)]
               + [_p("sz", 0, len(SIZES) - 1), _p("t", 1, KEYS - 1)])

DISTINCT = Rule("the words and the places are all different",
                lambda p: len({p[f"w{i}"] for i in range(ITEMS + 1)}) == ITEMS + 1
                and len({p[f"pos{i}"] for i in range(ITEMS)}) == ITEMS)


def _shuffled(p):
    ll = _linked(p, sort=False)
    order = ll.traverse()
    return order != sorted(order) and order != [ll.nodes[i][0] for i in sorted(ll.nodes)]


def _middle(p):
    order = _order(p, sort=True)
    new = WORDS[p["w4"]]
    return order[0] < new < order[-1]


DISTINCT_KEYS = Rule("the keys are all different",
                     lambda p: len(set(_keys(p))) == KEYS)


def _collides(p):
    keys, size = _keys(p), SIZES[p["sz"]]
    table = structures.hash_insert(keys, size)
    return structures.probes(table, keys[p["t"]]) >= 2


def _first(p):
    return WORDS[p["w4"]] < _order(p, sort=True)[0]


def _displaced(p):
    keys, size = _keys(p), SIZES[p["sz"]]
    table = structures.hash_insert(keys, size)
    return sum(table.index(k) != k % size for k in keys)


def _key_moved(p):
    keys, size = _keys(p), SIZES[p["sz"]]
    return structures.hash_insert(keys, size).index(keys[p["t"]]) != keys[p["t"]] % size


TEMPLATES = [
    _t("list-traverse", _write_traverse, _check_traverse, LIST_PARAMS,
       [DISTINCT, Rule("the list order is neither alphabetical nor place order", _shuffled)],
       (LIST_FACT,), difficulty=1, seconds=90),
    _t("list-insert", _write_insert, _check_insert, LIST_PARAMS,
       [DISTINCT, Rule("the new item goes between two items", _middle)],
       (LIST_FACT, INSERT_FACT)),
    _t("list-delete", _write_delete, _check_delete, LIST_PARAMS + [_p("d", 1, ITEMS - 1)],
       [DISTINCT], (LIST_FACT, DELETE_FACT)),
    _t("hash-place", _write_hash_place, _check_hash_place, HASH_PARAMS,
       [DISTINCT_KEYS, Rule("the key meets at least one taken place", _collides)],
       (HASH_FACT,)),
    _t("hash-search", _write_hash_search, _check_hash_search, HASH_PARAMS,
       [DISTINCT_KEYS, Rule("the search examines at least two places", _collides)],
       (HASH_FACT, SEARCH_FACT)),
    _t("list-wrong-pointer", _write_list_wrong_pointer, _check_list_wrong_pointer,
       LIST_PARAMS + [_p("bad", 0, ITEMS - 2)], [DISTINCT], (LIST_FACT,)),
    _t("list-new-start", _write_list_new_start, _check_list_new_start, LIST_PARAMS,
       [DISTINCT, Rule("the new item comes before every item", _first)],
       (LIST_FACT, START_FACT)),
    _t("hash-displaced", _write_hash_displaced, _check_hash_displaced,
       [_p(f"k{i}", 10, 99) for i in range(KEYS)] + [_p("sz", 0, len(SIZES) - 1)],
       [DISTINCT_KEYS, Rule("some but not all keys are moved", lambda p: 1 <= _displaced(p) < KEYS)],
       (HASH_FACT,)),
    _t("hash-key-in-place", _write_hash_key_in_place, _check_hash_key_in_place, HASH_PARAMS,
       [DISTINCT_KEYS, Rule("the key asked about was moved from its hashed place", _key_moved)],
       (HASH_FACT,)),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 1.4.2 (c)
    "cs-linked-list": ("list-traverse", "list-insert", "list-delete"),
    "cs-hash-table": ("hash-place", "hash-search"),
    "cs-list-wrong-pointer": ("list-wrong-pointer",),
    "cs-list-new-start": ("list-new-start",),
    "cs-hash-displaced": ("hash-displaced",),
    "cs-hash-key-in-place": ("hash-key-in-place",),
}
