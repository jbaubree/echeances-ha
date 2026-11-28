"""Échéances integration — personal deadline reminders with actionable notifications."""

from __future__ import annotations

import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .notifications import async_register_action_listener
from .panel import async_register_panel, async_unregister_panel
from .scheduler import async_setup_scheduler
from .services import async_register_services, async_unregister_services
from .store import EcheancesStore
from .websocket_api import async_register_websocket_api

_LOGGER = logging.getLogger(__name__)

PLATFORMS: list[Platform] = [Platform.SENSOR, Platform.BINARY_SENSOR]


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Échéances from a config entry."""
    _LOGGER.info("Setting up Échéances integration (entry_id=%s)", entry.entry_id)

    store = EcheancesStore(hass)
    await store.async_load()

    hass.data.setdefault(DOMAIN, {})
    hass.data[DOMAIN][entry.entry_id] = {"store": store}

    async_register_services(hass)
    async_register_websocket_api(hass)
    await async_register_panel(hass)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    entry.async_on_unload(async_register_action_listener(hass))
    entry.async_on_unload(await async_setup_scheduler(hass, entry))
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))

    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unload_ok:
        hass.data[DOMAIN].pop(entry.entry_id, None)
        # Single-instance: remove services + panel when the (only) entry unloads.
        if not hass.data[DOMAIN]:
            async_unregister_services(hass)
            async_unregister_panel(hass)
    return unload_ok


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload the integration when options change."""
    await hass.config_entries.async_reload(entry.entry_id)
