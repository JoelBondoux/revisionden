"""A-Level Computer Science templates (OCR H446). Strand 4: program tracing, specification
2.2.1 (a) to (d) (OCR reference pseudocode) and 1.2.4 (c) (Little Man Computer).

Each template writes a short program from its parameters, and the CS engine runs it
(``app.cs.pseudocode`` or ``app.cs.lmc``) to give the answer. Each template's ``recheck`` reads
the program back from the question text and works it out by a second method, its own few lines of
Python for that program's steps (not the CS engine), so the two must agree. Explanations state
only values the recheck also checks, and each template's engine record says exactly what its
recheck established (lead ruling, 2026-12-01); tests tie each statement to its check.

The program is shown in the item's ``code`` field under the question (lead ruling, 2026-12-01),
one statement per line, indented by four spaces inside a block; ``code_language`` says which
language it is. Every question states what it depends on (how BRP branches, that a
parameter is local, that positions are numbered from 0), so no answer relies on a convention the
specification leaves open.
"""

import re

from app.cs import lmc, pseudocode
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

ENGINE = {"pseudocode": "services/maths/app/cs/pseudocode", "lmc": "services/maths/app/cs/lmc"}


def _note(engine: str, established: str) -> str:
    return (f"Template cross-check: the CS engine ({ENGINE[engine]}) ran the program and wrote "
            "the answer, and the template's recheck read the program back from the question and "
            "worked it out by a second method, its own Python version of the program's steps; "
            f"the two agreed. The recheck established that {established}")


def _program(item: dict) -> str:
    if "code" not in item:
        raise ValueError("the item has no program in code")
    return item["code"]


def _find(pattern: str, text: str) -> re.Match:
    m = re.search(pattern, text, re.M)
    if not m:
        raise ValueError(f"the program does not match {pattern!r}")
    return m


def _ints(text: str) -> list[int]:
    return [int(x) for x in re.findall(r"-?\d+", text)]


def _commas(values) -> str:
    return ", ".join(str(v) for v in values)


def _times(n: int) -> str:
    return f"{n} time" if n == 1 else f"{n} times"


def _same(item: dict, expected: str) -> list[str]:
    given = item["answer"]["accepted"][0]
    return [] if given == expected else [f"answer {given!r}, recomputed {expected!r}"]


def _listed(item: dict, pattern: str) -> list[int] | None:
    """The values the explanation lists after ``pattern`` (a list of whole numbers)."""
    m = re.search(pattern + r" ([-\d, ]+?)(?:[;.]| so)", item.get("explanation", ""))
    return _ints(m.group(1)) if m else None


def _check_listed(item: dict, pattern: str, values: list[int], what: str) -> list[str]:
    said = _listed(item, pattern)
    if said is None:
        return [f"the explanation does not list {what}"]
    return [] if said == values else [f"the explanation lists {what} {said}, not {values}"]


def _short(prompt: str, answer: str, hint: str, explanation: str) -> dict:
    """``prompt`` is the question, a blank line, then the program, which moves to ``code``."""
    question, program = prompt.split("\n\n", 1)
    language = "lmc" if re.search(r"^ *(INP|LDA|HLT)\b", program, re.M) else "pseudocode"
    return {"prompt": question, "code": program, "code_language": language,
            "answer": {"accepted": [answer]}, "hint": hint, "explanation": explanation}


def _run(source: str) -> list[str]:
    return pseudocode.run(source).output


def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


# ---- facts (decision 0009): how OCR's pseudocode and LMC behave; the specification's appendix
# is cited by location only, so each is declared and the item waits for individual approval ----

FOR_FACT = _fact(
    "In OCR's pseudocode, for i = a to b repeats the loop body with i taking each whole number "
    "from a up to b, including both.",
    "In OCR exam reference pseudocode, which values does i take in for i = a to b?")
WHILE_FACT = _fact(
    "A while loop checks its condition before each pass and stops as soon as the condition is "
    "false.",
    "When does a while loop check its condition, and when does it stop?")
DO_FACT = _fact(
    "A do ... until loop runs its body first, then checks its condition, and stops once the "
    "condition is true.",
    "When does a do ... until loop check its condition, and when does it stop?")
IF_FACT = _fact(
    "In an if ... elseif ... else statement only the first branch whose condition is true runs; "
    "the else branch runs when none is true.",
    "In an if ... elseif ... else statement, which branch runs?")
MOD_FACT = _fact(
    "For whole numbers, MOD gives the remainder of a division and DIV gives the whole-number "
    "quotient.",
    "In OCR pseudocode, what do MOD and DIV give for whole numbers?")
ARRAY_FACT = _fact(
    "In OCR's pseudocode, array nums[n] declares n elements, numbered from 0 to n - 1.",
    "In OCR exam reference pseudocode, how are the elements of array nums[n] numbered?")
RECURSION_FACT = _fact(
    "A recursive subroutine calls itself on a smaller case until it reaches a base case, which "
    "does not call itself.",
    "What is a recursive subroutine, and what stops the recursion?")
CALL_FACT = _fact(
    "When a subroutine calls another subroutine, it waits until that call returns and then "
    "carries on from the statement after the call.",
    "What does a subroutine do while a subroutine it has called is running?")
SCOPE_FACT = _fact(
    "A parameter is local to its subroutine: changing it does not change a global variable with "
    "the same name.",
    "Does changing a subroutine's parameter change a global variable with the same name?")
GLOBAL_FACT = _fact(
    "A subroutine that changes a global variable, and has no local variable or parameter of the "
    "same name, changes the global variable itself.",
    "Does a subroutine that assigns to a global variable (with no local of that name) change it?")
LOCAL_FACT = _fact(
    "A variable first assigned inside a subroutine, when no global variable has that name, is "
    "local to the subroutine: it exists only while the subroutine runs, so the main program "
    "cannot use it.",
    "Can the main program use a variable that was first assigned inside a subroutine?")
LMC_CODES_FACT = _fact(
    "In Little Man Computer machine code, ADD is 1xx, SUB is 2xx, STA is 3xx, LDA is 5xx, BRA is "
    "6xx, BRZ is 7xx and BRP is 8xx, where xx is the mailbox number; INP is 901, OUT is 902 and "
    "HLT is 000, and a DAT mailbox holds its value.",
    "In Little Man Computer, what number does each instruction assemble to?")
BYREF_FACT = _fact(
    "A byRef parameter refers to the caller's variable, so changing it changes that variable; a "
    "byVal parameter is a copy, so changing it does not.",
    "What is the difference between passing a parameter byRef and byVal?")
FUNCTION_FACT = _fact(
    "A function returns a value to the place where it was called.",
    "What does a function do with the value it returns?")
LMC_FACT = _fact(
    "In Little Man Computer, LDA copies a mailbox into the accumulator, STA copies the accumulator "
    "into a mailbox, ADD and SUB add or subtract a mailbox's value, INP puts the next input in the "
    "accumulator, OUT outputs the accumulator, HLT stops and DAT reserves a mailbox with a value.",
    "In Little Man Computer, what do LDA, STA, ADD, SUB, INP, OUT, HLT and DAT do?")
LMC_BRANCH_FACT = _fact(
    "In Little Man Computer, BRA always branches to its label, BRZ branches when the accumulator is "
    "zero and BRP branches when the accumulator is zero or more.",
    "In Little Man Computer, when do BRA, BRZ and BRP branch?")


# ---- 2.2.1 (a) sequence, iteration and branching ----

def _write_for_total(p):
    a, b, c = p["a"], p["a"] + p["n"] - 1, p["c"]
    program = (f"total = 0\nfor i = {a} to {b}\n    total = total + i * {c}\nnext i\n"
               "print(total)")
    totals, t = [], 0
    for i in range(a, b + 1):
        t += i * c
        totals.append(t)
    return _short(
        f"What does this program print?\n\n{program}",
        _run(program)[-1],
        "Write down total after each pass of the loop, with the value of i for that pass.",
        f"total takes the values {_commas(totals)}, so the program prints {totals[-1]}.")


def _check_for_total(p, item):
    src = _program(item)
    a, b = map(int, _find(r"^for i = (-?\d+) to (-?\d+)$", src).groups())
    c = int(_find(r"^    total = total \+ i \* (-?\d+)$", src).group(1))
    start = int(_find(r"^total = (-?\d+)$", src).group(1))
    totals, t = [], start
    for i in range(a, b + 1):
        t += i * c
        totals.append(t)
    return (_same(item, str(t))
            + _check_listed(item, "total takes the values", totals, "the totals"))


def _write_while_double(p):
    x, limit = p["x"], p["x"] * 2 ** p["k"] - p["under"]
    program = (f"x = {x}\ncount = 0\nwhile x < {limit}\n    x = x * 2\n    count = count + 1\n"
               "endwhile\nprint(count)")
    xs = [x]
    while xs[-1] < limit:
        xs.append(xs[-1] * 2)
    return _short(
        f"What does this program print?\n\n{program}",
        _run(program)[-1],
        "Check the condition before every pass, and stop as soon as it is false.",
        f"x starts at {x}. The loop body runs {_times(len(xs) - 1)}, and x becomes "
        f"{_commas(xs[1:])}. Then {xs[-1]} < {limit} is false, so the loop stops and the program "
        f"prints {len(xs) - 1}.")


def _check_while_double(p, item):
    src = _program(item)
    x = int(_find(r"^x = (-?\d+)$", src).group(1))
    limit = int(_find(r"^while x < (-?\d+)$", src).group(1))
    xs = [x]
    while xs[-1] < limit:
        xs.append(xs[-1] * 2)
    errors = _same(item, str(len(xs) - 1))
    text = item.get("explanation", "")
    said = re.search(r"The loop body runs (\d+) times?", text)
    if not said or int(said.group(1)) != len(xs) - 1:
        errors.append("the explanation's number of passes is wrong")
    start = re.search(r"x starts at (-?\d+)\.", text)
    if not start or int(start.group(1)) != x:
        errors.append("the explanation's starting value of x is wrong")
    stop = re.search(r"Then (-?\d+) < (-?\d+) is false", text)
    if not stop or (int(stop.group(1)), int(stop.group(2))) != (xs[-1], limit):
        errors.append("the explanation's stopping test is wrong")
    printed = re.search(r"the program prints (-?\d+)\.$", text)
    if not printed or int(printed.group(1)) != len(xs) - 1:
        errors.append("the explanation's printed count is wrong")
    return errors + _check_listed(item, "x becomes", xs[1:], "the values of x after each pass")


_BANDS = ("high", "middle", "low")


def _write_grade(p):
    high, middle = p["middle"] + p["gap"], p["middle"]
    score = {0: high + p["d"], 1: middle + p["d"] % p["gap"], 2: middle - 1 - p["d"]}[p["band"]]
    program = (f"score = {score}\nif score >= {high} then\n    print(\"high\")\n"
               f"elseif score >= {middle} then\n    print(\"middle\")\nelse\n    print(\"low\")\n"
               "endif")
    word = _BANDS[p["band"]]
    test = (f"{score} >= {high}" if word == "high" else
            f"{score} is less than {high} but {score} >= {middle}" if word == "middle" else
            f"{score} is less than {middle}")
    return _short(
        f"What does this program print? Give the word without quotation marks.\n\n{program}",
        _run(program)[-1],
        "Test the conditions from the top and stop at the first one that is true.",
        f"{test}, so the program prints {word}.")


def _check_grade(p, item):
    src = _program(item)
    score = int(_find(r"^score = (-?\d+)$", src).group(1))
    high = int(_find(r"^if score >= (-?\d+) then$", src).group(1))
    middle = int(_find(r"^elseif score >= (-?\d+) then$", src).group(1))
    word = "high" if score >= high else "middle" if score >= middle else "low"
    errors = _same(item, word)
    said = re.search(r"so the program prints (\w+)\.$", item.get("explanation", ""))
    if not said or said.group(1) != word:
        errors.append("the explanation does not end with the word the program prints")
    return errors


def _write_triangle(p):
    s0, n = p["s"], p["n"]
    program = (f"count = 0\nfor i = {s0} to {n}\n    for j = i to {n}\n        count = count + 1\n"
               "    next j\nnext i\nprint(count)")
    runs = [n - i + 1 for i in range(s0, n + 1)]
    return _short(
        f"What does this program print?\n\n{program}",
        _run(program)[-1],
        "Count how many times the inner loop runs for each value of i, then add them up.",
        f"For i = {s0} to {n} the inner loop runs this many times: {_commas(runs)}; so the program "
        f"prints {sum(runs)}.")


def _check_triangle(p, item):
    src = _program(item)
    s0, n = map(int, _find(r"^for i = (\d+) to (\d+)$", src).groups())
    if int(_find(r"^    for j = i to (\d+)$", src).group(1)) != n:
        return ["the inner loop does not end at the same number"]
    runs = [sum(1 for _ in range(i, n + 1)) for i in range(s0, n + 1)]
    return (_same(item, str(sum(runs)))
            + _check_listed(item, "the inner loop runs this many times:", runs,
                            "the inner loop counts"))


def _write_do_until(p):
    n, step, stop = p["n"], p["step"], p["stop"]
    program = f"n = {n}\ndo\n    n = n - {step}\nuntil n < {stop}\nprint(n)"
    ns = [n - step]
    while not ns[-1] < stop:
        ns.append(ns[-1] - step)
    return _short(
        f"What does this program print?\n\n{program}",
        _run(program)[-1],
        "Run the body first, then check the condition; keep going until it is true.",
        f"n takes the values {_commas(ns)}, so the program prints {ns[-1]}.")


def _check_do_until(p, item):
    src = _program(item)
    n = int(_find(r"^n = (-?\d+)$", src).group(1))
    step = int(_find(r"^    n = n - (\d+)$", src).group(1))
    stop = int(_find(r"^until n < (-?\d+)$", src).group(1))
    ns = [n - step]
    while not ns[-1] < stop:
        ns.append(ns[-1] - step)
    return (_same(item, str(ns[-1]))
            + _check_listed(item, "n takes the values", ns, "the values of n"))


def _write_digit_sum(p):
    n = p["n"]
    program = ("n = %d\ntotal = 0\nwhile n > 0\n    total = total + n MOD 10\n    n = n DIV 10\n"
               "endwhile\nprint(total)") % n
    totals, t, m = [], 0, n
    while m > 0:
        t += m % 10
        m //= 10
        totals.append(t)
    return _short(
        f"What does this program print?\n\n{program}",
        _run(program)[-1],
        "n MOD 10 is the last digit of n, and n DIV 10 drops that digit.",
        f"total takes the values {_commas(totals)}, so the program prints {totals[-1]}.")


def _check_digit_sum(p, item):
    src = _program(item)
    n = int(_find(r"^n = (\d+)$", src).group(1))
    digits = [int(d) for d in reversed(str(n))]  # by the digits themselves, not MOD and DIV
    totals = [sum(digits[:k + 1]) for k in range(len(digits))]
    return (_same(item, str(totals[-1]))
            + _check_listed(item, "total takes the values", totals, "the totals"))


def _array_values(p) -> list[int]:
    return [p[f"v{i}"] for i in range(p["n"])]


def _write_array_max(p):
    values = _array_values(p)
    n = len(values)
    lines = [f"array nums[{n}]"] + [f"nums[{i}] = {v}" for i, v in enumerate(values)]
    program = "\n".join(lines + [
        "biggest = nums[0]", f"for i = 1 to {n - 1}", "    if nums[i] > biggest then",
        "        biggest = nums[i]", "    endif", "next i", "print(biggest)"])
    seen, best = [], values[0]
    for v in values[1:]:
        best = max(best, v)
        seen.append(best)
    return _short(
        "Array positions are numbered from 0. What does this program print?\n\n" + program,
        _run(program)[-1],
        "Keep track of biggest as i goes through the positions after the first.",
        f"biggest starts as nums[0] = {values[0]}. After the pass for each i from 1 to {n - 1}, "
        f"biggest is {_commas(seen)}, so the program prints {best}.")


def _check_array_max(p, item):
    src = _program(item)
    size = int(_find(r"^array nums\[(\d+)\]$", src).group(1))
    stored = {int(i): int(v) for i, v in re.findall(r"^nums\[(\d+)\] = (-?\d+)$", src, re.M)}
    if sorted(stored) != list(range(size)):
        return [f"the program declares {size} elements but stores positions {sorted(stored)}"]
    if int(_find(r"^for i = 1 to (\d+)$", src).group(1)) != size - 1:
        return ["the loop does not visit every position after the first"]
    values = [stored[i] for i in range(size)]
    seen = [max(values[:k + 1]) for k in range(1, size)]
    text = item.get("explanation", "")
    errors = _same(item, str(max(values)))
    start = re.search(r"biggest starts as nums\[0\] = (-?\d+)\.", text)
    if not start or int(start.group(1)) != values[0]:
        errors.append("the explanation's starting value of biggest is wrong")
    passes = re.search(r"for each i from 1 to (\d+),", text)
    if not passes or int(passes.group(1)) != size - 1:
        errors.append("the explanation's range of i is wrong")
    printed = re.search(r"the program prints (-?\d+)\.$", text)
    if not printed or int(printed.group(1)) != max(values):
        errors.append("the explanation's printed number is wrong")
    return errors + _check_listed(item, "biggest is", seen, "the values of biggest")


# ---- further forms on 2.2.1 (a) (lead 2026-12-16: toward 10 families), each its own family ----

INPUT_FACT = _fact(
    "In OCR's pseudocode, variable = input(prompt) shows the prompt to the user and puts what "
    "they type into the variable, and int(...) casts a value to a whole number: int(\"3\") returns "
    "3.",
    "In OCR exam reference pseudocode, what do variable = input(prompt) and int(...) do?")
# The fact's official source, cited by location only (decision 0013): the pseudocode guide's
# Casting and Taking Input from User sections, checked against the downloaded specification.
INPUT_SOURCE = {**sources.ocr_location("alevel-cs-ocr-2-2-1-a"),
                "location": "H446 Appendix 5d, Casting and Taking Input from User (page 33; PDF "
                            "page 39)",
                "supports": ["answer"]}

# loop-line-count: seven fixed programs, one item each, every one a different shape and answer.
LOOP_PROGRAMS = (
    ("total = 0\nfor i = 3 to 9\n    total = total + i\nnext i\nprint(total)", "total = total + i"),
    ("x = 10\nwhile x < 100\n    x = x + 15\nendwhile\nprint(x)", "x = x + 15"),
    ("n = 30\ndo\n    n = n - 4\nuntil n <= 0\nprint(n)", "n = n - 4"),
    ("total = 0\nfor i = 1 to 4\n    for j = 1 to i\n        total = total + j\n    next j\n"
     "next i\nprint(total)", "total = total + j"),
    ("total = 0\nfor i = 1 to 12\n    if i MOD 3 == 0 then\n        total = total + i\n    endif\n"
     "next i\nprint(total)", "total = total + i"),
    ("count = 0\nfor i = 1 to 3\n    for j = 2 to 6\n        count = count + 1\n    next j\n"
     "next i\nprint(count)", "count = count + 1"),
    ("n = 1\nwhile n < 200\n    n = n * 3\nendwhile\nprint(n)", "n = n * 3"),
)


def _python_version(code: str, target: str | None = None, typed: int | None = None):
    """The recheck's second method: the program turned into Python line by line and run, with a
    counter after the target line. Returns (runs, values the target's variable took, printed)."""
    out, depth = ["runs = 0", "seen = []"], 0
    for raw in code.splitlines():
        line = raw.strip()
        expr = (line.replace(" MOD ", " % ").replace(" DIV ", " // ")
                .replace("int(input(", "int(_input(").replace(" then", ""))
        ind = "    " * depth
        if m := re.fullmatch(r"for (\w+) = (.+) to (.+)", expr):
            out.append(f"{ind}for {m[1]} in range({m[2]}, ({m[3]}) + 1):")
            depth += 1
        elif expr.startswith("next ") or expr in ("endwhile", "endif"):
            depth -= 1
        elif m := re.fullmatch(r"while (.+)", expr):
            out.append(f"{ind}while {m[1]}:")
            depth += 1
        elif expr == "do":
            out.append(f"{ind}while True:")
            depth += 1
        elif m := re.fullmatch(r"until (.+)", expr):
            out.append(f"{ind}if {m[1]}:\n{ind}    break")
            depth -= 1
        elif m := re.fullmatch(r"if (.+)", expr):
            out.append(f"{ind}if {m[1]}:")
            depth += 1
        elif m := re.fullmatch(r"elseif (.+)", expr):
            out.append(f"{'    ' * (depth - 1)}elif {m[1]}:")
        elif expr == "else":
            out.append(f"{'    ' * (depth - 1)}else:")
        elif re.fullmatch(r"\w+ = .+|print\(.+\)", expr):
            out.append(f"{ind}{expr.replace('print(', '_print(')}")
            if line == target:
                out.append(f"{ind}runs += 1")
                out.append(f"{ind}seen.append({line.split(' = ')[0]})")
        else:
            raise ValueError(f"the recheck cannot read {line!r}")
    printed = []
    scope = {"__builtins__": {"range": range, "int": int, "str": str},
             "_print": lambda v: printed.append(str(v)), "_input": lambda prompt: str(typed)}
    exec("\n".join(out), scope)  # our own fixed programs, read back from the question
    return scope["runs"], scope["seen"], printed


def _line_text(target, runs, values) -> str:
    var = target.split(" = ")[0]
    return (f"The line `{target}` runs {_times(runs)}, and {var} takes the values "
            f"{_commas(values)}.")


def _write_line_count(p):
    code, target = LOOP_PROGRAMS[p["prog"]]
    number = code.splitlines().index(next(l for l in code.splitlines() if l.strip() == target)) + 1
    trace = [t for t in pseudocode.run(code).trace if t.get("line") == number]
    values = [t["value"] for t in trace]
    return _short(
        f"How many times does the line `{target}` run?\n\n{code}",
        str(len(trace)),
        "Follow the loops pass by pass and add one each time the program reaches that line.",
        _line_text(target, len(trace), values))


def _check_line_count(p, item):
    code = _program(item)
    m = re.fullmatch(r"How many times does the line `(.+)` run\?", item["prompt"])
    if not m or sum(l.strip() == m.group(1) for l in code.splitlines()) != 1:
        return ["the question does not name exactly one line of the program"]
    runs, values, _ = _python_version(code, m.group(1))
    errors = _same(item, str(runs))
    if item.get("explanation") != _line_text(m.group(1), runs, values):
        errors.append("the explanation's count or values are wrong")
    return errors


# branch-boundary: seven fixed programs that read x, each a different pair of tests; the answer is
# the smallest or largest whole number that reaches the middle branch.
BRANCH_PROGRAMS = (
    (">", 40, "high", ">=", 25, "low", "smallest"), (">", 40, "high", ">", 25, "low", "smallest"),
    ("<", 10, "low", "<", 30, "high", "smallest"), ("<", 10, "low", "<=", 30, "high", "largest"),
    (">=", 50, "high", ">", 18, "low", "largest"), (">=", 72, "high", ">=", 60, "low", "largest"),
    ("<=", 15, "low", "<", 45, "high", "smallest"),
)
_TRIES = range(-100, 201)


def _branch_code(op1, a, w1, op2, b, w3) -> str:
    return (f"x = int(input(\"Enter a whole number: \"))\nif x {op1} {a} then\n    "
            f"print(\"{w1}\")\nelseif x {op2} {b} then\n    print(\"medium\")\nelse\n    "
            f"print(\"{w3}\")\nendif")


def _branch_text(word, lo, hi, which) -> str:
    return (f"The program reaches the {word} branch only when the first test is false and the "
            f"second is true, which holds for the whole numbers from {lo} to {hi}. So the {which} "
            f"is {lo if which == 'smallest' else hi}.")


def _write_branch_boundary(p):
    op1, a, w1, op2, b, w3, which = BRANCH_PROGRAMS[p["prog"]]
    code = _branch_code(op1, a, w1, op2, b, w3)
    hits = [x for x in _TRIES if pseudocode.run(code, [str(x)]).output == ["medium"]]
    return _short(
        f"This program reads a whole number into x. What is the {which} whole number that makes "
        f"it print medium?\n\n{code}",
        str(hits[0] if which == "smallest" else hits[-1]),
        "Find where the first test stops being true and where the second test starts or stops "
        "being true; check the numbers right at each boundary.",
        _branch_text("medium", hits[0], hits[-1], which))


def _check_branch_boundary(p, item):
    code = _program(item)
    m = re.fullmatch(r"This program reads a whole number into x\. What is the (smallest|largest) "
                     r"whole number that makes it print (\w+)\?", item["prompt"])
    which, word = m.groups()
    hits = [x for x in _TRIES if _python_version(code, typed=x)[2] == [word]]
    if not hits or hits[0] == _TRIES[0] or hits[-1] == _TRIES[-1]:
        return ["the whole numbers that print the word are not a bounded range"]
    if hits != list(range(hits[0], hits[-1] + 1)):
        return ["the whole numbers that print the word have a gap"]
    errors = _same(item, str(hits[0] if which == "smallest" else hits[-1]))
    if item.get("explanation") != _branch_text(word, hits[0], hits[-1], which):
        errors.append("the explanation's range is wrong")
    return errors


# ---- 2.2.1 (b) recursion ----

def _write_recursive_sum(p):
    base, m, n = p["base"], p["m"], p["n"]
    program = (f"function f(n)\n    if n <= 1 then\n        return {base}\n    else\n"
               f"        return n * {m} + f(n - 1)\n    endif\nendfunction\nprint(f({n}))")
    values = [base]
    for k in range(2, n + 1):
        values.append(k * m + values[-1])
    return _short(
        f"What does this program print?\n\n{program}",
        _run(program)[-1],
        "Work out f(1) first, then use it to work out f(2), and so on up to the call.",
        f"f(1) to f({n}) are {_commas(values)}, so the program prints {values[-1]}.")


def _check_recursive_sum(p, item):
    src = _program(item)
    base = int(_find(r"^        return (-?\d+)$", src).group(1))
    m = int(_find(r"^        return n \* (-?\d+) \+ f\(n - 1\)$", src).group(1))
    n = int(_find(r"^print\(f\((\d+)\)\)$", src).group(1))
    # a closed form, not a loop or recursion: base + m * (2 + 3 + ... + k)
    values = [base + m * (k * (k + 1) // 2 - 1) for k in range(1, n + 1)]
    return (_same(item, str(values[-1]))
            + _check_listed(item, rf"f\(1\) to f\({n}\) are", values, "f(1) to f(n)"))


def _write_countdown(p):
    n, step = p["n"], p["step"]
    program = (f"procedure countdown(n)\n    if n > 0 then\n        print(n)\n"
               f"        countdown(n - {step})\n    endif\nendprocedure\ncountdown({n})")
    out = _run(program)
    return _short(
        "What does this program print? Give the numbers in order, separated by commas.\n\n"
        + program,
        ", ".join(out),
        "Follow each call: it prints n, then calls countdown again with a smaller n, until n is "
        "not more than 0.",
        f"The calls print {', '.join(out)}; the next call has n = {int(out[-1]) - step}, "
        "which is not more than 0, so it stops.")


def _check_countdown(p, item):
    src = _program(item)
    step = int(_find(r"^        countdown\(n - (\d+)\)$", src).group(1))
    n = int(_find(r"^countdown\((\d+)\)$", src).group(1))
    printed = list(range(n, 0, -step))  # every value above 0, by a range
    errors = _same(item, _commas(printed))
    said = re.search(r"next call has n = (-?\d+)", item.get("explanation", ""))
    if not said or int(said.group(1)) != printed[-1] - step:
        errors.append("the explanation's stopping value is wrong")
    return errors + _check_listed(item, "The calls print", printed, "the printed values")


# ---- 2.2.1 (c) global and local variables ----

def _write_shadow(p):
    g, add, arg = p["g"], p["add"], p["arg"]
    program = (f"global count = {g}\nprocedure bump(count)\n    count = count + {add}\n"
               f"    print(count)\nendprocedure\nbump({arg})\nprint(count)")
    out = _run(program)
    return _short(
        "In this program the parameter count is local to bump. What does the program print? "
        "Give the two numbers in order, separated by commas.\n\n" + program,
        ", ".join(out),
        "Inside bump, count is the parameter, not the global variable.",
        f"Inside bump the parameter count is {arg} + {add} = {arg + add}; the global count "
        f"stays {g}, so the program prints {arg + add}, then {g}.")


def _check_shadow(p, item):
    src = _program(item)
    g = int(_find(r"^global count = (-?\d+)$", src).group(1))
    add = int(_find(r"^    count = count \+ (-?\d+)$", src).group(1))
    arg = int(_find(r"^bump\((-?\d+)\)$", src).group(1))
    errors = _same(item, f"{arg + add}, {g}")
    said = re.search(r"count is (-?\d+) \+ (-?\d+) = (-?\d+); the global count stays (-?\d+)",
                     item.get("explanation", ""))
    if not said or _ints(said.group(0)) != [arg, add, arg + add, g]:
        errors.append("the explanation's values are wrong")
    return errors


def _global_working(g, k, a1, a2):
    first, final = g + a1, g + a1 + a2
    return (f"addOn({a1}) changes the global total to {g} + {a1} = {first}; scale works on its "
            f"own parameter total, so the global total stays {first}; addOn({a2}) changes it to "
            f"{first} + {a2} = {final}, so the global total ends as {final}."), final


def _write_global(p):
    g, k, a1, a2 = p["g"], p["k"], p["a1"], p["a2"]
    program = (f"global total = {g}\nprocedure addOn(n)\n    total = total + n\nendprocedure\n"
               f"procedure scale(total)\n    total = total * {k}\nendprocedure\naddOn({a1})\n"
               f"scale(total)\naddOn({a2})")
    final = pseudocode.run(program).variables["total"]
    explanation, _ = _global_working(g, k, a1, a2)
    return _short(
        "After this program runs, what value does the global variable total hold? The parameter "
        "total of scale is local to scale.\n\n" + program,
        str(final),
        "Follow each call in order, and ask whether it changes the global total or only a local "
        "copy.",
        explanation)


def _check_global(p, item):
    src = _program(item)
    g = int(_find(r"^global total = (-?\d+)$", src).group(1))
    k = int(_find(r"^    total = total \* (-?\d+)$", src).group(1))
    a1, a2 = (int(x) for x in re.findall(r"^addOn\((-?\d+)\)$", src, re.M))
    explanation, final = _global_working(g, k, a1, a2)
    errors = _same(item, str(final))
    if item.get("explanation") != explanation:
        errors.append("the explanation's values after each call are wrong")
    return errors


def _start_program(k, a1, a2, start="start"):
    return (f"global total = {start}\nprocedure addOn(n)\n    total = total + n\nendprocedure\n"
            f"procedure scale(total)\n    total = total * {k}\nendprocedure\naddOn({a1})\n"
            f"scale(total)\naddOn({a2})")


def _write_start(p):
    s, k, a1, a2 = p["g"], p["k"], p["a1"], p["a2"]
    target = pseudocode.run(_start_program(k, a1, a2, s)).variables["total"]
    # The engine finds the start by running the program for each candidate start value.
    starts = [c for c in range(0, 100)
              if pseudocode.run(_start_program(k, a1, a2, c)).variables["total"] == target]
    if starts != [s]:
        raise ValueError(f"the start is not unique: {starts}")
    return _short(
        f"This program ends with the global variable total equal to {target}. What whole number "
        "is start? The parameter total of scale is local to scale.\n\n"
        + _start_program(k, a1, a2),
        str(s),
        "Work backwards: which calls change the global total, and by how much?",
        f"Only addOn changes the global total: it adds {a1} and then {a2}, {a1 + a2} in all, "
        f"while scale changes only its own parameter, so start = {target} - {a1 + a2} = {s}.")


def _check_start(p, item):
    src = _program(item)
    if not src.startswith("global total = start\n"):
        return ["the program does not start total at start"]
    a1, a2 = (int(x) for x in re.findall(r"^addOn\((-?\d+)\)$", src, re.M))
    target = int(re.search(r"equal to (-?\d+)\.", item["prompt"]).group(1))
    s = target - a1 - a2
    errors = _same(item, str(s))
    expected = (f"Only addOn changes the global total: it adds {a1} and then {a2}, {a1 + a2} in "
                f"all, while scale changes only its own parameter, so start = {target} - "
                f"{a1 + a2} = {s}.")
    if item.get("explanation") != expected:
        errors.append("the explanation's additions or subtraction are wrong")
    return errors


# ---- 2.2.1 (d) modularity and parameter passing ----

def _write_by_ref(p):
    x, y, k = p["x"], p["y"], p["k"]
    program = (f"procedure change(a:byRef, b:byVal)\n    a = a + b\n    b = b * {k}\n"
               f"endprocedure\nx = {x}\ny = {y}\nchange(x, y)\nprint(x)\nprint(y)")
    out = _run(program)
    return _short(
        "What does this program print? Give the two numbers in order, separated by commas.\n\n"
        + program,
        ", ".join(out),
        "a is the caller's x itself, but b is only a copy of y.",
        f"a refers to x, so x becomes {x} + {y} = {x + y}; b is a copy, so y stays {y}. The "
        f"program prints {x + y}, then {y}.")


def _check_by_ref(p, item):
    src = _program(item)
    if not re.search(r"^procedure change\(a:byRef, b:byVal\)$", src, re.M):
        return ["the parameters are not a:byRef, b:byVal"]
    x = int(_find(r"^x = (-?\d+)$", src).group(1))
    y = int(_find(r"^y = (-?\d+)$", src).group(1))
    errors = _same(item, f"{x + y}, {y}")
    said = re.search(r"x becomes (-?\d+) \+ (-?\d+) = (-?\d+); b is a copy, so y stays (-?\d+)",
                     item.get("explanation", ""))
    if not said or _ints(said.group(0)) != [x, y, x + y, y]:
        errors.append("the explanation's values are wrong")
    return errors


def _write_functions(p):
    a, b, c, d = p["a"], p["b"], p["c"], p["d"]
    program = (f"function area(w, h)\n    return w * h\nendfunction\n"
               f"print(area({a}, {b}) + area({c}, {d}))")
    return _short(
        f"What does this program print?\n\n{program}",
        _run(program)[-1],
        "Work out each call of area separately, then add the two results.",
        f"area({a}, {b}) returns {a * b} and area({c}, {d}) returns {c * d}, so the program "
        f"prints {a * b + c * d}.")


def _check_functions(p, item):
    src = _program(item)
    a, b, c, d = map(int, _find(r"^print\(area\((\d+), (\d+)\) \+ area\((\d+), (\d+)\)\)$",
                                src).groups())
    errors = _same(item, str(a * b + c * d))
    said = re.search(r"returns (\d+) and area\(\d+, \d+\) returns (\d+), so the program prints "
                     r"(\d+)\.", item.get("explanation", ""))
    if not said or [int(g) for g in said.group(1, 2, 3)] != [a * b, c * d, a * b + c * d]:
        errors.append("the explanation's values are wrong")
    return errors


# ---- 1.2.4 (c) Little Man Computer ----

BRP_RULE = "In this program BRP branches when the accumulator is zero or more."


def _lmc_out(source: str, inputs: list[int]) -> list[int]:
    return lmc.run(source, inputs).output


def _write_lmc_arithmetic(p):
    a, b, c = p["a"], p["b"], p["c"]
    source = ("        INP\n        STA first\n        INP\n        ADD first\n"
              "        SUB extra\n        OUT\n        HLT\nfirst   DAT\nextra   DAT %d") % c
    out = _lmc_out(source, [a, b])
    return _short(
        f"This Little Man Computer program is given the inputs {a} then {b}. What does it "
        f"output?\n\n{source}",
        str(out[-1]),
        "Track the accumulator line by line; first and extra are mailboxes.",
        f"The accumulator holds {b} + {a} = {a + b}, then {a + b} - {c} = {a + b - c}, so it "
        f"outputs {a + b - c}.")


def _check_lmc_arithmetic(p, item):
    a, b = map(int, _find(r"given the inputs (-?\d+) then (-?\d+)\.", item["prompt"]).groups())
    src = _program(item)
    c = int(_find(r"^extra   DAT (-?\d+)$", src).group(1))
    errors = _same(item, str(a + b - c))
    said = re.search(r"holds (-?\d+) \+ (-?\d+) = (-?\d+), then (-?\d+) - (-?\d+) = (-?\d+)",
                     item.get("explanation", ""))
    if not said or _ints(said.group(0)) != [b, a, a + b, a + b, c, a + b - c]:
        errors.append("the explanation's values are wrong")
    return errors


def _write_lmc_countdown(p):
    start, step = p["start"], p["step"]
    source = ("        LDA start\nloop    OUT\n        SUB step\n        BRP loop\n        HLT\n"
              f"start   DAT {start}\nstep    DAT {step}")
    out = _lmc_out(source, [])
    return _short(
        f"{BRP_RULE} What does this Little Man Computer program output? Give the numbers in "
        f"order, separated by commas.\n\n{source}",
        _commas(out),
        "After each OUT, take step away and check whether the accumulator is still zero or more.",
        f"It outputs {_commas(out)}; the next value is {out[-1] - step}, which is below zero, so "
        "BRP does not branch and the program halts.")


def _check_lmc_countdown(p, item):
    if BRP_RULE not in item["prompt"]:
        return ["the question does not say how BRP branches"]
    src = _program(item)
    start = int(_find(r"^start   DAT (\d+)$", src).group(1))
    step = int(_find(r"^step    DAT (\d+)$", src).group(1))
    out = list(range(start, -1, -step))  # every value that is zero or more, by a range
    errors = _same(item, _commas(out))
    said = re.search(r"the next value is (-?\d+)", item.get("explanation", ""))
    if not said or int(said.group(1)) != out[-1] - step:
        errors.append("the explanation's next value is wrong")
    return errors + _check_listed(item, "It outputs", out, "the outputs")


def _write_lmc_bigger(p):
    a, b = p["a"], p["b"]
    source = ("        INP\n        STA first\n        INP\n        STA second\n"
              "        SUB first\n        BRP showb\n        LDA first\n        OUT\n        HLT\n"
              "showb   LDA second\n        OUT\n        HLT\nfirst   DAT\nsecond  DAT")
    out = _lmc_out(source, [a, b])
    branch = "branches to showb" if b - a >= 0 else "does not branch"
    return _short(
        f"{BRP_RULE} This Little Man Computer program is given the inputs {a} then {b}. What "
        f"does it output?\n\n{source}",
        str(out[-1]),
        "After SUB first, the accumulator holds the second input minus the first.",
        f"After SUB first the accumulator holds {b} - {a} = {b - a}, so BRP {branch} and the "
        f"program outputs {out[-1]}.")


def _check_lmc_bigger(p, item):
    if BRP_RULE not in item["prompt"]:
        return ["the question does not say how BRP branches"]
    a, b = map(int, _find(r"given the inputs (-?\d+) then (-?\d+)\.", item["prompt"]).groups())
    errors = _same(item, str(max(a, b)))
    said = re.search(r"holds (-?\d+) - (-?\d+) = (-?\d+), so BRP (branches to showb|does not "
                     r"branch)", item.get("explanation", ""))
    want = "branches to showb" if b - a >= 0 else "does not branch"
    if not said or [int(g) for g in said.group(1, 2, 3)] != [b, a, b - a] \
            or said.group(4) != want:
        errors.append("the explanation's subtraction or branch is wrong")
    return errors


# ---- more forms on 1.2.4 (c) (lead 2026-12-11): each its own family ----

def _lmc_shape(p) -> str:
    if p["shape"] == 0:
        return ("        INP\n        STA first\n        INP\n        ADD first\n"
                f"        SUB extra\n        OUT\n        HLT\nfirst   DAT\nextra   DAT {p['c']}")
    if p["shape"] == 1:
        return ("        LDA start\nloop    OUT\n        SUB step\n        BRP loop\n        HLT\n"
                f"start   DAT {p['c'] + 10}\nstep    DAT {p['c'] % 5 + 2}")
    return ("        INP\n        STA first\n        INP\n        STA second\n"
            "        SUB first\n        BRP showb\n        LDA first\n        OUT\n        HLT\n"
            "showb   LDA second\n        OUT\n        HLT\nfirst   DAT\nsecond  DAT")


LMC_CODES = ("In machine code ADD is 1xx, SUB is 2xx, STA is 3xx, LDA is 5xx, BRA is 6xx, BRZ is 7xx "
             "and BRP is 8xx, where xx is the mailbox number.")
OPCODES = {"ADD": 100, "SUB": 200, "STA": 300, "LDA": 500, "BRA": 600, "BRZ": 700, "BRP": 800}


def _operand_mailboxes(source: str) -> list[int]:
    lines = source.split("\n")
    return [k for k, ln in enumerate(lines) if ln.split()[-2:-1] and ln.split()[-2] in OPCODES]


def _machine_text(source: str, k: int) -> tuple[str, str]:
    """The recheck's own assembler for one mailbox: labels are the words at the start of lines."""
    lines = source.split("\n")
    labels = {ln.split()[0]: n for n, ln in enumerate(lines) if not ln.startswith(" ")}
    mnemonic, label = lines[k].split()[-2:]
    code, address = OPCODES[mnemonic], labels[label]
    value = code + address
    return (f"Mailbox {k} holds {mnemonic} {label}; {mnemonic} is {code} and {label} is mailbox "
            f"{address}, so it holds {code} + {address} = {value}."), str(value)


def _machine_prompt(p, source, k) -> str:
    return (f"When this Little Man Computer program is assembled into mailboxes numbered from 0, "
            f"what number goes into mailbox {k}? {LMC_CODES}\n\n{source}")


def _write_lmc_machine(p):
    source = _lmc_shape(p)
    choices = _operand_mailboxes(source)
    k = choices[p["pick"] % len(choices)]
    explanation, _ = _machine_text(source, k)
    return _short(_machine_prompt(p, source, k), str(lmc.assemble(source)[k]),
                  "Count the lines from 0 to find each label's mailbox, then put the "
                  "instruction's code in front of it.", explanation)


def _check_lmc_machine(p, item):
    k = int(_find(r"what number goes into mailbox (\d+)\?", item["prompt"]).group(1))
    explanation, value = _machine_text(_program(item), k)
    errors = _same(item, value)
    if item.get("explanation") != explanation:
        errors.append("the explanation's opcode, address or sum is wrong")
    return errors


LMC_RANGE = "A mailbox here can hold any whole number from -999 to 999."


def _loop_source(start: int, step: int) -> str:
    return ("loop    LDA n\n        SUB step\n        STA n\n        LDA count\n"
            "        ADD one\n        STA count\n        LDA n\n        BRP loop\n        HLT\n"
            f"n       DAT {start}\nstep    DAT {step}\ncount   DAT 0\none     DAT 1")


def _loop_text(start: int, step: int, label: str) -> tuple[str, str]:
    values = list(range(start - step, -step - 1, -step))
    values = values[:next(i for i, v in enumerate(values) if v < 0) + 1]
    passes, final = len(values), values[-1]
    answer = passes if label == "count" else final
    return (f"Each pass takes {step} from n and adds 1 to count. n becomes {_commas(values)}; "
            f"after it reaches {final}, below zero, BRP does not branch, so after {passes} passes "
            f"{label} holds {answer}."), str(answer)


def _write_lmc_memory(p):
    start, step = p["start"], p["step"]
    label = ("count", "n")[p["which"]]
    source = _loop_source(start, step)
    k = source.split("\n").index(next(ln for ln in source.split("\n") if ln.startswith(label + " ")))
    held = lmc.run(source, []).memory[k]
    explanation, _ = _loop_text(start, step, label)
    return _short(
        f"What does mailbox {label} hold when this Little Man Computer program halts? "
        f"{BRP_RULE} {LMC_RANGE}\n\n{source}",
        str(held), "Write down n and count after each pass of the loop.", explanation)


def _check_lmc_memory(p, item):
    label = _find(r"What does mailbox (\w+) hold when", item["prompt"]).group(1)
    src = _program(item)
    start = int(_find(r"^n       DAT (\d+)$", src).group(1))
    step = int(_find(r"^step    DAT (\d+)$", src).group(1))
    explanation, answer = _loop_text(start, step, label)
    errors = _same(item, answer)
    if item.get("explanation") != explanation:
        errors.append("the values the explanation gives n or the pass count are wrong")
    return errors


def _write_lmc_missing(p):
    a, b, c = p["a"], p["b"], p["c"]
    source = _lmc_shape({"shape": 0, "c": c})
    out = _lmc_out(source, [a, b])[-1]
    return _short(
        f"Given the input {a} first, this Little Man Computer program outputs {out}. What was "
        f"its second input?\n\n{source}",
        str(b), "Work out what the program does with its two inputs, then undo it.",
        f"Its output is the second input + {a} - {c}, so the second input is {out} - {a} + {c} = "
        f"{b}.")


def _check_lmc_missing(p, item):
    a, out = map(int, _find(r"input (-?\d+) first, this Little Man Computer program outputs "
                            r"(-?\d+)\.", item["prompt"]).groups())
    c = int(_find(r"^extra   DAT (-?\d+)$", _program(item)).group(1))
    b = out - a + c
    errors = _same(item, str(b))
    if item.get("explanation") != (f"Its output is the second input + {a} - {c}, so the second input "
                                   f"is {out} - {a} + {c} = {b}."):
        errors.append("the explanation's working is wrong")
    return errors


# ---- more forms on 2.2.1 (b) (lead 2026-12-11): each its own family ----

def _tree_program(stop: int, n: int) -> str:
    return (f"function f(n)\n    if n <= {stop} then\n        return 1\n    else\n"
            f"        return f(n - 1) + f(n - 2)\n    endif\nendfunction\nprint(f({n}))")


def _calls_text(stop: int, n: int) -> tuple[str, str]:
    counts = {k: 1 for k in range(stop - 1, stop + 1)}
    for k in range(stop + 1, n + 1):
        counts[k] = 1 + counts[k - 1] + counts[k - 2]
    listed = [counts[k] for k in range(stop + 1, n + 1)]
    return (f"A call with n <= {stop} makes no more calls; any other call makes two more, so "
            f"the call counts for f({stop + 1}) to f({n}) are {_commas(listed)}, and f({n}) means "
            f"{counts[n]} calls in all."), str(counts[n])


def _write_call_count(p):
    stop, n = p["stop"], p["n"]
    program = _tree_program(stop, n)
    # the engine counts the calls itself: the same program with a global counter added
    counted = ("global calls = 0\n" + program.replace("function f(n)\n",
                                                      "function f(n)\n    calls = calls + 1\n"))
    total = pseudocode.run(counted).variables["calls"]
    explanation, _ = _calls_text(stop, n)
    return _short(
        "How many times is the function f called in total, counting the first call, when this "
        f"program runs?\n\n{program}",
        str(total),
        "Draw the tree of calls: every call above the base case makes two more calls.",
        explanation)


def _check_call_count(p, item):
    src = _program(item)
    stop = int(_find(r"^    if n <= (\d+) then$", src).group(1))
    n = int(_find(r"^print\(f\((\d+)\)\)$", src).group(1))
    explanation, total = _calls_text(stop, n)
    errors = _same(item, total)
    if item.get("explanation") != explanation:
        errors.append("the call counts the explanation lists are wrong")
    return errors


def _base_program(m: int, n: int) -> str:
    return (f"function f(n)\n    if n <= 1 then\n        return start\n    else\n"
            f"        return n * {m} + f(n - 1)\n    endif\nendfunction\nprint(f({n}))")


def _base_text(m: int, n: int, out: int) -> tuple[str, str]:
    add = m * sum(range(2, n + 1))
    return (f"f(1) returns start, and each f(k) above it adds k × {m}, so f({n}) is start + "
            f"{m} × ({' + '.join(str(k) for k in range(2, n + 1))}) = start + {add}; "
            f"{out} - {add} = {out - add}."), str(out - add)


def _write_missing_base(p):
    m, n, start = p["m"], p["n"], p["start"]
    program = _base_program(m, n)
    out = int(pseudocode.run(f"global start = {start}\n" + program).output[-1])
    # the engine finds start by running the program for each candidate
    starts = [c for c in range(0, 100)
              if pseudocode.run(f"global start = {c}\n" + program).output == [str(out)]]
    if starts != [start]:
        raise ValueError(f"start is not unique: {starts}")
    explanation, _ = _base_text(m, n, out)
    return _short(
        f"This program prints {out}. The global variable start holds a whole number from 0 to "
        f"99. What is start?\n\n{program}",
        str(start),
        "Work out what f adds on its way down to f(1), then take that from the printed number.",
        explanation)


def _check_missing_base(p, item):
    out = int(_find(r"^This program prints (-?\d+)\.", item["prompt"]).group(1))
    src = _program(item)
    m = int(_find(r"^        return n \* (\d+) \+ f\(n - 1\)$", src).group(1))
    n = int(_find(r"^print\(f\((\d+)\)\)$", src).group(1))
    explanation, start = _base_text(m, n, out)
    errors = _same(item, start)
    if item.get("explanation") != explanation:
        errors.append("the explanation's sum or subtraction is wrong")
    return errors


# ---- more forms on 2.2.1 (b) (lead 2026-12-15: toward 10 families), each its own family ----

def _never_program(base: int, k: int) -> str:
    return (f"function f(n)\n    if n == {base} then\n        return 0\n    else\n"
            f"        return n + f(n - {k})\n    endif\nendfunction")


def _path(n: int, base: int, k: int) -> list[int]:
    """n, n - k, ... down to the base value, or to the first value below it."""
    out = [n]
    while out[-1] > base:
        out.append(out[-1] - k)
    return out


def _never_text(calls, base: int, k: int, stuck: int) -> str:
    parts = []
    for n in calls:
        path = _path(n, base, k)
        if path[-1] == base:
            parts.append(f"f({n}) goes {_commas(path)}")
        else:
            parts.append(f"f({n}) goes {_commas(path)} and on, never equal to {base}")
    return (f"Only a call with n = {base} stops, and each call takes {k} off n: "
            f"{'; '.join(parts)}, so the call that never stops is f({stuck}).")


def _never_calls(p) -> list[int]:
    good = [p["base"] + p[g] * p["k"] for g in ("g1", "g2")]
    return sorted(good + [p["base"] + p["q"] * p["k"] + p["r"]])


def _write_never_stops(p):
    base, k = p["base"], p["k"]
    program = _never_program(base, k)
    calls = _never_calls(p)
    stuck = []
    for n in calls:  # the engine runs each call; an endless recursion stops with an error
        try:
            pseudocode.run(program + f"\nprint(f({n}))")
        except pseudocode.PseudocodeError:
            stuck.append(n)
    if len(stuck) != 1:
        raise ValueError(f"{len(stuck)} calls never stop: {stuck}")
    return _short(
        f"Which of the calls f({calls[0]}), f({calls[1]}) and f({calls[2]}) never reaches its "
        "base case? Give the number passed to f.\n\n" + program,
        str(stuck[0]),
        "Follow each call, taking the step off n each time, and see whether n ever equals the "
        "value the base case tests for.",
        _never_text(calls, base, k, stuck[0]))


def _check_never_stops(p, item):
    src = _program(item)
    base = int(_find(r"^    if n == (-?\d+) then$", src).group(1))
    k = int(_find(r"^        return n \+ f\(n - (\d+)\)$", src).group(1))
    calls = [int(x) for x in re.search(r"Which of the calls f\((-?\d+)\), f\((-?\d+)\) and "
                                       r"f\((-?\d+)\)", item["prompt"]).groups()]
    stuck = [n for n in calls if n < base or (n - base) % k]  # by remainders, not by running
    if len(stuck) != 1:
        return [f"{len(stuck)} of the calls never reach the base case, not exactly one"]
    errors = _same(item, str(stuck[0]))
    if item.get("explanation") != _never_text(calls, base, k, stuck[0]):
        errors.append("the explanation's values of n are wrong")
    return errors


def _waiting_program(base: int, k: int, n: int) -> str:
    return (f"function f(n)\n    if n <= {base} then\n        return n\n    else\n"
            f"        return n + f(n - {k})\n    endif\nendfunction\nprint(f({n}))")


def _waiting_text(base: int, k: int, waiting, last: int) -> str:
    return (f"A call with n <= {base} returns at once; any other call waits for f(n - {k}). The "
            f"calls are f({'), f('.join(str(w) for w in waiting)}) and f({last}), and f({last}) "
            f"is the base case, so the calls waiting are {_commas(waiting)}.")


def _write_waiting(p):
    base, k, n = p["base"], p["k"], p["n"]
    program = _waiting_program(base, k, n)
    # the engine traces the calls: the same program printing n as each call starts
    traced = program.replace("function f(n)\n", "function f(n)\n    print(n)\n")
    entered = [int(x) for x in _run(traced)[:-1]]
    waiting, last = entered[:-1], entered[-1]
    return _short(
        "When this program runs, which calls of f are still waiting to finish at the moment the "
        "call that reaches the base case starts? Give the numbers passed to them, first call "
        "first, separated by commas.\n\n" + program,
        _commas(waiting),
        "Follow the calls down: each one waits for the call it makes to return.",
        _waiting_text(base, k, waiting, last))


def _check_waiting(p, item):
    src = _program(item)
    base = int(_find(r"^    if n <= (-?\d+) then$", src).group(1))
    k = int(_find(r"^        return n \+ f\(n - (\d+)\)$", src).group(1))
    n = int(_find(r"^print\(f\((\d+)\)\)$", src).group(1))
    waiting = list(range(n, base, -k))  # every value above the base, by a range
    last = waiting[-1] - k if waiting else n
    errors = _same(item, _commas(waiting))
    if item.get("explanation") != _waiting_text(base, k, waiting, last):
        errors.append("the explanation's calls or base test are wrong")
    return errors


def _unwind_program(k: int, n: int) -> str:
    return (f"procedure up(n)\n    if n > 0 then\n        up(n - {k})\n        print(n)\n"
            f"    endif\nendprocedure\nup({n})")


def _unwind_text(k: int, printed, stop: int) -> str:
    return (f"Each call with n > 0 calls up(n - {k}) before it prints, so nothing is printed "
            f"until the call with n = {stop}, which is not more than 0, returns; the waiting "
            f"calls then print on the way back, so the program prints {_commas(printed)}.")


def _write_unwind(p):
    k, n = p["k"], p["n"]
    program = _unwind_program(k, n)
    out = _run(program)
    return _short(
        "In what order does this program print its numbers? Give them in order, separated by "
        "commas.\n\n" + program,
        ", ".join(out),
        "Each call makes its own call before it prints, so work out the deepest call first.",
        _unwind_text(k, [int(x) for x in out], int(out[0]) - k))


def _check_unwind(p, item):
    src = _program(item)
    k = int(_find(r"^        up\(n - (\d+)\)$", src).group(1))
    n = int(_find(r"^up\((\d+)\)$", src).group(1))
    if src.index("up(n - ") > src.index("print(n)"):
        return ["the program prints before its recursive call"]
    printed = sorted(range(n, 0, -k))  # every value above 0, smallest first
    errors = _same(item, _commas(printed))
    if item.get("explanation") != _unwind_text(k, printed, printed[0] - k):
        errors.append("the explanation's stopping value or order is wrong")
    return errors


# ---- more forms on 2.2.1 (d) (lead 2026-12-11): each its own family ----

def _change_program(x: int, y: int, k: int, header: str = "procedure change(amount, extra)") -> str:
    return (f"{header}\n    amount = amount + extra\n    extra = extra * {k}\n"
            f"endprocedure\nx = {x}\ny = {y}\nchange(x, y)\nprint(x)\nprint(y)")


HEADERS = {"amount": "procedure change(amount:byRef, extra:byVal)",
           "extra": "procedure change(amount:byVal, extra:byRef)"}


def _byref_text(x: int, y: int, k: int, out: tuple[int, int]) -> tuple[str, str]:
    cases = {"amount": (x + y, y), "extra": (x, y * k)}
    name = next(n for n, c in cases.items() if c == out)
    return (f"If amount were byRef, x would become {x} + {y} = {x + y} and y would stay {y}; if "
            f"extra were byRef, x would stay {x} and y would become {y} × {k} = {y * k}. The "
            f"output is {out[0]}, then {out[1]}, so {name} is byRef."), name


def _write_byref_which(p):
    x, y, k = p["x"], p["y"], p["k"]
    name = ("amount", "extra")[p["ref"]]
    out = tuple(int(v) for v in _run(_change_program(x, y, k, HEADERS[name])))
    others = [n for n, h in HEADERS.items()
              if n != name and tuple(int(v) for v in _run(_change_program(x, y, k, h))) == out]
    if others:
        raise ValueError("both choices give the same output")
    explanation, _ = _byref_text(x, y, k, out)
    return _short(
        f"In this program one parameter of change is byRef and the other is byVal. The output is "
        f"{out[0]}, then {out[1]}. Which parameter is byRef?\n\n{_change_program(x, y, k)}",
        name,
        "A byRef parameter changes the caller's variable; a byVal parameter is only a copy.",
        explanation)


def _check_byref_which(p, item):
    out = tuple(int(v) for v in _find(r"The output is (-?\d+), then (-?\d+)\.",
                                      item["prompt"]).groups())
    src = _program(item)
    x = int(_find(r"^x = (-?\d+)$", src).group(1))
    y = int(_find(r"^y = (-?\d+)$", src).group(1))
    k = int(_find(r"^    extra = extra \* (\d+)$", src).group(1))
    cases = {"amount": (x + y, y), "extra": (x, y * k)}
    fits = [n for n, c in cases.items() if c == out]
    if len(fits) != 1:
        return [f"{len(fits)} parameters fit the output, not exactly one"]
    explanation, name = _byref_text(x, y, k, out)
    errors = _same(item, name)
    if item.get("explanation") != explanation:
        errors.append("the values the explanation gives for each case are wrong")
    return errors


def _arg_program(a: int, c: int, d: int) -> str:
    return (f"function area(w, h)\n    return w * h\nendfunction\n"
            f"print(area({a}, k) + area({c}, {d}))")


def _arg_text(a: int, c: int, d: int, out: int) -> tuple[str, str]:
    rest = out - c * d
    return (f"area({a}, k) returns {a} × k and area({c}, {d}) returns {c * d}, so {a} × k = "
            f"{out} - {c * d} = {rest}, and k = {rest} ÷ {a} = {rest // a}."), str(rest // a)


def _write_missing_arg(p):
    a, k, c, d = p["a"], p["k"], p["c"], p["d"]
    program = _arg_program(a, c, d)
    out = int(_run(f"k = {k}\n" + program)[-1])
    # the engine finds k by running the program for each candidate
    ks = [v for v in range(1, 21) if _run(f"k = {v}\n" + program) == [str(out)]]
    if ks != [k]:
        raise ValueError(f"k is not unique: {ks}")
    explanation, _ = _arg_text(a, c, d, out)
    return _short(
        f"This program prints {out}. The variable k holds a whole number from 1 to 20. What is "
        f"k?\n\n{program}",
        str(k), "Work out the call you can, then undo the other one.", explanation)


def _check_missing_arg(p, item):
    out = int(_find(r"^This program prints (\d+)\.", item["prompt"]).group(1))
    a, c, d = map(int, _find(r"^print\(area\((\d+), k\) \+ area\((\d+), (\d+)\)\)$",
                             _program(item)).groups())
    if (out - c * d) % a:
        return ["no whole number k gives the stated output"]
    explanation, k = _arg_text(a, c, d, out)
    errors = _same(item, k)
    if item.get("explanation") != explanation:
        errors.append("the explanation's working is wrong")
    return errors


# ---- more forms on 2.2.1 (d) (lead 2026-12-15: toward 10 families), each its own family ----

def _swap_program(x: int, y: int, k: int) -> str:
    return (f"procedure change(a:byRef, b:byVal)\n    a = a + b * {k}\nendprocedure\n"
            f"x = {x}\ny = {y}\nchange(x, y)\nchange(y, x)\nprint(x)\nprint(y)")


def _swap_text(x: int, y: int, k: int) -> tuple[str, str]:
    x1 = x + y * k
    y1 = y + x1 * k
    return (f"In change(x, y), a refers to x, so x becomes {x} + {y} × {k} = {x1} and y stays "
            f"{y}. In change(y, x), a refers to y, so y becomes {y} + {x1} × {k} = {y1} and x "
            f"stays {x1}. The program prints {x1}, then {y1}."), f"{x1}, {y1}"


def _write_swapped(p):
    x, y, k = p["x"], p["y"], p["k"]
    program = _swap_program(x, y, k)
    out = _run(program)
    explanation, _ = _swap_text(x, y, k)
    return _short(
        "The procedure change is called twice, with its arguments swapped the second time. What "
        "does the program print? Give the two numbers in order, separated by commas.\n\n"
        + program,
        ", ".join(out),
        "In each call, only the variable passed to a can change; b is a copy.",
        explanation)


def _check_swapped(p, item):
    src = _program(item)
    if not re.search(r"^procedure change\(a:byRef, b:byVal\)$", src, re.M):
        return ["the parameters are not a:byRef, b:byVal"]
    if "change(x, y)\nchange(y, x)" not in src:
        return ["the calls are not change(x, y) then change(y, x)"]
    k = int(_find(r"^    a = a \+ b \* (\d+)$", src).group(1))
    x = int(_find(r"^x = (-?\d+)$", src).group(1))
    y = int(_find(r"^y = (-?\d+)$", src).group(1))
    explanation, answer = _swap_text(x, y, k)
    errors = _same(item, answer)
    if item.get("explanation") != explanation:
        errors.append("the explanation's values after each call are wrong")
    return errors


def _nested_program(m: int, k: int, scale_inside: bool) -> str:
    call = "shift(scale(n))" if scale_inside else "scale(shift(n))"
    return (f"function scale(n)\n    return n * {m}\nendfunction\n"
            f"function shift(n)\n    return n + {k}\nendfunction\nprint({call})")


def _nested_text(m: int, k: int, n: int, scale_inside: bool) -> tuple[str, str]:
    if scale_inside:
        mid, out = n * m, n * m + k
        steps = f"scale({n}) returns {mid}, then shift({mid}) returns {out}"
    else:
        mid, out = n + k, (n + k) * m
        steps = f"shift({n}) returns {mid}, then scale({mid}) returns {out}"
    return f"The inner call runs first: {steps}, so the program prints {out}.", str(out)


def _write_nested(p):
    m, k, n, inside = p["m"], p["k"], p["n"], bool(p["order"])
    program = _nested_program(m, k, inside).replace("(n))", f"({n}))")
    explanation, _ = _nested_text(m, k, n, inside)
    return _short(
        "This program passes the result of one function straight into another. What does it "
        f"print?\n\n{program}",
        _run(program)[-1],
        "Work out the inner call first, then give its result to the outer function.",
        explanation)


def _check_nested(p, item):
    src = _program(item)
    m = int(_find(r"^    return n \* (\d+)$", src).group(1))
    k = int(_find(r"^    return n \+ (\d+)$", src).group(1))
    outer, inner, n = _find(r"^print\((\w+)\((\w+)\((\d+)\)\)\)$", src).groups()
    if {outer, inner} != {"scale", "shift"}:
        return ["the print does not nest scale and shift"]
    explanation, out = _nested_text(m, k, int(n), inner == "scale")
    errors = _same(item, out)
    if item.get("explanation") != explanation:
        errors.append("the explanation's return values are wrong")
    return errors


def _count_program(k: int, r: int, top: int) -> str:
    return (f"function check(n)\n    return n MOD {k} == {r}\nendfunction\ncount = 0\n"
            f"for i = 1 to {top}\n    if check(i) then\n        count = count + 1\n"
            f"    endif\nnext i\nprint(count)")


def _count_text(k: int, r: int, top: int, hits) -> str:
    return (f"check(i) is true when i MOD {k} is {r}, which for i from 1 to {top} means "
            f"{_list([str(h) for h in hits])}, so the program prints {len(hits)}.")


def _write_true_count(p):
    k, r, top = p["k"], p["r"], p["top"]
    program = _count_program(k, r, top)
    # the engine traces which values pass: the same program printing i when check is true
    traced = program.replace("        count = count + 1\n",
                             "        count = count + 1\n        print(i)\n")
    hits = [int(v) for v in _run(traced)[:-1]]
    return _short(
        "This program counts how many times the function check returns true. What does it "
        f"print?\n\n{program}",
        _run(program)[-1],
        "Work out which values of i make check return true, then count them.",
        _count_text(k, r, top, hits))


def _check_true_count(p, item):
    src = _program(item)
    k, r = map(int, _find(r"^    return n MOD (\d+) == (\d+)$", src).groups())
    top = int(_find(r"^for i = 1 to (\d+)$", src).group(1))
    hits = list(range(r if r else k, top + 1, k))  # by a range of the right remainder
    errors = _same(item, str(len(hits)))
    if item.get("explanation") != _count_text(k, r, top, hits):
        errors.append("the explanation's values of i are wrong")
    return errors


# ---- the templates ----

# ---- more forms on 2.2.1 (c) (lead 2026-12-10, ceiling 6): each asks a different thing ----

PARAMS = ("a", "b", "m", "n", "p", "q")
LOCALS = ("temp", "part", "step", "extra")
SECONDS = ("bonus", "score", "level", "count")
PROCS = ("addOn", "boost", "grow", "nudge", "lift", "bump")


def _list(words) -> str:
    words = list(words)
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


def _are(words) -> str:
    return "is" if len(list(words)) == 1 else "are"


def _local_program(p):
    p1, p2 = PARAMS[p["i"]], PARAMS[p["j"]]
    loc, second = LOCALS[p["l"]], SECONDS[p["s"]]
    top = f"global total = {p['g']}\n" + (f"global {second} = 0\n" if p["shared"] else "")
    return (top + f"procedure tally({p1}, {p2})\n    {loc} = {p1} * {p2}\n"
            f"    {second} = {loc} + 1\n    total = total + {loc}\nendprocedure\n"
            f"tally({p['x']}, {p['y']})\nprint(total)"), (p1, p2), (loc, second)


def _reads(program: str, name: str) -> bool:
    """The engine's answer to "can the main program use ``name`` after the call?"."""
    try:
        pseudocode.run(program + f"\nprint({name})")
        return True
    except pseudocode.PseudocodeError:
        return False


def _local_explanation(params, assigned, global_names):
    local = [n for n in assigned if n not in global_names]
    shared = [n for n in assigned if n in global_names] + ["total"]
    return (f"{_list(params)} are parameters and {_list(local)} {_are(local)} first assigned "
            f"inside tally, so they are local; {_list(shared)} {_are(shared)} global.")


def _write_local_names(p):
    program, params, assigned = _local_program(p)
    local = sorted(n for n in (*params, *assigned) if not _reads(program, n))
    globals_ = {n for n in assigned if _reads(program, n)}
    return _short(
        "Which variables are local to the procedure tally? Parameters count as local. Give the "
        "names in alphabetical order, separated by commas.\n\n" + program,
        ", ".join(local),
        "A parameter is local; so is a variable first assigned inside the procedure, unless a "
        "global variable already has that name.",
        _local_explanation(params, assigned, globals_))


def _check_local_names(p, item):
    src = _program(item)
    params = _find(r"^procedure tally\((\w+), (\w+)\)$", src).groups()
    assigned = tuple(n for n in re.findall(r"^    (\w+) = ", src, re.M) if n != "total")
    declared = set(re.findall(r"^global (\w+) =", src, re.M))
    local = sorted(set(params) | {n for n in assigned if n not in declared})
    errors = _same(item, ", ".join(local))
    if item.get("explanation") != _local_explanation(params, assigned, declared - {"total"}):
        errors.append("the explanation's local and global names are wrong")
    return errors


def _error_program(p):
    prints = ["print(total)", "print(num)", "print(extra)"]
    order = [prints[k] for k in ((0, 1, 2), (0, 2, 1), (1, 0, 2), (2, 0, 1), (1, 2, 0),
                                 (2, 1, 0))[p["order"]]]
    return (f"global total = {p['g']}\nprocedure addUp(num)\n    extra = num * {p['k']}\n"
            f"    total = total + extra\nendprocedure\naddUp({p['a']})\n" + "\n".join(order))


def _error_explanation(name):
    return ("num is the parameter of addUp and extra is a local variable of addUp, so neither "
            "exists once addUp has finished; total is global. The first of them the main "
            f"program uses is {name}.")


def _write_error_variable(p):
    program = _error_program(p)
    try:
        pseudocode.run(program)
        raise ValueError("the program ran without an error")
    except pseudocode.PseudocodeError as stop:
        name = re.search(r"(\w+) is not defined", str(stop)).group(1)
    return _short(
        "This program stops with an error at the first statement that uses a variable outside "
        "its scope. Which variable is it? The parameter num of addUp is local to addUp.\n\n"
        + program,
        name,
        "Ask which variables still exist in the main program once the procedure has finished.",
        _error_explanation(name))


def _check_error_variable(p, item):
    src = _program(item)
    declared = set(re.findall(r"^global (\w+) =", src, re.M))
    printed = re.findall(r"^print\((\w+)\)$", src, re.M)
    first = next((n for n in printed if n not in declared), None)
    if first is None:
        return ["every printed variable is global, so nothing stops the program"]
    errors = _same(item, first)
    if item.get("explanation") != _error_explanation(first):
        errors.append("the explanation's variables or stopping name are wrong")
    return errors


def _which_program(p):
    names = [PROCS[k] for k in (p["u"], p["v"], p["w"])]
    blocks = {
        "global": f"procedure {names[0]}(n)\n    total = total + n\nendprocedure",
        "param": f"procedure {names[1]}(total)\n    total = total + {p['a']}\nendprocedure",
        "local": f"procedure {names[2]}(n)\n    sum = n + {p['b']}\nendprocedure",
    }
    kinds = [("global", "param", "local"), ("param", "global", "local"),
             ("local", "param", "global"), ("param", "local", "global"),
             ("global", "local", "param"), ("local", "global", "param")][p["order"]]
    return (f"global total = {p['g']}\n" + "\n".join(blocks[k] for k in kinds)), names


def _which_explanation(changer, shadow, other):
    return (f"{changer} assigns to total and has no parameter or local variable called total, so "
            f"it changes the global total; {shadow} changes only its own parameter total; "
            f"{other} changes only its local variable sum.")


def _write_which_changes(p):
    program, names = _which_program(p)
    start = pseudocode.run(program).variables["total"]
    changers = [n for n in names
                if pseudocode.run(program + f"\n{n}(5)").variables["total"] != start]
    if changers != [names[0]]:
        raise ValueError(f"expected only {names[0]} to change total, got {changers}")
    return _short(
        "Which one of these procedures changes the global variable total when it is called? "
        "A parameter is local to its procedure.\n\n" + program,
        names[0],
        "For each procedure, ask whether the total it changes is the global one or its own.",
        _which_explanation(*names))


def _check_which_changes(p, item):
    src = _program(item)
    blocks = re.findall(r"^procedure (\w+)\((\w+)\)\n((?:    .+\n?)+)endprocedure", src, re.M)
    if len(blocks) != 3:
        return ["the program does not have three procedures"]
    roles = {}
    for name, param, body in blocks:
        writes_total = re.search(r"^    total = ", body, re.M) is not None
        roles["param" if param == "total" else "global" if writes_total else "local"] = name
    if set(roles) != {"global", "param", "local"}:
        return ["the procedures are not one of each kind"]
    errors = _same(item, roles["global"])
    if item.get("explanation") != _which_explanation(roles["global"], roles["param"],
                                                     roles["local"]):
        errors.append("what the explanation says each procedure changes is wrong")
    return errors


ESTABLISHED = {
    "loop-line-count": "the line runs that many times, and the values the explanation says its "
                       "variable takes are the ones it takes.",
    "branch-boundary": "exactly the whole numbers in the explanation's range make the program print "
                       "that word, and the answer is the smallest or largest of them, as asked.",
    "for-loop-total": "the program prints that number, and total takes the values the "
                      "explanation lists.",
    "while-loop-count": "the program prints that count, and the explanation's starting x, the "
                        "values x takes after each pass and its stopping test are right.",
    "if-elseif-branch": "the program prints that word, as the explanation says.",
    "nested-loop-count": "the program prints that count, and the inner loop runs the numbers of "
                         "times the explanation lists.",
    "do-until-loop": "the program prints that number, and n takes the values the explanation "
                     "lists.",
    "digit-sum": "the program prints that number, and total takes the values the explanation "
                 "lists.",
    "array-maximum": "the program prints that number, and the explanation's starting value "
                     "of biggest, its range of i and the values biggest takes are right.",
    "recursive-function": "the program prints that number, and f(1) to f(n) are the values the "
                          "explanation lists.",
    "recursion-call-count": "f is called that many times in all, and the call counts the "
                            "explanation lists for each n are right.",
    "recursion-missing-base": "that base value makes the program print the stated number, and "
                              "the values of f the explanation lists are right.",
    "recursion-never-stops": "exactly one of the calls never reaches the base case, it is the "
                             "answer, and the values of n the explanation follows for each call "
                             "are right.",
    "recursion-waiting-calls": "those calls are waiting, in that order, when the base case starts, "
                               "and the base test and step the explanation gives are right.",
    "recursion-unwind": "the program prints those numbers in that order, and the stopping test "
                        "and step the explanation gives are right.",
    "recursive-countdown": "the program prints those numbers in that order, and the call that "
                           "stops has the n the explanation states.",
    "local-and-global": "the program prints those two numbers, and the parameter's and the "
                        "global's values the explanation states are right.",
    "global-final-value": "the global total ends with that value, and the values the explanation "
                          "gives after each call are right.",
    "scope-start-value": "that start makes the global total end at the question's value, and the "
                         "additions and subtraction the explanation gives are right.",
    "scope-local-names": "those are exactly the parameters and the variables first assigned "
                         "inside the procedure without global, and the names the explanation "
                         "gives as local and as global are right.",
    "scope-error-variable": "the program stops at that variable, and the parameter and local "
                            "variable the explanation names are the procedure's own.",
    "scope-which-changes": "only that procedure changes the global total, and what the "
                           "explanation says each procedure changes is right.",
    "by-ref-and-by-val": "the program prints those two numbers, and the values the explanation "
                         "states for x and y are right.",
    "byref-which-param": "only that parameter being byRef gives the stated output, and the values "
                         "the explanation gives for each case are right.",
    "byref-swapped-calls": "the program prints those two numbers, and the value each call gives "
                           "its byRef variable, as the explanation states, is right.",
    "function-nested-call": "the program prints that number, and the inner and outer return "
                            "values the explanation gives are right.",
    "function-true-count": "the program prints that count, and the values of i the explanation "
                           "lists are exactly those that make check return true.",
    "function-missing-arg": "that argument makes the program print the stated number, and the "
                            "working the explanation states is right.",
    "function-calls": "the program prints that number, and the two return values the "
                      "explanation states are right.",
    "lmc-arithmetic": "the program outputs that number, and the accumulator values the "
                      "explanation states are right.",
    "lmc-countdown": "the program outputs those numbers in that order, and the next value the "
                     "explanation states is right.",
    "lmc-bigger": "the program outputs the bigger input, and the subtraction and branch the "
                  "explanation states are right.",
    "lmc-machine-code": "the mailbox holds that number once assembled, and the opcode and "
                        "address the explanation states are right.",
    "lmc-mailbox-after": "the mailbox holds that value when the program halts, and the values "
                         "the explanation says it takes are right.",
    "lmc-missing-input": "that second input makes the program output the stated number, and the "
                         "working the explanation states is right.",
}


def _ending_errors(item: dict) -> list[str]:
    """The explanation's last clause, "prints X" or "outputs X" (with ", then" between two
    values), must be the answer."""
    m = re.search(r"(?:prints|outputs) ([^;:]+?)\.$", item.get("explanation", ""))
    if not m:
        return []  # a template whose explanation ends otherwise checks its own wording
    said = m.group(1).replace(", then ", ", ")
    given = item["answer"]["accepted"][0]
    return [] if said == given else [f"the explanation ends with {said!r}, not {given!r}"]


def _checked(write, recheck):
    def check(p, item):
        drawn = write(p)
        if any(item.get(k) != drawn[k] for k in ("prompt", "code", "code_language")):
            return ["the question or program is not the one these parameters draw"]
        return recheck(p, item) + _ending_errors(item)
    return check


# A template's version goes up whenever its items' wording changes (their checks start again).
VERSION = {"while-loop-count": 2, "array-maximum": 2,
           # question bank review, 2026-12-30: the codes and the range of a mailbox are given
           "lmc-machine-code": 2, "lmc-mailbox-after": 2}


def _t(slug, letter, section, write, recheck, params, rules=(), facts=(), engine="pseudocode",
       difficulty=2, seconds=120, extra_citations=()):
    topic = f"alevel-cs-ocr-{section}-{letter}"

    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    citations = ((sources.ocr_location(topic), dict(sources.FUNDAMENTALS_OF_PROGRAMMING))
                 if section == "2-2-1" else (sources.ocr_location(topic),))
    citations += tuple(dict(c) for c in extra_citations)
    return Template(
        id=f"{topic}-{slug}", version=VERSION.get(slug, 1), topic=topic, learning_point=f"{topic}-lp-{slug}",
        type="short_answer", difficulty=difficulty, expected_seconds=seconds, marks=1,
        source_ref=f"OCR H446 specification {section.replace('-', '.')}({letter})",
        citations=citations, params=tuple(params), rules=tuple(rules), write=written,
        recheck=_checked(write, recheck), engine_tool="revisionden-cs-engine",
        engine_note=_note(engine, ESTABLISHED[slug]))


def _p(name, low, high, **kw):
    return IntParam(name, low, high, **kw)


TEMPLATES = [
    _t("for-loop-total", "a", "2-2-1", _write_for_total, _check_for_total,
       [_p("a", 1, 4), _p("n", 3, 5), _p("c", 2, 6)], facts=(FOR_FACT,)),
    _t("while-loop-count", "a", "2-2-1", _write_while_double, _check_while_double,
       [_p("x", 2, 7), _p("k", 3, 5), _p("under", 1, 3)], facts=(WHILE_FACT,)),
    _t("if-elseif-branch", "a", "2-2-1", _write_grade, _check_grade,
       [_p("middle", 40, 60), _p("gap", 10, 25), _p("band", 0, 2), _p("d", 0, 8)],
       facts=(IF_FACT,), difficulty=1, seconds=60),
    _t("nested-loop-count", "a", "2-2-1", _write_triangle, _check_triangle,
       [_p("s", 1, 3), _p("n", 4, 8)], [Rule("the outer loop runs at least 3 times",
                                             lambda p: p["n"] - p["s"] >= 2)],
       facts=(FOR_FACT,)),
    _t("do-until-loop", "a", "2-2-1", _write_do_until, _check_do_until,
       [_p("n", 20, 60), _p("step", 3, 9), _p("stop", 1, 8)],
       [Rule("the loop runs at least three times",
             lambda p: (p["n"] - p["stop"]) // p["step"] >= 2)], facts=(DO_FACT,)),
    _t("digit-sum", "a", "2-2-1", _write_digit_sum, _check_digit_sum,
       [_p("n", 102, 9879)], [Rule("no zero digits", lambda p: "0" not in str(p["n"])),
                              # the hint names MOD 10, so 10 must not be the answer
                              Rule("the digits do not add up to 10",
                                   lambda p: sum(map(int, str(p["n"]))) != 10)],
       facts=(WHILE_FACT, MOD_FACT), difficulty=3, seconds=150),
    _t("array-maximum", "a", "2-2-1", _write_array_max, _check_array_max,
       [_p("n", 4, 5)] + [_p(f"v{i}", 1, 40) for i in range(5)],
       [Rule("the biggest value is not first or last, and is the only biggest",
             lambda p: (lambda v: v.count(max(v)) == 1 and v.index(max(v)) not in
                        (0, len(v) - 1))(_array_values(p)))],
       facts=(ARRAY_FACT, FOR_FACT, IF_FACT)),
    _t("loop-line-count", "a", "2-2-1", _write_line_count, _check_line_count,
       [_p("prog", 0, len(LOOP_PROGRAMS) - 1)],
       facts=(FOR_FACT, WHILE_FACT, DO_FACT, IF_FACT, MOD_FACT), seconds=150),
    _t("branch-boundary", "a", "2-2-1", _write_branch_boundary, _check_branch_boundary,
       [_p("prog", 0, len(BRANCH_PROGRAMS) - 1)], facts=(INPUT_FACT, IF_FACT), seconds=150,
       extra_citations=(INPUT_SOURCE,)),
    _t("recursive-function", "b", "2-2-1", _write_recursive_sum, _check_recursive_sum,
       [_p("base", 1, 5), _p("m", 2, 5), _p("n", 3, 5)], facts=(RECURSION_FACT, FUNCTION_FACT),
       difficulty=3, seconds=150),
    _t("recursive-countdown", "b", "2-2-1", _write_countdown, _check_countdown,
       [_p("n", 9, 20), _p("step", 2, 4)],
       [Rule("it prints three to six numbers", lambda p: 3 <= -(-p["n"] // p["step"]) <= 6)],
       facts=(RECURSION_FACT,)),
    _t("recursion-call-count", "b", "2-2-1", _write_call_count, _check_call_count,
       [_p("stop", 1, 2), _p("n", 4, 7)],
       [Rule("at least two levels of calls above the base case", lambda p: p["n"] >= p["stop"] + 2)],
       facts=(RECURSION_FACT, FUNCTION_FACT), difficulty=3, seconds=150),
    _t("recursion-missing-base", "b", "2-2-1", _write_missing_base, _check_missing_base,
       [_p("m", 2, 5), _p("n", 3, 5), _p("start", 0, 60)],
       facts=(RECURSION_FACT, FUNCTION_FACT), difficulty=3, seconds=150),
    _t("recursion-never-stops", "b", "2-2-1", _write_never_stops, _check_never_stops,
       [_p("base", 0, 2), _p("k", 2, 4), _p("g1", 2, 6), _p("g2", 2, 6), _p("q", 1, 6),
        _p("r", 1, 3)],
       [Rule("the step leaves a remainder, and the three calls are different",
             lambda p: p["r"] < p["k"] and len(set(_never_calls(p))) == 3)],
       facts=(RECURSION_FACT, FUNCTION_FACT), difficulty=3, seconds=150),
    _t("recursion-waiting-calls", "b", "2-2-1", _write_waiting, _check_waiting,
       [_p("base", 1, 3), _p("k", 2, 4), _p("n", 10, 25)],
       [Rule("three to five calls wait", lambda p: 3 <= len(range(p["n"], p["base"], -p["k"])) <= 5)],
       facts=(RECURSION_FACT, FUNCTION_FACT, CALL_FACT), difficulty=3, seconds=150),
    _t("recursion-unwind", "b", "2-2-1", _write_unwind, _check_unwind,
       [_p("k", 2, 4), _p("n", 7, 18)],
       [Rule("it prints three to six numbers", lambda p: 3 <= len(range(p["n"], 0, -p["k"])) <= 6)],
       facts=(RECURSION_FACT, CALL_FACT), difficulty=3, seconds=150),
    _t("local-and-global", "c", "2-2-1", _write_shadow, _check_shadow,
       [_p("g", 2, 9), _p("add", 3, 12), _p("arg", 1, 9)],
       [Rule("the global and the argument differ", lambda p: p["g"] != p["arg"])],
       facts=(SCOPE_FACT,)),
    _t("global-final-value", "c", "2-2-1", _write_global, _check_global,
       [_p("g", 2, 9), _p("k", 2, 3), _p("a1", 2, 9), _p("a2", 2, 9)],
       [Rule("the two additions differ", lambda p: p["a1"] != p["a2"])],
       facts=(SCOPE_FACT, GLOBAL_FACT)),
    _t("scope-start-value", "c", "2-2-1", _write_start, _check_start,
       [_p("g", 2, 9), _p("k", 2, 3), _p("a1", 2, 9), _p("a2", 2, 9)],
       [Rule("the two additions differ", lambda p: p["a1"] != p["a2"])],
       facts=(SCOPE_FACT, GLOBAL_FACT)),
    _t("scope-local-names", "c", "2-2-1", _write_local_names, _check_local_names,
       [_p("g", 2, 9), _p("i", 0, 5), _p("j", 0, 5), _p("l", 0, 3), _p("s", 0, 3),
        _p("shared", 0, 1), _p("x", 2, 6), _p("y", 2, 6)],
       [Rule("the two parameters differ", lambda p: p["i"] != p["j"])],
       facts=(SCOPE_FACT, GLOBAL_FACT, LOCAL_FACT), difficulty=2, seconds=90),
    _t("scope-error-variable", "c", "2-2-1", _write_error_variable, _check_error_variable,
       [_p("g", 2, 9), _p("k", 2, 5), _p("a", 2, 9), _p("order", 0, 5)],
       facts=(SCOPE_FACT, LOCAL_FACT), difficulty=2, seconds=90),
    _t("scope-which-changes", "c", "2-2-1", _write_which_changes, _check_which_changes,
       [_p("g", 2, 9), _p("a", 2, 9), _p("b", 2, 9), _p("u", 0, 5), _p("v", 0, 5),
        _p("w", 0, 5), _p("order", 0, 5)],
       [Rule("the three procedure names differ",
             lambda p: len({p["u"], p["v"], p["w"]}) == 3)],
       facts=(SCOPE_FACT, GLOBAL_FACT, LOCAL_FACT), difficulty=2, seconds=90),
    _t("by-ref-and-by-val", "d", "2-2-1", _write_by_ref, _check_by_ref,
       [_p("x", 2, 15), _p("y", 2, 9), _p("k", 2, 4)], facts=(BYREF_FACT,)),
    _t("function-calls", "d", "2-2-1", _write_functions, _check_functions,
       [_p("a", 2, 9), _p("b", 2, 9), _p("c", 2, 9), _p("d", 2, 9)], facts=(FUNCTION_FACT,),
       difficulty=1, seconds=60),
    _t("byref-which-param", "d", "2-2-1", _write_byref_which, _check_byref_which,
       [_p("x", 2, 15), _p("y", 2, 9), _p("k", 2, 4), _p("ref", 0, 1)],
       facts=(BYREF_FACT,), difficulty=3, seconds=120),
    _t("byref-swapped-calls", "d", "2-2-1", _write_swapped, _check_swapped,
       [_p("x", 2, 12), _p("y", 2, 9), _p("k", 2, 3)],
       [Rule("x and y start different", lambda p: p["x"] != p["y"])],
       facts=(BYREF_FACT,), difficulty=3, seconds=150),
    _t("function-nested-call", "d", "2-2-1", _write_nested, _check_nested,
       [_p("m", 2, 5), _p("k", 2, 9), _p("n", 2, 9), _p("order", 0, 1)],
       facts=(FUNCTION_FACT,)),
    _t("function-true-count", "d", "2-2-1", _write_true_count, _check_true_count,
       [_p("k", 3, 5), _p("r", 0, 4), _p("top", 10, 20)],
       [Rule("the remainder is below the divisor and three to six values pass",
             lambda p: p["r"] < p["k"]
             and 3 <= len(range(p["r"] if p["r"] else p["k"], p["top"] + 1, p["k"])) <= 6)],
       facts=(FUNCTION_FACT, MOD_FACT, FOR_FACT, IF_FACT)),
    _t("function-missing-arg", "d", "2-2-1", _write_missing_arg, _check_missing_arg,
       [_p("a", 2, 9), _p("k", 1, 20), _p("c", 2, 9), _p("d", 2, 9)],
       facts=(FUNCTION_FACT,), difficulty=2, seconds=90),
    _t("lmc-arithmetic", "c", "1-2-4", _write_lmc_arithmetic, _check_lmc_arithmetic,
       [_p("a", 5, 60), _p("b", 5, 60), _p("c", 1, 20)], facts=(LMC_FACT,), engine="lmc"),
    _t("lmc-countdown", "c", "1-2-4", _write_lmc_countdown, _check_lmc_countdown,
       [_p("start", 7, 30), _p("step", 2, 6)],
       [Rule("it outputs three to six numbers", lambda p: 3 <= p["start"] // p["step"] + 1 <= 6)],
       facts=(LMC_FACT, LMC_BRANCH_FACT), engine="lmc", difficulty=3, seconds=150),
    _t("lmc-bigger", "c", "1-2-4", _write_lmc_bigger, _check_lmc_bigger,
       [_p("a", 5, 90), _p("b", 5, 90)],
       [Rule("the inputs differ", lambda p: p["a"] != p["b"])],
       facts=(LMC_FACT, LMC_BRANCH_FACT), engine="lmc", difficulty=3, seconds=150),
    _t("lmc-machine-code", "c", "1-2-4", _write_lmc_machine, _check_lmc_machine,
       [_p("shape", 0, 2), _p("pick", 0, 5), _p("c", 1, 20)],
       facts=(LMC_CODES_FACT,), engine="lmc", difficulty=2, seconds=90),
    _t("lmc-mailbox-after", "c", "1-2-4", _write_lmc_memory, _check_lmc_memory,
       [_p("start", 7, 30), _p("step", 2, 6), _p("which", 0, 1)],
       [Rule("the loop runs three to six times", lambda p: 3 <= p["start"] // p["step"] + 1 <= 6)],
       facts=(LMC_FACT, LMC_BRANCH_FACT), engine="lmc", difficulty=3, seconds=150),
    _t("lmc-missing-input", "c", "1-2-4", _write_lmc_missing, _check_lmc_missing,
       [_p("a", 5, 60), _p("b", 5, 60), _p("c", 1, 20)],
       [Rule("the inputs differ", lambda p: p["a"] != p["b"])],
       facts=(LMC_FACT,), engine="lmc"),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 2.2.1 (a)
    "cs-loop-line-count": ("loop-line-count",),
    "cs-branch-boundary": ("branch-boundary",),

    # 2.2.1 (a), 2.2.1 (b), 2.2.1 (d)
    "cs-trace-print": ("for-loop-total", "while-loop-count", "nested-loop-count", "do-until-loop",
                       "digit-sum", "recursive-function", "function-calls", "if-elseif-branch",
                       "recursive-countdown", "by-ref-and-by-val"),

    # 1.2.4 (c)
    "cs-lmc": ("lmc-arithmetic", "lmc-countdown", "lmc-bigger"),
    "cs-lmc-machine-code": ("lmc-machine-code",),
    "cs-lmc-memory": ("lmc-mailbox-after",),
    "cs-lmc-missing-input": ("lmc-missing-input",),

    # 2.2.1 (b)
    "cs-recursion-calls": ("recursion-call-count",),
    "cs-recursion-missing-base": ("recursion-missing-base",),
    "cs-recursion-never-stops": ("recursion-never-stops",),
    "cs-recursion-waiting": ("recursion-waiting-calls",),
    "cs-recursion-unwind": ("recursion-unwind",),

    # 2.2.1 (c)
    "cs-scope-final-value": ("global-final-value",),
    "cs-scope-start-value": ("scope-start-value",),
    "cs-scope-local-names": ("scope-local-names",),
    "cs-scope-error-variable": ("scope-error-variable",),
    "cs-scope-which-changes": ("scope-which-changes",),

    # 2.2.1 (d)
    "cs-byref-which": ("byref-which-param",),
    "cs-function-missing-arg": ("function-missing-arg",),
    "cs-byref-swapped": ("byref-swapped-calls",),
    "cs-function-nested": ("function-nested-call",),
    "cs-function-true-count": ("function-true-count",),
}
