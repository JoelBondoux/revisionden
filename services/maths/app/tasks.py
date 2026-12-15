"""The live service's work, as plain data in and plain data out, so it can run in a budgeted
worker (app/budget.py). A refusal is data too: {"refused": reason} is a 400 for the caller."""

from app.equivalence import are_equivalent, solutions_match
from app.working import UnreadableLine, check_working


def equivalent(a: str, b: str) -> dict:
    try:
        return {"equivalent": are_equivalent(a, b)}
    except ValueError as err:
        return {"refused": str(err)}


def solutions(expression: str, answers: list[str], variable: str) -> dict:
    try:
        return {"correct": solutions_match(expression, answers, variable)}
    except ValueError as err:
        return {"refused": str(err)}


def working(lines: list[str], expected: dict | None) -> dict:
    try:
        result = check_working(lines, expected)
    except UnreadableLine as err:
        return {"refused": str(err), "unreadable_line": err.line}
    except ValueError as err:
        return {"refused": str(err)}
    return {"first_wrong_line": result.first_wrong_line,
            "final_answer_correct": result.final_answer_correct,
            "final_answer_form_ok": result.final_answer_form_ok}
