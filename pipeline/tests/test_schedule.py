"""The longest tests first on every xdist worker, and the suite split between CI's runners
(tests/schedule.py)."""

import pytest
from hypothesis import given
from hypothesis import strategies as st

from .schedule import UNKNOWN, committed, deal, shard_of, shares, split


def test_shares_are_worksteal_s_split() -> None:
    assert shares(10, 4) == [2, 2, 3, 3]
    assert shares(3, 4) == [0, 1, 1, 1]
    assert sum(shares(7127, 4)) == 7127


def test_each_share_starts_with_its_part_of_the_long_tests() -> None:
    ids = [f"t{i}" for i in range(12)]
    # Collection order puts the four long tests together, as test_gate_builder.py did.
    times = {"t4": 90.0, "t5": 80.0, "t6": 70.0, "t7": 60.0}
    order = deal(ids, times, 4)
    heads = [ids[order[k * 3]] for k in range(4)]
    assert sorted(heads) == ["t4", "t5", "t6", "t7"]
    # The short tests keep collection order within a share.
    for k in range(4):
        rest = order[k * 3 + 1 : k * 3 + 3]
        assert rest == sorted(rest)


def test_without_times_the_order_is_collection_order() -> None:
    ids = [f"t{i}" for i in range(9)]
    assert deal(ids, {}, 4) == list(range(9))


@given(
    st.lists(st.floats(min_value=0, max_value=100), min_size=0, max_size=60),
    st.integers(min_value=1, max_value=8),
)
def test_a_deal_is_a_permutation_in_worksteal_s_shares(
    durations: list[float], workers: int
) -> None:
    ids = [f"t{i}" for i in range(len(durations))]
    order = deal(ids, dict(zip(ids, durations, strict=True)), workers)
    assert sorted(order) == list(range(len(ids)))
    # No share holds more time than the lightest one plus the longest test (greedy's bound).
    sizes, start = shares(len(ids), workers), 0
    loads: list[float] = []
    for n in sizes:
        loads.append(sum(durations[i] for i in order[start : start + n]))
        start += n
    if durations and all(sizes):
        assert max(loads) - min(loads) <= max(durations) + 1e-9


def test_the_long_tests_are_dealt_to_the_lighter_runner() -> None:
    ids = ["a", "b", "c", "d", "e"]
    times = {"a": 100.0, "b": 60.0, "c": 50.0, "d": 10.0}
    # a to 1; b to 2; c to 2 (60 < 100); d to 1 (100 < 110); e, unknown, to 1 (110 each: the first).
    assert split(ids, times, 2) == [[0, 3, 4], [1, 2]]


def test_unknown_tests_alternate_and_each_runner_keeps_collection_order() -> None:
    ids = [f"t{i}" for i in range(6)]
    assert split(ids, {}, 2) == [[0, 2, 4], [1, 3, 5]]
    assert UNKNOWN < 1.0  # under every time durations.json keeps


@given(
    st.lists(st.text(min_size=1, max_size=6), unique=True, max_size=60),
    st.dictionaries(st.text(min_size=1, max_size=6), st.floats(0.0, 500.0), max_size=30),
    st.integers(1, 5),
)
def test_every_test_runs_on_exactly_one_runner(
    ids: list[str], times: dict[str, float], count: int
) -> None:
    runners = split(ids, times, count)
    assert len(runners) == count
    assert sorted(i for r in runners for i in r) == list(range(len(ids)))
    # Every runner computes the same split, whatever order it collected in.
    order = list(reversed(ids))
    again = split(order, times, count)
    names = [sorted(ids[i] for i in r) for r in runners]
    assert [sorted(order[i] for i in r) for r in again] == names


def test_a_shard_is_k_of_n() -> None:
    assert shard_of("2/2") == (2, 2)
    for bad in ("0/2", "3/2", "x/2"):
        with pytest.raises(ValueError):
            shard_of(bad)


def test_the_committed_times_name_tests_and_skip_the_short_ones() -> None:
    times = committed()
    assert times and all(k.startswith("tests/") and "::" in k for k in times)
    assert min(times.values()) >= 1.0
