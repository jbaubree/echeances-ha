"""Async CRUD wrapper over Home Assistant's atomic JSON Store.

Loads once into memory (`_items` keyed by id); every mutation updates the dict
AND persists via `async_save`. All methods are async; HA's Store writes atomically
so a partial failure can't corrupt the on-disk JSON.
"""

from __future__ import annotations

import dataclasses
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import STORE_KEY, STORE_MINOR_VERSION, STORE_VERSION
from .models import (
    Echeance,
    Recurrence,
    compute_next_date,
    echeance_from_dict,
    echeance_to_dict,
)

_UNSET: Any = object()


class EcheancesStore:
    """Async CRUD wrapper over the integration's single JSON Store key."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store: Store = Store(
            hass,
            version=STORE_VERSION,
            minor_version=STORE_MINOR_VERSION,
            key=STORE_KEY,
            atomic_writes=True,
        )
        self._items: dict[str, Echeance] = {}
        self._loaded = False

    # ---------- Load / save ------------------------------------------------

    async def async_load(self) -> None:
        """Load from disk into memory. Idempotent on empty stores."""
        raw = await self._store.async_load()
        if raw is None:
            self._items = {}
        else:
            records = raw.get("echeances", [])
            self._items = {r["id"]: echeance_from_dict(r) for r in records}
        self._loaded = True

    async def _async_save(self) -> None:
        payload = {
            "echeances": [echeance_to_dict(e) for e in self._items.values()],
        }
        await self._store.async_save(payload)

    # ---------- Reads ------------------------------------------------------

    async def async_list(self) -> list[Echeance]:
        """All échéances, sorted by due_date ascending."""
        return sorted(self._items.values(), key=lambda e: e.due_date)

    async def async_get(self, id: str) -> Optional[Echeance]:
        return self._items.get(id)

    # ---------- Mutations --------------------------------------------------

    async def async_add(
        self,
        *,
        name: str,
        due_date: date,
        category: Optional[str] = None,
        amount: Optional[float] = None,
        note: Optional[str] = None,
        recurrence: Optional[Recurrence] = None,
    ) -> Echeance:
        now = datetime.now(timezone.utc)
        e = Echeance(
            id=str(uuid.uuid4()),
            name=name,
            category=category,
            due_date=due_date,
            amount=amount,
            note=note,
            recurrence=recurrence,
            created_at=now,
            updated_at=now,
        )
        self._items[e.id] = e
        await self._async_save()
        return e

    async def async_update(
        self,
        id: str,
        *,
        name: Any = _UNSET,
        category: Any = _UNSET,
        due_date: Any = _UNSET,
        amount: Any = _UNSET,
        note: Any = _UNSET,
        recurrence: Any = _UNSET,
    ) -> Echeance:
        """Patch update — fields left at _UNSET keep their current value.

        Explicit None clears an optional field. Raises LookupError if id unknown.
        """
        existing = self._items.get(id)
        if existing is None:
            raise LookupError(f"Echeance {id!r} not found")

        updated = dataclasses.replace(
            existing,
            name=existing.name if name is _UNSET else name,
            category=existing.category if category is _UNSET else category,
            due_date=existing.due_date if due_date is _UNSET else due_date,
            amount=existing.amount if amount is _UNSET else amount,
            note=existing.note if note is _UNSET else note,
            recurrence=existing.recurrence if recurrence is _UNSET else recurrence,
            updated_at=datetime.now(timezone.utc),
        )
        self._items[id] = updated
        await self._async_save()
        return updated

    async def async_delete(self, id: str) -> bool:
        """Delete by id. Returns True if removed, False if not found."""
        if id not in self._items:
            return False
        del self._items[id]
        await self._async_save()
        return True

    async def async_renew(self, id: str) -> Echeance:
        """Advance due_date by one recurrence period. Raises if non-recurrent."""
        existing = self._items.get(id)
        if existing is None:
            raise LookupError(f"Echeance {id!r} not found")
        if existing.recurrence is None:
            raise ValueError(f"Echeance {id!r} is not recurrent")
        next_due = compute_next_date(existing.due_date, existing.recurrence)
        return await self.async_update(id, due_date=next_due)

    async def async_snooze(self, id: str, days: int = 7) -> Echeance:
        """Advance due_date by N days unconditionally (no recurrence required)."""
        existing = self._items.get(id)
        if existing is None:
            raise LookupError(f"Echeance {id!r} not found")
        new_due = existing.due_date + timedelta(days=days)
        return await self.async_update(id, due_date=new_due)
