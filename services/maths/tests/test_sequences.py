"""Sequences and series checks (A-Level D1 to D6): the engine works the answer out from how the
question gives the expansion, sequence or series."""
import math
import random
from fractions import Fraction

import pytest

from app.content_check import run_check


def ok(kind: str, **check) -> bool:
    return run_check({"id": "s", "kind": kind, **check})["ok"]


def error(kind: str, **check) -> str:
    result = run_check({"id": "s", "kind": kind, **check})
    assert not result["ok"]
    assert result["error"].startswith("could not check"), result["error"]
    return result["error"]


# --- binomial ---------------------------------------------------------------------------------

def test_a_full_expansion_for_a_positive_whole_power():
    assert ok("binomial", expression="(2 + 3x)^3", answer="8 + 36x + 54x^2 + 27x^3")
    assert ok("binomial", expression="(2 + 3x)^3", answer="27x^3 + 54x^2 + 36x + 8")
    assert ok("binomial", expression="(1 - 2x)^4", answer="1 - 8x + 24x^2 - 32x^3 + 16x^4")
    assert not ok("binomial", expression="(2 + 3x)^3", answer="8 + 36x + 54x^2")
    assert not ok("binomial", expression="(2 + 3x)^3", answer="8 + 12x + 18x^2 + 27x^3")
    assert not ok("binomial", expression="(2 + 3x)^3", answer="(2 + 3x)^3 + k")


def test_the_first_terms_must_be_exactly_the_truncation():
    start = {"expression": "(1 + 2x)^8", "terms": 3}
    assert ok("binomial", **start, answer="1 + 16x + 112x^2")
    assert not ok("binomial", **start, answer="1 + 16x")
    assert not ok("binomial", **start, answer="1 + 16x + 112x^2 + 448x^3")
    assert not ok("binomial", **start, answer="1 + 16x + 56x^2")


def test_one_coefficient():
    assert ok("binomial", expression="(2 + 3x)^5", find="coefficient", power=2, answer="720")
    assert ok("binomial", expression="(1 - x/2)^6", find="coefficient", power=3, answer="-5/2")
    assert not ok("binomial", expression="(2 + 3x)^5", find="coefficient", power=2, answer="90")
    assert ok("binomial", expression="(2 + 3x)^5", find="coefficient", power=9, answer="0")


def test_a_rational_or_negative_power_gives_only_the_first_terms():
    assert ok("binomial", expression="(1 + x)^(-1)", terms=4, answer="1 - x + x^2 - x^3")
    assert ok("binomial", expression="(1 + 2x)^(1/2)", terms=3, answer="1 + x - x^2/2")
    assert ok("binomial", expression="sqrt(4 + x)", terms=3, answer="2 + x/4 - x^2/64")
    assert ok("binomial", expression="1/(1 - 3x)^2", terms=3, answer="1 + 6x + 27x^2")
    assert not ok("binomial", expression="(1 + 2x)^(1/2)", terms=3, answer="1 + x + x^2/2")
    assert "terms" in error("binomial", expression="(1 + x)^(-1)", answer="1 - x")
    assert ok("binomial", expression="(1 + 2x)^(1/2)", find="coefficient", power=2, answer="-1/2")


def test_the_range_of_validity_is_worked_out_and_enforced():
    assert ok("binomial", expression="(1 + 2x)^(1/2)", find="valid_below", answer="1/2")
    assert ok("binomial", expression="(4 - 3x)^(-1)", find="valid_below", answer="4/3")
    assert not ok("binomial", expression="(4 - 3x)^(-1)", find="valid_below", answer="3/4")
    assert "every x" in error("binomial", expression="(1 + 2x)^5", find="valid_below", answer="1")
    inside = {"expression": "(1 + 2x)^(1/2)", "terms": 3, "find": "approximation"}
    assert ok("binomial", **inside, at="0.01", answer="1.00995")
    assert ok("binomial", **inside, at="0.01", answer="1.010", decimal_places=3)
    assert "not valid" in error("binomial", **inside, at="0.5", answer="1.375")
    assert "not valid" in error("binomial", **inside, at="-3", answer="1")
    # A whole positive power is exact for every x.
    assert ok("binomial", expression="(1 + 2x)^3", terms=2, find="approximation", at="5",
              answer="31")


@pytest.mark.parametrize("bad", [
    {"expression": "(1 + x^2)^3"}, {"expression": "(1 + x)^n"}, {"expression": "(1 + x)^0"},
    {"expression": "x^3"}, {"expression": "5^3"}, {"expression": "(1 + x)^3 + 1"},
    {"expression": "(-4 + x)^(1/2)", "terms": 2}, {"expression": "(1 + x)^3", "terms": 0},
    {"expression": "(1 + x)^3", "terms": 30}, {"expression": "(1 + x)^3", "find": "middle"},
    {"expression": "(1 + x)^3", "find": "coefficient"},
    {"expression": "(1 + x)^3", "find": "coefficient", "power": -1},
    {"expression": "(1 + x)^3", "find": "approximation", "at": "1"},
    {"expression": "(1 + y)^3"}, {"expression": "(1 + x)^200"},
])
def test_an_expansion_the_engine_cannot_do_is_an_error(bad):
    error("binomial", answer="1", **bad)


def test_property_expansions_match_pascals_triangle():
    rng = random.Random(20261207)
    for _ in range(60):
        a, b, n = rng.choice([1, 2, 3, -1]), rng.choice([1, 2, -3, 5]), rng.randint(2, 7)
        coefficients = [math.comb(n, k) * a ** (n - k) * b ** k for k in range(n + 1)]
        true = " + ".join(f"({c})*x^{k}" for k, c in enumerate(coefficients))
        assert ok("binomial", expression=f"({a} + {b}*x)^{n}", answer=true)
        k = rng.randint(0, n)
        assert ok("binomial", expression=f"({a} + {b}*x)^{n}", find="coefficient", power=k,
                  answer=str(coefficients[k]))
        assert not ok("binomial", expression=f"({a} + {b}*x)^{n}", find="coefficient", power=k,
                      answer=str(coefficients[k] + 1))
        wrong = " + ".join(f"({c + (k == n)})*x^{k}" for k, c in enumerate(coefficients))
        assert not ok("binomial", expression=f"({a} + {b}*x)^{n}", answer=wrong)


def test_property_a_rational_power_matches_the_term_by_term_rule():
    rng = random.Random(20261208)
    for _ in range(40):
        n = Fraction(rng.choice([-3, -2, -1, 1, 3]), rng.choice([1, 2, 3]))
        b = rng.choice([1, 2, -3])
        if n.denominator == 1 and n > 0:
            continue
        coefficient, terms = Fraction(1), []
        for k in range(4):          # each coefficient from the one before: times (n - k + 1)/k
            if k:
                coefficient = coefficient * (n - k + 1) / k * b
            terms.append(f"({coefficient})*x^{k}")
        expression = f"(1 + {b}*x)^({n})"
        assert ok("binomial", expression=expression, terms=4, answer=" + ".join(terms))
        assert ok("binomial", expression=expression, find="valid_below",
                  answer=str(Fraction(1, abs(b))))
        assert "not valid" in error("binomial", expression=expression, terms=3,
                                    find="approximation", at=str(Fraction(1, abs(b))), answer="1")


# --- choose -----------------------------------------------------------------------------------

def test_choose_and_factorial():
    assert ok("choose", n=7, r=3, answer="35")
    assert ok("choose", n=7, r=0, answer="1")
    assert ok("choose", n=5, answer="120")
    assert ok("choose", n=0, answer="1")
    assert not ok("choose", n=7, r=3, answer="210")
    for bad in ({"n": 3, "r": 4}, {"n": -1}, {"n": 2.5, "r": 1}, {"n": "7", "r": 3},
                {"n": 7, "r": -1}, {"n": True}, {"n": 5000}, {}):
        error("choose", answer="1", **bad)
    for n in range(0, 12):
        for r in range(0, n + 1):
            assert ok("choose", n=n, r=r, answer=str(math.comb(n, r)))


# --- sequence ---------------------------------------------------------------------------------

def test_a_term_from_a_formula_or_a_recurrence():
    assert ok("sequence", nth_term="3n + 2", find="term", n=10, answer="32")
    assert ok("sequence", nth_term="n^2 - 1", find="term", n=1, answer="0")
    assert ok("sequence", first="2", next="3x - 1", find="term", n=4, answer="41")
    assert ok("sequence", first="2", next="3x - 1", find="term", n=1, answer="2")
    assert not ok("sequence", first="2", next="3x - 1", find="term", n=4, answer="14")
    assert ok("sequence", first="0.5", next="x^2 + 0.25", find="term", n=3, answer="0.5")
    assert "not defined" in error("sequence", first="1", next="1/(x - 1)", find="term", n=3,
                                  answer="1")
    assert "not defined" in error("sequence", nth_term="1/(n - 3)", find="term", n=3, answer="1")


def test_a_periodic_sequence_must_really_return_to_its_start():
    assert ok("sequence", first="2", next="1/(1 - x)", find="period", answer="3")
    assert ok("sequence", first="3", next="5 - x", find="period", answer="2")
    assert not ok("sequence", first="3", next="5 - x", find="period", answer="4")
    assert ok("sequence", nth_term="(-1)^n", find="period", answer="2")
    assert "periodic" in error("sequence", first="1", next="x + 2", find="period", answer="2")
    assert "periodic" in error("sequence", nth_term="2n", find="period", answer="2")
    assert "constant" in error("sequence", first="2", next="x", find="period", answer="1")


def test_increasing_and_decreasing_are_proved_for_every_term():
    assert ok("sequence", nth_term="3n + 2", behaviour="increasing")
    assert ok("sequence", nth_term="1/n", behaviour="decreasing")
    assert ok("sequence", nth_term="n^2 - 4n", behaviour="increasing", from_term=2)
    assert not ok("sequence", nth_term="1/n", behaviour="increasing")
    assert not ok("sequence", nth_term="n^2 - 4n", behaviour="increasing")
    assert not ok("sequence", nth_term="(-1)^n", behaviour="increasing")
    assert ok("sequence", first="3", next="5 - x", behaviour="periodic")
    assert not ok("sequence", nth_term="3n + 2", behaviour="periodic")
    assert "nth-term" in error("sequence", first="1", next="x + 2", behaviour="increasing")
    error("sequence", nth_term="3n", behaviour="wobbly")


@pytest.mark.parametrize("bad", [
    {"nth_term": "3n", "first": "1", "next": "x", "find": "term", "n": 2},
    {"first": "1", "find": "term", "n": 2}, {"nth_term": "3n", "find": "term"},
    {"nth_term": "3n", "find": "term", "n": 0}, {"nth_term": "3n", "find": "term", "n": 2.5},
    {"first": "1", "next": "2x", "find": "term", "n": 100000},
    {"nth_term": "3k", "find": "term", "n": 2}, {"nth_term": "3n", "find": "sum", "n": 2},
    {"first": "k", "next": "2x", "find": "term", "n": 2},
])
def test_a_sequence_the_engine_cannot_work_is_an_error(bad):
    error("sequence", answer="1", **bad)


# --- series_sum -------------------------------------------------------------------------------

def test_sigma_notation_is_added_up_term_by_term():
    assert ok("series_sum", term="2r + 1", lower=1, upper=10, answer="120")
    assert ok("series_sum", term="k^2", index="k", lower=3, upper=5, answer="50")
    assert ok("series_sum", term="3*2^r", lower=0, upper=4, answer="93")
    assert not ok("series_sum", term="2r + 1", lower=1, upper=10, answer="110")
    assert ok("series_sum", term="1/r", lower=1, upper=4, answer="25/12")
    assert "not defined" in error("series_sum", term="1/(r - 2)", lower=1, upper=4, answer="1")


def test_a_sum_to_infinity_needs_a_geometric_term_that_shrinks():
    assert ok("series_sum", term="(1/2)^r", lower=1, upper="infinity", answer="1")
    assert ok("series_sum", term="6(1/3)^r", lower=0, upper="infinity", answer="9")
    assert ok("series_sum", term="(-1/2)^r", lower=0, upper="infinity", answer="2/3")
    assert "converge" in error("series_sum", term="2^r", lower=0, upper="infinity", answer="1")
    assert "converge" in error("series_sum", term="(-1)^r", lower=0, upper="infinity",
                               answer="1/2")
    assert "geometric" in error("series_sum", term="1/r^2", lower=1, upper="infinity",
                                answer="1")
    assert "geometric" in error("series_sum", term="r", lower=1, upper="infinity", answer="1")


@pytest.mark.parametrize("bad", [
    {"term": "r", "lower": 5, "upper": 1}, {"term": "r", "lower": 1.5, "upper": 3},
    {"term": "r", "lower": 1, "upper": 10**7}, {"term": "r", "lower": 1},
    {"term": "r + a", "lower": 1, "upper": 3}, {"term": "r", "index": "rr", "lower": 1, "upper": 3},
    {"term": "r", "lower": "infinity", "upper": 3},
])
def test_a_sum_the_engine_cannot_add_is_an_error(bad):
    error("series_sum", answer="1", **bad)


# --- arithmetic -------------------------------------------------------------------------------

def test_an_arithmetic_sequence_from_its_first_term_and_difference():
    given = {"first": "5", "difference": "3"}
    assert ok("arithmetic", **given, find="term", n=20, answer="62")
    assert ok("arithmetic", **given, find="sum", n=20, answer="670")
    assert not ok("arithmetic", **given, find="sum", n=20, answer="62")
    assert ok("arithmetic", **given, find="nth_term", answer="3n + 2")
    assert ok("arithmetic", **given, find="sum_formula", answer="n(3n + 7)/2")
    assert not ok("arithmetic", **given, find="nth_term", answer="5n + 3")
    assert ok("arithmetic", **given, find="number_of_terms", last="62", answer="20")
    assert ok("arithmetic", **given, find="number_of_terms", total="670", answer="20")
    assert "whole number" in error("arithmetic", **given, find="number_of_terms", last="63",
                                   answer="20")
    assert "whole number" in error("arithmetic", **given, find="number_of_terms", total="671",
                                   answer="20")


def test_an_arithmetic_sequence_from_two_of_its_terms():
    given = {"terms": {"3": "11", "7": "27"}}
    assert ok("arithmetic", **given, find="difference", answer="4")
    assert ok("arithmetic", **given, find="first", answer="3")
    assert ok("arithmetic", **given, find="term", n=10, answer="39")
    assert not ok("arithmetic", **given, find="first", answer="11")
    for bad in ({"terms": {"3": "11"}}, {"terms": {"3": "11", "3.5": "2"}},
                {"terms": {"0": "1", "2": "3"}}, {"terms": {"3": "11", "7": "k"}},
                {"first": "1", "difference": "2", "terms": {"1": "1", "2": "3"}},
                {"first": "1"}, {}):
        error("arithmetic", find="first", answer="1", **bad)


def test_the_first_term_to_pass_a_value_is_found_by_stepping_through():
    assert ok("arithmetic", first="5", difference="3", find="least_n", term_above="100",
              answer="33")
    assert ok("arithmetic", first="5", difference="3", find="least_n", sum_above="100",
              answer="8")
    assert ok("arithmetic", first="50", difference="-4", find="least_n", term_below="0",
              answer="14")
    assert "never" in error("arithmetic", first="5", difference="-3", find="least_n",
                            term_above="100", answer="1")
    assert "exactly one" in error("arithmetic", first="5", difference="3", find="least_n",
                                  term_above="1", sum_above="2", answer="1")


def test_property_arithmetic_answers_match_adding_term_by_term():
    rng = random.Random(20261209)
    for _ in range(80):
        a, d, n = Fraction(rng.randint(-20, 20), rng.choice([1, 2])), rng.randint(-6, 6), rng.randint(1, 40)
        terms = [a + k * d for k in range(n)]
        given = {"first": str(a), "difference": str(d)}
        assert ok("arithmetic", **given, find="term", n=n, answer=str(terms[-1]))
        assert ok("arithmetic", **given, find="sum", n=n, answer=str(sum(terms)))
        assert not ok("arithmetic", **given, find="sum", n=n, answer=str(sum(terms) + 1))
        assert ok("series_sum", term=f"({a}) + (r - 1)*({d})", lower=1, upper=n,
                  answer=str(sum(terms)))
        if d and n > 2:
            i, j = sorted(rng.sample(range(1, n + 1), 2))
            two = {"terms": {str(i): str(terms[i - 1]), str(j): str(terms[j - 1])}}
            assert ok("arithmetic", **two, find="first", answer=str(a))
            assert ok("arithmetic", **two, find="difference", answer=str(d))
            assert ok("arithmetic", **given, find="number_of_terms", last=str(terms[-1]),
                      answer=str(n))


# --- geometric --------------------------------------------------------------------------------

def test_a_geometric_sequence_from_its_first_term_and_ratio():
    given = {"first": "3", "ratio": "2"}
    assert ok("geometric", **given, find="term", n=6, answer="96")
    assert ok("geometric", **given, find="sum", n=6, answer="189")
    assert ok("geometric", **given, find="nth_term", answer="3*2^(n - 1)")
    assert not ok("geometric", **given, find="term", n=6, answer="192")
    assert ok("geometric", first="5", ratio="1", find="sum", n=4, answer="20")
    assert ok("geometric", first="8", ratio="0.5", find="sum", n=3, answer="14")
    assert ok("geometric", first="2", ratio="1.5", find="sum", n=10, answer="226.7",
              decimal_places=1)


def test_a_sum_to_infinity_only_exists_when_the_ratio_is_between_minus_one_and_one():
    assert ok("geometric", first="8", ratio="1/2", find="sum_to_infinity", answer="16")
    assert ok("geometric", first="9", ratio="-1/3", find="sum_to_infinity", answer="27/4")
    assert not ok("geometric", first="8", ratio="1/2", find="sum_to_infinity", answer="8")
    for ratio in ("1", "-1", "2", "-3/2", "1.0001"):
        assert "converge" in error("geometric", first="8", ratio=ratio, find="sum_to_infinity",
                                   answer="16")


def test_a_geometric_sequence_from_two_of_its_terms():
    assert ok("geometric", terms={"2": "6", "5": "48"}, find="ratio", answer="2")
    assert ok("geometric", terms={"2": "6", "5": "48"}, find="first", answer="3")
    assert ok("geometric", terms={"1": "3", "3": "12"}, ratio_sign="negative", find="ratio",
              answer="-2")
    assert ok("geometric", terms={"1": "3", "3": "12"}, ratio_sign="positive", find="term", n=4,
              answer="24")
    assert "two possible" in error("geometric", terms={"1": "3", "3": "12"}, find="ratio",
                                   answer="2")
    assert "no real" in error("geometric", terms={"1": "3", "3": "-12"}, find="ratio", answer="2")
    assert "ratio_sign" in error("geometric", terms={"2": "6", "5": "48"},
                                 ratio_sign="negative", find="ratio", answer="2")
    for bad in ({"terms": {"1": "0", "3": "12"}}, {"first": "0", "ratio": "2"},
                {"first": "3", "ratio": "0"}, {"first": "3", "ratio": "r"},
                {"first": "3", "ratio": "2", "ratio_sign": "positive"},
                {"terms": {"1": "3", "3": "12"}, "ratio_sign": "up"}):
        error("geometric", find="ratio", answer="2", **bad)


def test_the_first_geometric_term_or_sum_to_pass_a_value():
    assert ok("geometric", first="3", ratio="2", find="least_n", term_above="1000", answer="10")
    assert ok("geometric", first="3", ratio="2", find="least_n", sum_above="1000", answer="9")
    assert ok("geometric", first="100", ratio="0.8", find="least_n", term_below="10",
              answer="12")
    # The sum creeps towards 16 and never passes it: refused (the exact terms outgrow the limit
    # long before 10 000 of them), never answered.
    assert "too large" in error("geometric", first="8", ratio="1/2", find="least_n",
                                sum_above="16", answer="1")


def test_property_geometric_answers_match_multiplying_term_by_term():
    rng = random.Random(20261210)
    for _ in range(80):
        a = Fraction(rng.choice([-5, -2, 1, 3, 8]))
        r = Fraction(rng.choice([-3, -2, -1, 1, 2, 3]), rng.choice([1, 2, 3]))
        n = rng.randint(1, 12)
        terms = [a * r ** k for k in range(n)]
        given = {"first": str(a), "ratio": str(r)}
        assert ok("geometric", **given, find="term", n=n, answer=str(terms[-1]))
        assert ok("geometric", **given, find="sum", n=n, answer=str(sum(terms)))
        assert not ok("geometric", **given, find="sum", n=n, answer=str(sum(terms) + 1))
        if abs(r) < 1:
            limit = a / (1 - r)
            assert ok("geometric", **given, find="sum_to_infinity", answer=str(limit))
            assert ok("series_sum", term=f"({a})*({r})^(r - 1)", lower=1, upper="infinity",
                      answer=str(limit))
            # The partial sums really do close in on it.
            assert abs(sum(a * r ** k for k in range(200)) - limit) < Fraction(1, 10**6)
        else:
            assert "converge" in error("geometric", **given, find="sum_to_infinity", answer="1")
        if n >= 4 and abs(r) != 1:
            two = {"terms": {"1": str(terms[0]), "4": str(terms[3])}}      # an odd gap: one ratio
            assert ok("geometric", **two, find="ratio", answer=str(r))


def test_one_bad_check_does_not_stop_the_batch():
    from app.content_check import run_checks
    results = run_checks([
        {"id": "a", "kind": "geometric", "first": "8", "ratio": "2", "find": "sum_to_infinity",
         "answer": "1"},
        {"id": "b", "kind": "choose", "n": 7, "r": 3, "answer": "35"},
        {"id": "c", "kind": "binomial", "expression": "(1 + x)^n", "answer": "1"},
    ])
    assert [r["ok"] for r in results] == [False, True, False]


# --- the lead's five additions ----------------------------------------------------------------

def test_the_validity_bound_comes_from_the_form_as_written():
    assert ok("binomial", expression="(2 + 5x)^(1/2)", find="valid_below", answer="2/5")
    assert ok("binomial", expression="(3 - x)^(-2)", find="valid_below", answer="3")
    assert ok("binomial", expression="(1 - x/4)^(-1)", find="valid_below", answer="4")
    assert not ok("binomial", expression="(2 + 5x)^(1/2)", find="valid_below", answer="5/2")
    assert not ok("binomial", expression="(2 + 5x)^(1/2)", find="valid_below", answer="1")


def test_an_approximation_says_how_many_terms_and_stays_strictly_inside_the_range():
    root = {"expression": "(4 + x)^(1/2)", "find": "approximation"}
    assert ok("binomial", **root, terms=3, at="0.1", answer="2.02484375")
    assert not ok("binomial", **root, terms=2, at="0.1", answer="2.02484375")
    assert "terms" in error("binomial", **root, at="0.1", answer="2.02484375")
    for edge in ("4", "-4", "4.0"):         # exactly on the boundary |x| = 4
        assert "not valid" in error("binomial", **root, terms=3, at=edge, answer="2")


def test_neither_increasing_nor_decreasing_needs_a_rise_and_a_fall_that_the_engine_finds():
    assert ok("sequence", nth_term="(-1)^n", behaviour="neither")
    assert ok("sequence", nth_term="n^2 - 4n", behaviour="neither")
    assert ok("sequence", first="3", next="5 - x", behaviour="neither")
    assert ok("sequence", first="2", next="x", behaviour="neither")       # equal terms: no rise
    assert not ok("sequence", nth_term="3n + 2", behaviour="neither")
    assert not ok("sequence", nth_term="1/n", behaviour="neither")
    # Never passed for want of a proof: an increasing recurrence is an error, not "neither".
    assert "could not find" in error("sequence", first="1", next="x + 2", behaviour="neither")


def test_recurrences_and_periods_are_worked_in_exact_fractions():
    assert ok("sequence", first=0.1, next="x + 0.1", find="term", n=4, answer="0.4")
    assert ok("sequence", first="0.1", next="x + 0.2", find="term", n=3, answer="1/2")
    assert ok("sequence", first="1/3", next="1 - x", find="period", answer="2")
    assert ok("sequence", first="0.3", next="1 - x", find="period", answer="2")
    assert ok("sequence", first="1/7", next="1/(1 - x)", find="period", answer="3")
    assert "at most" in error("sequence", first="1", next="x + 1", find="term", n=1001,
                              answer="1001")


def test_two_named_terms_must_pin_the_sequence_down():
    for kind in ("arithmetic", "geometric"):
        error(kind, terms={"3": "11", "03": "11"}, find="first", answer="1")
        error(kind, terms={"3": "11"}, find="first", answer="1")
        error(kind, terms={"3": "11", "7": "27", "9": "35"}, find="first", answer="1")
        error(kind, terms={"3": "11", "x": "27"}, find="first", answer="1")
        error(kind, terms=[["3", "11"], ["7", "27"]], find="first", answer="1")
    assert "zero" in error("geometric", terms={"2": "6", "5": "0"}, find="ratio", answer="0")


@pytest.mark.parametrize("kind, check", [
    ("sequence", {"nth_term": "3n", "find": "term", "n": 2.0}),
    ("sequence", {"nth_term": "3n", "find": "term", "n": "2"}),
    ("sequence", {"nth_term": "3n", "behaviour": "increasing", "from_term": 1.5}),
    ("arithmetic", {"first": "1", "difference": "2", "find": "term", "n": 2.5}),
    ("arithmetic", {"first": "1", "difference": "2", "find": "sum", "n": "10"}),
    ("arithmetic", {"first": "1", "difference": "2", "find": "sum", "n": 0}),
    ("geometric", {"first": "1", "ratio": "2", "find": "term", "n": 3.0}),
    ("geometric", {"first": "1", "ratio": "2", "find": "sum", "n": -2}),
    ("geometric", {"terms": {"1.5": "3", "3": "12"}, "find": "ratio"}),
    ("series_sum", {"term": "r", "lower": 1, "upper": 4.0}),
    ("binomial", {"expression": "(1 + x)^5", "terms": 2.0}),
    ("binomial", {"expression": "(1 + x)^5", "find": "coefficient", "power": 1.0}),
    ("choose", {"n": 5.0, "r": 2}),
])
def test_a_count_of_terms_must_be_a_whole_number(kind, check):
    assert "whole number" in error(kind, answer="1", **check)


def test_a_number_is_accepted_only_when_every_part_of_it_is_real():
    for bad in ("sqrt(-4)*sqrt(-4)", "ln(-1) - ln(-1)", "sqrt(-1)", "1/0"):
        error("arithmetic", first=bad, difference="2", find="term", n=2, answer="1")
        error("geometric", first="3", ratio=bad, find="term", n=2, answer="1")
        error("sequence", first=bad, next="x + 1", find="term", n=2, answer="1")
    # A term whose parts are not real is not defined, even when they would cancel.
    assert "not defined" in error("sequence", nth_term="ln(n - 5) - ln(n - 5) + n", find="term",
                                  n=2, answer="2")
    assert "not defined" in error("series_sum", term="sqrt(r - 3)*sqrt(r - 3)", lower=1, upper=2,
                                  answer="-3")
    assert ok("sequence", nth_term="ln(n) - ln(n) + n", find="term", n=2, answer="2")


def test_sequences_use_the_domain_of_the_formula_as_written():
    # (n^2 - 9)/(n - 3) reads as n + 3, but its 3rd term is not defined.
    removed = {"nth_term": "(n^2 - 9)/(n - 3)"}
    assert "not defined" in error("sequence", **removed, find="term", n=3, answer="6")
    assert ok("sequence", **removed, find="term", n=4, answer="7")
    assert "not defined" in error("sequence", **removed, behaviour="increasing")
    assert ok("sequence", **removed, behaviour="increasing", from_term=4)
    assert "not defined" in error("series_sum", term="(r^2 - 4)/(r - 2)", lower=1, upper=3,
                                  answer="12")
    assert "not defined" in error("sequence", first="1", next="x^2/(x - 1) * (x - 1)", find="term",
                                  n=3, answer="1")


# --- assumptions audit (2026-12-08): what bounds the work; non-numbers; proved, not sampled ------

def _run(kind: str, **check) -> dict:
    from app.content_check import run_check
    return run_check({"id": "s", "kind": kind, **check})


def _refused(kind: str, **check) -> str:
    result = _run(kind, **check)
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


def test_work_that_grows_without_limit_is_refused_before_it_runs_away():
    import time
    start = time.monotonic()
    # Squaring a fraction doubles its length every step.
    grows = {"first": "1/3", "next": "x^2 + 1/7"}
    assert "too large" in _refused("sequence", **grows, find="term", n=1000, answer="4",
                                   significant_figures=3)
    assert "too large" in _refused("sequence", **grows, find="period", answer="4")
    assert "too large" in _refused("sequence", **grows, behaviour="neither")
    assert "too large" in _refused("geometric", first="1", ratio="1.0001", find="least_n",
                                   sum_above="10^30", answer="3")
    assert "too large" in _refused("series_sum", term="sqrt(r)", lower=1, upper=10000,
                                   answer="6", significant_figures=3)
    assert "too large" in _refused("series_sum", term="r^50 + 3^r", lower=1, upper=10000,
                                   answer="6", significant_figures=3)
    assert time.monotonic() - start < 30      # each used to run for minutes
    # Ordinary questions are far inside the limits.
    assert _run("geometric", first="100", ratio="1.05", find="least_n", term_above="200",
                answer="16")["ok"]
    assert _run("series_sum", term="2r + 1", lower=1, upper=100, answer="10200")["ok"]
    assert _run("series_sum", term="sqrt(r)", lower=1, upper=4, answer="3 + sqrt(2) + sqrt(3)")["ok"]
    assert _run("sequence", first="2", next="1/(1 - x)", find="period", answer="3")["ok"]


TOWER_X, TOWER_N, TOWER_R = ("((((%s + 1)^50)^50)^50)^50" % letter for letter in "xnr")
TOWER = "((((3^50)^50)^50)^50)^50"


@pytest.mark.parametrize("kind, check", [
    ("binomial", {"expression": TOWER_X, "answer": "1"}),
    ("binomial", {"expression": "(2 + 3x)^3", "answer": TOWER_X}),
    ("binomial", {"expression": "(1 + 2x)^8", "terms": 3, "answer": "1 + 16x + (((x^50)^50)^50)^50"}),
    ("choose", {"n": 7, "r": 3, "answer": TOWER}),
    ("sequence", {"nth_term": TOWER_N, "find": "term", "n": 10, "answer": "32"}),
    ("sequence", {"nth_term": "3n + 2", "find": "term", "n": 10, "answer": TOWER}),
    ("sequence", {"first": "2", "next": TOWER_X, "find": "term", "n": 3, "answer": "2"}),
    ("series_sum", {"term": TOWER_R, "lower": 1, "upper": 10, "answer": "120"}),
    ("series_sum", {"term": "2r + 1", "lower": 1, "upper": 10, "answer": TOWER}),
    ("arithmetic", {"first": "5", "difference": "3", "find": "nth_term", "answer": TOWER_N}),
    ("arithmetic", {"first": "5", "difference": "3", "find": "sum_formula", "answer": TOWER_N}),
    ("arithmetic", {"first": TOWER, "difference": "3", "find": "term", "n": 4, "answer": "14"}),
    ("geometric", {"first": "3", "ratio": "2", "find": "nth_term", "answer": TOWER_N}),
    ("geometric", {"first": TOWER, "ratio": "2", "find": "term", "n": 6, "answer": "96"}),
    ("geometric", {"first": "3", "ratio": TOWER, "find": "term", "n": 6, "answer": "96"}),
])
def test_an_oversized_input_to_any_sequences_check_is_refused_by_the_reader(kind, check):
    """What bounds the work of reading: the shared reader (#724). A tower of powers keeps every
    written exponent within the limit; before the reader counted them together, 20 of the 23
    shapes tried across the sequences and trigonometry checks ran out of memory or did not
    finish. Each is now refused before anything is built."""
    assert "Exponents larger than 50" in error(kind, **check)


def test_increasing_is_proved_for_every_n_or_refused_never_read_off_a_few_terms():
    import time
    start = time.monotonic()
    assert _run("sequence", nth_term="(n + 1)/(n + 2)", behaviour="increasing")["ok"]
    # n + 2sin(n) rises for a long time between its falls: sine terms are not provable here.
    result = _run("sequence", nth_term="n + 2sin(n)", behaviour="increasing")
    assert not result["ok"]
    result = _run("sequence", nth_term="n + sin(n)/2", behaviour="increasing")
    assert not result["ok"] and "could not prove" in result["error"]
    assert time.monotonic() - start < 30


@pytest.mark.parametrize("kind, check", [
    ("binomial", {"expression": "(1 + x/0)^3", "answer": "1"}),
    ("binomial", {"expression": "(1 + 2x)^3", "answer": "1 + 6x + 12x^2 + 8x^3 + 1/0"}),
    ("binomial", {"expression": "(1 + 2x)^(1/2)", "find": "approximation", "terms": 3,
                  "at": "1/0", "answer": "1"}),
    ("choose", {"n": 5, "r": 2, "answer": "1/0"}),
    ("sequence", {"nth_term": "n + 1/0", "find": "term", "n": 3, "answer": "3"}),
    ("sequence", {"first": "1/0", "next": "2x", "find": "term", "n": 3, "answer": "3"}),
    ("sequence", {"first": "1", "next": "2x + 1/0", "find": "term", "n": 3, "answer": "3"}),
    ("sequence", {"nth_term": "1/(n - 3)", "find": "term", "n": 3, "answer": "3"}),
    ("series_sum", {"term": "r + 1/0", "lower": 1, "upper": 3, "answer": "6"}),
    ("series_sum", {"term": "1/(r - 2)", "lower": 1, "upper": 3, "answer": "6"}),
    ("arithmetic", {"first": "1/0", "difference": "2", "find": "term", "n": 3, "answer": "3"}),
    ("arithmetic", {"first": "1", "difference": "2", "find": "least_n", "sum_above": "1/0",
                    "answer": "3"}),
    ("geometric", {"first": "1", "ratio": "1/0", "find": "term", "n": 3, "answer": "3"}),
    ("geometric", {"first": "1", "ratio": "2", "find": "term", "n": 3, "answer": "4 + 0/0"}),
])
def test_a_value_that_is_not_a_number_is_refused_in_every_sequences_input(kind, check):
    message = _refused(kind, **check)
    assert "not a number" in message or "not defined in the real numbers" in message, message


# --- self-review for wrong passes (2026-12-09): what is written, not what it simplifies to -----

def wrong(kind: str, **check) -> str:
    """The reason a check fails as a wrong answer (not as an error in the check itself)."""
    result = run_check({"id": "s", "kind": kind, **check})
    assert not result["ok"] and not result["error"].startswith("could not check"), result
    return result["error"]


def test_a_binomial_answer_must_be_defined_wherever_the_expansion_is():
    cube = {"expression": "(1 + 2x)^3"}
    assert ok("binomial", **cube, answer="1 + 6x + 12x^2 + 8x^3")
    for answer in ("1 + 6x + 12x^2 + 8x^4/x", "1 + 6x + 12x^2 + 8sqrt(x)^6",
                   "(1 + 6x + 12x^2 + 8x^3)*ln(x)/ln(x)"):
        assert "not defined everywhere" in wrong("binomial", **cube, answer=answer), answer
    series = {"expression": "(1 + x)^(-1)", "terms": 3}
    assert ok("binomial", **series, answer="1 - x + x^2")
    assert "not defined everywhere" in wrong("binomial", **series, answer="1 - x + x^3/x")
    # Not defined only outside where the expansion is valid (|x| < 1): defined where it has to
    # be, so it is not refused for that. It is refused for not being expanded.
    assert "not expanded" in wrong("binomial", **series, answer="1 - x + x^2*(x - 2)/(x - 2)")


def test_a_binomial_expression_must_have_the_form_as_written():
    for expression in ("(1 + 2x^2/x)^3", "(1 + 2sqrt(x)^2)^3", "(1 + 2x)^3*x/x",
                       "(1 + 2x)^4/(1 + 2x)"):
        message = error("binomial", expression=expression, answer="1 + 6x + 12x^2 + 8x^3")
        assert message.startswith("could not check") and "form" in message, message
    assert ok("binomial", expression="1/(1 + x)", terms=3, answer="1 - x + x^2")
    assert ok("binomial", expression="sqrt(1 + x)", terms=2, answer="1 + x/2")
    assert ok("binomial", expression="(2 + x/2)^2", answer="4 + 2x + x^2/4")


def test_an_nth_term_answer_must_be_defined_at_every_term():
    line = {"first": "3", "difference": "4", "find": "nth_term"}
    assert ok("arithmetic", **line, answer="4n - 1")
    assert ok("arithmetic", **line, answer="4n^2/n - 1")          # n is never 0
    for answer in ("4n - 1 + 0*sqrt(n - 5)", "(4n - 1)*(n - 2)/(n - 2)", "4n - 1 + 0*ln(n - 1)"):
        assert "not defined" in wrong("arithmetic", **line, answer=answer), answer
    powers = {"first": "2", "ratio": "3", "find": "nth_term"}
    assert ok("geometric", **powers, answer="2*3^(n - 1)")
    assert "not defined" in wrong("geometric", **powers, answer="2*3^(n - 1)*(n - 2)/(n - 2)")
    assert "not defined" in wrong("arithmetic", first="3", difference="4", find="sum_formula",
                                  answer="n(2n + 1)*(n - 3)/(n - 3)")


def test_a_formula_is_judged_at_the_whole_numbers_where_it_is_used_and_nowhere_else():
    """Codex on #529. A sequence lives at n = 1, 2, 3, ...: a formula that fails between two
    terms (at n = 1.5) is still the formula, and a negative ratio to a whole power is defined
    although (-3)^x is not for real x. These correct answers were marked wrong."""
    line = {"first": "3", "difference": "4", "find": "nth_term"}
    assert ok("arithmetic", **line, answer="(4n - 1)*(2n - 3)/(2n - 3)")
    assert ok("arithmetic", **line, answer="4n - 1 + 0/(n - pi)")
    assert ok("arithmetic", **line, answer="4n - 1 + 0*ln(n - 1/2)")
    assert ok("arithmetic", **line, answer="4n - 1 + 0*tan(n*pi/3)")
    assert ok("geometric", first="2", ratio="-3", find="nth_term", answer="2*(-3)^(n - 1)")
    assert ok("geometric", first="2", ratio="3", find="nth_term",
              answer="2*3^(n - 1)*(2n - 3)/(2n - 3)")
    assert ok("arithmetic", first="3", difference="4", find="sum_formula",
              answer="n(2n + 1)*(2n - 5)/(2n - 5)")
    # Still wrong: not defined at a term, however far along.
    for answer in ("4n - 1 + 0/(n - 200)", "4n - 1 + 0*tan(n*pi/2)", "4n - 1 + 0*sqrt(10 - n)",
                   "4n - 1 + 0*(-3)^(n/2)", "4n - 1 + 0/(n^2 - 5n + 6)"):
        assert "not defined" in wrong("arithmetic", **line, answer=answer), answer
    assert _run("sequence", nth_term="n*(2n - 3)/(2n - 3)", behaviour="increasing")["ok"]
    assert "not defined" in _refused("sequence", nth_term="n + 0/(n - 500)",
                                     behaviour="increasing")


def test_a_period_is_only_claimed_for_a_formula_defined_at_every_term():
    """Codex on #529: (-1)^n + 0/(n - 200) repeats in every term looked at and its simplified
    form repeats for every n, but it has no 200th term. The written formula must be defined at
    every n before "it repeats for ever" is claimed."""
    holed = "(-1)^n + 0/(n - 200)"
    assert "not defined at every term" in _refused("sequence", nth_term=holed, find="period",
                                                   answer="2")
    assert not _run("sequence", nth_term=holed, behaviour="periodic")["ok"]
    assert "not defined at every term" in _refused(
        "sequence", nth_term="sin(n*pi/2) + 0*tan(n*pi/400)", find="period", answer="4")
    assert ok("sequence", nth_term="(-1)^n", find="period", answer="2")
    assert ok("sequence", nth_term="(-1)^n*(2n - 3)/(2n - 3)", find="period", answer="2")
    assert ok("sequence", nth_term="sin(n*pi/2)", find="period", answer="4")
    assert ok("sequence", nth_term="tan(n*pi/3)", find="period", answer="3")
    assert _run("sequence", nth_term="(-1)^n", behaviour="periodic")["ok"]


def test_a_sum_to_infinity_needs_every_term_to_exist():
    """Codex on #529: the ratio of (1/2)^r (r - 3)/(r - 3) simplifies to 1/2 and its first term
    exists, so the sum to infinity was given as 1. Its third term does not exist."""
    holed = "(1/2)^r*(r - 3)/(r - 3)"
    assert "not defined at every term" in _refused("series_sum", term=holed, lower=1,
                                                   upper="infinity", answer="1")
    assert ok("series_sum", term=holed, lower=4, upper="infinity", answer="1/8")
    assert ok("series_sum", term="(1/2)^r*(2r - 3)/(2r - 3)", lower=1, upper="infinity",
              answer="1")
    assert ok("series_sum", term="(-1/2)^r", lower=0, upper="infinity", answer="2/3")
    assert ok("series_sum", term="3*(1/2)^r", lower=1, upper="infinity", answer="3")


@pytest.mark.parametrize("kind, check", [
    ("choose", {"n": 5, "answer": "120 + sqrt(-1) - sqrt(-1)"}),
    ("binomial", {"expression": "(1 + 2x)^3", "find": "coefficient", "power": 2,
                  "answer": "12 + sqrt(-1) - sqrt(-1)"}),
    ("sequence", {"nth_term": "3n + 2", "find": "term", "n": 10,
                  "answer": "32 + sqrt(-1) - sqrt(-1)"}),
    ("sequence", {"first": "2", "next": "1/(1 - x)", "find": "period",
                  "answer": "3 + 0*sqrt(-2)"}),
    ("series_sum", {"term": "2r + 1", "lower": 1, "upper": 10,
                    "answer": "120 + ln(-1) - ln(-1)"}),
    ("arithmetic", {"first": "5", "difference": "3", "find": "term", "n": 4,
                    "answer": "14 + 0*sqrt(-2)"}),
    ("geometric", {"first": "3", "ratio": "2", "find": "term", "n": 6,
                   "answer": "96 + sqrt(-1)^2 + 1"}),
    ("geometric", {"first": "3", "ratio": "1/2", "find": "sum_to_infinity",
                   "answer": "6 + sqrt(-1) - sqrt(-1)"}),
])
def test_a_numeric_answer_is_real_in_every_part_as_written(kind, check):
    """Codex on #529: 120 + sqrt(-1) - sqrt(-1) reads as 120, so it was accepted as 5!. The
    givens were already held to "real in every part as written"; the answer was not."""
    assert "not defined in the real numbers" in _refused(kind, **check)
    plain = {**check, "answer": check["answer"].split(" + ")[0]}
    assert _run(kind, **plain)["ok"], plain


def test_a_binomial_is_read_from_its_written_bracket_and_power():
    """Codex on #529, twice. (1 + x)^1 is worked out to 1 + x as it is read, so it was refused
    as "not a power"; and a non-real constant that cancels inside the bracket was accepted,
    because only parts with x in them were looked at as written."""
    assert ok("binomial", expression="(1 + x)^1", answer="1 + x")
    assert ok("binomial", expression="(2 + 3x)^1", answer="2 + 3x")
    assert ok("binomial", expression="(2 + 3x)^1", find="coefficient", power=1, answer="3")
    assert "not zero" in error("binomial", expression="(1 + x)^0", answer="1")
    cube = {"find": "coefficient", "power": 2}
    assert ok("binomial", expression="(1 + x)^3", **cube, answer="3")
    for expression in ("(1 + x + sqrt(-1) - sqrt(-1))^3", "(1 + (1 + sqrt(-1) - sqrt(-1))x)^3",
                       "(1 + x + 0*ln(-1))^3", "(1 + x)^(3 + 0*ln(-1))",
                       "(1 + x + sqrt(-2)^2 + 2)^3"):
        message = error("binomial", expression=expression, **cube, answer="3")
        assert "real" in message, (expression, message)
    # Real surds and fractions in the bracket are still read.
    assert ok("binomial", expression="(sqrt(4) + x/2)^2", answer="4 + 2x + x^2/4")
    assert ok("binomial", expression="(1 + x)^(6/2)", **cube, answer="3")


def test_the_written_power_of_a_binomial_has_no_letter_and_nested_powers_keep_their_branch():
    """Codex on #529, on the fix above. (1 + x)^(2 + 0/x) works out to a power of 2 but is not
    defined at 0, where the expansion is made. And sqrt((x - 1)^2) is |x - 1|, not x - 1:
    multiplying the two exponents together is only right when the outer one is whole."""
    for expression in ("(1 + x)^(2 + 0/x)", "(1 + x)^(2 + x - x)", "(1 + x)^(2*x/x)",
                       "(1 + x)^(2 + 0*ln(x))"):
        message = error("binomial", expression=expression, answer="1 + 2x + x^2")
        assert "form" in message, (expression, message)
    for expression in ("sqrt((x - 1)^2)", "((x - 1)^2)^(1/2)", "((1 + x)^2)^(3/2)",
                       "((x - 1)^4)^(1/4)", "1/sqrt((1 + x)^2)"):
        message = error("binomial", expression=expression, find="coefficient", power=0,
                        answer="1")
        assert "form" in message, (expression, message)
    # A whole outer power is exact, whatever its sign.
    assert ok("binomial", expression="1/(1 - 3x)^2", terms=3, answer="1 + 6x + 27x^2")
    assert ok("binomial", expression="((1 + x)^2)^3", find="coefficient", power=1, answer="6")
    assert ok("binomial", expression="((1 + x)^2)^(-1)", terms=2, answer="1 - 2x")


# --- own adversarial review (2026-12-10), after four rounds of Codex on #529 -------------------

@pytest.mark.parametrize("kind, check", [
    ("arithmetic", {"first": "x/x", "difference": "2", "find": "term", "n": 3, "answer": "5"}),
    ("arithmetic", {"first": "1", "difference": "2 + 0*ln(x)", "find": "term", "n": 3,
                    "answer": "5"}),
    ("arithmetic", {"first": "5", "difference": "3", "find": "least_n", "term_above": "100x/x",
                    "answer": "33"}),
    ("geometric", {"terms": {"3": "x/x", "5": "4 + 0/x"}, "ratio_sign": "positive",
                   "find": "ratio", "answer": "2"}),
    ("sequence", {"first": "2x/x", "next": "1/(1 - x)", "find": "period", "answer": "3"}),
    ("choose", {"n": 7, "r": 3, "answer": "35 + 0/x"}),
    ("choose", {"n": 7, "r": 3, "answer": "35x/x"}),
    ("choose", {"n": 7, "r": 3, "answer": "35 + 0*ln(x)"}),
    ("binomial", {"expression": "(1 + 2x)^(-1)", "find": "valid_below", "answer": "x/(2x)"}),
    ("series_sum", {"term": "2r + 1", "lower": 1, "upper": 10, "answer": "120n/n"}),
    ("geometric", {"first": "8", "ratio": "1/2", "find": "sum_to_infinity", "answer": "16 + 0/n"}),
])
def test_a_number_has_no_letter_in_it_as_written(kind, check):
    """x/x reads as 1 and 35 + 0/x as 35, so a letter that cancels got through every field that
    should hold a number, givens and answers alike."""
    assert "number" in _refused(kind, **check)


def test_a_formula_answer_holds_only_its_own_letter_as_written():
    line = {"first": "5", "difference": "3", "find": "nth_term"}
    assert ok("arithmetic", **line, answer="3n + 2")
    assert not ok("arithmetic", **line, answer="3n + 2 + 0/x")
    assert not ok("arithmetic", **line, answer="(3n + 2)*k/k")
    assert not ok("geometric", first="3", ratio="2", find="nth_term", answer="3*2^(n - 1)*x/x")
    assert not ok("binomial", expression="(1 + 2x)^3", answer="1 + 6x + 12x^2 + 8x^3 + 0/n")


@pytest.mark.parametrize("holed", ["0*0^(n - 5)", "0*(3 - n)^(1/3)", "0*0^(500 - n)",
                                   "0*(500 - n)^(1/3)", "0*(7 - 2n)^(3/5)", "0/0^(n - 2)"])
def test_a_zero_base_and_a_root_of_a_negative_are_not_defined_at_a_term(holed):
    """0^(n - 5) divides by zero for n below 5, and the engine's own term-by-term rule refuses a
    fractional power of a negative number. The every-term check passed both."""
    line = {"first": "5", "difference": "3", "find": "nth_term"}
    assert "not defined" in wrong("arithmetic", **line, answer="3n + 2 + " + holed)
    assert "not defined" in _refused(
        "sequence", nth_term="(-1)^n + " + holed, find="period", answer="2")
    assert not _run("sequence", nth_term="n + " + holed, behaviour="increasing")["ok"]
    assert "not defined" in _refused(
        "series_sum", term="(1/2)^r + " + holed.replace("n", "r"), lower=1, upper="infinity",
        answer="1")
    # Defined at every term: a root of something never negative, and 0 to a positive power.
    assert ok("arithmetic", **line, answer="3n + 2 + 0*(n + 3)^(1/3)")
    assert ok("arithmetic", **line, answer="3n + 2 + 0*0^n")
    assert ok("arithmetic", **line, answer="3n + 2 + 0*sqrt(n - 1)")


def test_a_binomial_expansion_answer_must_be_expanded():
    """The question is "expand": the bracket handed back is not an answer to it."""
    cube = {"expression": "(1 + 2x)^3"}
    assert ok("binomial", **cube, answer="1 + 6x + 12x^2 + 8x^3")
    assert ok("binomial", **cube, answer="8x^3 + 12x^2 + 6x + 1")
    for answer in ("(1 + 2x)^3", "(1 + 2x)(1 + 4x + 4x^2)", "(1 + 2x)^2 + 2x(1 + 2x)^2",
                   "1 + 2x(3 + 6x + 4x^2)"):
        assert "not expanded" in wrong("binomial", **cube, answer=answer), answer
    assert "not expanded" in wrong("binomial", expression="(1 + x)^(-1)", terms=3,
                                   answer="1 - x(1 - x)")
    # Coefficients may be written as fractions or surds.
    assert ok("binomial", expression="sqrt(1 + x)", terms=3, answer="1 + x/2 - x^2/8")
    assert ok("binomial", expression="(2 + x/2)^2", answer="4 + 2x + x^2/4")


def test_a_root_of_a_bracket_to_a_power_is_a_binomial_when_the_bracket_is_positive():
    """1/sqrt(1 + x) is as ordinary as (1 + x)^(-1/2) and was refused. Near 0 a bracket with a
    positive constant is positive, so its powers multiply. sqrt((1 + x)^2) is still refused:
    it is |1 + x|, and its power works out whole."""
    assert ok("binomial", expression="1/sqrt(1 + x)", find="coefficient", power=1, answer="-1/2")
    assert ok("binomial", expression="1/sqrt(4 - x)", terms=2, answer="1/2 + x/16")
    assert ok("binomial", expression="1/(1 + x)^(1/2)", terms=2, answer="1 - x/2")
    assert ok("binomial", expression="sqrt(1 + x)^3", terms=2, answer="1 + 3x/2")
    assert ok("binomial", expression="1/sqrt(1 + 2x)", find="valid_below", answer="1/2")
    for expression in ("sqrt((1 + x)^2)", "1/sqrt((1 + x)^2)", "sqrt(1 + x)^2",
                       "1/sqrt(x - 4)", "sqrt((x - 1)^2)", "1/sqrt(1 + x^2/x)"):
        assert "form" in error("binomial", expression=expression, find="coefficient", power=0,
                               answer="1"), expression


def test_neither_is_judged_from_the_term_the_question_starts_at():
    """n^2 - 6n falls and then rises, but from its 4th term it only rises."""
    rule = {"nth_term": "n^2 - 6n", "behaviour": "neither"}
    assert _run("sequence", **rule)["ok"]
    assert not _run("sequence", **rule, from_term=4)["ok"]
    assert _run("sequence", nth_term="n^2 - 6n", behaviour="increasing", from_term=3)["ok"]


def test_an_arithmetic_formula_is_compared_at_the_terms_as_a_geometric_one_is():
    line = {"first": "5", "difference": "3", "find": "nth_term"}
    assert ok("arithmetic", **line, answer="3n + 2 + sin(pi*n)")
    assert ok("arithmetic", **line, answer="abs(3n + 2)")
    assert ok("geometric", first="3", ratio="2", find="nth_term", answer="3*2^(n - 1) + sin(pi*n)")
    assert not ok("arithmetic", **line, answer="3n + 2 + sin(pi*n/2)")
    assert not ok("arithmetic", **line, answer="3n + 1")
    assert ok("arithmetic", first="5", difference="3", find="sum_formula",
              answer="n(3n + 7)/2 + sin(pi*n)")


def test_bad_input_is_an_error_of_the_check_not_a_wrong_answer():
    assert "formula in n" in _refused("sequence", nth_term="k", behaviour="periodic")
    assert _run("arithmetic", terms={3: "11", 7: "27"}, find="first", answer="3")["ok"]
    assert _run("geometric", terms={2: "6", 3: "12"}, find="first", answer="3")["ok"]
    assert _run("arithmetic", terms={"3": "11", "7": "27"}, find="first", answer="3")["ok"]


@pytest.mark.parametrize("kind, check", [
    ("sequence", {"nth_term": "(-1)^n + 0/x", "find": "period", "answer": "2"}),
    ("sequence", {"nth_term": "3n + 2 + 0/x", "find": "term", "n": 4, "answer": "14"}),
    ("sequence", {"nth_term": "(3n + 2)*k/k", "behaviour": "increasing"}),
    ("sequence", {"first": "2", "next": "1/(1 - x) + 0/n", "find": "period", "answer": "3"}),
    ("sequence", {"first": "2", "next": "(x + 3)*k/k", "find": "term", "n": 3, "answer": "8"}),
    ("series_sum", {"term": "2r + 1 + 0/x", "lower": 1, "upper": 10, "answer": "120"}),
    ("series_sum", {"term": "(1/2)^r*k/k", "lower": 1, "upper": "infinity", "answer": "1"}),
    ("binomial", {"expression": "(1 + 2x + 0/n)^3", "find": "coefficient", "power": 1,
                  "answer": "6"}),
    ("binomial", {"expression": "(1 + 2x*k/k)^3", "find": "coefficient", "power": 1,
                  "answer": "6"}),
])
def test_a_given_formula_holds_only_its_own_letter_as_written(kind, check):
    """Codex on #529: (-1)^n + 0/x reads as (-1)^n, so the "in n only" guard never saw the x.
    The same for a recurrence's rule, a sum's term and a binomial's bracket."""
    message = _refused(kind, **check)
    assert "only" in message or "form" in message, message
