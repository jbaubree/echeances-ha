"""WebSocket API for the Échéances sidebar panel.

Six commands (list / create / update / delete / renew / snooze). Each
mutation fires EVENT_UPDATED on the bus so the panel can subscribe and
refresh its list without re-polling. Auth is inherited from the HA
WebSocket session — no tokens handled in the frontend.
"""

from __future__ import annotations

import logging
from datetime import date
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from .const import DOMAIN, EVENT_UPDATED, SIGNAL_DATA_CHANGED
from homeassistant.helpers.dispatcher import async_dispatcher_send
from .models import Recurrence, echeance_to_dict
from .store import EcheancesStore

_LOGGER = logging.getLogger(__name__)

_RECURRENCE_UNITS = ("months", "years")

_RECURRENCE_SCHEMA = vol.Schema(
    {
        vol.Required("value"): vol.All(int, vol.Range(min=1)),
        vol.Required("unit"): vol.In(_RECURRENCE_UNITS),
    }
)

_UNSET: Any = object()


# ---------- Helpers ----------------------------------------------------------


def _get_store(hass: HomeAssistant) -> EcheancesStore:
    """Return the Store of the (single) config entry."""
    entries = hass.data.get(DOMAIN, {})
    if not entries:
        raise RuntimeError("Échéances integration not set up")
    return next(iter(entries.values()))["store"]


def _fire_updated(hass: HomeAssistant, change: str, echeance_id: str | None = None) -> None:
    """Fire EVENT_UPDATED on the bus AND dispatch SIGNAL_DATA_CHANGED for sensors."""
    hass.bus.async_fire(EVENT_UPDATED, {"change": change, "id": echeance_id})
    async_dispatcher_send(hass, SIGNAL_DATA_CHANGED)


def _parse_recurrence(value: Any) -> Any:
    """None → None (clear); dict → Recurrence; _UNSET → _UNSET (leave alone)."""
    if value is _UNSET:
        return _UNSET
    if value is None:
        return None
    return Recurrence(value=value["value"], unit=value["unit"])


# ---------- Commands ---------------------------------------------------------


@websocket_api.websocket_command({vol.Required("type"): "echeances/list"})
@websocket_api.async_response
async def ws_list(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict,
) -> None:
    store = _get_store(hass)
    echeances = await store.async_list()
    connection.send_result(
        msg["id"],
        {"echeances": [echeance_to_dict(e) for e in echeances]},
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "echeances/create",
        vol.Required("name"): vol.All(str, vol.Length(min=1)),
        vol.Required("due_date"): str,
        vol.Optional("category"): vol.Any(None, str),
        vol.Optional("amount"): vol.Any(None, vol.Coerce(float)),
        vol.Optional("note"): vol.Any(None, str),
        vol.Optional("recurrence"): vol.Any(None, _RECURRENCE_SCHEMA),
    }
)
@websocket_api.async_response
async def ws_create(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict,
) -> None:
    try:
        due_date = date.fromisoformat(msg["due_date"])
    except ValueError as exc:
        connection.send_error(msg["id"], "invalid_date", str(exc))
        return

    recurrence = _parse_recurrence(msg.get("recurrence", _UNSET))
    store = _get_store(hass)
    e = await store.async_add(
        name=msg["name"],
        due_date=due_date,
        category=msg.get("category"),
        amount=msg.get("amount"),
        note=msg.get("note"),
        recurrence=recurrence if recurrence is not _UNSET else None,
    )
    _fire_updated(hass, "created", e.id)
    connection.send_result(msg["id"], {"echeance": echeance_to_dict(e)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "echeances/update",
        vol.Required("echeance_id"): str,
        vol.Optional("name"): vol.All(str, vol.Length(min=1)),
        vol.Optional("due_date"): str,
        vol.Optional("category"): vol.Any(None, str),
        vol.Optional("amount"): vol.Any(None, vol.Coerce(float)),
        vol.Optional("note"): vol.Any(None, str),
        vol.Optional("recurrence"): vol.Any(None, _RECURRENCE_SCHEMA),
    }
)
@websocket_api.async_response
async def ws_update(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict,
) -> None:
    kwargs: dict[str, Any] = {}
    for field in ("name", "category", "amount", "note"):
        if field in msg:
            kwargs[field] = msg[field]

    if "due_date" in msg:
        try:
            kwargs["due_date"] = date.fromisoformat(msg["due_date"])
        except ValueError as exc:
            connection.send_error(msg["id"], "invalid_date", str(exc))
            return

    if "recurrence" in msg:
        kwargs["recurrence"] = _parse_recurrence(msg["recurrence"])

    store = _get_store(hass)
    try:
        updated = await store.async_update(msg["echeance_id"], **kwargs)
    except LookupError:
        connection.send_error(msg["id"], "not_found", "Échéance introuvable")
        return

    _fire_updated(hass, "updated", updated.id)
    connection.send_result(msg["id"], {"echeance": echeance_to_dict(updated)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "echeances/delete",
        vol.Required("echeance_id"): str,
    }
)
@websocket_api.async_response
async def ws_delete(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict,
) -> None:
    store = _get_store(hass)
    ok = await store.async_delete(msg["echeance_id"])
    if not ok:
        connection.send_error(msg["id"], "not_found", "Échéance introuvable")
        return
    _fire_updated(hass, "deleted", msg["echeance_id"])
    connection.send_result(msg["id"], {"success": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "echeances/renew",
        vol.Required("echeance_id"): str,
    }
)
@websocket_api.async_response
async def ws_renew(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict,
) -> None:
    store = _get_store(hass)
    try:
        updated = await store.async_renew(msg["echeance_id"])
    except LookupError:
        connection.send_error(msg["id"], "not_found", "Échéance introuvable")
        return
    except ValueError:
        connection.send_error(
            msg["id"], "not_recurrent", "L'échéance n'est pas récurrente"
        )
        return
    _fire_updated(hass, "renewed", updated.id)
    connection.send_result(msg["id"], {"echeance": echeance_to_dict(updated)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "echeances/snooze",
        vol.Required("echeance_id"): str,
        vol.Optional("days", default=7): vol.All(int, vol.Range(min=1)),
    }
)
@websocket_api.async_response
async def ws_snooze(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict,
) -> None:
    store = _get_store(hass)
    try:
        updated = await store.async_snooze(msg["echeance_id"], days=msg["days"])
    except LookupError:
        connection.send_error(msg["id"], "not_found", "Échéance introuvable")
        return
    _fire_updated(hass, "snoozed", updated.id)
    connection.send_result(msg["id"], {"echeance": echeance_to_dict(updated)})


# ---------- Registration -----------------------------------------------------


def async_register_websocket_api(hass: HomeAssistant) -> None:
    """Register all six echeances/* WebSocket commands."""
    websocket_api.async_register_command(hass, ws_list)
    websocket_api.async_register_command(hass, ws_create)
    websocket_api.async_register_command(hass, ws_update)
    websocket_api.async_register_command(hass, ws_delete)
    websocket_api.async_register_command(hass, ws_renew)
    websocket_api.async_register_command(hass, ws_snooze)
