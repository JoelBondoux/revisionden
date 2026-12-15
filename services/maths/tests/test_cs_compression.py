"""Compression (app.cs.compression), OCR H446 1.3.1 (b): run length encoding and dictionary coding.

Run length encoding writes each run of one repeated character as the run's length followed by the
character, so XXX is 3X. Dictionary coding writes each word as its number in a given dictionary.
"""

import pytest

from app.cs import compression


def test_runs_split_text_into_runs_of_one_repeated_character():
    assert compression.runs("AAAABBBCCD") == [(4, "A"), (3, "B"), (2, "C"), (1, "D")]
    assert compression.runs("ABA") == [(1, "A"), (1, "B"), (1, "A")]


def test_run_length_encoding_writes_each_run_as_its_length_then_its_character():
    assert compression.rle_encode("AAAABBBCCD") == "4A3B2C1D"
    assert compression.rle_encode("WWBWW") == "2W1B2W"


def test_run_length_decoding_expands_each_pair():
    assert compression.rle_decode("4A3B2C1D") == "AAAABBBCCD"
    assert compression.rle_decode("2W1B2W") == "WWBWW"


def test_decoding_undoes_encoding():
    for text in ("A", "AB", "AAB", "ABBBBBBBBB", "CCCCAAD"):
        assert compression.rle_decode(compression.rle_encode(text)) == text


def test_a_run_longer_than_nine_is_refused_because_its_count_would_be_two_digits():
    with pytest.raises(ValueError):
        compression.rle_encode("A" * 10)


def test_decoding_refuses_text_that_is_not_digit_character_pairs():
    for bad in ("", "A4", "44", "4AB", "0A"):
        with pytest.raises(ValueError):
            compression.rle_decode(bad)


def test_the_encoded_size_is_two_bytes_a_run():
    assert compression.rle_bytes("AAAABBBCCD") == 8
    assert compression.rle_bytes("ABC") == 6


def test_empty_text_is_refused():
    with pytest.raises(ValueError):
        compression.runs("")


DICTIONARY = ("red", "box", "on", "the", "mat")


def test_dictionary_encoding_writes_each_word_as_its_number_counting_from_one():
    assert compression.dict_encode("the red box on the mat", DICTIONARY) == [4, 1, 2, 3, 4, 5]


def test_dictionary_decoding_writes_each_number_as_its_word():
    assert compression.dict_decode([4, 1, 2, 3, 4, 5], DICTIONARY) == "the red box on the mat"


def test_a_word_missing_from_the_dictionary_is_refused():
    with pytest.raises(ValueError):
        compression.dict_encode("the blue box", DICTIONARY)


def test_a_number_outside_the_dictionary_is_refused():
    for bad in ([0], [6], []):
        with pytest.raises(ValueError):
            compression.dict_decode(bad, DICTIONARY)


def test_a_dictionary_built_from_a_text_numbers_its_words_in_the_order_they_first_appear():
    assert compression.dict_build("the red box on the red mat") == ("the", "red", "box", "on",
                                                                    "mat")


def test_building_a_dictionary_from_no_text_is_refused():
    with pytest.raises(ValueError):
        compression.dict_build("  ")
