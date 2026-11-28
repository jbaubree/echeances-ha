"""Data model for the Échéances integration.

Pure Python logic — no Home Assistant or Store imports here. Store (de)serialization
helpers live here for symmetry with the dataclasses they operate on.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from typing import Any, Optional

from dateutil.relativedelta import relativedelta

_VALID_RECURRENCE_UNITS = ("months", "years")


@dataclass(frozen=True)
class Recurrence:
    """Recurrence period for an Echeance.

    `value` must be positive; `unit` must be 'months' or 'years'. Validation
    runs at construction time (dataclasses' __post_init__).
    """

    value: int
    unit: str

    def __post_init__(self) -> None:
        if self.unit not in _VALID_RECURRENCE_UNITS:
            raise ValueError(
                f"unit must be one of {_VALID_RECURRENCE_UNITS}, got {self.unit!r}"
            )
        if self.value <= 0:
            raise ValueError(f"value must be positive, got {self.value!r}")


@dataclass(frozen=True)
class Echeance:
    """A single deadline record."""

    id: str
    name: str
    category: Optional[str]
    due_date: date
    amount: Optional[float]
    note: Optional[str]
    recurrence: Optional[Recurrence]
    created_at: datetime
    updated_at: datetime


def compute_next_date(current: date, recurrence: Recurrence) -> date:
    """Advance `current` by one `recurrence` period.

    Uses dateutil.relativedelta, which clamps month-end overflow (31 Jan + 1 month
    → 28/29 Feb) rather than rolling into March.
    """
    delta = relativedelta(**{recurrence.unit: recurrence.value})
    return current + delta


# ---------- Serialization helpers --------------------------------------------


def echeance_to_dict(e: Echeance) -> dict[str, Any]:
    """Serialize an Echeance to the JSON-compatible dict stored in HA's Store."""
    return {
        "id": e.id,
        "name": e.name,
        "category": e.category,
        "due_date": e.due_date.isoformat(),
        "amount": e.amount,
        "note": e.note,
        "recurrence": (
            {"value": e.recurrence.value, "unit": e.recurrence.unit}
            if e.recurrence is not None
            else None
        ),
        "created_at": e.created_at.isoformat(),
        "updated_at": e.updated_at.isoformat(),
    }


def echeance_from_dict(d: dict[str, Any]) -> Echeance:
    """Deserialize an Echeance from the JSON dict stored in HA's Store.

    Recurrence validation re-runs — a corrupted record raises ValueError.
    """
    rec_dict = d.get("recurrence")
    recurrence = (
        Recurrence(value=rec_dict["value"], unit=rec_dict["unit"])
        if rec_dict is not None
        else None
    )
    return Echeance(
        id=d["id"],
        name=d["name"],
        category=d.get("category"),
        due_date=date.fromisoformat(d["due_date"]),
        amount=d.get("amount"),
        note=d.get("note"),
        recurrence=recurrence,
        created_at=datetime.fromisoformat(d["created_at"]),
        updated_at=datetime.fromisoformat(d["updated_at"]),
    )
