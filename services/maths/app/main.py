"""HTTP API for the maths engine (runs on Google Cloud Run)."""

from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, model_validator

from app.equivalence import are_equivalent, solutions_match
from app.working import MAX_LINES, UnreadableLine, check_working

app = FastAPI(title="RevisionDen maths engine")


class EquivalenceRequest(BaseModel):
    a: str
    b: str


class SolutionsRequest(BaseModel):
    expression: str
    answers: list[str]
    variable: str = "x"


class ExpectedAnswer(BaseModel):
    solutions: list[str] | None = None
    expression: str | None = None
    form: (
        Literal["factorised", "expanded", "fraction", "simplest_fraction", "improper_fraction",
                "standard_form", "index_form", "cartesian", "modulus_argument", "exponential"]
        | None
    ) = None
    subject: str | None = Field(default=None, min_length=1, max_length=20)
    # Opt in to a mode of the engine (S7). complex: i is the imaginary unit and the three complex
    # forms apply. matrix: square brackets are matrices written by rows; the answer is an expression.
    # roots: roots(p, x, expression) and transformed(p, x, m x + c, w); the answer is an expression
    # or an equation, with no form.
    mode: Literal["complex", "matrix", "roots"] | None = None
    # How the item reads what is typed (A-Level items): e as Euler's number, letters as real.
    euler: bool = False
    real: bool = False
    # An answer that is itself an equation, right in any form (a line, a circle): app/equation.py.
    equation: str | None = None

    @model_validator(mode="before")
    @classmethod
    def mode_is_not_domain(cls, data):
        # The mode switch is ``mode``. Sent under its old name it must not be ignored: the answer
        # would be marked as real working.
        if isinstance(data, dict) and isinstance(data.get("domain"), str):
            raise ValueError('An engine mode is given as "mode", not "domain"')
        return data

    @model_validator(mode="after")
    def exactly_one_kind(self):
        given = [v is not None for v in (self.solutions, self.expression, self.equation)]
        if sum(given) != 1:
            if self.equation is None:
                raise ValueError("Give either solutions or expression")
            raise ValueError("Give exactly one of solutions, expression or equation")
        complex_form = self.form in ("cartesian", "modulus_argument", "exponential")
        if self.mode == "complex" and self.form is not None and not complex_form:
            raise ValueError("In complex mode the form is cartesian, modulus_argument or exponential")
        if self.mode != "complex" and complex_form:
            raise ValueError("A complex form needs mode: complex")
        if self.mode == "matrix" and (self.form is not None or self.expression is None):
            raise ValueError("A matrix answer is an expression, with no form")
        if self.mode == "roots" and (self.form is not None or self.expression is None):
            raise ValueError("A roots answer is an expression or an equation, with no form")
        return self


class WorkingRequest(BaseModel):
    lines: list[str] = Field(min_length=1, max_length=MAX_LINES)
    expected: ExpectedAnswer | None = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/equivalent")
def equivalent(req: EquivalenceRequest):
    try:
        return {"equivalent": are_equivalent(req.a, req.b)}
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err


@app.post("/solutions")
def solutions(req: SolutionsRequest):
    try:
        return {"correct": solutions_match(req.expression, req.answers, req.variable)}
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err


@app.post("/check-working")
def working(req: WorkingRequest):
    """Index (0-based) of the first line not equivalent to the one before, and final answer."""
    expected = req.expected.model_dump(exclude_none=True) if req.expected else None
    try:
        result = check_working(req.lines, expected)
    except UnreadableLine as err:
        # F27: which line to fix, so the student is asked to retype it (never marked wrong).
        return JSONResponse(
            status_code=400, content={"detail": str(err), "unreadable_line": err.line}
        )
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err
    reply = {
        "first_wrong_line": result.first_wrong_line,
        "final_answer_correct": result.final_answer_correct,
    }
    # Complex mode with a form asked: False means "right value, wrong form" (the answer is still
    # marked not correct); True means value and form are both right. Left out otherwise, so
    # replies for real working are exactly as before.
    if result.final_answer_form_ok is not None:
        reply["final_answer_form_ok"] = result.final_answer_form_ok
    return reply
