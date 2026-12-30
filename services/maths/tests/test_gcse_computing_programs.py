"""GCSE Computer Science: every program in a hand-written question is run by the computing engine
(app/cs/pseudocode), and must give the answer the question marks right."""
import json
from pathlib import Path

import pytest

from app.cs.pseudocode import PseudocodeError, run

ITEMS = Path(__file__).resolve().parents[3] / "content/items/gcse-computer-science"
PROGRAMS = {
    item["id"].removeprefix("gcse-cs-ocr-"): item
    for path in sorted(ITEMS.rglob("*.json"))
    for item in json.loads(path.read_text(encoding="utf-8"))
    if "code" in item and not item.get("template")
}


def printed(code: str) -> str:
    return ", ".join(run(code).output)


def with_line(code: str, option: str) -> str:
    """The program after "Change line 2 to: ...", keeping the line's indentation."""
    change, new = option.split(" to: ")
    number = int(change.removeprefix("Change line ")) - 1
    lines = code.split("\n")
    lines[number] = lines[number][: len(lines[number]) - len(lines[number].lstrip())] + new
    return "\n".join(lines)


# Questions that ask something other than "what does this program print?".
def total_fixed(item):
    assert printed(item["code"]) == "10"
    right = [o for o in item["options"] if printed(with_line(item["code"], o)) == "15"]
    assert right == [item["options"][item["answer"]["option"]]]


def pass_mark(item):
    assert printed(item["code"]) == "Fail"

    def results(operator):
        code = item["code"].replace(">", operator)
        return [printed(code.replace("mark = 50", f"mark = {m}")) for m in (49, 50, 51)]

    right = [o for o in ("==", "!=", "<", "<=", ">", ">=") if results(o) == ["Fail", "Pass", "Pass"]]
    assert right == [item["answer"]["accepted"][0]]


def hellos(item):
    output = run(item["code"]).output
    assert set(output) == {"Hello"}
    assert str(len(output)) == item["answer"]["accepted"][0]


def last_number(item):
    assert run(item["code"]).output[-1] == item["answer"]["accepted"][0]


def eggs_left(item):
    # Full boxes, boxes needed, eggs to fill one more box, eggs left over.
    meanings = [50 // 6, -(-50 // 6), 6 - 50 % 6, 50 - 6 * (50 // 6)]
    assert [i for i, m in enumerate(meanings) if printed(item["code"]) == str(m)] == [
        item["answer"]["option"]]


def loop_runs_past_the_end(item):
    # Prints every colour, then fails on index 5; stopping at 4 cures it.
    with pytest.raises(PseudocodeError, match=r"index 5 is outside the array \(0 to 4\)"):
        run(item["code"])
    colours = "red, blue, green, pink, gold"
    assert printed(item["code"].replace("0 to 5", "0 to 4")) == colours
    assert item["options"][item["answer"]["option"]] == "There is no element with index 5"


def line_that_calls(item):
    calls = [f"Line {i}" for i, line in enumerate(item["code"].split("\n"), 1)
             if "square(" in line and not line.startswith("function")]
    assert calls == [item["options"][item["answer"]["option"]]]
    assert printed(item["code"]) == "9"


OTHER = {
    "2-2-3-d-0103": loop_runs_past_the_end,
    "2-2-3-e-0103": line_that_calls,
    "2-1-2-d-0103": total_fixed,
    "2-2-1-b-0102": pass_mark,
    "2-2-1-c-0101": hellos,
    "2-2-1-c-0102": last_number,
    "2-2-1-d-0102": eggs_left,
}


def test_there_are_programs_to_run():
    assert len(PROGRAMS) >= 21
    assert set(OTHER) <= set(PROGRAMS)


@pytest.mark.parametrize("name", sorted(PROGRAMS))
def test_the_program_gives_the_marked_answer(name):
    item = PROGRAMS[name]
    assert item["code_language"] == "pseudocode"
    if name in OTHER:
        OTHER[name](item)
    else:
        assert item["prompt"].startswith(("What does this program print?", "This program prints"))
        assert printed(item["code"]) == item["answer"]["accepted"][0]
