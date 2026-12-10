"""Multiple-choice matrix questions worked out by the engine (workstream S7, lead ruling 2026-12-01).

A multiple-choice item is engine-checked only when the engine derives its answer. Each option
carries claims in matrix mode; the item passes only when every claim of the keyed option is proved
AND every other option has a claim that is proved false. So a wrong key, a second right option and
an option nobody can decide all fail.
"""
import itertools

import pytest

from app.content_check import run_check
from app.matrices import NotDefined, evaluate, same_value
from app.matrix_choice import decide


def value(text, **names):
    return evaluate(text, {name: evaluate(m) for name, m in names.items()})


def same(a, b, **names):
    return same_value(value(a, **names), value(b, **names))


ANGLES = list(range(-360, 361, 15))


# ---- the engine works out transformation matrices itself ------------------------------------------

@pytest.mark.parametrize("text,matrix", [
    ("rotation(90)", "[[0, -1], [1, 0]]"),
    ("rotation(180)", "[[-1, 0], [0, -1]]"),
    ("rotation(270)", "[[0, 1], [-1, 0]]"),
    ("rotation(-90)", "[[0, 1], [-1, 0]]"),
    ("rotation(45)", "[[sqrt(2)/2, -sqrt(2)/2], [sqrt(2)/2, sqrt(2)/2]]"),
    ("rotation(60)", "[[1/2, -sqrt(3)/2], [sqrt(3)/2, 1/2]]"),
    ("reflection(0)", "[[1, 0], [0, -1]]"),       # in the x-axis
    ("reflection(90)", "[[-1, 0], [0, 1]]"),      # in the y-axis
    ("reflection(45)", "[[0, 1], [1, 0]]"),       # in y = x
    ("reflection(135)", "[[0, -1], [-1, 0]]"),    # in y = -x
    ("reflection(30)", "[[1/2, sqrt(3)/2], [sqrt(3)/2, -1/2]]"),  # in y = (tan 30°)x
    ("enlargement(3)", "[[3, 0], [0, 3]]"),
    ("enlargement(-2)", "[[-2, 0], [0, -2]]"),
    ("enlargement(2, 3)", "[[2, 0, 0], [0, 2, 0], [0, 0, 2]]"),
    ("stretch(2, 1)", "[[2, 0], [0, 1]]"),
    ("stretch(1, 5)", "[[1, 0], [0, 5]]"),
    ("shearx(3)", "[[1, 3], [0, 1]]"),
    ("sheary(3)", "[[1, 0], [3, 1]]"),
    ("identity(2)", "[[1, 0], [0, 1]]"),
    ("identity(3)", "[[1, 0, 0], [0, 1, 0], [0, 0, 1]]"),
    ("zero(2)", "[[0, 0], [0, 0]]"),
    ("zero(2, 3)", "[[0, 0, 0], [0, 0, 0]]"),
    ("mirrorx()", "[[-1, 0, 0], [0, 1, 0], [0, 0, 1]]"),   # reflection in the plane x = 0
    ("mirrory()", "[[1, 0, 0], [0, -1, 0], [0, 0, 1]]"),
    ("mirrorz()", "[[1, 0, 0], [0, 1, 0], [0, 0, -1]]"),
    ("rotationz(90)", "[[0, -1, 0], [1, 0, 0], [0, 0, 1]]"),
    ("rotationx(90)", "[[1, 0, 0], [0, 0, -1], [0, 1, 0]]"),
    ("rotationy(90)", "[[0, 0, 1], [0, 1, 0], [-1, 0, 0]]"),
])
def test_standard_transformations_have_their_standard_matrices(text, matrix):
    assert same(text, matrix)


@pytest.mark.parametrize("angle", ANGLES)
def test_every_rotation_keeps_lengths_and_orientation_and_turns_the_x_axis_by_the_angle(angle):
    r = f"rotation({angle})"
    assert same(f"det({r})", "1")
    assert same(f"{r}^T * {r}", "identity(2)")
    assert same(f"{r} * rotation({-angle})", "identity(2)")
    assert same(f"{r} * [[1], [0]]", f"[[cos(pi*({angle})/180)], [sin(pi*({angle})/180)]]")


@pytest.mark.parametrize("a,b", itertools.product(range(-180, 181, 45), range(0, 181, 30)))
def test_rotations_compose_by_adding_angles_and_two_reflections_make_a_rotation(a, b):
    assert same(f"rotation({a}) * rotation({b})", f"rotation({a + b})")
    assert same(f"reflection({a}) * reflection({b})", f"rotation({2 * (a - b)})")


@pytest.mark.parametrize("angle", ANGLES)
def test_every_reflection_is_its_own_inverse_and_fixes_its_mirror_line(angle):
    m = f"reflection({angle})"
    along = f"[[cos(pi*({angle})/180)], [sin(pi*({angle})/180)]]"
    across = f"[[-sin(pi*({angle})/180)], [cos(pi*({angle})/180)]]"
    assert same(f"det({m})", "-1")
    assert same(f"{m} * {m}", "identity(2)")
    assert same(f"{m} * {along}", along)
    assert same(f"{m} * {across}", f"-{across}")


@pytest.mark.parametrize("axis,angle", itertools.product("xyz", range(-180, 181, 30)))
def test_a_3d_rotation_fixes_its_axis_keeps_lengths_and_turns_the_right_way(axis, angle):
    r = f"rotation{axis}({angle})"
    fixed = {"x": "[[1], [0], [0]]", "y": "[[0], [1], [0]]", "z": "[[0], [0], [1]]"}[axis]
    assert same(f"{r} * {fixed}", fixed)
    assert same(f"det({r})", "1")
    assert same(f"{r}^T * {r}", "identity(3)")
    assert same(f"{r} * rotation{axis}({-angle})", "identity(3)")
    # Right-handed: a quarter turn about x takes y to z, about y takes z to x, about z takes x to y.
    quarter = {"x": ("[[0], [1], [0]]", "[[0], [0], [1]]"), "y": ("[[0], [0], [1]]", "[[1], [0], [0]]"),
               "z": ("[[1], [0], [0]]", "[[0], [1], [0]]")}[axis]
    assert same(f"rotation{axis}(90) * {quarter[0]}", quarter[1])


@pytest.mark.parametrize("plane", "xyz")
def test_a_reflection_in_a_coordinate_plane_is_its_own_inverse_and_flips_one_axis(plane):
    assert same(f"mirror{plane}() * mirror{plane}()", "identity(3)")
    assert same(f"det(mirror{plane}())", "-1")


def test_numbers_about_a_matrix():
    assert same("rank([[1, 2], [2, 4]])", "1")
    assert same("rank([[1, 2], [3, 4]])", "2")
    assert same("rank(zero(3))", "0")
    assert same("rank([[1, 1, 1], [0, 1, 2], [1, 2, 3]])", "2")
    assert same("rows([[1, 2, 3], [4, 5, 6]])", "2")
    assert same("cols([[1, 2, 3], [4, 5, 6]])", "3")
    assert same("rows(zero(2, 3) * zero(3, 4))", "2") and same("cols(zero(2, 3) * zero(3, 4))", "4")


@pytest.mark.parametrize("text", [
    "rotation()", "rotation(1, 2)", "identity(0)", "identity(7)", "identity(x)", "zero(2, 9)", "mirrorx(1)",
    "enlargement(2, 4)", "rank(3)", "rank([[x, 1], [1, 2]])", "stretch(2)", "rotation([[1]])", "spin(90)",
])
def test_a_constructor_used_wrongly_is_refused(text):
    with pytest.raises(ValueError):
        evaluate(text)


def test_a_question_can_name_its_matrices():
    assert same("A*B", "[[2, 1], [1, 1]]", A="[[1, 1], [0, 1]]", B="[[1, 0], [1, 1]]")
    assert same("B*A", "[[1, 1], [1, 2]]", A="[[1, 1], [0, 1]]", B="[[1, 0], [1, 1]]")
    assert same("det(M) + x", "x - 2", M="[[1, 2], [3, 4]]")   # other letters stay letters
    with pytest.raises(ValueError):
        evaluate("A*B", {"AB": evaluate("[[1]]")})


def test_what_is_not_defined_says_so_and_is_not_confused_with_a_typing_mistake():
    for text in ["zero(2, 3) + zero(3, 2)", "zero(2, 3) * zero(2, 3)", "[[1, 2], [2, 4]]^-1", "det(zero(2, 3))",
                 "inv(zero(2, 3))", "zero(2, 3)^2"]:
        with pytest.raises(NotDefined):
            evaluate(text)
    with pytest.raises(ValueError) as error:
        evaluate("[[1, 2], [3, 4]] +")
    assert not isinstance(error.value, NotDefined)


# ---- claims: proved, proved false, or not decided ---------------------------------------------------

A_ANY = {"A": "[[a, b], [c, d]]", "B": "[[p, q], [r, s]]", "v": "[[x], [y]]"}


def claim(text, **where):
    return decide(text, {name: evaluate(m) for name, m in where.items()})


@pytest.mark.parametrize("text,where", [
    ("A * identity(2) = A", A_ANY),
    ("identity(2) * A = A", A_ANY),
    ("A + zero(2) = A", A_ANY),
    ("A * zero(2) = zero(2)", A_ANY),
    ("A * A^-1 = identity(2)", A_ANY),
    ("(A^-1)^-1 = A", A_ANY),
    ("(A*B)^-1 = B^-1 * A^-1", A_ANY),
    ("B*(A*v) = (B*A)*v", A_ANY),
    ("det(A*B) = det(A)*det(B)", A_ANY),
    ("rotation(90) = [[0, -1], [1, 0]]", {}),
    ("M * [[x], [-x]] = [[x], [-x]]", {"M": "[[2, 1], [0, 1]]"}),      # every point of y = -x is invariant
    ("defined(zero(2, 3) * zero(3, 4))", {}),
    ("not defined(zero(2, 3) * zero(2, 3))", {}),
    ("not defined([[1, 2], [2, 4]]^-1)", {}),
    ("parallel(M * [[1], [1]], [[1], [1]])", {"M": "[[1, 2], [2, 1]]"}),   # y = x is an invariant line
    ("parallel(M * [[1], [-1]], [[1], [-1]])", {"M": "[[1, 2], [2, 1]]"}),
    ("not parallel(M * [[1], [0]], [[1], [0]])", {"M": "[[1, 2], [2, 1]]"}),
    ("parallel(M * [[1], [m]], [[1], [m]])", {"M": "enlargement(2)"}),      # every line through the origin
    ("consistent([[1, 1], [1, -1]], [[2], [0]])", {}),
    ("not consistent([[1, 1, 0], [0, 1, 1], [1, 0, -1]], [[1], [1], [1]])", {}),
    ("consistent([[1, 1, 0], [0, 1, 1], [1, 0, -1]], [[1], [1], [0]])", {}),
    ("A*B != B*A", {"A": "[[1, 1], [0, 1]]", "B": "[[1, 0], [1, 1]]"}),
    ("A*B != B*A", A_ANY),                                                 # not equal for every A and B
    ("det(M) != 0", {"M": "[[1, 2], [3, 4]]"}),
    ("rank(M) = 2", {"M": "[[1, 1, 0], [0, 1, 1], [1, 0, -1]]"}),
    ("[[1, 2]] != [[1], [2]]", {}),
    ("[[5]] != 5", {}),
    ("[[1 + 10^(-45)]] != [[1]]", {}),          # a tiny exact difference is still a difference
    ("row(M, 2) = [[3, 4]]", {"M": "[[1, 2], [3, 4]]"}),
    ("parallel(row(M, 1)^T, row(M, 2)^T)", {"M": "[[1, 1, 1], [2, 2, 2], [1, -1, 0]]"}),
    ("not parallel(row(M, 1)^T, row(M, 3)^T)", {"M": "[[1, 1, 1], [2, 2, 2], [1, -1, 0]]"}),
    ("1 = 2 or 2 = 2", {}),                      # either part proved is enough
    ("det(M) = 0 or det(M) = -2", {"M": "[[1, 2], [3, 4]]"}),
])
def test_a_true_claim_is_proved(text, where):
    assert claim(text, **where) is True


@pytest.mark.parametrize("text,where", [
    ("A * identity(2) = identity(2)", A_ANY),
    ("A * zero(2) = A", A_ANY),
    ("(A*B)^-1 = A^-1 * B^-1", A_ANY),
    ("B*(A*v) = (A*B)*v", A_ANY),
    ("rotation(90) = [[0, 1], [-1, 0]]", {}),
    ("M * [[x], [x]] = [[x], [x]]", {"M": "[[2, 1], [0, 1]]"}),
    ("defined(zero(2, 3) + zero(3, 2))", {}),
    ("not defined(zero(2, 3) * zero(3, 4))", {}),
    ("parallel(M * [[1], [0]], [[1], [0]])", {"M": "[[1, 2], [2, 1]]"}),
    ("parallel(M * [[1], [m]], [[1], [m]])", {"M": "[[1, 2], [2, 1]]"}),   # not every line
    ("consistent([[1, 1, 0], [0, 1, 1], [1, 0, -1]], [[1], [1], [1]])", {}),
    ("A*B = B*A", {"A": "[[1, 1], [0, 1]]", "B": "[[1, 0], [1, 1]]"}),
    ("A*B != A*B", A_ANY),
    ("det(M) = 0", {"M": "[[1, 2], [3, 4]]"}),
    ("det(M) != -2", {"M": "[[1, 2], [3, 4]]"}),
    ("[[1, 2]] = [[1], [2]]", {}),
    ("1 = 2 or 2 = 3", {}),                      # every part must be proved false
    ("parallel(row(M, 1)^T, row(M, 2)^T) or parallel(row(M, 1)^T, row(M, 3)^T) or parallel(row(M, 2)^T, row(M, 3)^T)",
     {"M": "[[1, 1, 0], [0, 1, 1], [1, 0, -1]]"}),
    ("zero(2, 3) * zero(2, 3) = zero(2)", {}),   # something that is not defined equals nothing
    ("M * (b * M^-1) = b", {"M": "[[1, 2], [3, 4]]", "b": "[[p], [q]]"}),
])
def test_a_false_claim_is_proved_false(text, where):
    assert claim(text, **where) is False


@pytest.mark.parametrize("text", [
    "", "rotation(90)", "A = B = C", "parallel([[1], [2]])", "parallel([[1], [2]], [[1], [2], [3]])",
    "parallel([[1, 2]], [[1, 2]])", "consistent([[1, 2], [3, 4]], [[1], [2], [3]])",
    "consistent([[a, 1], [1, 2]], [[1], [2]])", "defined([[1, 2], [3, 4]] +)", "not", "[[1, 2] = [[1, 2]]",
    "1 = 2 or", "or 1 = 1", "rotation(90) == rotation(90)", "row([[1, 2]], 2) = [[1]]", "row([[1, 2]]) = [[1]]",
])
def test_a_claim_the_engine_cannot_read_is_an_error_not_an_answer(text):
    with pytest.raises(ValueError):
        claim(text)


# ---- the check: the keyed option proved, every other option proved wrong --------------------------

REFLECT_X = {
    "kind": "matrix_choice",
    "options": [
        ["[[1, 0], [0, -1]] = reflection(0)"],
        ["[[-1, 0], [0, 1]] = reflection(0)"],     # that is the y-axis
        ["[[0, 1], [1, 0]] = reflection(0)"],      # that is y = x
        ["[[-1, 0], [0, -1]] = reflection(0)"],    # that is a half turn
    ],
    "answer": 0,
}


def run(check, **changes):
    return run_check({"id": "t", **check, **changes})


def test_the_right_key_passes_and_every_other_key_fails():
    assert run(REFLECT_X)["ok"]
    for wrong in (1, 2, 3):
        result = run(REFLECT_X, answer=wrong)
        assert not result["ok"] and "keyed option" in result["error"]


def test_a_second_right_option_fails_the_item():
    two_right = [*REFLECT_X["options"][:3], ["stretch(1, -1) = reflection(0)"]]
    result = run(REFLECT_X, options=two_right)
    assert not result["ok"] and "option 4" in result["error"]


def test_an_undecided_part_keeps_an_either_or_claim_undecided_unless_another_part_is_proved():
    close = "[[pi]] = [[3.14159265358979323846264338327950288419716939937510]]"
    assert claim(f"{close} or 1 = 2") is None
    assert claim(f"1 = 2 or {close}") is None
    assert claim(f"{close} or 1 = 1") is True


def test_an_option_nobody_can_decide_fails_the_item():
    # pi against its first 50 decimal places: not proved equal (it is not), and too close to be
    # proved different by numbers. The engine does not guess either way.
    undecided = [*REFLECT_X["options"][:3], ["[[pi]] = [[3.14159265358979323846264338327950288419716939937510]]"]]
    assert claim(undecided[3][0]) is None
    result = run(REFLECT_X, options=undecided)
    assert not result["ok"] and "option 4" in result["error"]
    assert not run(REFLECT_X, options=[undecided[3], *REFLECT_X["options"][1:]])["ok"]


def test_every_claim_of_the_keyed_option_must_hold_but_one_false_claim_sinks_another_option():
    check = {
        "kind": "matrix_choice",
        "where": {"A": "[[1, 1], [0, 1]]", "B": "[[1, 0], [1, 1]]"},
        "options": [
            ["A*B = [[2, 1], [1, 1]]", "B*A = [[2, 1], [1, 1]]"],
            ["A*B = [[2, 1], [1, 1]]", "B*A = [[1, 1], [1, 2]]"],
            ["A*B = [[1, 1], [1, 2]]", "B*A = [[2, 1], [1, 1]]"],
        ],
        "answer": 1,
    }
    assert run(check)["ok"]
    assert not run(check, answer=0)["ok"]
    assert not run(check, answer=2)["ok"]


@pytest.mark.parametrize("changes", [
    {"options": []},
    {"options": [["1 = 1"]]},
    {"options": [["1 = 1"], []]},
    {"options": [["1 = 1"], "1 = 2"]},
    {"options": [["1 = 1"], ["1 = 2"]], "answer": 2},
    {"options": [["1 = 1"], ["1 = 2"]], "answer": -1},
    {"options": [["1 = 1"], ["1 = 2"]], "answer": "0"},
    {"options": [["1 = 1"], ["1 = 2"]], "answer": True},
    {"options": [["1 = 1"]] + [["1 = 2"]] * 6},
    {"options": [["1 = 1"] * 9, ["1 = 2"]]},
    {"where": {"AB": "[[1]]"}},
    {"where": {"A": "[[1, 2], [3, 4]] +"}},
    {"where": ["A"]},
    {"options": [["1 = 1"], ["nonsense claim"]]},
])
def test_a_badly_formed_check_is_refused(changes):
    result = run({"kind": "matrix_choice", "options": [["1 = 1"], ["1 = 2"]], "answer": 0, **changes})
    assert not result["ok"]


def test_named_matrices_can_build_on_earlier_ones():
    check = {
        "kind": "matrix_choice",
        "where": {"A": "rotation(90)", "B": "reflection(0)", "C": "B*A"},   # A first, then B
        "options": [["C = reflection(135)"], ["C = reflection(45)"], ["C = rotation(90)"], ["C = A*B"]],
        "answer": 0,
    }
    assert run(check)["ok"]


QUESTIONS = [
    # (where, the true claim, plausible wrong claims)
    ({}, "rotation(90) = [[0, -1], [1, 0]]",
     ["rotation(90) = [[0, 1], [-1, 0]]", "rotation(90) = [[-1, 0], [0, -1]]", "rotation(90) = [[0, 1], [1, 0]]"]),
    ({"M": "[[0, 1], [1, 0]]"}, "M = reflection(45)",
     ["M = reflection(135)", "M = rotation(90)", "M = reflection(0)"]),
    ({"M": "[[2, 1], [0, 1]]"}, "M * [[x], [-x]] = [[x], [-x]]",
     ["M * [[x], [x]] = [[x], [x]]", "M * [[x], [0]] = [[x], [0]]", "det(M - identity(2)) != 0"]),
    ({"M": "[[1, 2], [3, 6]]"}, "det(M) = 0", ["det(M) = 12", "det(M) = -12", "defined(M^-1)"]),
    ({"A": "[[a, b], [c, d]]", "B": "[[p, q], [r, s]]"}, "(A*B)^-1 = B^-1 * A^-1",
     ["(A*B)^-1 = A^-1 * B^-1", "(A*B)^-1 = A*B", "(A*B)^-1 = B*A"]),
    ({}, "rows(zero(2, 3) * zero(3, 4)) = 2", ["rows(zero(2, 3) * zero(3, 4)) = 3", "not defined(zero(2, 3) * zero(3, 4))"]),
]


@pytest.mark.parametrize("where,true,wrong", QUESTIONS)
def test_wherever_the_right_answer_sits_only_that_position_passes(where, true, wrong):
    for position in range(len(wrong) + 1):
        options = [[w] for w in wrong]
        options.insert(position, [true])
        for answer in range(len(options)):
            ok = run({"kind": "matrix_choice", "where": where, "options": options, "answer": answer})["ok"]
            assert ok is (answer == position), (position, answer)


# ---- assumptions about the input, each pinned (assumptions table, lead 2026-12-01) ----------------

@pytest.mark.parametrize("claim,names", [
    ("defined(inv([[k, 1], [1, k]]))", {}), ("defined([[k, 1], [1, k]]^-1)", {}), ("defined([[1, 2]]/k)", {}),
    ("defined(inv(A))", {"A": "[[a, b], [c, d]]"}), ("defined(inv([[x, 1], [1, 1]]) [[1], [2]])", {}),
    ("defined(inv(A)^2)", {"A": "[[a, b], [c, d]]"}), ("defined(det(inv([[k, 2], [3, 4]])))", {}),
])
def test_whether_an_inverse_with_letters_exists_is_not_decided_either_way(claim, names):
    """It exists for some values of the letters and not for others, so neither claim is proved."""
    from app.matrix_choice import _names

    assert decide(claim, _names(names)) is None
    assert decide(f"not {claim}", _names(names)) is None


@pytest.mark.parametrize("claim,names,result", [
    ("defined(A B)", {"A": "[[a, b]]", "B": "[[c, d]]"}, False),          # sizes decide it, letters or not
    ("defined(A B)", {"A": "[[a, b]]", "B": "[[c], [d]]"}, True),
    ("defined(inv([[a, a], [a, a]]))", {}, False),                        # singular whatever a is
    ("defined(inv([[1, 2], [2, 4]]))", {}, False),
    ("defined(inv([[1, 2], [3, 4]]))", {}, True),
    ("defined(inv([[2, 0], [0, 2]]) [[k], [1]])", {}, True),              # the determinant has no letters
    ("defined([[k, 1]]/2)", {}, True),
])
def test_definedness_that_does_not_depend_on_the_letters_is_still_decided(claim, names, result):
    from app.matrix_choice import _names

    assert decide(claim, _names(names)) is result


def test_an_equation_with_an_inverse_of_letters_is_a_statement_wherever_the_inverse_exists():
    from app.matrix_choice import _names

    names = _names({"A": "[[a, b], [c, d]]"})
    assert decide("inv(A) A = identity(2)", names) is True
    assert decide("inv(A) A != identity(2)", names) is False
    assert decide("inv(A) = A", names) is False


def test_a_named_matrix_may_not_hide_an_inverse_that_depends_on_letters():
    from app.matrix_choice import _names

    with pytest.raises(ValueError, match="inverse"):
        _names({"A": "[[a, b], [c, d]]", "B": "inv(A)"})
    assert decide("B A = identity(2)", _names({"A": "[[1, 2], [3, 4]]", "B": "inv(A)"})) is True


@pytest.mark.parametrize("text", ["[[1/0]]", "[[0/0, 1]]", "0^-1 [[1]]", "[[1, 2]]/(1/0)"])
def test_a_value_that_is_not_a_number_is_not_defined_in_any_claim(text):
    assert decide(f"defined({text})") is False
    assert decide(f"not defined({text})") is True
    assert decide(f"{text} = {text}") is False
    assert decide(f"{text} != {text}") is None
    for claim in [f"consistent({text}, [[1]])", f"parallel({text}, [[1]])", f"parallel([[1]], {text})"]:
        with pytest.raises(ValueError):
            decide(claim)
    check = {"id": "x", "kind": "matrix_choice", "answer": 0, "options": [[f"{text} = {text}"], ["1 = 2"]]}
    assert run_check(check)["ok"] is False


def test_the_zero_vector_counts_as_parallel_to_every_vector():
    """Stated, not accidental: a line whose every point is sent to the origin is still mapped into
    itself, which is what the invariant-line claims ask."""
    assert decide("parallel([[0], [0]], [[1], [2]])") is True
    assert decide("parallel([[1, 1], [1, 1]] [[1], [-1]], [[1], [-1]])") is True
    assert decide("parallel([[1], [2]], [[2], [5]])") is False


def test_two_values_that_differ_only_through_the_first_and_ninth_letters_are_proved_different():
    # Each letter is tried with its own value. When the values were reused after eight letters, a and
    # i were always given the same number and a difference that is a multiple of (a - i) vanished.
    from app.matrix_choice import _proved_different

    left = evaluate("[[a b, a c, a d, a e], [a f, a g, a h, 0]]")
    right = evaluate("[[i b, i c, i d, i e], [i f, i g, i h, 0]]")
    assert _proved_different(left, right)
    assert _proved_different(evaluate("[[a, b, c], [d, e, f], [g, h, i]]"), evaluate("[[i, b, c], [d, e, f], [g, h, a]]"))
    assert not _proved_different(left, left)


@pytest.mark.parametrize("count", [1, 8, 9, 16, 17, 26, 52])
def test_every_letter_is_tried_with_a_value_of_its_own_however_many_letters_there_are(count):
    from app.matrix_choice import samples

    tried = list(samples(count))
    assert len(tried) >= 3
    for values in tried:
        assert len(values) == count
        assert len(set(values)) == count
        assert all(value != 0 and value.is_rational for value in values)


@pytest.mark.parametrize("claim", [
    "inv([[1, 2], [2, 4]]) != [[1]]", "[[1]] != inv([[1, 2], [2, 4]])", "[[1/0]] != [[1]]",
    "[[1, 2]] [[1, 2]] != [[1]]", "[[a - a]]^-1 != [[1]]", "det([[1, 2]]) != 3", "inv([[0]]) != inv([[0]])",
    "zero(2, 3) * zero(2, 3) != zero(2)",
])
def test_not_equal_is_not_decided_when_a_side_does_not_exist(claim):
    # "X is not Y" about an X that does not exist proves nothing: it cannot make the keyed option
    # right, and it cannot make another option wrong. Say it with: not defined(X).
    assert decide(claim) is None
    keyed = {"id": "x", "kind": "matrix_choice", "answer": 0, "options": [[claim], ["1 = 2"]]}
    other = {"id": "x", "kind": "matrix_choice", "answer": 0, "options": [["1 = 1"], [claim]]}
    assert run_check(keyed)["ok"] is False and run_check(other)["ok"] is False


@pytest.mark.parametrize("claim", ["inv([[1, 2], [2, 4]]) = [[1]]", "inv([[0]]) = inv([[0]])", "[[1/0]] = [[1/0]]"])
def test_equal_is_false_when_a_side_does_not_exist(claim):
    assert decide(claim) is False


@pytest.mark.parametrize("entry", [
    "1/k", "k/k", "1/(k-1)", "k^-1", "k^(-1/2)", "2/(3*k)", "1/(k^2-1)", "log(k)", "tan(k)", "2^(1/k)",
])
def test_an_entry_that_may_not_exist_for_some_value_of_a_letter_is_not_proved_defined(entry):
    # Inside an entry the ordinary reader does the dividing, so the matrix reader never saw the
    # divisor: defined([[1/k]]) was proved while defined([[1]]/k) was, rightly, left undecided.
    claim = f"defined([[{entry}, 1], [0, 1]])"
    assert decide(claim, {}) is None
    assert decide(f"not {claim}", {}) is None
    check = {"id": "x", "kind": "matrix_choice", "answer": 0, "options": [[claim], [f"not {claim}"]]}
    assert run_check(check)["ok"] is False
    assert decide(f"defined(det([[{entry}, 1], [0, 1]]))", {}) is None
    assert decide(f"defined(0 * [[{entry}]])", {}) is None


@pytest.mark.parametrize("entry", ["k", "k^2 + 1", "(k+1)/2", "1/(k-k+2)", "sin(k)", "2^3 * k", "sqrt(2)*k"])
def test_an_entry_that_exists_whatever_the_letters_stand_for_is_still_proved_defined(entry):
    assert decide(f"defined([[{entry}, 1], [0, 1]])", {}) is True


def test_a_named_matrix_may_not_hold_an_entry_that_depends_on_a_letter_being_non_zero():
    check = {"id": "x", "kind": "matrix_choice", "answer": 0, "where": {"M": "[[1/k, 0], [0, 1]]"},
             "options": [["defined(M)"], ["not defined(M)"]]}
    assert run_check(check)["ok"] is False


def test_an_either_or_claim_with_letters_is_not_disproved_one_part_at_a_time():
    # With t = abs(k) - 5/2 this says abs(t) = t or abs(t) = -t: true for every k. Each part alone
    # is false for some k (the first at k = 2, the second at k = -3), which disproves neither the
    # claim nor an option that states it.
    whole = "[[abs(abs(k)-5/2)]] = [[abs(k)-5/2]] or [[abs(abs(k)-5/2)]] = [[5/2-abs(k)]]"
    assert decide("[[abs(abs(k)-5/2)]] = [[abs(k)-5/2]]") is False
    assert decide("[[abs(abs(k)-5/2)]] = [[5/2-abs(k)]]") is False
    assert decide(whole) is None
    check = {"id": "x", "kind": "matrix_choice", "answer": 0, "options": [["1 = 1"], [whole]]}
    assert run_check(check)["ok"] is False
    from app.matrix_choice import _names
    named = _names({"M": "[[k, 0], [0, 1]]"})
    assert decide("det(M) = 1 or det(M) = 2", named) is None
    assert decide("parallel([[k], [1]], [[1], [1]]) or parallel([[k], [1]], [[2], [1]])") is None


@pytest.mark.parametrize("claim", [
    "[[k]] = [[k, 1]] or 1 = 2",                       # sizes differ whatever k is
    "defined([[k, 1]] [[k, 1]]) or 1 = 2",             # sizes do not fit whatever k is
    "[[k]] = [[k + 1]] or [[k]] = [[k + 2]]",          # each part is false for EVERY k
])
def test_an_either_or_claim_with_letters_is_still_disproved_when_every_part_is_false_for_every_value(claim):
    assert decide(claim) is False


def test_an_either_or_claim_with_letters_is_still_proved_by_one_part():
    assert decide("[[k]] = [[k + 1]] or [[2 k]] = [[k + k]]") is True
