"""The "same equation" check: two equations define the same relation.

Used to compare an answer that is an equation "in any form" (a line, a circle, a Cartesian
curve): one side minus the other must be a non-zero constant multiple of the same for the other
equation, exactly, and the two must be restricted as written in the same way.
"""
import pytest

from app.content_check import run_check
from app.equation import same_equation


def ok(expected: str, given: str, **more) -> bool:
    return run_check({"id": "e", "kind": "equation", "expected": expected, "given": given,
                      **more})["ok"]


def error(expected, given, **more) -> str:
    result = run_check({"id": "e", "kind": "equation", "expected": expected, "given": given,
                        **more})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


@pytest.mark.parametrize("expected, given", [
    ("x + 2y = 12", "y = -x/2 + 6"),
    ("x + 2y = 12", "2y = 12 - x"),
    ("x + 2y = 12", "y = -1/2*x + 6"),
    ("y = -x/2 + 6", "y = -1/2*x + 6"),
    ("x^2 + y^2 = 25", "y^2 = 25 - x^2"),
    ("x^2 + y^2 = 25", "2x^2 + 2y^2 - 50 = 0"),
    ("(x - 2)^2 + (y + 3)^2 = 25", "x^2 + y^2 - 4x + 6y - 12 = 0"),
    ("y = 4x/3 - 5x^2/144", "y = (4/3)x - (5/144)x^2"),
    ("y = 2x + 1", "0 = 2x - y + 1"),
    ("y = 2x + 1", "-3y = -6x - 3"),
    ("y = 1/x", "y = 2/(2x)"),
    ("y = 1/(x - 1)", "y = -1/(1 - x)"),
    ("y = sqrt(x)", "2y = 2sqrt(x)"),
    ("y = 0.5x + 0.1", "10y = 5x + 1"),
])
def test_two_forms_of_one_equation_are_the_same(expected, given):
    assert ok(expected, given)
    assert ok(given, expected)
    assert same_equation(expected, given)


@pytest.mark.parametrize("expected, given", [
    ("y = -x/2 + 6", "y = -x/2 + 7"),                 # a different line
    ("y = -x/2 + 6", "2y = -x + 6"),                  # one side doubled, the other not
    ("y = 1", "x y = x"),                             # a multiple that depends on a letter
    ("y = 2x + 1", "(y - 2x - 1)(x - 5) = 0"),        # an extra factor
    ("y = 2x + 1", "(y - 2x - 1)^2 = 0"),
    ("y = 1/x", "x y = 1"),                           # restricted differently as written
    ("y = 1/x", "x = 1/y"),
    ("y = x", "y = x^2/x"),                           # x = 0 is removed in one form only
    ("y = sqrt(x)", "y^2 = x"),
    ("y = x", "y = sqrt(x)^2"),
    ("y = ln(x) - ln(x) + x", "y = x"),
    ("x^2 + y^2 = 25", "x^2 + y^2 = 5"),
    ("x^2 + y^2 = 25", "x^2 + 2y^2 = 25"),
    ("y = 2x + 1", "y = 2x + 1 + k"),
    ("y = 2x", "0 = 0"),
    ("y = 2x", "x = x"),
    ("y = 2x", "0(y - 2x) = 0"),
])
def test_a_different_relation_is_not_the_same(expected, given):
    assert not ok(expected, given)
    assert not ok(given, expected)
    assert not same_equation(expected, given)


@pytest.mark.parametrize("expected, given", [
    ("y = 2x + 1", "2x + 1"),                 # no equals sign
    ("y = 2x + 1", "y = 2x + 1 = 3"),         # two
    ("2x + 1", "y = 2x + 1"),
    ("y = 2x + 1", "y = 2x +"),
    ("y = 2x + 1", "y = 2x + __import__"),
    ("y = 2x + 1", ""),
    ("y = 2x + 1", "y = 1/0"),
    ("y = 2x + 1", None),
    ("y = 2x + 1", 7),
])
def test_anything_unreadable_fails_closed(expected, given):
    error(expected, given)
    assert not same_equation(expected, given) if isinstance(given, str) and isinstance(
        expected, str) else True


def test_the_letter_e_is_an_unknown_unless_the_check_says_otherwise():
    assert ok("y = e^x", "2y = 2e^x")
    assert ok("ln(y) = x", "2ln(y) = 2x", euler=True)
    assert not ok("y = e", "y = 3")
    assert ok("y = ln(e^3)", "y = 3", euler=True)
    assert not ok("y = ln(e^3)", "y = 3")


def test_missing_fields_are_errors():
    result = run_check({"id": "e", "kind": "equation", "expected": "y = x"})
    assert not result["ok"] and result["error"].startswith("could not check")


# --- standing rows: what bounds the work, and non-numbers (2026-12-01) --------------------------

def test_an_equation_too_large_to_expand_is_refused_before_any_work():
    import time
    from app.content_check import run_check
    from app.equation import same_equation
    big = "(x + 1)^50*(y + 2)^50*(x - y)^40 = 1"
    start = time.monotonic()
    result = run_check({"id": "a", "kind": "equation", "expected": big, "given": big})
    assert not result["ok"] and "too large" in result["error"]
    assert same_equation(big, big) is False          # live marking: refused, not hung
    assert time.monotonic() - start < 2
    # Ordinary curves are far inside the limit.
    assert same_equation("(x - 1)^2 + (y + 2)^2 = 25", "x^2 - 2x + y^2 + 4y = 20")
    assert same_equation("y = x^40", "2y = 2x^40")


def test_a_side_that_is_not_a_number_is_refused():
    from app.content_check import run_check
    for expected, given in [("y = 2x + 1", "y = 2x + 1 + 1/0"), ("y = 2x + 0/0", "y = 2x"),
                            ("y = 1/0", "y = 1/0"), ("y = x/0", "y = x/0")]:
        result = run_check({"id": "a", "kind": "equation", "expected": expected, "given": given})
        assert not result["ok"] and result["error"].startswith("could not check"), result


def test_the_size_guard_runs_before_any_expanding_inside_a_function_too():
    """Codex P1 on #551: the argument of a function was expanded while collecting restrictions,
    before the size guard ran. The guard now reads the trees as written, first."""
    import multiprocessing
    from app.content_check import run_check
    from app.working import check_working

    big = "w = sin((x + 1)^50*(y + 2)^50*(z + 3)^40)"

    def work(queue):
        result = run_check({"id": "a", "kind": "equation", "expected": big, "given": big})
        live = check_working([big], {"equation": big}).final_answer_correct
        queue.put((result, live))

    queue = multiprocessing.Queue()
    process = multiprocessing.Process(target=work, args=(queue,))
    process.start()
    process.join(10)
    if process.is_alive():
        process.terminate()
        pytest.fail("the equation check ran for more than 10 seconds instead of refusing")
    result, live = queue.get(timeout=5)
    assert not result["ok"] and "too large" in result["error"]
    assert live is False
    # Roots and logarithms of large products are caught the same way.
    for other in ("y = sqrt((x + 1)^50*(z + 2)^50*(x - z)^40)",
                  "y = 1/((x + 1)^50*(z + 2)^50*(x - z)^40)"):
        assert "too large" in run_check(
            {"id": "a", "kind": "equation", "expected": other, "given": other})["error"]


def test_powers_of_powers_are_refused_by_degree_before_any_work():
    """Review finding on #551 (2026-12-08): the term count does not see degree. A power of a
    power has one term but a huge degree, and dividing or factoring it never finished. The
    degree is now read from the sides as written and capped before any other step."""
    import multiprocessing
    from app.content_check import run_check
    from app.equation import same_equation

    cases = [("x = 1", "(((x^50)^50)^50)^50 = 1"),            # reached cancel(given/expected)
             ("x = 2", "1/(((x^50)^50)^50 - 1) = 1"),         # reached factor_list
             ("(x^50)^50 = 1", "(x^50)^50 = 1"),
             ("y = x^50*x", "y = x^50*x")]

    def work(queue):
        results = [run_check({"id": "a", "kind": "equation", "expected": expected, "given": given})
                   for expected, given in cases]
        queue.put((results, [same_equation(expected, given) for expected, given in cases]))

    queue = multiprocessing.Queue()
    process = multiprocessing.Process(target=work, args=(queue,))
    process.start()
    process.join(10)
    if process.is_alive():
        process.terminate()
        pytest.fail("the equation check ran for more than 10 seconds instead of refusing")
    results, live = queue.get(timeout=5)
    for result in results:
        # Since 2026-12-10 the reader refuses a power of a power itself; the degree rule here
        # still refuses what the reader lets through (x^50*x).
        assert not result["ok"] and result["error"].startswith("could not check")
        assert ("too large" in result["error"] and "degree" in result["error"]
                or "Exponents larger than 50" in result["error"]), result["error"]
    assert "degree" in results[-1]["error"]
    assert live == [False] * len(cases)                 # live marking: refused, not hung
    # The reader's own largest power is still inside the limit, on either side of a fraction.
    assert same_equation("y = x^50", "2y = 2x^50")
    assert same_equation("y*x^49 = 1", "2y*x^49 = 2")
    assert same_equation("y = (x^5)^10", "y = x^50")
