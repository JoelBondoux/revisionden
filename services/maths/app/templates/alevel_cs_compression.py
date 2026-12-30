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



# ---- more forms toward 10 families (lead 2026-12-15: topics furthest below 10 first) ----

def _pair_list(encoded: str) -> list[str]:
    return [n + c for n, c in re.findall(r"([1-9])([A-E])", encoded)]


def _student(p) -> list[str]:
    pairs = [f"{n}{ch}" for n, ch in compression.runs(_rle_text(p))]
    n, ch = int(pairs[p["bad"]][0]), pairs[p["bad"]][1]
    pairs[p["bad"]] = f"{n + 1 if p['up'] else n - 1}{ch}"
    return pairs


def _wrong_pair_explanation(runs, right, wrong, fix) -> str:
    return (f"The runs are {_and(runs)}, so the right encoding is {right}. The student wrote "
            f"{wrong} where it should be {fix}, so the wrong pair is {wrong}.")


def _write_rle_wrong_pair(p):
    text = _rle_text(p)
    right = compression.rle_encode(text)
    student = _student(p)
    wrong, fix = student[p["bad"]], _pair_list(right)[p["bad"]]
    runs = [ch * n for n, ch in compression.runs(text)]
    return {
        "prompt": f"A student encoded {text} as {''.join(student)} using run length encoding, "
                  "which writes each run of one repeated character as the run's length followed "
                  "by the character, so XXX becomes 3X. One pair of the student's encoding is "
                  "wrong. Which pair is it?",
        "answer": {"accepted": [wrong]},
        "hint": "Encode the text yourself, then compare the two encodings pair by pair.",
        "explanation": _wrong_pair_explanation(runs, right, wrong, fix)}


def _check_rle_wrong_pair(p, item):
    m = re.search(r"A student encoded ([A-E]+) as ([1-9A-E]+) using", item["prompt"])
    if not m:
        raise ValueError(f"the question does not read as expected: {item['prompt']!r}")
    text, student = m.groups()
    runs = _runs(text)
    right = "".join(f"{len(r)}{r[0]}" for r in runs)
    theirs, ours = _pair_list(student), _pair_list(right)
    if "".join(theirs) != student or len(theirs) != len(ours):
        return ["the student's encoding is not one pair for each run"]
    diffs = [i for i, (a, b) in enumerate(zip(theirs, ours)) if a != b]
    if len(diffs) != 1 or theirs.count(theirs[diffs[0]]) != 1:
        return [f"{len(diffs)} pairs differ from the right encoding, not exactly one unique pair"]
    wrong, fix = theirs[diffs[0]], ours[diffs[0]]
    expected = _wrong_pair_explanation(runs, right, wrong, fix)
    return (_answer_is(item, [wrong])
            + ([] if item.get("explanation") == expected
               else [f"the explanation is not {expected!r}"]))


SHORTER_RUNS = 3


def _shorter_text(p, k) -> str:
    return "".join(LETTERS[(p[f"l{k}"] + j) % len(LETTERS)] * p[f"m{k}{j}"]
                   for j in range(SHORTER_RUNS))


def _shorter_explanation(texts, answer) -> str:
    sizes = [f"{t} takes {len(t)} bytes" if i == 0 else f"{t} takes {len(t)}"
             for i, t in enumerate(texts)]
    return (f"Each text has {SHORTER_RUNS} runs, so takes {2 * SHORTER_RUNS} bytes once encoded. "
            f"As they are, {_and(sizes)}, so the text is {answer}.")


def _write_rle_which_shorter(p):
    texts = [_shorter_text(p, k) for k in range(3)]
    answer = next(i for i, t in enumerate(texts) if compression.rle_bytes(t) < len(t))
    return {
        "prompt": f"Three texts are to be stored using run length encoding. {RLE_RULE} Each "
                  "character of a text, and each count and each character of its encoded form, "
                  "is stored in one byte. Which text takes fewer bytes once encoded than "
                  "it does before encoding: "
                  f"{texts[0]}, {texts[1]} or {texts[2]}?",
        "options": texts,
        "answer": {"option": answer},
        "hint": "Count the runs in each text: each run takes two bytes once encoded.",
        "explanation": _shorter_explanation(texts, texts[answer])}


def _check_rle_which_shorter(p, item):
    m = re.search(r"than it does before encoding: ([A-E]+), ([A-E]+) or ([A-E]+)\?$", item["prompt"])
    if not m:
        raise ValueError(f"the question does not read as expected: {item['prompt']!r}")
    texts = list(m.groups())
    if item.get("options") != texts:
        return ["the options are not the three texts the question gives"]
    if any(len(_runs(t)) != SHORTER_RUNS for t in texts):
        return [f"not every text has {SHORTER_RUNS} runs"]
    smaller = [i for i, t in enumerate(texts) if 2 * len(_runs(t)) < len(t)]
    if len(smaller) != 1:
        return [f"{len(smaller)} texts take fewer bytes once encoded"]
    errors = ([] if item["answer"].get("option") == smaller[0]
              else ["the marked option is not the text that takes fewer bytes"])
    expected = _shorter_explanation(texts, texts[smaller[0]])
    return errors + ([] if item.get("explanation") == expected
                     else [f"the explanation is not {expected!r}"])


def _built_explanation(words, numbers) -> str:
    entries = _and(f"{i + 1} {w}" for i, w in enumerate(words))
    return (f"In order of first appearance the dictionary is {entries}, so the encoded text is "
            f"{_numbers(numbers)}.")


def _write_dict_build(p):
    text = _dict_text(p)
    words = compression.dict_build(text)
    numbers = compression.dict_encode(text, words)
    return {
        "prompt": f"A dictionary is built from the text \"{text}\" by numbering each different "
                  "word in the order it first appears, counting from 1. Encode the text using "
                  "that dictionary. Give the numbers separated by spaces.",
        "answer": _numbers_answers(numbers),
        "hint": "Go through the text from the start, giving each new word the next number.",
        "explanation": _built_explanation(words, numbers)}


def _check_dict_build(p, item):
    text = _given(r"built from the text \"([a-z ]+)\" by", item).split()
    lookup: dict[str, int] = {}
    for word in text:
        lookup.setdefault(word, len(lookup) + 1)
    numbers = [lookup[w] for w in text]
    expected = _built_explanation(list(lookup), numbers)
    return (_answer_is(item, _numbers_answers(numbers)["accepted"])
            + ([] if item.get("explanation") == expected
               else [f"the explanation is not {expected!r}"]))


def _saving_explanation(letters, words) -> str:
    saved = letters - words
    return (f"The text has {letters} letters, so it takes {letters} bytes as it is. It has "
            f"{words} words, each stored as one number, which is {words} bytes, so {saved} "
            f"{'byte is' if saved == 1 else 'bytes are'} saved.")


def _write_dict_saving(p):
    words, text = _dictionary(p), _dict_text(p)
    numbers = compression.dict_encode(text, words)
    letters = len(text.replace(" ", ""))
    return {
        "prompt": f"Dictionary coding is used to store the text \"{text}\". {DICT_RULE} "
                  f"{_dict_sentence(words)} Each letter of the text is stored in one byte and its "
                  "spaces are not stored; each number of the encoded form is stored in one byte, "
                  "and the dictionary itself is not counted. How many bytes are saved?",
        "answer": {"accepted": [str(letters - len(numbers))]},
        "hint": "Count the letters, leaving out the spaces, then count the words: each word "
                "becomes one number.",
        "explanation": _saving_explanation(letters, len(numbers))}


def _check_dict_saving(p, item):
    words = parse_dictionary(item["prompt"])
    text = _given(r"store the text \"([a-z ]+)\"\.", item).split()
    if any(w not in words for w in text):
        return ["a word of the text is not in the dictionary"]
    letters = sum(len(w) for w in text)
    return (_answer_is(item, [str(letters - len(text))])
            + ([] if item.get("explanation") == _saving_explanation(letters, len(text))
               else ["the explanation's counts are not the text's"]))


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
    "rle-wrong-pair": "exactly one pair of the student's encoding differs from the right "
                      "encoding, that pair is the answer, and the right encoding the explanation "
                      "gives is right.",
    "rle-which-shorter": "exactly one of the texts takes fewer bytes once encoded, it is the "
                         "marked option, and each size the explanation gives is right.",
    "dict-build": "the dictionary the explanation gives numbers the text's words in the order "
                  "they first appear, and the numbers are right and in order.",
    "dict-saving": "that many bytes are saved, and the letter and word counts the explanation "
                   "gives are right.",
}


def _checked(write, recheck):
    def check(p, item):
        drawn = write(p)
        if item.get("prompt") != drawn["prompt"]:
            return ["the question is not the one these parameters draw"]
        return recheck(p, item)
    return check


def _t(slug, write, recheck, params, rules, facts, difficulty=1, seconds=90, kind="short_answer"):
    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return Template(
        id=f"{TOPIC}-{slug}", version=2 if slug == "rle-which-shorter" else 1, topic=TOPIC, learning_point=f"{TOPIC}-lp-{slug}",
        type=kind, difficulty=difficulty, expected_seconds=seconds, marks=1,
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

def _wrong_pair_ok(p) -> bool:
    if p["bad"] >= p["r"] or (not p["up"] and p[f"n{p['bad']}"] == 1):
        return False
    student = _student(p)
    return student.count(student[p["bad"]]) == 1


WRONG_PAIR = Rule("the changed pair is a real run's, its count stays 1 to 9 and it appears once",
                  _wrong_pair_ok)
SHORTER_PARAMS = ([_p(f"l{k}", 0, len(LETTERS) - 1) for k in range(3)]
                  + [_p(f"m{k}{j}", 1, 4) for k in range(3) for j in range(SHORTER_RUNS)])


def _lengths(p) -> list[int]:
    return [sum(p[f"m{k}{j}"] for j in range(SHORTER_RUNS)) for k in range(3)]


ONE_SHORTER = Rule("one text clearly saves bytes and the other two clearly do not",
                   lambda p: sorted(n >= 8 for n in _lengths(p)) == [False, False, True]
                   and all(n >= 8 or n <= 5 for n in _lengths(p)))
DIFFERENT_TEXTS = Rule("the three texts are different",
                       lambda p: len({_shorter_text(p, k) for k in range(3)}) == 3)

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
    _t("rle-wrong-pair", _write_rle_wrong_pair, _check_rle_wrong_pair,
       RLE_PARAMS + [_p("bad", 0, MAX_RUNS - 1), _p("up", 0, 1)],
       [RUNS_SPLIT, SOME_REPEAT, WRONG_PAIR], (RLE_FACT,), difficulty=2, seconds=120),
    _t("rle-which-shorter", _write_rle_which_shorter, _check_rle_which_shorter, SHORTER_PARAMS,
       [ONE_SHORTER, DIFFERENT_TEXTS], (RLE_FACT,), difficulty=2, seconds=120,
       kind="multiple_choice"),
    _t("dict-build", _write_dict_build, _check_dict_build, DICT_PARAMS,
       [DISTINCT_WORDS, VARIED_TEXT], (DICT_FACT,), difficulty=2, seconds=120),
    _t("dict-saving", _write_dict_saving, _check_dict_saving, DICT_PARAMS,
       [DISTINCT_WORDS, VARIED_TEXT], (DICT_FACT,), difficulty=2, seconds=120),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 1.3.1 (b)
    "cs-rle": ("rle-encode", "rle-decode", "rle-saving"),
    "cs-dict-coding": ("dict-encode", "dict-decode"),
    "cs-rle-wrong-pair": ("rle-wrong-pair",),
    "cs-rle-which-shorter": ("rle-which-shorter",),
    "cs-dict-build": ("dict-build",),
    "cs-dict-saving": ("dict-saving",),
}
