"""Linked lists and hash tables (app.cs.structures), OCR H446 1.4.2 (c): creating, traversing,
adding to and removing from data structures.

A linked list is a table of nodes, each holding data and a pointer to the next node's index, with a
start pointer; a pointer of null (None) ends the list. A new node goes in the lowest free index. A
hash table stores each key at key MOD size, and on a collision moves on one place at a time
(wrapping round) to the next free place (linear probing).
"""

import pytest

from app.cs import structures
from app.cs.structures import LinkedList

# Index: data, next. Order from start 2: Bee (2) -> Cat (0) -> Dog (3) -> Fox (1).
NODES = {0: ("Cat", 3), 1: ("Fox", None), 2: ("Bee", 0), 3: ("Dog", 1)}
SIZE = 6


def _list():
    return LinkedList(dict(NODES), start=2, size=SIZE)


def test_traversal_follows_the_pointers_from_the_start():
    assert _list().traverse() == ["Bee", "Cat", "Dog", "Fox"]


def test_an_empty_list_traverses_to_nothing():
    assert LinkedList({}, start=None, size=SIZE).traverse() == []


def test_a_loop_in_the_pointers_is_refused():
    with pytest.raises(ValueError):
        LinkedList({0: ("A", 1), 1: ("B", 0)}, start=0, size=SIZE).traverse()


def test_inserting_in_order_uses_the_lowest_free_index_and_links_it_in():
    ll = _list()
    index = ll.insert_in_order("Eel")
    assert index == 4
    assert ll.traverse() == ["Bee", "Cat", "Dog", "Eel", "Fox"]
    assert ll.nodes[3] == ("Dog", 4) and ll.nodes[4] == ("Eel", 1)


def test_inserting_before_the_first_node_moves_the_start_pointer():
    ll = _list()
    index = ll.insert_in_order("Ant")
    assert ll.start == index == 4 and ll.nodes[4] == ("Ant", 2)


def test_inserting_into_a_full_table_is_refused():
    ll = LinkedList({i: (chr(65 + i), i + 1 if i < 2 else None) for i in range(3)}, start=0, size=3)
    with pytest.raises(ValueError):
        ll.insert_in_order("Z")


def test_deleting_links_the_previous_node_past_the_removed_one():
    ll = _list()
    ll.delete("Dog")
    assert ll.traverse() == ["Bee", "Cat", "Fox"]
    assert ll.nodes[0] == ("Cat", 1) and 3 not in ll.nodes


def test_deleting_the_first_node_moves_the_start_pointer():
    ll = _list()
    ll.delete("Bee")
    assert ll.start == 0 and ll.traverse() == ["Cat", "Dog", "Fox"]


def test_deleting_an_item_not_in_the_list_is_refused():
    with pytest.raises(ValueError):
        _list().delete("Yak")


def test_the_previous_node_is_the_one_whose_pointer_reaches_an_item():
    assert _list().previous("Dog") == 0
    assert _list().previous("Bee") is None


def test_hash_insert_places_each_key_at_key_mod_size():
    table = structures.hash_insert([15, 23, 12], 7)
    assert table == [None, 15, 23, None, None, 12, None]


def test_a_collision_moves_on_to_the_next_free_place_and_wraps_round():
    table = structures.hash_insert([20, 13, 6, 27], 7)  # all hash to 6
    assert table == [13, 6, 27, None, None, None, 20]


def test_a_full_hash_table_refuses_another_key():
    with pytest.raises(ValueError):
        structures.hash_insert([1, 2, 3, 4], 3)


def test_searching_counts_the_places_examined_until_the_key_is_found():
    table = structures.hash_insert([20, 13, 6, 27], 7)
    assert structures.probes(table, 20) == 1
    assert structures.probes(table, 13) == 2
    assert structures.probes(table, 27) == 4


def test_searching_for_a_missing_key_is_refused():
    with pytest.raises(ValueError):
        structures.probes(structures.hash_insert([20], 7), 13)
