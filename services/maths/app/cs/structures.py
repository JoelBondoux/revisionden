"""Linked lists and hash tables, OCR H446 1.4.2 (c): creating, traversing, adding to and removing
from data structures.

A linked list is a table of ``size`` places; each used place (index) holds a node, its data and a
pointer to the index of the next node, and a start pointer gives the first node; a pointer of None
(null) ends the list. A new node goes in the lowest free index; inserting in order links it after
the last node whose data comes before it. Deleting a node links the node before it to the node
after it (or moves the start pointer) and frees its place.

A hash table of ``size`` places stores each key at key MOD size; on a collision it moves on one
place at a time, wrapping round from the last place to place 0, to the next free place (linear
probing). Searching examines places in the same order until it finds the key.
"""

from dataclasses import dataclass, field


@dataclass
class LinkedList:
    nodes: dict = field(default_factory=dict)  # index -> (data, next index or None)
    start: int | None = None
    size: int = 10

    def _walk(self) -> list[int]:
        order, seen, at = [], set(), self.start
        while at is not None:
            if at in seen or at not in self.nodes:
                raise ValueError(f"the pointers do not form a list (stuck at {at})")
            seen.add(at)
            order.append(at)
            at = self.nodes[at][1]
        return order

    def traverse(self) -> list:
        """The data in list order, following the pointers from the start."""
        return [self.nodes[i][0] for i in self._walk()]

    def previous(self, data) -> int | None:
        """The index of the node whose pointer reaches ``data``'s node (None if it is first)."""
        order = self._walk()
        for k, i in enumerate(order):
            if self.nodes[i][0] == data:
                return order[k - 1] if k else None
        raise ValueError(f"{data!r} is not in the list")

    def insert_in_order(self, data) -> int:
        """Put ``data`` in the lowest free index, linked in after the last smaller item."""
        free = [i for i in range(self.size) if i not in self.nodes]
        if not free:
            raise ValueError("the table is full")
        new = free[0]
        before = None
        for i in self._walk():
            if self.nodes[i][0] < data:
                before = i
            else:
                break
        if before is None:
            self.nodes[new] = (data, self.start)
            self.start = new
        else:
            item, after = self.nodes[before]
            self.nodes[new] = (data, after)
            self.nodes[before] = (item, new)
        return new

    def delete(self, data) -> int:
        """Remove ``data``'s node; return the index it freed."""
        prev = self.previous(data)
        index = self.start if prev is None else self.nodes[prev][1]
        after = self.nodes[index][1]
        if prev is None:
            self.start = after
        else:
            self.nodes[prev] = (self.nodes[prev][0], after)
        del self.nodes[index]
        return index


def hash_insert(keys: list[int], size: int) -> list[int | None]:
    """The table after inserting ``keys`` in order with key MOD size and linear probing."""
    table: list[int | None] = [None] * size
    for key in keys:
        at = key % size
        for _ in range(size):
            if table[at] is None:
                table[at] = key
                break
            at = (at + 1) % size
        else:
            raise ValueError(f"the table is full, so {key} has no place")
    return table


def probes(table: list[int | None], key: int) -> int:
    """How many places a search for ``key`` examines, from key MOD size, until it finds it."""
    size = len(table)
    at = key % size
    for count in range(1, size + 1):
        if table[at] == key:
            return count
        if table[at] is None:
            break
        at = (at + 1) % size
    raise ValueError(f"{key} is not in the table")
