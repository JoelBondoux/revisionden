"""The SQL runner (app.cs.sql), OCR H446 1.3.2 (d): Python's built-in sqlite3, in memory, on a
table built for each question, with only reading (and DELETE where a question needs it) allowed."""

import pytest

from app.cs import sql
from app.cs.sql import Table

PRODUCT = Table("Product", ("ProductID", "Item", "Category", "Price", "Stock"), (
    (1, "Pen", "stationery", 120, 40),
    (2, "Glue", "craft", 250, 0),
    (3, "Ruler", "stationery", 90, 15),
    (4, "Paint", "craft", 400, 8),
))
SUPPLIER = Table("Supplier", ("SupplierID", "Town"), ((1, "Leeds"), (2, "Hull")))


def test_a_select_returns_the_matching_rows_in_table_order():
    rows = sql.select([PRODUCT], "SELECT Item\nFROM Product\nWHERE Category = 'stationery';")
    assert rows == [("Pen",), ("Ruler",)]


def test_and_or_and_like_behave_as_in_sql():
    assert sql.select([PRODUCT], "SELECT Item FROM Product WHERE Price > 100 AND Stock > 5;") \
        == [("Pen",), ("Paint",)]
    assert sql.select([PRODUCT], "SELECT Item FROM Product WHERE Stock = 0 OR Price < 100;") \
        == [("Glue",), ("Ruler",)]
    assert sql.select([PRODUCT], "SELECT Item FROM Product WHERE Item LIKE 'P%';") \
        == [("Pen",), ("Paint",)]


def test_a_join_returns_rows_in_the_order_of_the_first_table():
    stocked = Table("Stocked", ("ProductID", "SupplierID"), ((3, 1), (1, 2), (4, 1)))
    rows = sql.select([PRODUCT, SUPPLIER, stocked],
                      "SELECT Product.Item FROM Product\n"
                      "INNER JOIN Stocked ON Product.ProductID = Stocked.ProductID\n"
                      "INNER JOIN Supplier ON Stocked.SupplierID = Supplier.SupplierID\n"
                      "WHERE Supplier.Town = 'Leeds';")
    assert rows == [("Ruler",), ("Paint",)]


def test_a_delete_reports_the_rows_left():
    left = sql.delete([PRODUCT], "DELETE FROM Product\nWHERE Stock < 10;", "Product")
    assert left == [(1, "Pen", "stationery", 120, 40), (3, "Ruler", "stationery", 90, 15)]


@pytest.mark.parametrize("query", [
    "SELECT Item FROM Product; DROP TABLE Product;",
    "DROP TABLE Product;",
    "ATTACH DATABASE 'x.db' AS x;",
    "PRAGMA table_info(Product);",
    "INSERT INTO Product VALUES (5, 'Ink', 'craft', 300, 2);",
])
def test_anything_but_one_select_is_refused(query):
    with pytest.raises(ValueError):
        sql.select([PRODUCT], query)


def test_a_delete_may_only_delete_from_its_named_table():
    with pytest.raises(ValueError):
        sql.delete([PRODUCT], "SELECT Item FROM Product;", "Product")
    with pytest.raises(ValueError):
        sql.delete([PRODUCT, SUPPLIER], "DELETE FROM Supplier;", "Product")


def test_a_table_with_rows_of_the_wrong_length_is_refused():
    with pytest.raises(ValueError):
        sql.select([Table("T", ("A", "B"), ((1,),))], "SELECT A FROM T;")
