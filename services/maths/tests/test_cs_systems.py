"""Computer Science engine: process scheduling and SQL (OCR H446 1.2.1 (d) and 1.3.2 (d)).

Every expected value is worked by hand.
"""
import pytest

from app.cs import systems

JOBS = [("A", 3), ("B", 5), ("C", 2)]


def test_first_come_first_served_runs_in_list_order():
    run = systems.first_come_first_served(JOBS)
    assert run.order == ["A", "B", "C"]
    assert run.finish == {"A": 3, "B": 8, "C": 10}
    assert run.waiting == {"A": 0, "B": 3, "C": 8}


def test_shortest_job_first_runs_the_shortest_waiting_job_next():
    run = systems.shortest_job_first([("A", 6), ("B", 2), ("C", 8), ("D", 3)])
    assert run.order == ["B", "D", "A", "C"]
    assert run.finish == {"B": 2, "D": 5, "A": 11, "C": 19}
    assert run.waiting == {"B": 0, "D": 2, "A": 5, "C": 11}


def test_shortest_job_first_breaks_a_tie_by_list_order():
    assert systems.shortest_job_first([("A", 4), ("B", 2), ("C", 2)]).order == ["B", "C", "A"]


def test_round_robin_gives_each_job_one_time_slice_in_turn():
    run = systems.round_robin([("A", 5), ("B", 3), ("C", 1)], 2)
    assert run.slices == [("A", 0, 2), ("B", 2, 4), ("C", 4, 5), ("A", 5, 7), ("B", 7, 8),
                          ("A", 8, 9)]
    assert run.order == ["C", "B", "A"]
    assert run.finish == {"C": 5, "B": 8, "A": 9}
    assert run.waiting == {"A": 4, "B": 5, "C": 4}


def test_round_robin_with_a_long_slice_is_first_come_first_served():
    run = systems.round_robin(JOBS, 10)
    assert run.finish == systems.first_come_first_served(JOBS).finish


def test_a_job_needs_a_name_and_a_positive_time():
    with pytest.raises(ValueError):
        systems.first_come_first_served([("A", 0)])
    with pytest.raises(ValueError):
        systems.round_robin([("A", 2), ("A", 3)], 2)


PRODUCT = (["ProductID", "Name", "Price", "SupplierID"],
           [(1, "Pen", 120, 2), (2, "Ruler", 80, 1), (3, "Glue", 150, 2), (4, "Card", 60, 3)])
SUPPLIER = (["SupplierID", "Town"], [(1, "Northby"), (2, "Eastwick"), (3, "Westford")])
TABLES = {"Product": PRODUCT, "Supplier": SUPPLIER}


def test_a_select_returns_the_matching_records():
    rows = systems.run_sql(TABLES, "SELECT Name FROM Product WHERE Price > 100 AND SupplierID = 2")
    assert sorted(rows) == [("Glue",), ("Pen",)]


def test_a_join_matches_records_on_the_named_fields():
    rows = systems.run_sql(
        TABLES, "SELECT Supplier.Town FROM Product JOIN Supplier ON "
        "Product.SupplierID = Supplier.SupplierID WHERE Product.ProductID = 4")
    assert rows == [("Westford",)]


def test_a_delete_reports_the_records_left_in_the_table():
    assert systems.records_after(TABLES, "DELETE FROM Product WHERE Price < 100", "Product") == 2


def test_the_tables_are_not_changed_by_running_a_query():
    systems.records_after(TABLES, "DELETE FROM Product WHERE Price < 1000", "Product")
    assert len(TABLES["Product"][1]) == 4


# --- assumptions table (lead, 2026-12-08): the work is bounded, and non-numbers are refused ---

@pytest.mark.parametrize("time", [2.5, True, "3", None, float("nan")])
def test_a_job_time_that_is_not_a_whole_number_is_refused(time):
    with pytest.raises(ValueError):
        systems.first_come_first_served([("A", time)])


@pytest.mark.parametrize("q", [0, 1.5, True, "2", None])
def test_a_time_slice_that_is_not_a_positive_whole_number_is_refused(q):
    with pytest.raises(ValueError):
        systems.round_robin(JOBS, q)


def test_scheduling_work_is_bounded():
    with pytest.raises(ValueError):
        systems.round_robin([(f"J{i}", 1) for i in range(systems.MAX_JOBS + 1)], 1)
    with pytest.raises(ValueError):
        systems.round_robin([("A", systems.MAX_TIME + 1)], 1)
    with pytest.raises(ValueError):
        systems.round_robin([("A", 2)], systems.MAX_TIME + 1)
    biggest = [(f"J{i}", systems.MAX_TIME) for i in range(systems.MAX_JOBS)]
    run = systems.round_robin(biggest, 1)
    assert run.finish[f"J{systems.MAX_JOBS - 1}"] == systems.MAX_JOBS * systems.MAX_TIME


@pytest.mark.parametrize("value", [1.5, True, None, float("nan"), b"x"])
def test_a_table_value_that_is_not_a_whole_number_or_text_is_refused(value):
    with pytest.raises(ValueError):
        systems.run_sql({"T": (["X"], [(value,)])}, "SELECT X FROM T")


def test_table_size_is_bounded():
    rows = [(i,) for i in range(systems.MAX_ROWS + 1)]
    with pytest.raises(ValueError):
        systems.run_sql({"T": (["X"], rows)}, "SELECT X FROM T")
    with pytest.raises(ValueError):
        systems.run_sql({"T": (["X", "Y"], [(1,)])}, "SELECT X FROM T")


def test_only_one_statement_of_the_expected_kind_runs():
    for query in ["DELETE FROM Product", "SELECT 1; DELETE FROM Product",
                  "ATTACH DATABASE ':memory:' AS other", "PRAGMA table_info(Product)",
                  "WITH x AS (SELECT 1) DELETE FROM Product"]:
        with pytest.raises(ValueError):
            systems.run_sql(TABLES, query)
    for statement in ["SELECT * FROM Product", "DROP TABLE Product",
                      "DELETE FROM Product; DELETE FROM Supplier"]:
        with pytest.raises(ValueError):
            systems.records_after(TABLES, statement, "Product")


def test_sql_work_is_bounded():
    endless = ("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n) "
               "SELECT count(*) FROM n")
    with pytest.raises(ValueError):
        systems.run_sql(TABLES, endless)
    with pytest.raises(ValueError):
        systems.run_sql(TABLES, "SELECT length(zeroblob(100000000))")
    with pytest.raises(ValueError):
        systems.run_sql(TABLES, "SELECT Name FROM Product WHERE " + "Price > 1 AND " * 400 + "1")
