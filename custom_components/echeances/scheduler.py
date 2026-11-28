"""Daily scheduler: at the configured hour, iterate échéances + dispatch notifications.

Dedup: `{id: last_notified_date_iso}` persisted in a secondary Store key so a
same-day HA restart doesn't fire duplicate notifications.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from datetime import date
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store

from .const import (
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DEFAULT_CHECK_HOUR,
    DEFAULT_REMINDER_DAYS,
    DOMAIN,
    NOTIFICATION_LOG_STORE_KEY,
    STORE_VERSION,
)
from .models import Echeance
from .notifications import async_send_notification
from .store import EcheancesStore

_LOGGER = logging.getLogger(__name__)


# ---------- NotificationLog (dedup state) ------------------------------------


class NotificationLog:
    """Persisted `{echeance_id: last_notified_date_iso}` dedup log."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store = Store(
            hass,
            version=STORE_VERSION,
            key=NOTIFICATION_LOG_STORE_KEY,
            atomic_writes=True,
        )
        self._log: dict[str, str] = {}

    async def async_load(self) -> None:
        raw = await self._store.async_load()
        self._log = raw if isinstance(raw, dict) else {}

    def was_notified(self, echeance_id: str, today: date) -> bool:
        return self._log.get(echeance_id) == today.isoformat()

    async def async_mark(self, echeance_id: str, today: date) -> None:
        self._log[echeance_id] = today.isoformat()
        await self._store.async_save(self._log)


# ---------- Check logic ------------------------------------------------------


def _effective_config(entry: ConfigEntry) -> dict[str, Any]:
    """{**data, **options} — options override initial data."""
    return {**entry.data, **entry.options}


def _should_notify(delta: int, reminder_days: list[int]) -> bool:
    """A notification is due if the delta matches a threshold OR is overdue."""
    return delta in reminder_days or delta < 0


async def _run_checks_for_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """One sweep: load échéances, pick those due for a notification today, send."""
    entry_data = hass.data[DOMAIN][entry.entry_id]
    store: EcheancesStore = entry_data["store"]
    log: NotificationLog = entry_data["notification_log"]
    cfg = _effective_config(entry)
    notify_service: str = cfg[CONF_NOTIFY_SERVICE]
    reminder_days: list[int] = cfg.get(CONF_REMINDER_DAYS, DEFAULT_REMINDER_DAYS)

    today = date.today()
    echeances: list[Echeance] = await store.async_list()

    for echeance in echeances:
        delta = (echeance.due_date - today).days
        if not _should_notify(delta, reminder_days):
            continue
        if log.was_notified(echeance.id, today):
            _LOGGER.debug(
                "echeance %s already notified today (delta=%s), skipping",
                echeance.id,
                delta,
            )
            continue

        ok = await async_send_notification(hass, notify_service, echeance, delta)
        if ok:
            await log.async_mark(echeance.id, today)


# ---------- Setup / teardown -------------------------------------------------


async def async_setup_scheduler(
    hass: HomeAssistant, entry: ConfigEntry
) -> Callable[[], None]:
    """Load the NotificationLog, register the daily time trigger.

    Returns the unsubscribe callable to be passed to `entry.async_on_unload`.
    """
    log = NotificationLog(hass)
    await log.async_load()
    hass.data[DOMAIN][entry.entry_id]["notification_log"] = log

    cfg = _effective_config(entry)
    check_hour: int = cfg.get(CONF_CHECK_HOUR, DEFAULT_CHECK_HOUR)

    async def _tick(_now) -> None:
        await _run_checks_for_entry(hass, entry)

    _LOGGER.info(
        "Scheduling daily échéances check at %02d:00 (reminder_days=%s)",
        check_hour,
        cfg.get(CONF_REMINDER_DAYS, DEFAULT_REMINDER_DAYS),
    )
    return async_track_time_change(hass, _tick, hour=check_hour, minute=0, second=0)
