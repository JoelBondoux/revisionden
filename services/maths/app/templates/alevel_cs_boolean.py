"""A-Level Computer Science templates (OCR H446). Strand 2: Boolean algebra, specification 1.4.3
(a) to (e).

Answers are written with the CS engine (``app.cs.logic``: truth tables, simplification, Karnaugh
maps, adders). Each template's ``recheck`` reads the question text back and checks the answer by
a second method that does not use ``app.cs.logic``: its own evaluator built on Python's ``ast``
module (OCR's binding, NOT then AND then XOR then OR, is Python's for ``~ & ^ |``), structural
matching of the two expressions for the named rules, and binary arithmetic for the adder.

A free-text Boolean expression cannot be marked as text (one function has many correct forms),
so a question asks for something with exactly one right form: a column of bits, one bit, a count,
or one of four options where exactly one is equivalent. Every question states what it depends on
(row order, Karnaugh map order, when a flip-flop changes).

Citations (lead ruling 2026-12-01): the OCR topic leaf by location only, and the DfE subject content
line "Boolean algebra" (``alevel_cs_sources``).
"""

import ast
import re
from itertools import combinations, permutations, product

from app.cs import logic
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

GRAY = ["00", "01", "11", "10"]


# ---- the second method: an evaluator that does not use app.cs.logic ----

_BIN = {ast.BitAnd: lambda a, b: a & b, ast.BitOr: lambda a, b: a | b,
        ast.BitXor: lambda a, b: a ^ b}


def _python(text: str) -> str:
    return text.replace("¬", "~").replace("∧", "&").replace("∨", "|").replace("⊕", "^")


def _tree(text: str) -> ast.AST:
    return ast.parse(_python(text), mode="eval").body


def _value(node: ast.AST, values: dict) -> int:
    if isinstance(node, ast.Name):
        return values[node.id]
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Invert):
        return 1 - _value(node.operand, values)
    if isinstance(node, ast.BinOp) and type(node.op) in _BIN:
        return _BIN[type(node.op)](_value(node.left, values), _value(node.right, values))
    raise ValueError(f"not a Boolean expression: {ast.dump(node)}")


def _column(text: str, letters: str) -> list[int]:
    node = _tree(text)
    return [_value(node, dict(zip(letters, bits)))
            for bits in product((0, 1), repeat=len(letters))]


def _match(pattern: str, prompt: str):
    m = re.fullmatch(pattern, prompt)
    if not m:
        raise ValueError(f"the question does not read as expected: {prompt!r}")
    return m


def _fewest_letters(column: list[int], letters: str) -> int:
    """The fewest letters any sum of products for ``column`` can have, by exhaustive search (not
    app.cs.logic). A cheapest sum of products can always be built from prime implicants, so it
    tries every set of primes that covers the 1s and keeps the smallest letter count."""
    rows = list(product((0, 1), repeat=len(letters)))
    ones = {i for i, v in enumerate(column) if v}
    if len(ones) == len(rows):
        return 0
    # a product term: each letter is 1, 0 or absent (None)
    terms = []
    for spec in product((1, 0, None), repeat=len(letters)):
        cells = {i for i, r in enumerate(rows) if all(s is None or r[k] == s
                                                     for k, s in enumerate(spec))}
        if cells <= ones and cells:
            terms.append((frozenset(cells), sum(s is not None for s in spec)))
    primes = [(c, n) for c, n in terms if not any(c < d for d, _ in terms)]
    best = None
    for size in range(1, len(primes) + 1):
        for chosen in combinations(primes, size):
            if set().union(*(c for c, _ in chosen)) == ones:
                cost = sum(n for _, n in chosen)
                best = cost if best is None else min(best, cost)
    return best


def _only_right_option(item: dict, wanted: list[int], letters: str) -> list[str]:
    same = [i for i, o in enumerate(item["options"]) if _column(o, letters) == wanted]
    if same != [item["answer"]["option"]]:
        return [f"options matching the question: {same}, answer {item['answer']['option']}"]
    return []


# ---- shared writing helpers ----

def _bits(row) -> str:
    return "".join(map(str, row))


def _rows(n: int) -> str:
    return ", ".join(_bits(r) for r in product((0, 1), repeat=n))


def _negate(literal: str) -> str:
    return literal[1:] if literal.startswith("¬") else f"¬{literal}"


def _place(right: str, wrong: list[str], pos: int) -> tuple[list[str], int]:
    options = list(wrong)
    options.insert(pos, right)
    return options, pos


def _wrong_options(right: str, original: str, candidates: list[str], start: int) -> list[str]:
    """Three candidates, all different, none equivalent to the original (so one option is
    right), taken in a rotating order so items do not all share the same distractors."""
    seen, found = {right}, []
    for c in candidates:
        if c not in seen and not logic.equivalent(c, original):
            seen.add(c)
            found.append(c)
    if len(found) < 3:
        raise ValueError("not enough wrong options")
    k = start % len(found)
    return (found[k:] + found[:k])[:3]


def _terms(sop: str) -> list[list[str]]:
    """The literals of each term of a sum of products written by logic.simplify."""
    if sop in ("0", "1"):
        return [[sop]]
    return [t.strip("()").split(" ∧ ") for t in sop.split(" ∨ ")]


def _sop(terms: list[list[str]]) -> str:
    many = len(terms) > 1
    return " ∨ ".join(f"({' ∧ '.join(t)})" if many and len(t) > 1 else " ∧ ".join(t)
                      for t in terms)


def _mutations(sop: str) -> list[str]:
    """Near misses of a sum of products: one literal negated, a term dropped, AND and OR
    swapped, a literal dropped."""
    terms = _terms(sop)
    out = []
    for i, term in enumerate(terms):
        for j in range(len(term)):
            out.append(_sop(terms[:i] + [term[:j] + [_negate(term[j])] + term[j + 1:]]
                            + terms[i + 1:]))
    for i in range(len(terms)):
        if len(terms) > 1:
            out.append(_sop(terms[:i] + terms[i + 1:]))
    out.append(" ∧ ".join(f"({' ∨ '.join(t)})" if len(t) > 1 else t[0] for t in terms)
               if len(terms) > 1 else " ∨ ".join(terms[0]))
    for i, term in enumerate(terms):
        for j in range(len(term)):
            if len(term) > 1:
                out.append(_sop(terms[:i] + [term[:j] + term[j + 1:]] + terms[i + 1:]))
    return [o for o in out if o]


# ---- 1.4.3 (d) truth tables ----

SHAPES = [
    "A ∧ B", "A ∨ B", "A ⊕ B",
    "(A ∧ B) ∨ C", "(A ∨ B) ∧ C", "(A ⊕ B) ∧ C", "¬(A ∧ B) ∨ C", "¬(A ∨ B) ∧ C",
    "(A ∧ B) ∨ (B ∧ C)", "(A ∨ B) ∧ (A ∨ C)", "(A ⊕ B) ∨ C", "¬(A ⊕ B) ∧ C",
]


def _with_nots(shape: str, mask: int) -> str:
    """Put NOT in front of each letter whose bit is set (A is bit 0, B bit 1, C bit 2)."""
    return re.sub(r"\b([ABC])\b", lambda m: f"¬{m.group(1)}"
                  if mask >> "ABC".index(m.group(1)) & 1 else m.group(1), shape)


def _shape_expr(p) -> str:
    return _with_nots(SHAPES[p["shape"]], p["nots"])


def _interesting_column(p) -> bool:
    column = [out for _, out in logic.truth_table(_shape_expr(p))]
    letters = logic.variables(_shape_expr(p))
    plain = {tuple(row[i] for row, _ in logic.truth_table(_shape_expr(p)))
             for i in range(len(letters))}
    return len(set(column)) == 2 and tuple(column) not in plain


def _write_truth_table(p):
    expr = _shape_expr(p)
    letters = "".join(logic.variables(expr))
    table = logic.truth_table(expr)
    column = "".join(str(out) for _, out in table)
    worked = "; ".join(f"{_bits(row)} gives {out}" for row, out in table)
    then = ("each bracket, then the operation outside it" if "(" in expr
            else "each ¬ first, then combine the results")
    return {
        "prompt": f"Complete the truth table for Q = {expr}. Work row by row with {letters} = "
                  f"{_rows(len(letters))} (top row first) and give the Q column as one string of "
                  "bits, top row first.",
        "answer": {"accepted": [column]},
        "hint": "Take one row at a time: put in the values of the letters, work out "
                f"{then}.",
        "explanation": f"Row by row ({letters}): {worked}. So the Q column is {column}.",
    }


def _check_truth_table(p, item):
    m = _match(r"Complete the truth table for Q = (.+)\. Work row by row with ([A-C]+) = "
               r"([01, ]+) \(top row first\) and give the Q column as one string of bits, top row "
               r"first\.", item["prompt"])
    expr, letters = m.group(1), m.group(2)
    if m.group(3) != _rows(len(letters)):
        return ["the rows are not listed in counting order"]
    expected = "".join(map(str, _column(expr, letters)))
    given = item["answer"]["accepted"][0]
    return [] if given == expected else [f"answer {given!r}, recomputed {expected!r}"]


# ---- 1.4.3 (b) simplifying an expression ----

PRODUCTS = [f"{x} ∧ {y}" for a, b in (("A", "B"), ("A", "C"), ("B", "C"))
            for x, y in ((a, b), (a, f"¬{b}"), (f"¬{a}", b), (f"¬{a}", f"¬{b}"))]


def _long_expr(p) -> str:
    return " ∨ ".join(f"({PRODUCTS[p[k]]})" for k in ("t1", "t2", "t3"))


def _simplifies_well(p) -> bool:
    if not p["t1"] < p["t2"] < p["t3"]:
        return False
    expr = _long_expr(p)
    short = logic.simplify(expr)
    return (short not in ("0", "1") and len(logic.variables(expr)) == 3
            and logic.literal_count(short) <= logic.literal_count(expr) - 3)


def _simplify_options(p):
    expr = _long_expr(p)
    right = logic.simplify(expr)
    wrong = _wrong_options(right, expr, _mutations(right) + [PRODUCTS[p["t1"]]], p["t1"])
    return expr, right, _place(right, wrong, p["pos"])


def _has_options(p) -> bool:
    try:
        _simplify_options(p)
        return True
    except ValueError:
        return False


def _write_simplify(p):
    expr, right, (options, answer) = _simplify_options(p)
    return {
        "prompt": f"Which of these is equivalent to {expr}?",
        "options": options,
        "answer": {"option": answer},
        "hint": "Compare truth tables, or look for terms that share letters and simplify them "
                "together.",
        "explanation": f"{right} has the same truth table as {expr} on all 8 rows; each other "
                       "option differs on at least one row.",
    }


def _check_equivalent_to(p, item):
    m = _match(r"(?:Using De Morgan's laws, which|Which) of these is equivalent to (.+)\?",
               item["prompt"])
    return _only_right_option(item, _column(m.group(1), "ABC"), "ABC")


# ---- 1.4.3 (b) Karnaugh maps ----

def _minterms_expr(mask: int, letters: str) -> str:
    terms = []
    for i, row in enumerate(product((0, 1), repeat=len(letters))):
        if mask >> i & 1:
            terms.append("(" + " ∧ ".join(x if v else f"¬{x}" for x, v in zip(letters, row))
                         + ")")
    return " ∨ ".join(terms)


BLOCKS4 = [" ∧ ".join(f"¬{x}" if neg else x for x, neg in zip(chosen, signs))
           for size in (2, 3) for chosen in combinations("ABCD", size)
           for signs in product((0, 1), repeat=size)]


def _mask(p, letters) -> int:
    """The cells holding 1: drawn directly for three letters, or as 2 or 3 blocks of cells for
    four (a random 16-cell map rarely simplifies to a short answer)."""
    if len(letters) == 3:
        return p["m"]
    blocks = [BLOCKS4[p[k]] for k in ("g1", "g2", "g3") if p[k] < len(BLOCKS4)]
    expr = " ∨ ".join(f"({b})" for b in blocks)
    return sum(1 << i for i, row in enumerate(product((0, 1), repeat=4))
               if _value(_tree(expr), dict(zip("ABCD", row))))


def _kmap_options(p, letters):
    expr = _minterms_expr(_mask(p, letters), letters)
    right = logic.simplify(expr)
    wrong = _wrong_options(right, expr, _mutations(right), _mask(p, letters))
    return expr, right, _place(right, wrong, p["pos"])


def _kmap_ok(letters, most_terms):
    def holds(p):
        if len(letters) == 4 and not p["g1"] < p["g2"] < p["g3"]:
            return False
        mask = _mask(p, letters)
        ones = bin(mask).count("1")
        if not 2 <= ones <= 2 ** len(letters) - 2:
            return False
        right = logic.simplify(_minterms_expr(mask, letters))
        if len(logic.variables(right)) < 2 or len(_terms(right)) > most_terms:
            return False
        try:
            _kmap_options(p, letters)
            return True
        except ValueError:
            return False
    return holds


def _kmap_prompt(kmap, letters) -> str:
    rows_name, row_codes = kmap.rows
    cols_name, col_codes = kmap.cols
    lines = "; ".join(f"{rows_name} = {code}: {' '.join(map(str, cells))}"
                      for code, cells in zip(row_codes, kmap.cells))
    row_order = "" if len(row_codes) == 2 else f" in the order {', '.join(row_codes)}"
    return (f"This Karnaugh map shows the output Q for inputs {', '.join(letters[:-1])} and "
            f"{letters[-1]}. The rows are {rows_name}{row_order}; the columns are {cols_name} in "
            f"the order {', '.join(col_codes)}. {lines}. Which expression gives Q as its simplest sum of "
            "products?")


def _write_kmap(letters):
    def write(p):
        expr, right, (options, answer) = _kmap_options(p, letters)
        kmap = logic.karnaugh_map(expr)
        return {
            "prompt": _kmap_prompt(kmap, letters),
            "options": options,
            "answer": {"option": answer},
            "hint": "Find the largest blocks of neighbouring 1s, then write one term for each "
                    "block using only the letters that stay the same across it.",
            "explanation": f"{right} is 1 in exactly the cells that hold 1, and no sum of "
                           "products with fewer letters is; each other option gives a different "
                           "map.",
        }
    return write


def _check_kmap(letters):
    def check(p, item):
        rows = re.findall(r"(?:A|AB) = ([01]{1,2}): ([01](?: [01])+)", item["prompt"])
        if "the columns are" not in item["prompt"] or "00, 01, 11, 10" not in item["prompt"]:
            return ["the map does not state its order"]
        split = 1 if len(letters) < 4 else 2
        want = {}
        for code, cells in rows:
            for col, value in zip(GRAY, cells.split()):
                want[code + col] = int(value)
        if len(want) != 2 ** len(letters) or any(len(c) != split for c, _ in rows):
            return ["the map does not have one cell for every input"]
        target = [want[_bits(r)] for r in product((0, 1), repeat=len(letters))]
        errors = _only_right_option(item, target, letters)
        if errors:  # the shortest-form check below only applies to the right option
            return errors
        right = item["options"][item["answer"]["option"]]
        least = _fewest_letters(target, letters)
        if sum(c.isalpha() for c in right) != least:
            errors.append(f"{right} is not a simplest sum of products ({least} letters)")
        # simplest: no single literal can be dropped and still match the map
        for shorter in _mutations(right):
            if (sum(c.isalpha() for c in shorter) < sum(c.isalpha() for c in right)
                    and _column(shorter, letters) == target):
                errors.append(f"{shorter} is shorter and also matches")
        return errors
    return check


# ---- further forms on 1.4.3 (b) (lead 2026-12-15: toward 10 families), each its own family ----

# Both forms use three-letter maps from fixed lists, one item per entry, and no two entries are the
# same pattern with the letters renamed or flipped (lead, 2026-12-15: no repeated shapes). A mask
# holds the map's 1s, bit i for row i of A, B, C in counting order.
FEWEST_MAPS = (85, 37, 39, 90, 87, 7, 23, 30, 61, 105)
# (mask, group): the group's fixed letters as 0 or 1, None where the letter changes. Every group
# is a different set of cells and as large as its map allows; three wrap round from the first
# column to the last and four do not, so wrapping is no giveaway.
GROUP_MAPS = ((39, (0, None, 0)), (122, (1, None, 0)), (87, (None, None, 0)),
              (225, (1, 1, None)), (182, (None, 0, 1)), (26, (0, None, 1)),
              (246, (1, None, None)))
_ROWS3 = list(product((0, 1), repeat=3))


def _map_text(ones: set) -> str:
    lines = "; ".join(f"A = {a}: " + " ".join("1" if (a, int(c[0]), int(c[1])) in ones else "0"
                                              for c in GRAY) for a in (0, 1))
    return ("The rows are A; the columns are BC in the order 00, 01, 11, 10. " + lines + ".")


def _mask_cells(mask: int) -> set:
    return {r for i, r in enumerate(_ROWS3) if mask >> i & 1}


def _read_map(prompt: str) -> set | None:
    m = re.search(r"The rows are A; the columns are BC in the order 00, 01, 11, 10\. A = 0: "
                  r"([01](?: [01]){3}); A = 1: ([01](?: [01]){3})\.", prompt)
    if not m:
        return None
    return {(a, int(c[0]), int(c[1])) for a, row in ((0, m.group(1)), (1, m.group(2)))
            for c, v in zip(GRAY, row.split()) if v == "1"}


def _all_groups() -> list[frozenset]:
    """Every valid group of a three-letter map: the cells that agree on some fixed letters. In
    the map's Gray-code order these are exactly the rectangles of 1, 2, 4 or 8 cells, wrapping
    round the edges."""
    return [frozenset(r for r in _ROWS3 if all(s is None or r[k] == s for k, s in enumerate(spec)))
            for spec in product((0, 1, None), repeat=3)]


def _term_cells(term: str) -> frozenset:
    return frozenset(r for r in _ROWS3 if _value(_tree(term), dict(zip("ABC", r))))


def _fewest_groups(ones: set) -> int:
    """By exhaustive search, not app.cs.logic: the smallest number of valid groups of 1s whose
    cells together are exactly the 1s."""
    inside = [g for g in _all_groups() if g <= ones]
    for n in range(1, len(ones) + 1):
        if any(frozenset().union(*c) == ones for c in combinations(inside, n)):
            return n
    raise ValueError("no cover")


def _fewest_text(ones: set, terms: list[str]) -> str:
    n = len(terms)
    why = {1: "One group is enough.", 2: "No single valid group covers every 1."}.get(
        n, f"No {n - 1} valid groups cover every 1.")
    return (f"The smallest set of groups is {', '.join(terms)}, which together cover every 1 and "
            f"hold only 1s. {why} So the answer is {n}.")


def _write_fewest_groups(p):
    ones = _mask_cells(FEWEST_MAPS[p["map"]])
    terms = _terms(logic.simplify(_minterms_expr(FEWEST_MAPS[p["map"]], "ABC")))
    terms = [" ∧ ".join(t) for t in terms]
    return {
        "prompt": "What is the fewest groups that cover every 1 in this Karnaugh map of Q? "
                  + _map_text(ones) + " Groups follow the usual rules, may overlap and may wrap "
                  "round the edges.",
        "answer": {"accepted": [str(len(terms))]},
        "hint": "Start with the largest groups you can make, remembering that the first and last "
                "columns are next to each other.",
        "explanation": _fewest_text(ones, terms),
    }


def _check_fewest_groups(p, item):
    ones = _read_map(item["prompt"])
    if not ones:
        return ["the map does not read as expected"]
    n = _fewest_groups(ones)
    errors = [] if item["answer"]["accepted"] == [str(n)] else [
        f"answer {item['answer']['accepted']}, recomputed {n}"]
    m = re.search(r"The smallest set of groups is (.+?), which together", item["explanation"])
    terms = m.group(1).split(", ") if m else []
    groups = [_term_cells(t) for t in terms]
    if (len(terms) != n or any(not g or g not in _all_groups() or not g <= ones for g in groups)
            or frozenset().union(*groups) != ones):
        return errors + ["the explanation's groups are not a valid smallest cover"]
    if item["explanation"] != _fewest_text(ones, terms):
        errors.append("the explanation's wording does not match its groups")
    return errors


def _group_cells(spec) -> frozenset:
    return frozenset(r for r in _ROWS3 if all(s is None or r[k] == s for k, s in enumerate(spec)))


def _cells_text(cells) -> str:
    in_order = sorted(cells, key=lambda r: (r[0], GRAY.index(f"{r[1]}{r[2]}")))
    named = [f"(A = {a}, BC = {b}{c})" for a, b, c in in_order]
    return ", ".join(named[:-1]) + " and " + named[-1]


def _group_term_parts(p):
    mask, spec = GROUP_MAPS[p["map"]]
    fixed = [(x, v) for x, v in zip("ABC", spec) if v is not None]
    right = " ∧ ".join(x if v else f"¬{x}" for x, v in fixed)
    if len(fixed) == 2:
        (x, _), (y, _) = fixed
        every = [f"{sx}{x} ∧ {sy}{y}" for sx in ("", "¬") for sy in ("", "¬")]
    else:
        x = fixed[0][0]
        y = "ABC"[("ABC".index(x) + 1 + p["turn"] % 2) % 3]
        every = [x, f"¬{x}", y, f"¬{y}"]
    wrong = [o for o in every if o != right]
    k = p["turn"] % 3
    # The right option's place follows the map's place in the list, so across the seven items
    # no place holds it more than twice (lead, 2026-12-15).
    return mask, spec, right, _place(right, wrong[k:] + wrong[:k], p["map"] % 4)


def _group_term_text(spec, right, size, ones) -> str:
    same = " and ".join(f"{x} = {v}" for x, v in zip("ABC", spec) if v is not None)
    changing = [x for x, v in zip("ABC", spec) if v is None]
    change = " and ".join(changing) + (" change" if len(changing) > 1 else " changes")
    return (f"The group covers {size} of the map's {ones} 1s. In every cell of the group {same}, "
            f"while {change}, so the group gives {right}: each letter that stays the same "
            "appears, with NOT when it is 0.")


def _write_group_term(p):
    mask, spec, right, (options, answer) = _group_term_parts(p)
    return {
        "prompt": "Which product term does one group of this Karnaugh map of Q give? "
                  + _map_text(_mask_cells(mask)) + " The group is the cells "
                  + _cells_text(_group_cells(spec)) + ".",
        "options": options,
        "answer": {"option": answer},
        "hint": "Look at which letters keep the same value in every cell of the group.",
        "explanation": _group_term_text(spec, right, len(_group_cells(spec)),
                                        len(_mask_cells(mask))),
    }


def _check_group_term(p, item):
    ones = _read_map(item["prompt"])
    m = re.search(r"The group is the cells (.+)\.$", item["prompt"])
    if not ones or not m:
        return ["the map or the group does not read as expected"]
    group = frozenset((int(a), int(bc[0]), int(bc[1]))
                      for a, bc in re.findall(r"A = ([01]), BC = ([01]{2})", m.group(1)))
    if len(group) not in (2, 4) or group not in _all_groups():
        return ["the named cells are not one valid group of 2 or 4 cells"]
    if not group <= ones:
        return ["the group includes a cell that holds 0"]
    if any(group < g and g <= ones for g in _all_groups()):
        return ["a larger group of 1s contains the named cells"]
    target = [1 if r in group else 0 for r in _ROWS3]
    errors = _only_right_option(item, target, "ABC")
    spec = tuple(next(iter({r[k] for r in group})) if len({r[k] for r in group}) == 1 else None
                 for k in range(3))
    right = item["options"][item["answer"]["option"]]
    if item.get("explanation") != _group_term_text(spec, right, len(group), len(ones)):
        errors.append("the explanation's letters or count of 1s are wrong")
    return errors


# ---- 1.4.3 (c) De Morgan's laws and the named rules ----

PAIRS = [("A", "B"), ("A", "C"), ("B", "C")]


def _de_morgan_parts(p):
    a, b = PAIRS[p["pair"]]
    x = f"¬{a}" if p["nots"] & 1 else a
    y = f"¬{b}" if p["nots"] & 2 else b
    op, dual = ("∧", "∨") if p["op"] == 1 else ("∨", "∧")
    return x, y, op, dual


def _de_morgan_options(p):
    x, y, op, dual = _de_morgan_parts(p)
    original = f"¬({x} {op} {y})"
    right = f"{_negate(x)} {dual} {_negate(y)}"
    candidates = [f"{_negate(x)} {op} {_negate(y)}", f"{x} {dual} {y}", f"{x} {op} {y}",
                  f"{_negate(x)} {dual} {y}", f"{x} {dual} {_negate(y)}"]
    wrong = _wrong_options(right, original, candidates, p["pair"] + p["nots"])
    return original, right, _place(right, wrong, p["pos"])


def _write_de_morgan(p):
    original, right, (options, answer) = _de_morgan_options(p)
    return {
        "prompt": f"Using De Morgan's laws, which of these is equivalent to {original}?",
        "options": options,
        "answer": {"option": answer},
        "hint": "Move the NOT inside the bracket: what happens to each letter, and to the "
                "operation between them?",
        "explanation": f"{original} becomes {right}: each part inside the bracket is negated "
                       + ("(two NOTs cancel) " if p["nots"] else "")
                       + "and the operation between them changes.",
    }


RULE_NAMES = ["De Morgan's laws", "Distribution", "Association", "Commutation",
              "Double negation"]


_RULE_PHRASE = {"De Morgan's laws": "one of De Morgan's laws", "Distribution": "distribution",
                "Association": "association", "Commutation": "commutation",
                "Double negation": "double negation"}


def _rule_pair(p) -> tuple[str, str]:
    x, y, z = list(permutations("ABC"))[p["perm"]]
    op, other = ("∧", "∨") if p["op"] == 1 else ("∨", "∧")
    return {
        0: (f"¬({x} {op} {y})", f"¬{x} {other} ¬{y}"),
        1: (f"{x} {op} ({y} {other} {z})", f"({x} {op} {y}) {other} ({x} {op} {z})"),
        2: (f"({x} {op} {y}) {op} {z}", f"{x} {op} ({y} {op} {z})"),
        3: (f"{x} {op} {y}", f"{y} {op} {x}"),
        4: (f"¬¬{x} {op} {y}", f"{x} {op} {y}"),
    }[p["rule"]]


def _rule_options(p):
    right = RULE_NAMES[p["rule"]]
    others = [n for n in RULE_NAMES if n != right]
    del others[p["drop"]]
    options = [right] + others
    k = p["turn"]
    options = options[k:] + options[:k]
    return options, options.index(right)


def _write_rule(p):
    before, after = _rule_pair(p)
    options, answer = _rule_options(p)
    return {
        "prompt": f"Which rule of Boolean algebra turns {before} into {after}?",
        "options": options,
        "answer": {"option": answer},
        "hint": "Look at what changes: the order, the brackets, the NOTs, or the operations.",
        "explanation": f"{before} and {after} have the same truth table, and the step from one to "
                       f"the other is {_RULE_PHRASE[options[answer]]}.",
    }


def _same(a: ast.AST, b: ast.AST) -> bool:
    return ast.dump(a) == ast.dump(b)


def _strip_double_nots(node: ast.AST) -> ast.AST:
    if (isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Invert)
            and isinstance(node.operand, ast.UnaryOp) and isinstance(node.operand.op, ast.Invert)):
        return _strip_double_nots(node.operand.operand)
    if isinstance(node, ast.BinOp):
        return ast.BinOp(_strip_double_nots(node.left), node.op, _strip_double_nots(node.right))
    if isinstance(node, ast.UnaryOp):
        return ast.UnaryOp(node.op, _strip_double_nots(node.operand))
    return node


def _not(node: ast.AST) -> ast.AST:
    return ast.UnaryOp(ast.Invert(), node)


def _rule_name(before: ast.AST, after: ast.AST) -> str | None:
    """Which named rule rewrites ``before`` into ``after``, read from their shapes."""
    swap = {ast.BitAnd: ast.BitOr, ast.BitOr: ast.BitAnd}
    if isinstance(before, ast.UnaryOp) and isinstance(before.operand, ast.BinOp) and isinstance(
            after, ast.BinOp):
        inner = before.operand
        if (type(after.op) is swap.get(type(inner.op)) and _same(after.left, _not(inner.left))
                and _same(after.right, _not(inner.right))):
            return "De Morgan's laws"
    if isinstance(before, ast.BinOp) and isinstance(after, ast.BinOp):
        if (type(before.op) is type(after.op) and _same(before.left, after.right)
                and _same(before.right, after.left)):
            return "Commutation"
        if (isinstance(before.left, ast.BinOp) and isinstance(after.right, ast.BinOp)
                and type(before.op) is type(before.left.op) is type(after.op)
                is type(after.right.op)
                and _same(before.left.left, after.left)
                and _same(before.left.right, after.right.left)
                and _same(before.right, after.right.right)):
            return "Association"
        if (isinstance(before.right, ast.BinOp) and isinstance(after.left, ast.BinOp)
                and isinstance(after.right, ast.BinOp)
                and type(after.op) is type(before.right.op)
                and type(after.left.op) is type(after.right.op) is type(before.op)
                and _same(after.left.left, before.left) and _same(after.right.left, before.left)
                and _same(after.left.right, before.right.left)
                and _same(after.right.right, before.right.right)):
            return "Distribution"
    if not _same(before, after) and _same(_strip_double_nots(before), after):
        return "Double negation"
    return None


def _check_rule(p, item):
    m = _match(r"Which rule of Boolean algebra turns (.+) into (.+)\?", item["prompt"])
    before, after = m.group(1), m.group(2)
    if _column(before, "ABC") != _column(after, "ABC"):
        return [f"{before} and {after} are not equivalent"]
    name = _rule_name(_tree(before), _tree(after))
    given = item["options"][item["answer"]["option"]]
    return [] if name == given else [f"answer {given!r}, recomputed {name!r}"]


# ---- further forms on 1.4.3 (c) (lead 2026-12-15: toward 10 families), each its own family ----

# Both forms draw from a fixed list of expression shapes, one item per shape, so no two items in a
# family are the same expression with its letters reordered (lead, 2026-12-15: no identically
# feeling question twice). Each shape has its own letters.
_OPS = (("∧", "∨"), ("∨", "∧"))


def _shape_letters(k: int) -> tuple[str, str, str]:
    return list(permutations("ABC"))[k % 6]


# rule-apply: the rule is named, and the student picks what it turns the expression into. Every
# option has the same letters, brackets and length as the right one, and at least one wrong option
# uses exactly the right one's operators, so none stands out (lead, 2026-12-15).
def _apply_shape(k: int):
    x, y, z = _shape_letters(k)
    op, other = _OPS[k % 2]
    kind = k // 2
    if kind == 0:  # distribution, expanding
        return ("distribution", f"{x} {op} ({y} {other} {z})",
                f"({x} {op} {y}) {other} ({x} {op} {z})",
                [f"({x} {op} {y}) {other} ({y} {op} {z})", f"({x} {other} {y}) {op} ({x} {other} {z})",
                 f"({y} {op} {x}) {other} ({y} {op} {z})", f"({x} {op} {y}) {op} ({x} {op} {z})",
                 f"({x} {op} {y}) {other} ({x} {other} {z})"])
    if kind == 1:  # distribution, taking out the common letter
        return ("distribution", f"({x} {op} {y}) {other} ({x} {op} {z})",
                f"{x} {op} ({y} {other} {z})",
                [f"{y} {op} ({x} {other} {z})", f"{x} {other} ({y} {op} {z})",
                 f"{z} {op} ({x} {other} {y})", f"{x} {op} ({y} {op} {z})",
                 f"{x} {other} ({y} {other} {z})"])
    if kind == 2:  # association, with a NOT so a wrong option can use the same operators
        return ("association", f"(¬{x} {op} {y}) {op} {z}", f"¬{x} {op} ({y} {op} {z})",
                [f"{x} {op} (¬{y} {op} {z})", f"¬{x} {other} ({y} {op} {z})",
                 f"{x} {op} ({y} {op} ¬{z})", f"¬{x} {op} ({y} {other} {z})",
                 f"¬{x} {other} ({y} {other} {z})"])
    if kind == 3:  # De Morgan, the bracket joined to the last letter by the other operation
        return ("one of De Morgan's laws", f"¬({x} {op} {y}) {other} {z}",
                f"(¬{x} {other} ¬{y}) {other} {z}",
                [f"(¬{x} {other} ¬{z}) {other} {y}", f"(¬{x} {op} ¬{y}) {other} {z}",
                 f"(¬{y} {other} ¬{z}) {other} {x}", f"(¬{x} {other} ¬{y}) {op} {z}",
                 f"(¬{x} {op} ¬{y}) {op} {z}"])
    # De Morgan, the bracket joined to the last letter by the same operation
    return ("one of De Morgan's laws", f"¬({x} {op} {y}) {op} {z}",
            f"(¬{x} {other} ¬{y}) {op} {z}",
            [f"(¬{x} {other} ¬{z}) {op} {y}", f"(¬{x} {op} ¬{y}) {op} {z}",
             f"(¬{y} {other} ¬{z}) {op} {x}", f"(¬{x} {other} ¬{y}) {other} {z}",
             f"(¬{x} {op} ¬{y}) {other} {z}"])


APPLY_SHAPES = 10


def _operators(text: str) -> list[str]:
    return sorted(ch for ch in text if ch in "¬∧∨")


# Where the right option goes, by shape, so across the seven items no place holds it more than
# twice (lead, 2026-12-15). The "pos" parameter is still drawn, so each seed keeps its shape.
_APPLY_PLACE = (0, 3, 0, 1, 2, 1, 3, 1, 3, 2)


def _apply_parts(p):
    rule, before, right, candidates = _apply_shape(p["shape"])
    wrong = _wrong_options(right, before, candidates, p["turn"])
    return rule, before, right, _place(right, wrong, _APPLY_PLACE[p["shape"]])


def _same_operators_option(p) -> bool:
    _, _, right, (options, answer) = _apply_parts(p)
    return any(_operators(o) == _operators(right) for i, o in enumerate(options) if i != answer)


def _write_rule_apply(p):
    rule, before, right, (options, answer) = _apply_parts(p)
    return {
        "prompt": f"Applying {rule} to {before} gives which of these?",
        "options": options,
        "answer": {"option": answer},
        "hint": "Write down what the rule says, then match each letter and operation of the "
                "expression to it.",
        "explanation": f"By {rule}, {before} becomes {right}. The two have the same truth table, "
                       "and each other option differs from it on at least one row.",
    }


def _check_rule_apply(p, item):
    m = _match(r"Applying (?:distribution|association|one of De Morgan's laws) to (.+) gives "
               r"which of these\?", item["prompt"])
    return _only_right_option(item, _column(m.group(1), "ABC"), "ABC")


# rule-wrong-row: a student misapplies a rule. One letter's value is given, chosen so that exactly
# one combination of the other two letters shows the two expressions differ (lead, 2026-12-15:
# exactly one right answer).
def _wrong_shape(k: int):
    x, y, z = _shape_letters(k + 3)
    op, other = _OPS[k % 2]
    return {
        0: ("distribution", f"{x} {op} ({y} {other} {z})", f"({x} {op} {y}) {other} {z}",
            f"({x} {op} {y}) {other} ({x} {op} {z})"),
        1: ("distribution", f"({x} {op} {y}) {other} ({x} {op} {z})",
            f"{x} {other} ({y} {op} {z})", f"{x} {op} ({y} {other} {z})"),
        2: ("one of De Morgan's laws", f"¬({x} {op} {y}) {op} {z}",
            f"(¬{x} {op} ¬{y}) {op} {z}", f"(¬{x} {other} ¬{y}) {op} {z}"),
        3: ("one of De Morgan's laws", f"¬({x} {op} {y}) {other} {z}",
            f"(¬{x} {other} {y}) {other} {z}", f"(¬{x} {other} ¬{y}) {other} {z}"),
    }[k // 2]


WRONG_SHAPES = 8


def _combinations(x, y, fixed, value, first, second, evaluate=None):
    """Each pair of bits for the two asked letters, with the two expressions' values. The writer
    passes the CS engine's evaluator; the recheck uses its own ast evaluator (the default), so a
    mistake in one cannot pass the other (Codex review, 2026-12-15)."""
    evaluate = evaluate or (lambda text, row: _value(_tree(text), row))
    out = []
    for bits in ("00", "01", "10", "11"):
        row = {fixed: value, first: int(bits[0]), second: int(bits[1])}
        out.append((bits, evaluate(x, row), evaluate(y, row)))
    return out


def _engine_value(text, row):
    return logic.evaluate(logic.parse(text), row)


def _given(x, y, k):
    """The first letter and value, starting from one that depends on the shape, for which exactly
    one pair of values of the other two letters makes the expressions differ."""
    choices = [(f, v) for f in "ABC" for v in (0, 1)]
    for fixed, value in choices[k % 6:] + choices[:k % 6]:
        first, second = (c for c in "ABC" if c != fixed)
        if sum(u != v for _, u, v in _combinations(x, y, fixed, value, first, second,
                                                   _engine_value)) == 1:
            return fixed, value, first, second
    raise ValueError("no letter and value give exactly one difference")


def _wrong_row_text(x, y, right, rule, fixed, value, first, second, combos):
    shown = "; ".join(f"{b} gives {u} and {v}" for b, u, v in combos)
    [answer] = [b for b, u, v in combos if u != v]
    return (f"With {fixed} = {value}, taking {first} then {second} as two bits, the two "
            f"expressions give: {shown}. They differ only for {answer}. By {rule}, {x} is "
            f"equivalent to {right}.")


def _write_rule_wrong_row(p):
    rule, x, y, right = _wrong_shape(p["shape"])
    fixed, value, first, second = _given(x, y, p["shape"])
    combos = _combinations(x, y, fixed, value, first, second, _engine_value)
    [answer] = [b for b, u, v in combos if u != v]
    return {
        "prompt": f"A student rewrites {x} as {y}. When {fixed} = {value}, what values of {first} "
                  f"and {second} make the two give different results? Give {first} then "
                  f"{second} as two bits (for example 01).",
        "answer": {"accepted": [answer]},
        "hint": f"Keep {fixed} = {value} and try the four pairs of values for {first} and "
                f"{second}, working out both expressions each time.",
        "explanation": _wrong_row_text(x, y, right, rule, fixed, value, first, second, combos),
    }


def _check_rule_wrong_row(p, item):
    m = _match(r"A student rewrites (.+) as (.+)\. When ([ABC]) = ([01]), what values of ([ABC]) "
               r"and ([ABC]) make the two give different results\? Give \5 then \6 as two bits "
               r"\(for example 01\)\.", item["prompt"])
    x, y, fixed, value, first, second = m.groups()
    if sorted(fixed + first + second) != ["A", "B", "C"]:
        return ["the question does not use each of A, B and C once"]
    combos = _combinations(x, y, fixed, int(value), first, second)
    differ = [b for b, u, v in combos if u != v]
    if len(differ) != 1:
        return [f"{len(differ)} combinations make the two differ, not exactly one"]
    errors = [] if item["answer"]["accepted"] == differ else [
        f"answer {item['answer']['accepted']}, recomputed {differ}"]
    right = re.search(r"By (.+?), .+ is equivalent to (.+)\.$", item.get("explanation", ""))
    if not right or _column(right.group(2), "ABC") != _column(x, "ABC"):
        return errors + ["the explanation's rewrite is not equivalent to the first expression"]
    if item["explanation"] != _wrong_row_text(x, y, right.group(2), right.group(1), fixed,
                                              int(value), first, second, combos):
        errors.append("the explanation's values are wrong")
    return errors


# ---- 1.4.3 (a) defining a problem ----

# Each problem is written twice: as an OCR expression and, independently, as a Python rule the
# recheck uses on the sentence.
PROBLEMS = [
    ("A ∧ B", "Q is 1 only when A and B are both 1.", lambda a, b, c: a and b),
    ("A ∨ B", "Q is 1 when A is 1, when B is 1, or when both are 1.", lambda a, b, c: a or b),
    ("A ⊕ B", "Q is 1 when exactly one of A and B is 1.", lambda a, b, c: a != b),
    ("¬A ∧ B", "Q is 1 only when A is 0 and B is 1.", lambda a, b, c: not a and b),
    ("¬(A ∨ B)", "Q is 1 only when A and B are both 0.", lambda a, b, c: not a and not b),
    ("(A ∧ B) ∨ C", "Q is 1 when A and B are both 1, and also whenever C is 1.",
     lambda a, b, c: (a and b) or c),
    ("(A ∨ B) ∧ C", "Q is 1 only when C is 1 and at least one of A and B is 1.",
     lambda a, b, c: (a or b) and c),
    ("A ∧ ¬C", "Q is 1 only when A is 1 and C is 0.", lambda a, b, c: a and not c),
    ("(A ∧ ¬B) ∨ C", "Q is 1 when A is 1 and B is 0, and also whenever C is 1.",
     lambda a, b, c: (a and not b) or c),
    ("(A ⊕ B) ∧ ¬C", "Q is 1 only when C is 0 and exactly one of A and B is 1.",
     lambda a, b, c: (a != b) and not c),
]
_INTRO = "The inputs A, B and C are each 1 (true) or 0 (false). "


def _relabel(text: str, perm: tuple) -> str:
    return re.sub(r"\b([ABC])\b", lambda m: perm["ABC".index(m.group(1))], text)


def _define_options(p):
    perm = list(permutations("ABC"))[p["perm"]]
    expr = _relabel(PROBLEMS[p["problem"]][0], perm)
    others = [_relabel(e, perm) for e, _, _ in PROBLEMS]
    candidates = (_mutations(logic.simplify(expr)) + others[p["problem"] + 1:]
                  + others[:p["problem"]])
    wrong = _wrong_options(expr, expr, candidates, p["problem"])
    return perm, expr, _place(expr, wrong, p["pos"])


def _write_define(p):
    perm, expr, (options, answer) = _define_options(p)
    sentence = _relabel(PROBLEMS[p["problem"]][1], perm)
    return {
        "prompt": f"{_INTRO}{sentence} Which expression defines Q?",
        "options": options,
        "answer": {"option": answer},
        "hint": "Turn each part of the sentence into symbols: which letters must be 1, which "
                "must be 0, and are the parts joined by AND or by OR?",
        "explanation": f"{expr} is 1 for exactly the inputs the sentence describes; each other "
                       "option is 1 for a different set of inputs.",
    }


def _check_define(p, item):
    m = _match(re.escape(_INTRO) + r"(.+) Which expression defines Q\?", item["prompt"])
    for perm in permutations("ABC"):
        for _, sentence, rule in PROBLEMS:
            if _relabel(sentence, perm) == m.group(1):
                # original letter i is now called perm[i]
                wanted = [int(bool(rule(*(dict(zip("ABC", row))[x] for x in perm))))
                          for row in product((0, 1), repeat=3)]
                return _only_right_option(item, wanted, "ABC")
    return ["the sentence is not one the recheck knows"]


_ROWS = list(product((0, 1), repeat=3))


def _bits(row) -> str:
    return "".join(map(str, row))


def _count_problem(p):
    perm = list(permutations("ABC"))[p["perm"]]
    expr = _relabel(PROBLEMS[p["problem"]][0], perm)
    sentence = _relabel(PROBLEMS[p["problem"]][1], perm)
    tree = logic.parse(expr)
    rows = [r for r in _ROWS if logic.evaluate(tree, dict(zip("ABC", r)))]
    return expr, sentence, rows


def _write_define_count(p):
    expr, sentence, rows = _count_problem(p)
    listed = ", ".join(_bits(r) for r in rows[:-1]) + " and " + _bits(rows[-1])
    return {
        "prompt": f"{sentence} The inputs A, B and C are each 1 or 0. For how many of the 8 "
                  "combinations of A, B and C is Q equal to 1?",
        "answer": {"accepted": [str(len(rows))]},
        "hint": "Write the rule as an expression, then work through the eight rows from 000 to "
                "111 and count the rows where it is 1.",
        "explanation": f"Q = {expr}, which is 1 for ABC = {listed}, so Q is 1 for {len(rows)} "
                       "of the 8 combinations.",
    }


def _check_define_count(p, item):
    m = _match(r"(.+) The inputs A, B and C are each 1 or 0\. For how many of the 8 combinations "
               r"of A, B and C is Q equal to 1\?", item["prompt"])
    wanted = None
    for perm in permutations("ABC"):
        for _, sentence, rule in PROBLEMS:
            if _relabel(sentence, perm) == m.group(1):
                wanted = [r for r in _ROWS
                          if rule(*(dict(zip("ABC", r))[x] for x in perm))]
    if wanted is None:
        return ["the sentence is not one the recheck knows"]
    said = re.fullmatch(r"Q = (.+), which is 1 for ABC = (.+), so Q is 1 for (\d+) of the 8 "
                        r"combinations\.", item.get("explanation", ""))
    errors = []
    if item["answer"]["accepted"] != [str(len(wanted))]:
        errors.append(f"answer {item['answer']['accepted']}, recomputed {len(wanted)}")
    if not said:
        return errors + ["the explanation does not give the expression, rows and count"]
    rows = re.split(r", | and ", said.group(2))
    if rows != [_bits(r) for r in wanted] or said.group(3) != str(len(wanted)):
        errors.append(f"the explanation's rows {rows} are not {[_bits(r) for r in wanted]}")
    if [r for r, v in zip(_ROWS, _column(said.group(1), "ABC")) if v] != wanted:
        errors.append(f"the explanation's expression {said.group(1)} does not fit the sentence")
    return errors


_GATES = ("AND", "OR", "XOR")
_GATE_SYMBOL = {"AND": "∧", "OR": "∨", "XOR": "⊕"}
_GATE_PY = {"AND": lambda x, y: x & y, "OR": lambda x, y: x | y, "XOR": lambda x, y: x ^ y}


def _an(gate: str) -> str:
    return f"an {gate}" if gate[0] in "AEIOUX" else f"a {gate}"


def _circuit(g1, g2, notq) -> str:
    end = "goes through a NOT gate to give Q" if notq else "is Q"
    return (f"A logic circuit has inputs A, B and C. A and B go into {_an(g1)} gate. The output "
            f"of the {g1} gate and input C go into {_an(g2)} gate, whose output {end}.")


def _gate_working(g1, g2, notq, a, b, c):
    x = _GATE_PY[g1](a, b)
    y = _GATE_PY[g2](x, c)
    q = 1 - y if notq else y
    text = f"The {g1} gate gives {a} {g1} {b} = {x}; the {g2} gate gives {x} {g2} {c} = {y}"
    if notq:
        text += f"; the NOT gate gives NOT {y} = {q}"
    return text, q


def _write_gate_circuit(p):
    g1, g2, notq = _GATES[p["g1"]], _GATES[p["g2"]], p["notq"]
    expr = f"(A {_GATE_SYMBOL[g1]} B) {_GATE_SYMBOL[g2]} C"
    expr = f"¬({expr})" if notq else expr
    q = logic.evaluate(logic.parse(expr), {"A": p["a"], "B": p["b"], "C": p["c"]})
    working, _ = _gate_working(g1, g2, notq, p["a"], p["b"], p["c"])
    return {
        "prompt": f"{_circuit(g1, g2, notq)} What is Q when A = {p['a']}, B = {p['b']} and C = "
                  f"{p['c']}?",
        "answer": {"accepted": [str(q)]},
        "hint": "Work through the circuit from the inputs: find the first gate's output, then use "
                "it as an input to the next gate.",
        "explanation": f"{working}, so Q = {q}.",
    }


def _check_gate_circuit(p, item):
    m = _match(r"A logic circuit has inputs A, B and C\. A and B go into an? (AND|OR|XOR) gate\. "
               r"The output of the \1 gate and input C go into an? (AND|OR|XOR) gate, whose "
               r"output (goes through a NOT gate to give Q|is Q)\. What is Q when A = ([01]), "
               r"B = ([01]) and C = ([01])\?", item["prompt"])
    g1, g2, notq = m.group(1), m.group(2), m.group(3) != "is Q"
    working, q = _gate_working(g1, g2, notq, *(int(m.group(i)) for i in (4, 5, 6)))
    errors = []
    if item["answer"]["accepted"] != [str(q)]:
        errors.append(f"answer {item['answer']['accepted']}, recomputed {q}")
    if item.get("explanation") != f"{working}, so Q = {q}.":
        errors.append("the explanation's gate outputs are not the recomputed ones")
    return errors


def _row_text(row) -> str:
    return f"A = {row[0]}, B = {row[1]}, C = {row[2]}"


def _which_row_options(p):
    expr, sentence, rows = _count_problem(p)
    zeros = [r for r in _ROWS if r not in rows]
    if not rows or len(zeros) < 3:
        raise ValueError("needs a row that makes Q 1 and three that do not")
    right = rows[p["r"] % len(rows)]
    wrong = [zeros[(p["w"] + k) % len(zeros)] for k in range(3)]
    options = [_row_text(r) for r in wrong]
    options.insert(p["pos"], _row_text(right))
    return expr, sentence, right, options


def _write_which_row(p):
    expr, sentence, right, options = _which_row_options(p)
    return {
        "prompt": f"Which of these rows of inputs makes Q equal to 1? {sentence} The inputs A, B "
                  "and C are each 1 or 0.",
        "options": options,
        "answer": {"option": p["pos"]},
        "hint": "Try each row in turn against the rule in the sentence.",
        "explanation": f"Q = {expr}. With {_row_text(right)} it is 1; each other row gives 0.",
    }


def _check_which_row(p, item):
    m = _match(r"Which of these rows of inputs makes Q equal to 1\? (.+) The inputs A, B and C "
               r"are each 1 or 0\.", item["prompt"])
    for perm in permutations("ABC"):
        for _, sentence, rule in PROBLEMS:
            if _relabel(sentence, perm) == m.group(1):
                values = []
                for option in item["options"]:
                    row = dict(zip("ABC", (int(v) for v in re.findall(r"= ([01])", option))))
                    values.append(int(bool(rule(*(row[x] for x in perm)))))
                if values.count(1) != 1:
                    return [f"{values.count(1)} options make Q 1, not exactly one"]
                if values.index(1) != item["answer"]["option"]:
                    return ["the marked option does not make Q 1"]
                return []
    return ["the sentence is not one the recheck knows"]


def _find_input_working(g1, g2, notq, a, b):
    x = _GATE_PY[g1](a, b)
    qs = []
    for c in (0, 1):
        y = _GATE_PY[g2](x, c)
        qs.append(1 - y if notq else y)
    parts = "; ".join(f"with C = {c} the {g2} gate gives {x} {g2} {c} = {_GATE_PY[g2](x, c)}"
                      + (" and the NOT gate makes" if notq else ", so") + f" Q = {qs[c]}"
                      for c in (0, 1))
    return (f"With A = {a} and B = {b} the {g1} gate gives {a} {g1} {b} = {x}; {parts}"), qs


def _write_find_input(p):
    g1, g2, notq = _GATES[p["g1"]], _GATES[p["g2"]], p["notq"]
    expr = f"(A {_GATE_SYMBOL[g1]} B) {_GATE_SYMBOL[g2]} C"
    expr = f"¬({expr})" if notq else expr
    tree = logic.parse(expr)
    c = next(c for c in (0, 1) if logic.evaluate(tree, {"A": p["a"], "B": p["b"], "C": c}))
    working, _ = _find_input_working(g1, g2, notq, p["a"], p["b"])
    return {
        "prompt": f"For which value of C is Q equal to 1, when A = {p['a']} and B = {p['b']}? "
                  f"{_circuit(g1, g2, notq)}",
        "answer": {"accepted": [str(c)]},
        "hint": "Work out the first gate's output, then try each possible value of C in the next "
                "gate.",
        "explanation": f"{working}. So Q is 1 only when C = {c}.",
    }


def _check_find_input(p, item):
    m = _match(r"For which value of C is Q equal to 1, when A = ([01]) and B = ([01])\? A logic "
               r"circuit has inputs A, B and C\. A and B go into an? (AND|OR|XOR) gate\. The "
               r"output of the \3 gate and input C go into an? (AND|OR|XOR) gate, whose output "
               r"(goes through a NOT gate to give Q|is Q)\.", item["prompt"])
    a, b, g1, g2, notq = int(m.group(1)), int(m.group(2)), m.group(3), m.group(4), m.group(5) != "is Q"
    working, qs = _find_input_working(g1, g2, notq, a, b)
    if qs.count(1) != 1:
        return ["Q is 1 for both values of C, or for neither"]
    c = qs.index(1)
    errors = [] if item["answer"]["accepted"] == [str(c)] else [
        f"answer {item['answer']['accepted']}, recomputed {c}"]
    if item.get("explanation") != f"{working}. So Q is 1 only when C = {c}.":
        errors.append("the explanation's gate outputs are not the recomputed ones")
    return errors


# ---- 1.4.3 (e) full adders and D type flip-flops ----

def _write_full_adder(p):
    total = logic.full_adder(p["a"], p["b"], p["c"])
    output = "carry out" if p["out"] == 2 else "sum"
    value = total[1] if output == "carry out" else total[0]
    ones = p["a"] + p["b"] + p["c"]
    return {
        "prompt": f"A full adder has inputs A = {p['a']}, B = {p['b']} and carry in {p['c']}. "
                  f"What is the value of the {output}?",
        "answer": {"accepted": [str(value)]},
        "hint": "A full adder adds the three input bits together, as in a column of binary "
                "addition.",
        "explanation": f"{_plural(ones, 'input') if ones else 'None of the inputs'} "
                       f"{'is' if ones == 1 else 'are'} 1, so the three "
                       f"bits add up to {ones}, which is {format(ones, '02b')} in binary: carry "
                       f"out {total[1]}, sum {total[0]}. The {output} is {value}.",
    }


def _plural(n, word):
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


def _check_full_adder(p, item):
    m = _match(r"A full adder has inputs A = ([01]), B = ([01]) and carry in ([01])\. What is "
               r"the value of the (sum|carry out)\?", item["prompt"])
    if [int(g) for g in m.group(1, 2, 3)] != [p["a"], p["b"], p["c"]]:
        return ["the inputs in the question are not the drawn ones"]
    total = sum(int(g) for g in m.group(1, 2, 3))
    expected = str(total // 2 if m.group(4) == "carry out" else total % 2)
    given = item["answer"]["accepted"][0]
    return [] if given == expected else [f"answer {given!r}, recomputed {expected!r}"]


_ORDINAL = ["1st", "2nd", "3rd", "4th"]
_FLIP_RULE = ("A D type flip-flop changes its output Q only at a rising edge of the clock: at "
              "each rising edge Q takes the value D has at that moment, and between rising edges "
              "Q holds its value.")


def _d_values(p) -> list[int]:
    return [p["d"] >> (3 - i) & 1 for i in range(4)]


def _write_flip_flop(p):
    d, q0 = _d_values(p), p["q0"]
    setting = (f"{_FLIP_RULE} Q starts at {q0}. At the 1st, 2nd, 3rd and 4th rising edges D is "
               f"{', '.join(map(str, d[:3]))} and {d[3]}.")
    qs = [q0] + d
    if p["ask"] == 1:
        k = p["k"]
        return {
            "prompt": f"{setting} What is Q just after the {_ORDINAL[k - 1]} rising edge?",
            "answer": {"accepted": [str(d[k - 1])]},
            "hint": "At a rising edge, look only at D at that moment.",
            "explanation": f"At the {_ORDINAL[k - 1]} rising edge D is {d[k - 1]}, so Q becomes "
                           f"{d[k - 1]} and holds it until the next rising edge.",
        }
    changes = sum(qs[i] != qs[i + 1] for i in range(4))
    return {
        "prompt": f"{setting} How many times does Q change value over the four rising edges?",
        "answer": {"accepted": [str(changes)]},
        "hint": "Write down Q after each rising edge, starting from its first value, and count "
                "the changes.",
        "explanation": f"Q goes {', '.join(map(str, qs))}: it changes "
                       f"{_plural(changes, 'time')}.",
    }


def _check_flip_flop(p, item):
    m = _match(re.escape(_FLIP_RULE) + r" Q starts at ([01])\. At the 1st, 2nd, 3rd and 4th "
               r"rising edges D is ([01]), ([01]), ([01]) and ([01])\. (?:What is Q just after "
               r"the (\d)(?:st|nd|rd|th) rising edge\?|How many times does Q change value over "
               r"the four rising edges\?)", item["prompt"])
    q = int(m.group(1))
    d = [int(m.group(i)) for i in range(2, 6)]
    if (q, d) != (p["q0"], _d_values(p)):
        return ["the values in the question are not the drawn ones"]
    after, changes = [], 0
    for value in d:  # simulate the clock edge by edge
        changes += value != q
        q = value
        after.append(q)
    expected = str(after[int(m.group(6)) - 1]) if m.group(6) else str(changes)
    given = item["answer"]["accepted"][0]
    return [] if given == expected else [f"answer {given!r}, recomputed {expected!r}"]


# ---- further forms on 1.4.3 (e) (lead 2026-12-15: toward 10 families), each its own family ----

# adder-chain-carries: fixed pairs, one item each, chosen so the answers 0 to 4 all appear and no
# answer is more than twice as common as another (lead, 2026-12-15).
ADDER_PAIRS = (("0110", "0111"), ("1001", "0010"), ("1110", "0011"), ("1101", "1010"),
               ("0111", "1001"), ("0101", "1101"), ("0101", "0110"))


def _chain_text(a, b, steps) -> str:
    names = ["rightmost adder", "second adder from the right", "third adder from the right",
             "leftmost adder"]
    parts = [f"the {n} adds {x} and {y} with carry in {c}: sum {s}, carry out {k}"
             for n, (x, y, c, s, k) in zip(names, steps)]
    count = sum(k for *_, k in steps)
    return ("Working from the right, " + "; ".join(parts)
            + f". So {_plural(count, 'adder')} {'gives' if count == 1 else 'give'} a carry out "
            "of 1.")


def _write_adder_chain(p):
    a, b = ADDER_PAIRS[p["pair"]]
    steps, carry = [], 0
    for x, y in zip(reversed(a), reversed(b)):
        s, k = logic.full_adder(int(x), int(y), carry)
        steps.append((int(x), int(y), carry, s, k))
        carry = k
    count = sum(k for *_, k in steps)
    return {
        "prompt": f"Four full adders are chained to add the 4-bit numbers A = {a} and B = {b}: "
                  "the rightmost adder adds the rightmost bits with carry in 0, and each adder's "
                  "carry out is the carry in of the adder to its left. How many of the four "
                  "adders give a carry out of 1?",
        "answer": {"accepted": [str(count)]},
        "hint": "Work from the right, one column at a time, passing each carry out to the next "
                "adder as its carry in.",
        "explanation": _chain_text(a, b, steps),
    }


def _check_adder_chain(p, item):
    m = _match(r"Four full adders are chained to add the 4-bit numbers A = ([01]{4}) and B = "
               r"([01]{4}): the rightmost adder adds the rightmost bits with carry in 0, and each "
               r"adder's carry out is the carry in of the adder to its left\. How many of the "
               r"four adders give a carry out of 1\?", item["prompt"])
    a, b = m.groups()
    # a second method: add the three bits in each column as numbers, not with the engine's gates
    steps, carry = [], 0
    for x, y in zip(reversed(a), reversed(b)):
        total = int(x) + int(y) + carry
        steps.append((int(x), int(y), carry, total % 2, total // 2))
        carry = total // 2
    count = sum(k for *_, k in steps)
    errors = [] if item["answer"]["accepted"] == [str(count)] else [
        f"answer {item['answer']['accepted']}, recomputed {count}"]
    if item.get("explanation") != _chain_text(a, b, steps):
        errors.append("the explanation's sums or carries are wrong")
    return errors


# flip-flop-timeline: D is a timeline; Q is stated before the first edge (lead, 2026-12-15), and
# every timeline has a pulse of D that starts and ends between two rising edges.
FLIP_EDGES = (2, 4, 6, 8)
FLIP_TIMELINES = ((0, 0, (1.5, 4.5, 5.5, 7.5)), (1, 1, (0.5, 2.5, 3.5, 6.5)),
                  (0, 1, (2.5, 6.5, 7.5)), (1, 0, (0.5, 1.5, 3.5, 5.5)),
                  (0, 0, (3.5, 4.5, 5.5, 6.5)), (1, 1, (2.5, 3.5, 5.5)),
                  (0, 1, (1.5, 4.5, 6.5, 7.5)))
_FLIP_EXAMPLE = "0101"


def _time(x: float) -> str:
    return f"{x:g}"


def _times_text(times) -> str:
    texts = [_time(x) for x in times]
    return ", ".join(texts[:-1]) + " and " + texts[-1] if len(texts) > 1 else texts[0]


def _walk_d(d0, toggles):
    """D at each rising edge, by walking the timeline from t = 0."""
    values, d, pending = [], d0, sorted(toggles)
    for edge in FLIP_EDGES:
        while pending and pending[0] < edge:
            d = 1 - d
            pending.pop(0)
        values.append(d)
    return values


def _hidden_pulses(toggles):
    ordered = sorted(toggles)
    return [(x, y) for x, y in zip(ordered, ordered[1:])
            if not any(x < e < y for e in FLIP_EDGES)]


def _timeline_text(q0, values, pulses) -> str:
    at = [f"{v} at t = {e}" for v, e in zip(values, FLIP_EDGES)]
    bits = "".join(map(str, values))
    spans = [f"from t = {_time(x)} to t = {_time(y)}" for x, y in pulses]
    first, last = FLIP_EDGES[0], FLIP_EDGES[-1]
    where = ("before the first rising edge" if pulses[0][1] < first else
             "after the last rising edge" if pulses[0][0] > last else "between two rising edges")
    outside = any(y < first or x > last for x, y in pulses)
    pulse = (f"The pulse in D {spans[0]} starts and ends {where}, so Q never "
             "shows it." if len(spans) == 1 else
             f"The pulses in D {', '.join(spans[:-1])} and {spans[-1]} "
             + ("have no rising edge during them" if outside
                else "each start and end between two rising edges") + ", so Q never shows them.")
    return (f"Q is {q0} before the first edge. D is {', '.join(at[:3])} and {at[3]}, so Q is {bits[0]}, {bits[1]}, {bits[2]} and "
            f"{bits[3]} just after the edges: {bits}. {pulse}")


def _write_flip_timeline(p):
    q0, d0, toggles = FLIP_TIMELINES[p["line"]]
    values = _walk_d(d0, toggles)
    return {
        "prompt": f"Q of a D type flip-flop is {q0} before the first rising edge of the clock. "
                  "The clock has rising edges at t = 2, 4, 6 and 8; at each rising edge Q takes "
                  "the value D has at that moment, and between rising edges Q holds its value. "
                  f"D is {d0} at t = 0 and changes value only at t = {_times_text(toggles)}. What "
                  "is Q just after each of the four rising edges? Give the four values as bits, "
                  f"first edge first (for example {_FLIP_EXAMPLE}).",
        "answer": {"accepted": ["".join(map(str, values))]},
        "hint": "Find the value of D at each rising edge; changes of D between edges do not "
                "matter on their own.",
        "explanation": _timeline_text(q0, values, _hidden_pulses(toggles)),
    }


def _check_flip_timeline(p, item):
    m = _match(r"Q of a D type flip-flop is ([01]) before the first rising edge of the clock\. "
               r"The clock has rising edges at t = 2, 4, 6 and 8; at each rising edge Q takes the "
               r"value D has at that moment, and between rising edges Q holds its value\. D is "
               r"([01]) at t = 0 and changes value only at t = (.+)\. What is Q just after each of "
               r"the four rising edges\? Give the four values as bits, first edge first \(for "
               r"example (\d{4})\)\.", item["prompt"])
    q0, d0 = int(m.group(1)), int(m.group(2))
    toggles = [float(x) for x in re.split(r", | and ", m.group(3))]
    if m.group(4) != _FLIP_EXAMPLE:
        return ["the example in the question is not the stated format example"]
    if any(x in FLIP_EDGES for x in toggles):
        return ["D changes exactly on a rising edge"]
    # a second method: D at an edge is its start value flipped once per earlier change
    values = [d0 ^ (sum(x < e for x in toggles) % 2) for e in FLIP_EDGES]
    pulses = _hidden_pulses(toggles)
    if not pulses:
        return ["no pulse of D falls between two rising edges"]
    errors = [] if item["answer"]["accepted"] == ["".join(map(str, values))] else [
        f"answer {item['answer']['accepted']}, recomputed {values}"]
    if m.group(4) == item["answer"]["accepted"][0]:
        errors.append("the example in the question is the answer")
    if item.get("explanation") != _timeline_text(q0, values, pulses):
        errors.append("the explanation's values of D or pulses are wrong")
    return errors


# ---- facts (decision 0009): rules the specification names but does not state ----

def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


GATES_FACT = _fact(
    "An AND gate outputs 1 only when both its inputs are 1, an OR gate outputs 1 when at least one "
    "input is 1, an XOR gate outputs 1 when exactly one input is 1, and a NOT gate outputs the "
    "opposite of its input.",
    "What do the AND, OR, XOR and NOT logic gates output?")
NOTATION = _fact(
    "In OCR's Boolean notation ∧ means AND, ∨ means OR, ¬ means NOT and ⊕ means XOR (exclusive "
    "OR).",
    "In OCR A-Level Computer Science Boolean algebra, what do the symbols ∧, ∨, ¬ and ⊕ mean?")
KMAP_GROUPS = _fact(
    "In a Karnaugh map, each group of 1s must be a rectangle whose number of cells is a power of "
    "two (1, 2, 4 or 8 cells, or 16 on a four-letter map), groups may wrap around the edges of "
    "the map, and each group gives one term of the simplified expression.",
    "What shapes and sizes can the groups of 1s in a Karnaugh map be, can they wrap around the "
    "edges, and what does each group give?")
DE_MORGAN = _fact(
    "De Morgan's laws: ¬(A ∧ B) is equivalent to ¬A ∨ ¬B, and ¬(A ∨ B) is equivalent to ¬A ∧ ¬B.",
    "What do De Morgan's laws say in Boolean algebra?")
DOUBLE_NEGATION = _fact(
    "Double negation: ¬¬A is equivalent to A.",
    "What does the double negation rule say in Boolean algebra?")
RULES = _fact(
    "Commutation: A ∧ B ≡ B ∧ A and A ∨ B ≡ B ∨ A. Association: (A ∧ B) ∧ C ≡ A ∧ (B ∧ C), and "
    "the same for ∨. Distribution: A ∧ (B ∨ C) ≡ (A ∧ B) ∨ (A ∧ C) and A ∨ (B ∧ C) ≡ (A ∨ B) ∧ "
    "(A ∨ C).",
    "What do the commutation, association and distribution rules say in Boolean algebra?")
FULL_ADDER = _fact(
    "A full adder adds three bits (A, B and carry in): its sum output is 1 when an odd number of "
    "the inputs are 1, and its carry out is 1 when two or more of the inputs are 1.",
    "What are the sum and carry out of a full adder for each combination of its three inputs?")
FLIP_FLOP = _fact(
    "A D type flip-flop is edge-triggered: at each rising edge of the clock its output Q takes "
    "the value of the D input, and Q holds that value until the next rising edge.",
    "How does the output of a D type flip-flop respond to its D input and the clock?")


# ---- the templates ----

_AST = "its own evaluator built on Python's ast module, not the CS engine"


def _note(method: str, established: str) -> str:
    """The engine record the reviewer sees word for word (lead ruling, 2026-12-01): what the
    recheck established, and nothing more. Each statement is tied to its check by a test."""
    return ("Template cross-check: the CS engine (services/maths/app/cs/logic) wrote the answer, "
            f"and the template's recheck read the question text back and checked it by a second "
            f"method, {method}; the two agreed. The recheck established that {established}")


ESTABLISHED = {
    "define-a-problem": "the marked option, and no other option, is 1 for exactly the inputs the "
                        "sentence describes.",
    "simplify-expression": "the marked option, and no other option, has the same truth table as "
                           "the given expression.",
    "karnaugh-map-three-letters": "the marked option, and no other option, is 1 in exactly the "
                                  "cells of the map that hold 1, and no sum of products for the "
                                  "map has fewer letters.",
    "karnaugh-map-four-letters": "the marked option, and no other option, is 1 in exactly the "
                                 "cells of the map that hold 1, and no sum of products for the "
                                 "map has fewer letters.",
    "de-morgan": "the marked option, and no other option, has the same truth table as the given "
                 "expression.",
    "name-the-rule": "the two expressions have the same truth table, and the step from one to the "
                     "other has the shape of the marked rule.",
    "truth-table": "each bit of the answer is the expression's value on that row, with the rows "
                   "in the stated order.",
    "define-a-problem-count": "the answer is the number of input rows for which the sentence makes "
                              "Q 1, and the expression and the rows the explanation gives are "
                              "right.",
    "gate-circuit-output": "the answer is the circuit's output for those inputs, and each gate's "
                           "output the explanation gives is right.",
    "boolean-which-row": "the marked row, and no other option, makes Q 1 by the sentence's rule.",
    "gate-find-input": "Q is 1 for the answer's value of C and 0 for the other, and each gate "
                       "output the explanation gives is right.",
    "full-adder": "the answer is that output of the three input bits, by binary arithmetic.",
    "d-type-flip-flop": "the answer follows from simulating Q at each rising edge.",
    "adder-chain-carries": "the answer is the number of adders whose carry out is 1, and each "
                           "adder's bits, carry in, sum and carry out the explanation gives are "
                           "right.",
    "flip-flop-timeline": "each bit of the answer is D at that rising edge, D holds no pulse that "
                          "starts and ends between two rising edges unless the explanation names "
                          "it, and every value of Q and D the explanation gives is right.",
    "rule-apply": "the marked option, and no other option, has the same truth table as the given "
                  "expression.",
    "rule-wrong-row": "exactly one combination of the other two letters makes the two "
                      "expressions differ, it is the answer, the values the explanation gives for "
                      "every combination are right, and the rewrite the explanation gives has the "
                      "same truth table as the first expression.",
    "kmap-fewest-groups": "no fewer valid groups cover every 1 in the map, and the groups the "
                          "explanation gives are valid, hold only 1s and cover every 1.",
    "kmap-group-term": "the named cells form one valid group of 1s (a rectangle of 2 or 4 cells, "
                       "wrapping round the edges allowed) that no larger group of 1s contains, the "
                       "marked option, and no other option, is 1 on exactly those cells, and the "
                       "number of 1s the explanation gives is right.",
}
METHOD = {slug: _AST for slug in ESTABLISHED}
# 3: exhaustive fewest-letters check (Karnaugh) and the De Morgan wording (lead, 2026-12-01)
VERSION = {"karnaugh-map-three-letters": 4, "karnaugh-map-four-letters": 4, "de-morgan": 3,
           # question bank review, 2026-12-30: clearer hint and explanations
           "truth-table": 3, "full-adder": 3, "flip-flop-timeline": 3}
METHOD["name-the-rule"] = f"{_AST}, and the shapes of the two expressions"
METHOD["full-adder"] = "binary arithmetic"
METHOD["define-a-problem-count"] = f"the sentence's own rule and {_AST}"
METHOD["gate-circuit-output"] = "working each gate out in turn with Python's own bit operators"
METHOD["boolean-which-row"] = "the sentence's own rule, applied to each option's row"
METHOD["gate-find-input"] = "working each gate out in turn with Python's own bit operators"
METHOD["d-type-flip-flop"] = "simulating the flip-flop edge by edge"
METHOD["adder-chain-carries"] = "adding the three bits in each column as numbers"
METHOD["flip-flop-timeline"] = "counting the changes of D before each rising edge"
METHOD["kmap-fewest-groups"] = (f"{_AST}, and a search of every set of valid groups for the "
                                "fewest that cover the 1s")
METHOD["kmap-group-term"] = f"{_AST}, and a check of the named cells against every valid group"


def _with_facts(write, facts):
    if not facts:
        return write

    def wrapped(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return wrapped


def _t(slug, letter, write, recheck, params, rules=(), difficulty=2, seconds=90, marks=1,
       facts=(), kind="multiple_choice"):
    topic = f"alevel-cs-ocr-1-4-3-{letter}"
    return Template(
        id=f"{topic}-{slug}", version=VERSION.get(slug, 2), topic=topic, learning_point=f"{topic}-lp-{slug}",
        type=kind, difficulty=difficulty, expected_seconds=seconds, marks=marks,
        source_ref=f"OCR H446 specification 1.4.3({letter})", citations=(sources.ocr_location(topic), dict(sources.BOOLEAN_ALGEBRA)),
        params=tuple(params), rules=tuple(rules), write=_with_facts(write, facts),
        recheck=recheck, engine_tool="revisionden-cs-engine",
        engine_note=_note(METHOD[slug], ESTABLISHED[slug]))


_POS = IntParam("pos", 0, 3)
_PERM = IntParam("perm", 0, 5)


def _options_exist(build):
    def holds(p):
        try:
            build(p)
            return True
        except ValueError:
            return False
    return Rule("there are three different wrong options", holds)


TEMPLATES = [
    _t("define-a-problem", "a", _write_define, _check_define,
       [IntParam("problem", 0, len(PROBLEMS) - 1), _PERM, _POS],
       [_options_exist(_define_options)], facts=(NOTATION,)),
    _t("define-a-problem-count", "a", _write_define_count, _check_define_count,
       [IntParam("problem", 0, len(PROBLEMS) - 1), _PERM],
       [Rule("Q is 1 on three to six of the eight rows",
             lambda p: 3 <= len(_count_problem(p)[2]) <= 6)],
       seconds=120, kind="short_answer", facts=(NOTATION,)),
    _t("boolean-which-row", "a", _write_which_row, _check_which_row,
       [IntParam("problem", 0, len(PROBLEMS) - 1), _PERM, IntParam("r", 0, 7),
        IntParam("w", 0, 7), _POS],
       [_options_exist(_which_row_options)], seconds=90, facts=(NOTATION,)),
    _t("simplify-expression", "b", _write_simplify, _check_equivalent_to,
       [IntParam("t1", 0, 11), IntParam("t2", 0, 11), IntParam("t3", 0, 11), _POS],
       [Rule("the expression simplifies by at least 3 letters", _simplifies_well),
        Rule("there are three different wrong options", _has_options)],
       difficulty=3, seconds=150, facts=(NOTATION,)),
    _t("karnaugh-map-three-letters", "b", _write_kmap("ABC"), _check_kmap("ABC"),
       [IntParam("m", 1, 254), _POS], [Rule("the map simplifies to at most 2 terms",
                                            _kmap_ok("ABC", 2))],
       difficulty=3, seconds=150, facts=(NOTATION, KMAP_GROUPS)),
    _t("karnaugh-map-four-letters", "b", _write_kmap("ABCD"), _check_kmap("ABCD"),
       [IntParam("g1", 0, len(BLOCKS4) - 1), IntParam("g2", 0, len(BLOCKS4) - 1),
        IntParam("g3", 0, len(BLOCKS4)), _POS], [Rule("the map simplifies to at most 3 terms",
                                              _kmap_ok("ABCD", 3))],
       difficulty=4, seconds=240, marks=2, facts=(NOTATION, KMAP_GROUPS)),
    _t("kmap-fewest-groups", "b", _write_fewest_groups, _check_fewest_groups,
       [IntParam("map", 0, len(FEWEST_MAPS) - 1)],
       seconds=120, kind="short_answer", facts=(NOTATION, KMAP_GROUPS)),
    _t("kmap-group-term", "b", _write_group_term, _check_group_term,
       [IntParam("map", 0, len(GROUP_MAPS) - 1), IntParam("turn", 0, 5)],
       seconds=90, facts=(NOTATION, KMAP_GROUPS)),
    _t("de-morgan", "c", _write_de_morgan, _check_equivalent_to,
       [IntParam("pair", 0, 2), IntParam("nots", 0, 3), IntParam("op", 1, 2), _POS],
       [_options_exist(_de_morgan_options)], facts=(NOTATION, DE_MORGAN, DOUBLE_NEGATION)),
    _t("name-the-rule", "c", _write_rule, _check_rule,
       [IntParam("rule", 0, 4), _PERM, IntParam("op", 1, 2), IntParam("drop", 0, 3),
        IntParam("turn", 0, 3)],
       facts=(NOTATION, RULES, DE_MORGAN, DOUBLE_NEGATION)),
    _t("rule-apply", "c", _write_rule_apply, _check_rule_apply,
       [IntParam("shape", 0, APPLY_SHAPES - 1), IntParam("turn", 0, 4), _POS],
       [_options_exist(_apply_parts),
        Rule("another option uses the right one's operators", _same_operators_option)],
       seconds=120, facts=(NOTATION, RULES, DE_MORGAN)),
    _t("rule-wrong-row", "c", _write_rule_wrong_row, _check_rule_wrong_row,
       [IntParam("shape", 0, WRONG_SHAPES - 1)],
       seconds=120, kind="short_answer", facts=(NOTATION, RULES, DE_MORGAN)),
    _t("truth-table", "d", _write_truth_table, _check_truth_table,
       [IntParam("shape", 0, len(SHAPES) - 1), IntParam("nots", 0, 7)],
       [Rule("the column is not constant and not just one input", _interesting_column)],
       seconds=150, kind="short_answer", facts=(NOTATION,)),
    _t("gate-circuit-output", "d", _write_gate_circuit, _check_gate_circuit,
       [IntParam("g1", 0, 2), IntParam("g2", 0, 2), IntParam("notq", 0, 1), IntParam("a", 0, 1),
        IntParam("b", 0, 1), IntParam("c", 0, 1)],
       [Rule("the two gates are different", lambda p: p["g1"] != p["g2"])],
       seconds=90, kind="short_answer", facts=(GATES_FACT,)),
    _t("gate-find-input", "d", _write_find_input, _check_find_input,
       [IntParam("g1", 0, 2), IntParam("g2", 0, 2), IntParam("notq", 0, 1), IntParam("a", 0, 1),
        IntParam("b", 0, 1)],
       [Rule("the two gates are different", lambda p: p["g1"] != p["g2"]),
        Rule("exactly one value of C makes Q 1",
             lambda p: _find_input_working(_GATES[p["g1"]], _GATES[p["g2"]], p["notq"], p["a"],
                                           p["b"])[1].count(1) == 1)],
       seconds=90, kind="short_answer", facts=(GATES_FACT,)),
    _t("full-adder", "e", _write_full_adder, _check_full_adder,
       [IntParam("a", 0, 1), IntParam("b", 0, 1), IntParam("c", 0, 1), IntParam("out", 1, 2)],
       seconds=60, kind="short_answer", facts=(FULL_ADDER,)),
    _t("d-type-flip-flop", "e", _write_flip_flop, _check_flip_flop,
       [IntParam("d", 0, 15), IntParam("q0", 0, 1), IntParam("ask", 1, 2), IntParam("k", 1, 4)],
       seconds=90, kind="short_answer", facts=(FLIP_FLOP,)),
    _t("adder-chain-carries", "e", _write_adder_chain, _check_adder_chain,
       [IntParam("pair", 0, len(ADDER_PAIRS) - 1)],
       seconds=150, kind="short_answer", facts=(FULL_ADDER,)),
    _t("flip-flop-timeline", "e", _write_flip_timeline, _check_flip_timeline,
       [IntParam("line", 0, len(FLIP_TIMELINES) - 1)],
       seconds=120, kind="short_answer", facts=(FLIP_FLOP,)),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 1.4.3 (a)
    "cs-boolean-which-row": ("boolean-which-row",),

    # 1.4.3 (b)
    "cs-karnaugh": ("karnaugh-map-three-letters", "karnaugh-map-four-letters"),
    "cs-kmap-fewest-groups": ("kmap-fewest-groups",),
    "cs-kmap-group-term": ("kmap-group-term",),

    # 1.4.3 (c)
    "cs-rule-apply": ("rule-apply",),
    "cs-rule-wrong-row": ("rule-wrong-row",),

    # 1.4.3 (d)
    "cs-gate-find-input": ("gate-find-input",),

    # 1.4.3 (e)
    "cs-adder-chain-carries": ("adder-chain-carries",),
    "cs-flip-flop-timeline": ("flip-flop-timeline",),
}
