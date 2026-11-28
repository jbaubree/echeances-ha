"""Services exposed by the Échéances integration.

Register / unregister at config-entry setup / unload. Each mutation calls the
Store then dispatches SIGNAL_DATA_CHANGED so sensors refresh.
"""

from __future__ import annotations

import logging
from datetime import date, datetime, timedelta, timezone
from typing import Any

import homeassistant.helpers.config_validation as cv
import voluptuous as vol
from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
)
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.dispatcher import async_dispatcher_send

from .const import (
    CONF_NOTIFY_SERVICE,
    DOMAIN,
    SIGNAL_DATA_CHANGED,
    TEST_NOTIFICATION_UUID,
)
from .models import Echeance, Recurrence, echeance_to_dict
from .notifications import async_send_notification
from .store import EcheancesStore

_LOGGER = logging.getLogger(__name__)

_SERVICE_NAMES = ("add", "update", "delete", "renew", "snooze", "test_notification")

# ---------- Schemas ----------------------------------------------------------

_RECURRENCE_UNITS = ("months", "years")

_ADD_SCHEMA = vol.Schema(
    {
        vol.Required("name"): vol.All(cv.string, vol.Length(min=1)),
        vol.Required("due_date"): cv.date,
        vol.Optional("category"): vol.Any(None, cv.string),
        vol.Optional("amount"): vol.Any(None, vol.Coerce(float)),
        vol.Optional("note"): vol.Any(None, cv.string),
        vol.Optional("recurrence_value"): vol.All(vol.Coerce(int), vol.Range(min=1)),
        vol.Optional("recurrence_unit"): vol.In(_RECURRENCE_UNITS),
    }
)

_UPDATE_SCHEMA = vol.Schema(
    {
        vol.Required("id"): cv.string,
        vol.Optional("name"): vol.All(cv.string, vol.Length(min=1)),
        vol.Optional("due_date"): cv.date,
        vol.Optional("category"): vol.Any(None, cv.string),
        vol.Optional("amount"): vol.Any(None, vol.Coerce(float)),
        vol.Optional("note"): vol.Any(None, cv.string),
        vol.Optional("recurrence_value"): vol.Any(
            None, vol.All(vol.Coerce(int), vol.Range(min=1))
        ),
        vol.Optional("recurrence_unit"): vol.Any(None, vol.In(_RECURRENCE_UNITS)),
    }
)

_ID_ONLY_SCHEMA = vol.Schema({vol.Required("id"): cv.string})

_SNOOZE_SCHEMA = vol.Schema(
    {
        vol.Required("id"): cv.string,
        vol.Optional("days", default=7): vol.All(vol.Coerce(int), vol.Range(min=1)),
    }
)

_EMPTY_SCHEMA = vol.Schema({})


# ---------- Helpers ----------------------------------------------------------


_UNSET: Any = object()


def _recurrence_from_fields(
    value: Any = _UNSET, unit: Any = _UNSET
) -> Any:
    """Build a Recurrence from the two schema fields.

    Returns:
      - _UNSET if neither field is in the payload (leave unchanged on update)
      - None if both are None (clear the recurrence)
      - Recurrence(...) otherwise
    Raises ServiceValidationError if only one of the two is provided.
    """
    v_present = value is not _UNSET
    u_present = unit is not _UNSET
    if not v_present and not u_present:
        return _UNSET
    if v_present and not u_present:
        raise ServiceValidationError(
            "recurrence_value et recurrence_unit doivent être fournis ensemble"
        )
    if u_present and not v_present:
        raise ServiceValidationError(
            "recurrence_value et recurrence_unit doivent être fournis ensemble"
        )
    if value is None and unit is None:
        return None
    return Recurrence(value=value, unit=unit)


def _get_store(hass: HomeAssistant) -> EcheancesStore:
    """Return the single Store instance (we're single-instance)."""
    entries = hass.data.get(DOMAIN, {})
    if not entries:
        raise HomeAssistantError("Échéances integration not set up")
    # Single-instance guarantees exactly one entry.
    first_entry_data = next(iter(entries.values()))
    return first_entry_data["store"]


# ---------- Service handlers -------------------------------------------------


async def _async_add(hass: HomeAssistant, call: ServiceCall) -> ServiceResponse:
    store = _get_store(hass)
    recurrence = _recurrence_from_fields(
        value=call.data.get("recurrence_value", _UNSET),
        unit=call.data.get("recurrence_unit", _UNSET),
    )
    e = await store.async_add(
        name=call.data["name"],
        due_date=call.data["due_date"],
        category=call.data.get("category"),
        amount=call.data.get("amount"),
        note=call.data.get("note"),
        recurrence=recurrence if recurrence is not _UNSET else None,
    )
    async_dispatcher_send(hass, SIGNAL_DATA_CHANGED)
    return {"id": e.id, "echeance": echeance_to_dict(e)}


async def _async_update(hass: HomeAssistant, call: ServiceCall) -> ServiceResponse:
    store = _get_store(hass)

    kwargs: dict[str, Any] = {}
    for field in ("name", "due_date", "category", "amount", "note"):
        if field in call.data:
            kwargs[field] = call.data[field]

    recurrence = _recurrence_from_fields(
        value=call.data.get("recurrence_value", _UNSET),
        unit=call.data.get("recurrence_unit", _UNSET),
    )
    if recurrence is not _UNSET:
        kwargs["recurrence"] = recurrence

    try:
        updated = await store.async_update(call.data["id"], **kwargs)
    except LookupError as exc:
        raise HomeAssistantError(f"Échéance introuvable : {call.data['id']}") from exc

    async_dispatcher_send(hass, SIGNAL_DATA_CHANGED)
    return {"echeance": echeance_to_dict(updated)}


async def _async_delete(hass: HomeAssistant, call: ServiceCall) -> ServiceResponse:
    store = _get_store(hass)
    ok = await store.async_delete(call.data["id"])
    if not ok:
        raise HomeAssistantError(f"Échéance introuvable : {call.data['id']}")
    async_dispatcher_send(hass, SIGNAL_DATA_CHANGED)
    return {"success": True}


async def _async_renew(hass: HomeAssistant, call: ServiceCall) -> ServiceResponse:
    store = _get_store(hass)
    try:
        updated = await store.async_renew(call.data["id"])
    except LookupError as exc:
        raise HomeAssistantError(f"Échéance introuvable : {call.data['id']}") from exc
    except ValueError as exc:
        raise HomeAssistantError(
            f"L'échéance n'est pas récurrente : {call.data['id']}"
        ) from exc

    async_dispatcher_send(hass, SIGNAL_DATA_CHANGED)
    return {"echeance": echeance_to_dict(updated)}


async def _async_snooze(hass: HomeAssistant, call: ServiceCall) -> ServiceResponse:
    store = _get_store(hass)
    try:
        updated = await store.async_snooze(call.data["id"], days=call.data["days"])
    except LookupError as exc:
        raise HomeAssistantError(f"Échéance introuvable : {call.data['id']}") from exc

    async_dispatcher_send(hass, SIGNAL_DATA_CHANGED)
    return {"echeance": echeance_to_dict(updated)}


async def _async_test_notification(
    hass: HomeAssistant, call: ServiceCall
) -> ServiceResponse:
    """Send a fake J-7 notification via the configured notify service.

    Uses TEST_NOTIFICATION_UUID so the action handler recognises it and
    short-circuits — tapping any button on this notification does nothing
    on the backend, by design.
    """
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        raise HomeAssistantError("Échéances integration not set up")
    entry = entries[0]
    effective = {**entry.data, **entry.options}
    notify_service: str = effective[CONF_NOTIFY_SERVICE]

    today = date.today()
    now = datetime.now(timezone.utc)
    fake = Echeance(
        id=TEST_NOTIFICATION_UUID,
        name="Test échéance",
        category=None,
        due_date=today + timedelta(days=7),
        amount=42.00,
        note=None,
        recurrence=Recurrence(1, "years"),
        created_at=now,
        updated_at=now,
    )
    ok = await async_send_notification(hass, notify_service, fake, delta=7)
    return {"sent": ok}


# ---------- Registration -----------------------------------------------------


def async_register_services(hass: HomeAssistant) -> None:
    """Register all echeances.* services. Idempotent per config-entry setup.

    Uses async closures (not lambdas) so HA detects the handlers as coroutine
    functions via asyncio.iscoroutinefunction and awaits them.
    """

    async def handle_add(call: ServiceCall) -> ServiceResponse:
        return await _async_add(hass, call)

    async def handle_update(call: ServiceCall) -> ServiceResponse:
        return await _async_update(hass, call)

    async def handle_delete(call: ServiceCall) -> ServiceResponse:
        return await _async_delete(hass, call)

    async def handle_renew(call: ServiceCall) -> ServiceResponse:
        return await _async_renew(hass, call)

    async def handle_snooze(call: ServiceCall) -> ServiceResponse:
        return await _async_snooze(hass, call)

    async def handle_test_notification(call: ServiceCall) -> ServiceResponse:
        return await _async_test_notification(hass, call)

    hass.services.async_register(
        DOMAIN, "add", handle_add,
        schema=_ADD_SCHEMA, supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "update", handle_update,
        schema=_UPDATE_SCHEMA, supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "delete", handle_delete,
        schema=_ID_ONLY_SCHEMA, supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "renew", handle_renew,
        schema=_ID_ONLY_SCHEMA, supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "snooze", handle_snooze,
        schema=_SNOOZE_SCHEMA, supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "test_notification", handle_test_notification,
        schema=_EMPTY_SCHEMA, supports_response=SupportsResponse.OPTIONAL,
    )


def async_unregister_services(hass: HomeAssistant) -> None:
    """Unregister all echeances.* services."""
    for name in _SERVICE_NAMES:
        hass.services.async_remove(DOMAIN, name)
