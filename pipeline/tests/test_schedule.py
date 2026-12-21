"""The longest tests first on every xdist worker (tests/schedule.py)."""

from hypothesis import given
from hypothesis import strategies as st

from .schedule import deal, shares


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
