"""Tests for custom_components.echeances.store — HA Store wrapper."""

from __future__ import annotations

from datetime import date, datetime, timezone

import pytest
from freezegun import freeze_time

from custom_components.echeances.models import Recurrence
from custom_components.echeances.store import EcheancesStore


@pytest.fixture
async def store(hass):
    """A fresh, loaded EcheancesStore for each test."""
    s = EcheancesStore(hass)
    await s.async_load()
    return s


# ---------- Load / list ------------------------------------------------------


class TestLoad:
    async def test_empty_store(self, store: EcheancesStore) -> None:
        assert await store.async_list() == []

    async def test_reload_preserves_data(self, hass) -> None:
        """Data persists across a fresh EcheancesStore instance (same hass)."""
        s1 = EcheancesStore(hass)
        await s1.async_load()
        await s1.async_add(name="X", due_date=date(2026, 5, 1))

        s2 = EcheancesStore(hass)
        await s2.async_load()
        items = await s2.async_list()
        assert len(items) == 1
        assert items[0].name == "X"


# ---------- Add --------------------------------------------------------------


class TestAdd:
    @freeze_time("2026-11-28T14:02:11+00:00")
    async def test_generates_uuid_and_timestamps(self, store: EcheancesStore) -> None:
        e = await store.async_add(name="X", due_date=date(2026, 5, 1))
        assert len(e.id) == 36  # UUID4 string length (8-4-4-4-12)
        assert e.created_at == datetime(2026, 11, 28, 14, 2, 11, tzinfo=timezone.utc)
        assert e.updated_at == e.created_at

    async def test_returns_full_record(self, store: EcheancesStore) -> None:
        e = await store.async_add(
            name="Assurance",
            due_date=date(2026, 5, 1),
            category="Assurance",
            amount=420.5,
            note="hello",
            recurrence=Recurrence(1, "years"),
        )
        assert e.name == "Assurance"
        assert e.category == "Assurance"
        assert e.amount == 420.5
        assert e.recurrence == Recurrence(1, "years")

    async def test_minimal_add(self, store: EcheancesStore) -> None:
        e = await store.async_add(name="One-shot", due_date=date(2026, 6, 1))
        assert e.recurrence is None
        assert e.amount is None
        assert e.category is None

    async def test_multiple_ids_are_unique(self, store: EcheancesStore) -> None:
        a = await store.async_add(name="A", due_date=date(2026, 1, 1))
        b = await store.async_add(name="B", due_date=date(2026, 2, 1))
        assert a.id != b.id


# ---------- List -------------------------------------------------------------


class TestList:
    async def test_sorted_by_due_date(self, store: EcheancesStore) -> None:
        await store.async_add(name="Third", due_date=date(2027, 3, 1))
        await store.async_add(name="First", due_date=date(2027, 1, 1))
        await store.async_add(name="Second", due_date=date(2027, 2, 1))
        names = [e.name for e in await store.async_list()]
        assert names == ["First", "Second", "Third"]


# ---------- Get --------------------------------------------------------------


class TestGet:
    async def test_existing(self, store: EcheancesStore) -> None:
        added = await store.async_add(name="X", due_date=date(2026, 5, 1))
        got = await store.async_get(added.id)
        assert got == added

    async def test_missing_returns_none(self, store: EcheancesStore) -> None:
        assert await store.async_get("nonexistent-uuid") is None


# ---------- Update -----------------------------------------------------------


class TestUpdate:
    async def test_patches_only_given_fields(self, store: EcheancesStore) -> None:
        e = await store.async_add(
            name="old", due_date=date(2026, 5, 1), amount=10.0, note="original"
        )
        updated = await store.async_update(e.id, name="new")
        assert updated.name == "new"
        assert updated.due_date == date(2026, 5, 1)  # unchanged
        assert updated.amount == 10.0  # unchanged
        assert updated.note == "original"  # unchanged

    async def test_can_clear_optional_field(self, store: EcheancesStore) -> None:
        """Passing None explicitly clears an optional field."""
        e = await store.async_add(name="x", due_date=date(2026, 5, 1), amount=10.0)
        updated = await store.async_update(e.id, amount=None)
        assert updated.amount is None

    async def test_bumps_updated_at(self, store: EcheancesStore) -> None:
        with freeze_time("2026-01-01T10:00:00+00:00"):
            e = await store.async_add(name="x", due_date=date(2026, 5, 1))
        with freeze_time("2026-01-02T10:00:00+00:00"):
            updated = await store.async_update(e.id, name="y")
        assert updated.updated_at > e.updated_at
        assert updated.created_at == e.created_at  # unchanged

    async def test_missing_raises(self, store: EcheancesStore) -> None:
        with pytest.raises(LookupError):
            await store.async_update("nonexistent-uuid", name="x")

    async def test_set_recurrence(self, store: EcheancesStore) -> None:
        e = await store.async_add(name="x", due_date=date(2026, 5, 1))
        assert e.recurrence is None
        updated = await store.async_update(e.id, recurrence=Recurrence(1, "years"))
        assert updated.recurrence == Recurrence(1, "years")


# ---------- Delete -----------------------------------------------------------


class TestDelete:
    async def test_removes(self, store: EcheancesStore) -> None:
        e = await store.async_add(name="x", due_date=date(2026, 5, 1))
        assert await store.async_delete(e.id) is True
        assert await store.async_get(e.id) is None
        assert await store.async_list() == []

    async def test_missing_returns_false(self, store: EcheancesStore) -> None:
        assert await store.async_delete("nonexistent-uuid") is False


# ---------- Renew ------------------------------------------------------------


class TestRenew:
    async def test_advances_due_date_by_recurrence(self, store: EcheancesStore) -> None:
        e = await store.async_add(
            name="CT",
            due_date=date(2026, 5, 15),
            recurrence=Recurrence(2, "years"),
        )
        renewed = await store.async_renew(e.id)
        assert renewed.due_date == date(2028, 5, 15)

    async def test_non_recurrent_raises(self, store: EcheancesStore) -> None:
        e = await store.async_add(name="x", due_date=date(2026, 5, 15))
        with pytest.raises(ValueError, match="not recurrent"):
            await store.async_renew(e.id)

    async def test_missing_raises(self, store: EcheancesStore) -> None:
        with pytest.raises(LookupError):
            await store.async_renew("nonexistent-uuid")

    async def test_multiple_renewals_chain(self, store: EcheancesStore) -> None:
        e = await store.async_add(
            name="mutuelle",
            due_date=date(2026, 12, 31),
            recurrence=Recurrence(1, "years"),
        )
        await store.async_renew(e.id)
        final = await store.async_renew(e.id)
        assert final.due_date == date(2028, 12, 31)


# ---------- Snooze -----------------------------------------------------------


class TestSnooze:
    async def test_advances_due_date_by_n_days(self, store: EcheancesStore) -> None:
        e = await store.async_add(name="x", due_date=date(2026, 5, 1))
        snoozed = await store.async_snooze(e.id, days=7)
        assert snoozed.due_date == date(2026, 5, 8)

    async def test_default_7_days(self, store: EcheancesStore) -> None:
        e = await store.async_add(name="x", due_date=date(2026, 5, 1))
        snoozed = await store.async_snooze(e.id)
        assert snoozed.due_date == date(2026, 5, 8)

    async def test_works_without_recurrence(self, store: EcheancesStore) -> None:
        """Unlike renew, snooze does NOT require recurrence."""
        e = await store.async_add(name="x", due_date=date(2026, 5, 1))
        snoozed = await store.async_snooze(e.id, days=14)
        assert snoozed.due_date == date(2026, 5, 15)

    async def test_missing_raises(self, store: EcheancesStore) -> None:
        with pytest.raises(LookupError):
            await store.async_snooze("nonexistent-uuid")
