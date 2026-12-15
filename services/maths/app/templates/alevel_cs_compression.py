"""A-Level Computer Science templates (OCR H446). Strand 6a: compression, specification 1.3.1 (b).

Run length encoding and dictionary coding. Every question states the convention it uses: a run is
written as its length followed by its character, so XXX becomes 3X (texts use the letters A to E,
runs of 1 to 6); for sizes, one byte for each character of the text and for each count and
character of the encoded form; dictionary numbers count from 1. The CS engine
(``app.cs.compression``) gives each answer. Each template's ``recheck`` reads the text back from
the question and works it out by a second method (regular expressions for runs and pairs, a
lookup built from the dictionary sentence), so the two must agree; it also checks the working the
explanation gives. Each template's engine record says exactly what its recheck established.

No DfE subject content line covers compression, so items cite the OCR leaf by location only, as
the topic tree does for 1.3.1.
"""

import re

from app.cs import compression
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

TOPIC = "alevel-cs-ocr-1-3-1-b"
ENGINE = "services/maths/app/cs/compression"
LETTERS = "ABCDE"
MAX_RUNS = 5
WORDS = ("red", "blue", "green", "box", "cup", "bag", "on", "in", "under", "the", "big", "small")
DICT_SIZE = 5
TEXT_WORDS = 6
RLE_RULE = ("Run length encoding writes each run of one repeated character as the run's length "
            "followed by the character, so XXX becomes 3X.")
DICT_RULE = "Dictionary coding writes each word as its number in the dictionary, counting from 1."


def _note(established: str) -> str:
    return (f"Template cross-check: the CS engine ({ENGINE}) wrote the answer, and the template's "
            "recheck read the text back from the question and worked it out by a second method "
            "(regular expressions for runs and pairs, a lookup built from the dictionary "
            "sentence); the two agreed. The recheck established that "
            f"{established}")


def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


RLE_FACT = _fact("Run length encoding is lossless compression that stores each run of one "
                 "repeated value as the value and the number of times it repeats.",
                 "What does run length encoding store for each run of repeated values?")
DICT_FACT = _fact("Dictionary coding is lossless compression that replaces each occurrence of a "
                  "word with a reference to that word's entry in a dictionary.",
                  "What does dictionary coding replace each occurrence of a word with?")


def _and(words) -> str:
    words = [str(w) for w in words]
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


# ---- the question's text ----

def _rle_text(p) -> str:
    return "".join(LETTERS[p[f"c{i}"]] * p[f"n{i}"] for i in range(p["r"]))


def _dictionary(p) -> tuple[str, ...]:
    return tuple(WORDS[p[f"d{i}"]] for i in range(DICT_SIZE))


def _dict_text(p) -> str:
    words = _dictionary(p)
    return " ".join(words[p[f"w{i}"]] for i in range(TEXT_WORDS))


def _dict_sentence(words) -> str:
    return "The dictionary is " + _and(f"{i + 1} {w}" for i, w in enumerate(words)) + "."


def parse_dictionary(prompt: str) -> tuple[str, ...]:
    """The dictionary a question gives, in number order."""
    m = re.search(r"The dictionary is (.+?)\.", prompt)
    if not m:
        raise ValueError(f"the question gives no dictionary: {prompt!r}")
    entries = [e.split(" ") for e in re.split(r", | and ", m.group(1))]
    if [int(n) for n, _ in entries] != list(range(1, len(entries) + 1)):
        raise ValueError(f"the dictionary is not numbered from 1: {m.group(1)!r}")
    return tuple(w for _, w in entries)


def _numbers(numbers) -> str:
    return " ".join(str(n) for n in numbers)


# ---- second method: the recheck's own working ----

def _runs(text: str) -> list[str]:
    return [m.group(0) for m in re.finditer(r"([A-E])\1*", text)]


def _expand(encoded: str) -> list[tuple[str, str]]:
    pairs = re.findall(r"([1-9])([A-E])", encoded)
    if "".join(n + c for n, c in pairs) != encoded:
        raise ValueError(f"not digit and letter pairs: {encoded!r}")
    return [(n + c, c * int(n)) for n, c in pairs]


def _given(pattern: str, item) -> str:
    m = re.search(pattern, item["prompt"])
    if not m:
        raise ValueError(f"the question does not read as expected: {item['prompt']!r}")
    return m.group(1)


def _answer_is(item, accepted) -> list[str]:
    got = item["answer"]["accepted"]
    return [] if got == accepted else [f"answer {got[0]!r}, recomputed {accepted[0]!r}"]


def _ends(item, ending) -> list[str]:
    return ([] if item.get("explanation", "").endswith(ending)
            else ["the explanation does not end with the recomputed answer"])


def _says(item, working) -> list[str]:
    head = item.get("explanation", "").rpartition(", so ")[0]
    return [] if head == working else [f"the explanation's working {head!r}, not {working!r}"]


# ---- the templates ----

def _encoded_answers(encoded: str) -> dict:
    pairs = [encoded[i:i + 2] for i in range(0, len(encoded), 2)]
    return {"accepted": [encoded, " ".join(pairs), ", ".join(pairs)]}


def _write_rle_encode(p):
    text = _rle_text(p)
    encoded = compression.rle_encode(text)
    runs = [ch * n for n, ch in compression.runs(text)]
    return {
        "prompt": f"{RLE_RULE} Encode {text} using run length encoding.",
        "answer": _encoded_answers(encoded),
        "hint": "Split the text wherever the character changes, then count the characters in "
                "each piece.",
        "explanation": f"The runs are {_and(runs)}, so the encoded form is {encoded}."}


def _check_rle_encode(p, item):
    text = _given(r"Encode ([A-E]+) using", item)
    runs = _runs(text)
    encoded = "".join(f"{len(r)}{r[0]}" for r in runs)
    return (_says(item, f"The runs are {_and(runs)}") + _answer_is(item, _encoded_answers(encoded)[
        "accepted"]) + _ends(item, f"so the encoded form is {encoded}."))


def _write_rle_decode(p):
    encoded = compression.rle_encode(_rle_text(p))
    text = compression.rle_decode(encoded)
    pairs = [f"{n}{ch} is {ch * n}" for n, ch in compression.runs(text)]
    return {
        "prompt": f"{RLE_RULE} Decode {encoded}, which was written using run length encoding.",
        "answer": {"accepted": [text]},
        "hint": "Take the encoded form two characters at a time: a count, then the character to "
                "repeat.",
        "explanation": f"{_and(pairs)}, so the text is {text}."}


def _check_rle_decode(p, item):
    encoded = _given(r"Decode ([1-9A-E]+), which", item)
    pairs = _expand(encoded)
    text = "".join(run for _, run in pairs)
    return (_says(item, _and(f"{pair} is {run}" for pair, run in pairs))
            + _answer_is(item, [text]) + _ends(item, f"so the text is {text}."))


def _write_rle_saving(p):
    text = _rle_text(p)
    runs = [ch * n for n, ch in compression.runs(text)]
    size = compression.rle_bytes(text)
    saved = len(text) - size
    return {
        "prompt": f"{RLE_RULE} Each character of a text, and each count and each character of its "
                  f"encoded form, is stored in one byte. How many bytes are saved by encoding "
                  f"{text} using run length encoding?",
        "answer": {"accepted": [str(saved)]},
        "hint": "Work out the size before and after: one byte a character before, two bytes a run "
                "after.",
        "explanation": f"Stored as it is, the text takes {len(text)} bytes. It has {len(runs)} "
                       f"runs ({_and(runs)}), each 2 bytes when encoded, which is {size} bytes, "
                       f"so {saved} {'byte is' if saved == 1 else 'bytes are'} saved."}


def _check_rle_saving(p, item):
    text = _given(r"by encoding ([A-E]+) using", item)
    runs = _runs(text)
    size, saved = 2 * len(runs), len(text) - 2 * len(runs)
    working = (f"Stored as it is, the text takes {len(text)} bytes. It has {len(runs)} runs "
               f"({_and(runs)}), each 2 bytes when encoded, which is {size} bytes")
    return (_says(item, working) + _answer_is(item, [str(saved)])
            + _ends(item, f"so {saved} {'byte is' if saved == 1 else 'bytes are'} saved."))


def _first_seen(words) -> list[str]:
    return list(dict.fromkeys(words))


def _numbers_answers(numbers) -> dict:
    return {"accepted": [_numbers(numbers), ", ".join(map(str, numbers)),
                         ",".join(map(str, numbers))]}


def _write_dict_encode(p):
    words, text = _dictionary(p), _dict_text(p)
    numbers = compression.dict_encode(text, words)
    said = [f"{w} is {words.index(w) + 1}" for w in _first_seen(text.split())]
    return {
        "prompt": f"{DICT_RULE} {_dict_sentence(words)} Encode the text \"{text}\" using the "
                  "dictionary. Give the numbers separated by spaces.",
        "answer": _numbers_answers(numbers),
        "hint": "Look up each word of the text in turn and write down its number.",
        "explanation": f"In the dictionary, {_and(said)}, so the encoded text is {_numbers(numbers)}."}


def _check_dict_encode(p, item):
    words = parse_dictionary(item["prompt"])
    lookup = {w: i + 1 for i, w in enumerate(words)}
    text = _given(r"Encode the text \"([a-z ]+)\"", item).split()
    numbers = [lookup[w] for w in text]
    return (_says(item, "In the dictionary, " + _and(f"{w} is {lookup[w]}" for w in _first_seen(text)))
            + _answer_is(item, _numbers_answers(numbers)["accepted"])
            + _ends(item, f"so the encoded text is {_numbers(numbers)}."))


def _write_dict_decode(p):
    words, text = _dictionary(p), _dict_text(p)
    numbers = compression.dict_encode(text, words)
    decoded = compression.dict_decode(numbers, words)
    said = [f"{n} is {words[n - 1]}" for n in _first_seen(numbers)]
    return {
        "prompt": f"{DICT_RULE} {_dict_sentence(words)} Decode \"{_numbers(numbers)}\", which was "
                  "written using the dictionary.",
        "answer": {"accepted": [decoded]},
        "hint": "Look up each number in turn and write down its word.",
        "explanation": f"{_and(said)}, so the text is {decoded}."}


def _check_dict_decode(p, item):
    words = parse_dictionary(item["prompt"])
    numbers = [int(n) for n in _given(r"Decode \"([0-9 ]+)\"", item).split()]
    text = " ".join(words[n - 1] for n in numbers)
    return (_says(item, _and(f"{n} is {words[n - 1]}" for n in _first_seen(numbers)))
            + _answer_is(item, [text]) + _ends(item, f"so the text is {text}."))


ESTABLISHED = {
    "rle-encode": "the encoded form is right, and the runs the explanation lists are the text's "
                  "runs in order.",
    "rle-decode": "the decoded text is right, and each pair the explanation expands is expanded "
                  "correctly.",
    "rle-saving": "that many bytes are saved, and the run count and both sizes the explanation "
                  "gives are right.",
    "dict-encode": "the numbers are right and in order, and each word's number the explanation "
                   "gives matches the dictionary.",
    "dict-decode": "the decoded text is right, and each number's word the explanation gives "
                   "matches the dictionary.",
}


def _checked(write, recheck):
    def check(p, item):
        drawn = write(p)
        if item.get("prompt") != drawn["prompt"]:
            return ["the question is not the one these parameters draw"]
        return recheck(p, item)
    return check


def _t(slug, write, recheck, params, rules, facts, difficulty=1, seconds=90):
    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return Template(
        id=f"{TOPIC}-{slug}", version=1, topic=TOPIC, learning_point=f"{TOPIC}-lp-{slug}",
        type="short_answer", difficulty=difficulty, expected_seconds=seconds, marks=1,
        source_ref="OCR H446 specification 1.3.1(b)", citations=(sources.ocr_location(TOPIC),),
        params=tuple(params), rules=tuple(rules), write=written,
        recheck=_checked(write, recheck), engine_tool="revisionden-cs-engine",
        engine_note=_note(ESTABLISHED[slug]))


def _p(name, low, high):
    return IntParam(name, low, high)


RLE_PARAMS = ([_p("r", 3, MAX_RUNS)] + [_p(f"c{i}", 0, len(LETTERS) - 1) for i in range(MAX_RUNS)]
              + [_p(f"n{i}", 1, 6) for i in range(MAX_RUNS)])
DICT_PARAMS = ([_p(f"d{i}", 0, len(WORDS) - 1) for i in range(DICT_SIZE)]
               + [_p(f"w{i}", 0, DICT_SIZE - 1) for i in range(TEXT_WORDS)])

RUNS_SPLIT = Rule("neighbouring runs use different letters",
                  lambda p: all(p[f"c{i}"] != p[f"c{i + 1}"] for i in range(p["r"] - 1)))
SOME_REPEAT = Rule("at least one run is longer than one character",
                   lambda p: any(p[f"n{i}"] > 1 for i in range(p["r"])))
SAVES = Rule("encoding saves at least one byte",
             lambda p: sum(p[f"n{i}"] for i in range(p["r"])) > 2 * p["r"])
DISTINCT_WORDS = Rule("the dictionary's five words are different",
                      lambda p: len({p[f"d{i}"] for i in range(DICT_SIZE)}) == DICT_SIZE)
VARIED_TEXT = Rule("the text uses at least four of the words and does not start with a repeat",
                   lambda p: len({p[f"w{i}"] for i in range(TEXT_WORDS)}) >= 4
                   and p["w0"] != p["w1"])

TEMPLATES = [
    _t("rle-encode", _write_rle_encode, _check_rle_encode, RLE_PARAMS, [RUNS_SPLIT, SOME_REPEAT],
       (RLE_FACT,)),
    _t("rle-decode", _write_rle_decode, _check_rle_decode, RLE_PARAMS, [RUNS_SPLIT, SOME_REPEAT],
       (RLE_FACT,)),
    _t("rle-saving", _write_rle_saving, _check_rle_saving, RLE_PARAMS, [RUNS_SPLIT, SAVES],
       (RLE_FACT,), difficulty=2, seconds=120),
    _t("dict-encode", _write_dict_encode, _check_dict_encode, DICT_PARAMS,
       [DISTINCT_WORDS, VARIED_TEXT], (DICT_FACT,)),
    _t("dict-decode", _write_dict_decode, _check_dict_decode, DICT_PARAMS,
       [DISTINCT_WORDS, VARIED_TEXT], (DICT_FACT,)),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 1.3.1 (b)
    "cs-rle": ("rle-encode", "rle-decode", "rle-saving"),
    "cs-dict-coding": ("dict-encode", "dict-decode"),
}
