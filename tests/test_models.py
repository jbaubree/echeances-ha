"""Tests for custom_components.echeances.models — pure logic, no HA, no Store."""

from __future__ import annotations

import dataclasses
from datetime import date, datetime, timezone

import pytest

from custom_components.echeances.models import (
    Echeance,
    Recurrence,
    compute_next_date,
    echeance_from_dict,
    echeance_to_dict,
)


# ---------- Recurrence ---------------------------------------------------------


class TestRecurrence:
    def test_valid_years(self) -> None:
        r = Recurrence(value=2, unit="years")
        assert r.value == 2
        assert r.unit == "years"

    def test_valid_months(self) -> None:
        r = Recurrence(value=6, unit="months")
        assert r.unit == "months"

    def test_rejects_invalid_unit(self) -> None:
        with pytest.raises(ValueError, match="unit must be"):
            Recurrence(value=1, unit="weeks")

    def test_rejects_zero_value(self) -> None:
        with pytest.raises(ValueError, match="value must be positive"):
            Recurrence(value=0, unit="months")

    def test_rejects_negative_value(self) -> None:
        with pytest.raises(ValueError, match="value must be positive"):
            Recurrence(value=-1, unit="years")

    def test_is_frozen(self) -> None:
        r = Recurrence(value=1, unit="years")
        with pytest.raises(dataclasses.FrozenInstanceError):
            r.value = 2  # type: ignore[misc]


# ---------- compute_next_date -------------------------------------------------


class TestComputeNextDate:
    def test_years(self) -> None:
        assert compute_next_date(date(2026, 5, 15), Recurrence(2, "years")) == date(2028, 5, 15)

    def test_months(self) -> None:
        assert compute_next_date(date(2026, 3, 15), Recurrence(6, "months")) == date(2026, 9, 15)

    def test_months_crossing_year(self) -> None:
        assert compute_next_date(date(2026, 10, 15), Recurrence(6, "months")) == date(2027, 4, 15)

    def test_month_end_clamp(self) -> None:
        """31 January + 1 month must clamp to 28/29 February (dateutil relativedelta)."""
        assert compute_next_date(date(2026, 1, 31), Recurrence(1, "months")) == date(2026, 2, 28)

    def test_feb_29_leap_year(self) -> None:
        """29 Feb (leap) + 1 year must clamp to 28 Feb (non-leap)."""
        assert compute_next_date(date(2024, 2, 29), Recurrence(1, "years")) == date(2025, 2, 28)


# ---------- Echeance ----------------------------------------------------------


_NOW = datetime(2026, 11, 28, 14, 2, 11, tzinfo=timezone.utc)


def _make_echeance(**overrides) -> Echeance:
    defaults = {
        "id": "00000000-0000-0000-0000-000000000001",
        "name": "Assurance voiture",
        "category": "Assurance",
        "due_date": date(2026, 3, 15),
        "amount": 420.50,
        "note": "Prélèvement le 15",
        "recurrence": Recurrence(1, "years"),
        "created_at": _NOW,
        "updated_at": _NOW,
    }
    defaults.update(overrides)
    return Echeance(**defaults)


class TestEcheance:
    def test_is_frozen(self) -> None:
        e = _make_echeance()
        with pytest.raises(dataclasses.FrozenInstanceError):
            e.name = "nouvelle valeur"  # type: ignore[misc]

    def test_minimal_fields(self) -> None:
        """An Echeance can hold None for all optional fields."""
        e = _make_echeance(
            category=None, amount=None, note=None, recurrence=None
        )
        assert e.name == "Assurance voiture"
        assert e.recurrence is None


# ---------- Serialization round-trip ------------------------------------------


class TestSerialization:
    def test_round_trip_with_recurrence(self) -> None:
        original = _make_echeance()
        restored = echeance_from_dict(echeance_to_dict(original))
        assert restored == original

    def test_round_trip_minimal(self) -> None:
        original = _make_echeance(
            category=None, amount=None, note=None, recurrence=None
        )
        restored = echeance_from_dict(echeance_to_dict(original))
        assert restored == original

    def test_to_dict_shape(self) -> None:
        """Serialized form matches the on-disk shape documented in the spec."""
        e = _make_echeance()
        d = echeance_to_dict(e)
        assert d["id"] == "00000000-0000-0000-0000-000000000001"
        assert d["name"] == "Assurance voiture"
        assert d["due_date"] == "2026-03-15"             # ISO string
        assert d["recurrence"] == {"value": 1, "unit": "years"}
        assert d["created_at"] == "2026-11-28T14:02:11+00:00"
        assert d["updated_at"] == "2026-11-28T14:02:11+00:00"

    def test_to_dict_null_recurrence(self) -> None:
        e = _make_echeance(recurrence=None)
        d = echeance_to_dict(e)
        assert d["recurrence"] is None

    def test_from_dict_rejects_bad_recurrence(self) -> None:
        """Deserialization still runs Recurrence validation."""
        bad = {
            "id": "x",
            "name": "x",
            "category": None,
            "due_date": "2026-03-15",
            "amount": None,
            "note": None,
            "recurrence": {"value": -1, "unit": "years"},
            "created_at": "2026-11-28T14:02:11+00:00",
            "updated_at": "2026-11-28T14:02:11+00:00",
        }
        with pytest.raises(ValueError, match="value must be positive"):
            echeance_from_dict(bad)
