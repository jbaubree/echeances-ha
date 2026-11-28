"""Échéances integration — personal deadline reminders with actionable notifications."""

from __future__ import annotations

import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .services import async_register_services, async_unregister_services
from .store import EcheancesStore

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Échéances from a config entry."""
    _LOGGER.info("Setting up Échéances integration (entry_id=%s)", entry.entry_id)

    store = EcheancesStore(hass)
    await store.async_load()

    hass.data.setdefault(DOMAIN, {})
    hass.data[DOMAIN][entry.entry_id] = {"store": store}

    async_register_services(hass)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))

    # Subsequent phases wire up: sensor platforms, scheduler, notification
    # action listener, websocket API, and sidebar panel.
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    hass.data[DOMAIN].pop(entry.entry_id, None)
    # Single-instance: remove services when the (only) entry unloads.
    if not hass.data[DOMAIN]:
        async_unregister_services(hass)
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload the integration when options change."""
    await hass.config_entries.async_reload(entry.entry_id)
