"""Compression, OCR H446 1.3.1 (b): run length encoding and dictionary coding.

Run length encoding writes each run of one repeated character as the run's length (one digit, 1 to
9) followed by the character, so XXX is 3X; stored with one byte for each count and each
character, an encoded run takes two bytes. Dictionary coding writes each word of a text as its
number in a given dictionary, counting from 1.
"""

MAX_RUN = 9


def runs(text: str) -> list[tuple[int, str]]:
    """The runs of ``text``, in order, as (length, character)."""
    if not text:
        raise ValueError("there is no text to encode")
    out: list[tuple[int, str]] = []
    for ch in text:
        if out and out[-1][1] == ch:
            out[-1] = (out[-1][0] + 1, ch)
        else:
            out.append((1, ch))
    return out


def rle_encode(text: str) -> str:
    """``text`` run length encoded: each run as its length then its character."""
    pairs = runs(text)
    if any(n > MAX_RUN for n, _ in pairs):
        raise ValueError(f"a run is longer than {MAX_RUN}, so its count would need two digits")
    return "".join(f"{n}{ch}" for n, ch in pairs)


def rle_decode(encoded: str) -> str:
    """The text that ``encoded`` (digit, character pairs) stands for."""
    if not encoded or len(encoded) % 2:
        raise ValueError(f"not digit and character pairs: {encoded!r}")
    out = []
    for i in range(0, len(encoded), 2):
        count, ch = encoded[i], encoded[i + 1]
        if count not in "123456789" or ch.isdigit():
            raise ValueError(f"not digit and character pairs: {encoded!r}")
        out.append(ch * int(count))
    return "".join(out)


def rle_bytes(text: str) -> int:
    """Bytes the run length encoded form of ``text`` takes: one per count, one per character."""
    return 2 * len(runs(text))


def dict_encode(text: str, dictionary: tuple[str, ...]) -> list[int]:
    """Each word of ``text`` as its number in ``dictionary``, counting from 1."""
    numbers = []
    for word in text.split():
        if word not in dictionary:
            raise ValueError(f"{word!r} is not in the dictionary")
        numbers.append(dictionary.index(word) + 1)
    return numbers


def dict_decode(numbers: list[int], dictionary: tuple[str, ...]) -> str:
    """The text the dictionary numbers stand for, words separated by single spaces."""
    if not numbers or any(not 1 <= n <= len(dictionary) for n in numbers):
        raise ValueError(f"not all numbers are in the dictionary: {numbers!r}")
    return " ".join(dictionary[n - 1] for n in numbers)


def dict_build(text: str) -> tuple[str, ...]:
    """A dictionary built from ``text``: its different words in the order they first appear."""
    words = text.split()
    if not words:
        raise ValueError("there is no text to build a dictionary from")
    return tuple(dict.fromkeys(words))
