"""Binary sensor platform: has_overdue flag driven by the Store + dispatcher signal."""

from __future__ import annotations

from datetime import date

from homeassistant.components.binary_sensor import BinarySensorEntity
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
    """Register the single has_overdue binary sensor."""
    store: EcheancesStore = hass.data[DOMAIN][entry.entry_id]["store"]
    async_add_entities([EcheancesHasOverdueBinarySensor(entry, store)])


class EcheancesHasOverdueBinarySensor(BinarySensorEntity):
    """On if any échéance has due_date < today."""

    _attr_should_poll = False
    _attr_has_entity_name = False
    _attr_name = "Échéances en retard"
    _attr_icon = "mdi:calendar-alert"

    def __init__(self, entry: ConfigEntry, store: EcheancesStore) -> None:
        self._store = store
        self._attr_unique_id = f"{entry.entry_id}_has_overdue"
        self.entity_id = f"binary_sensor.{DOMAIN}_has_overdue"
        self._is_on = False

    @property
    def is_on(self) -> bool:
        return self._is_on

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

    async def _async_update_state(self) -> None:
        today = date.today()
        items = await self._store.async_list()
        self._is_on = any(e.due_date < today for e in items)
