"""HTTP API for the maths engine (runs on Google Cloud Run)."""

import threading
from contextlib import asynccontextmanager
from typing import Annotated, Literal

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, model_validator

from app.budget import Budget, OverBudget, budget_from_environment
from app.working import MAX_LINES

@asynccontextmanager
async def _worker_for_the_life_of_the_service(_app: FastAPI):
    budget().warm()
    yield
    budget().close()


app = FastAPI(title="RevisionDen maths engine", lifespan=_worker_for_the_life_of_the_service)

# The budget for one request (app/budget.py): the work runs in a worker process that is killed
# when it goes over. 5 s is over five times the slowest honest request measured (a 50-line piece
# of working, 0.86 s) and inside the 8 s after which the API stops waiting. 256 MB, with the
# 50 MB each of this process, the worker and the process that makes workers, fits the 512 MB the
# service is deployed with. One worker: the service has one CPU, and two could not both use
# their allowance in that memory.
REQUEST_SECONDS = 5
REQUEST_MEGABYTES = 256
_budget: Budget | None = None
_making_the_budget = threading.Lock()


def budget() -> Budget:
    """The service's one budget, and so its one worker and one memory allowance. Requests that
    arrive together at a service that has just started must not each make their own."""
    global _budget
    with _making_the_budget:
        if _budget is None:
            _budget = budget_from_environment(REQUEST_SECONDS, REQUEST_MEGABYTES,
                                              start="forkserver")
        return _budget


def _within_budget(task: str, *arguments):
    """The task's reply, as an HTTP reply. Stopped for going over its budget: 413 with
    ``too_large``. Never started because the worker was busy for the whole of its time: 503 with
    ``busy``. Both are neither right nor wrong (the API treats any reply that is not 200 or an
    unreadable line as "not marked"). Refused by the engine: 400, as before."""
    try:
        reply = budget().run(task, *arguments)
    except OverBudget as err:
        if err.what == "busy":
            # Its time ran out while it waited for the worker: nothing is known about the answer.
            return JSONResponse(status_code=503, content={"detail": str(err), "busy": True})
        return JSONResponse(status_code=413, content={"detail": str(err), "too_large": True})
    if "refused" in reply:
        content = {"detail": reply["refused"]}
        if "unreadable_line" in reply:
            # F27: which line to fix, so the student is asked to retype it (never marked wrong).
            content["unreadable_line"] = reply["unreadable_line"]
        return JSONResponse(status_code=400, content=content)
    return reply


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
                "standard_form", "index_form", "cartesian", "modulus_argument", "exponential",
                "partial_fractions"]
        | None
    ) = None
    subject: str | None = Field(default=None, min_length=1, max_length=20)
    # With form "partial_fractions" only: the letter the fraction is in (default x).
    variable: str | None = Field(default=None, pattern=r"^[A-Za-z]$")
    # Opt in to a mode of the engine (S7). complex: i is the imaginary unit and the three complex
    # forms apply. matrix: square brackets are matrices written by rows; the answer is an expression.
    # roots: roots(p, x, expression) and transformed(p, x, m x + c, w); the answer is an expression
    # or an equation, with no form.
    mode: Literal["complex", "matrix", "roots"] | None = None
    # Matrix mode only: the matrices the question names (single letters), read in ``expression``.
    # The learner's lines are read without them. What a name may be is the engine's rule
    # (app/matrices.py ``named``); here it is only a small table of text.
    where: dict[str, str] | None = Field(default=None, max_length=10)
    # How the item reads what is typed (A-Level items): e as Euler's number, letters as real.
    euler: bool = False
    real: bool = False
    # The two arbitrary constants of a general solution: the final line may swap them.
    constants: list[Annotated[str, Field(pattern=r"^[A-Z]$")]] | None = Field(
        default=None, min_length=2, max_length=2)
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
        if self.form == "partial_fractions" and (self.mode is not None or self.expression is None):
            raise ValueError("Partial fractions is the form of an expression, with no mode")
        if self.variable is not None and self.form != "partial_fractions":
            raise ValueError("variable is only read with form: partial_fractions")
        if self.constants is not None:
            if self.mode is not None or self.expression is None:
                raise ValueError("constants name the letters of an expression, with no mode")
            if self.constants[0] == self.constants[1]:
                raise ValueError("The two constants must be different letters")
        if self.where is not None and self.mode != "matrix":
            raise ValueError("Named matrices (where) need mode: matrix")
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
    return _within_budget("equivalent", req.a, req.b)


@app.post("/solutions")
def solutions(req: SolutionsRequest):
    return _within_budget("solutions", req.expression, req.answers, req.variable)


@app.post("/check-working")
def working(req: WorkingRequest):
    """Index (0-based) of the first line not equivalent to the one before, and final answer."""
    expected = req.expected.model_dump(exclude_none=True) if req.expected else None
    reply = _within_budget("working", req.lines, expected)
    # Complex mode with a form asked: False means "right value, wrong form" (the answer is still
    # marked not correct); True means value and form are both right. Left out otherwise, so
    # replies for real working are exactly as before.
    if isinstance(reply, dict) and reply.get("final_answer_form_ok") is None:
        reply.pop("final_answer_form_ok", None)
    return reply
