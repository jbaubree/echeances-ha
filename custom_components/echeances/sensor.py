"""Sensor platform: 3 summary sensors driven by the Store + dispatcher signal."""

from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.components.sensor import (
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, SIGNAL_DATA_CHANGED
from .store import EcheancesStore


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Register the 3 summary sensors for this config entry."""
    store: EcheancesStore = hass.data[DOMAIN][entry.entry_id]["store"]
    async_add_entities(
        [
            EcheancesNextSensor(entry, store),
            EcheancesOverdueCountSensor(entry, store),
            EcheancesUpcoming7dCountSensor(entry, store),
        ]
    )


class _BaseEcheancesSensor(SensorEntity):
    """Common wiring: no polling, has_entity_name=False, dispatcher refresh."""

    _attr_should_poll = False
    _attr_has_entity_name = False

    def __init__(
        self, entry: ConfigEntry, store: EcheancesStore, suffix: str
    ) -> None:
        self._entry = entry
        self._store = store
        self._attr_unique_id = f"{entry.entry_id}_{suffix}"
        self.entity_id = f"sensor.{DOMAIN}_{suffix}"

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(
            async_dispatcher_connect(
                self.hass, SIGNAL_DATA_CHANGED, self._async_handle_signal
            )
        )
        await self._async_update_state()

    async def _async_handle_signal(self) -> None:
        await self._async_update_state()
        self.async_write_ha_state()

    async def _async_update_state(self) -> None:  # pragma: no cover
        raise NotImplementedError


class EcheancesNextSensor(_BaseEcheancesSensor):
    """State = days until the earliest due date (negative if overdue, unknown if empty)."""

    _attr_name = "Prochaine échéance"
    _attr_icon = "mdi:calendar-clock"
    _attr_native_unit_of_measurement = "days"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, entry: ConfigEntry, store: EcheancesStore) -> None:
        super().__init__(entry, store, "next")
        self._state: int | None = None
        self._attrs: dict[str, Any] = {}

    @property
    def native_value(self) -> int | None:
        return self._state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return self._attrs

    async def _async_update_state(self) -> None:
        items = await self._store.async_list()
        if not items:
            self._state = None
            self._attrs = {}
            return
        next_e = items[0]  # async_list returns sorted ascending by due_date
        self._state = (next_e.due_date - date.today()).days
        self._attrs = {
            "name": next_e.name,
            "due_date": next_e.due_date.isoformat(),
            "amount": next_e.amount,
            "category": next_e.category,
            "id": next_e.id,
            "recurrence": (
                {"value": next_e.recurrence.value, "unit": next_e.recurrence.unit}
                if next_e.recurrence is not None
                else None
            ),
        }


class EcheancesOverdueCountSensor(_BaseEcheancesSensor):
    """State = count of échéances with due_date < today. Attrs: ids."""

    _attr_name = "Échéances en retard"
    _attr_icon = "mdi:calendar-alert"

    def __init__(self, entry: ConfigEntry, store: EcheancesStore) -> None:
        super().__init__(entry, store, "overdue_count")
        self._state: int = 0
        self._ids: list[str] = []

    @property
    def native_value(self) -> int:
        return self._state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"ids": self._ids}

    async def _async_update_state(self) -> None:
        today = date.today()
        items = await self._store.async_list()
        overdue = [e for e in items if e.due_date < today]
        self._state = len(overdue)
        self._ids = [e.id for e in overdue]


class EcheancesUpcoming7dCountSensor(_BaseEcheancesSensor):
    """State = count of échéances due in [today, today + 7] inclusive. Attrs: ids."""

    _attr_name = "Échéances à 7 jours"
    _attr_icon = "mdi:calendar-week"

    def __init__(self, entry: ConfigEntry, store: EcheancesStore) -> None:
        super().__init__(entry, store, "upcoming_7d_count")
        self._state: int = 0
        self._ids: list[str] = []

    @property
    def native_value(self) -> int:
        return self._state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"ids": self._ids}

    async def _async_update_state(self) -> None:
        today = date.today()
        items = await self._store.async_list()
        upcoming = [e for e in items if 0 <= (e.due_date - today).days <= 7]
        self._state = len(upcoming)
        self._ids = [e.id for e in upcoming]
