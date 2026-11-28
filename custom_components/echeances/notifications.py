"""Actionable push notifications for Échéances.

Three concerns:
  1. `build_notification_payload(echeance, delta)` — pure function that constructs
     the payload the `notify.mobile_app_*` service expects. Branches title /
     emoji / actions on recurrence + overdue status per the design spec.
  2. `async_send_notification(hass, notify_service, echeance, delta)` — fires the
     notify service, emits EVENT_NOTIFICATION_SENT / _FAILED on outcome.
  3. `async_register_action_listener(hass)` — subscribes to the
     `mobile_app_notification_action` bus event and dispatches each action to
     the corresponding echeances.* service via the UUID carried in the `tag`.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from typing import Any

from homeassistant.core import Event, HomeAssistant

from .const import (
    ACTION_OPEN,
    ACTION_PAID,
    ACTION_RENEW,
    ACTION_SNOOZE,
    DOMAIN,
    EVENT_NOTIFICATION_FAILED,
    EVENT_NOTIFICATION_SENT,
    NOTIFICATION_TAG_PREFIX,
    TEST_NOTIFICATION_UUID,
)
from .models import Echeance

_LOGGER = logging.getLogger(__name__)

MOBILE_APP_ACTION_EVENT = "mobile_app_notification_action"


# ---------- Payload builder --------------------------------------------------


def _format_message(echeance: Echeance, delta: int) -> str:
    date_fr = echeance.due_date.strftime("%d/%m/%Y")
    if delta < 0:
        base = f"Depuis {-delta} jour(s) (échéance {date_fr})"
    elif delta == 0:
        base = f"Aujourd'hui ({date_fr})"
    else:
        base = f"Dans {delta} jour(s) ({date_fr})"
    if echeance.amount is not None:
        # Non-breaking space + € for a nicer render on iOS lock screen.
        base += f" — {echeance.amount:.2f} €".replace(".", ",")
    return base


def _format_title(echeance: Echeance, delta: int) -> str:
    if delta < 0:
        return f"🔴 En retard : {echeance.name}"
    if delta == 7:
        return f"⚠️ J-7 : {echeance.name}"
    if delta == 30:
        return f"J-30 : {echeance.name}"
    # Any other delta that reaches us (e.g. overdue=0) falls through to a
    # neutral title so we never crash on unexpected thresholds.
    return f"J-{delta} : {echeance.name}"


def _build_actions(echeance: Echeance, delta: int) -> list[dict[str, str]]:
    """Branch the action set on recurrence (one-shot vs recurrent) + overdue status."""
    actions: list[dict[str, str]] = []
    if echeance.recurrence is not None:
        actions.append({"action": ACTION_RENEW, "title": "Renouveler"})
    else:
        actions.append({"action": ACTION_PAID, "title": "Marquer payé"})
    if delta < 0:
        actions.append({"action": ACTION_SNOOZE, "title": "Reporter 7j"})
    actions.append({"action": ACTION_OPEN, "title": "Ouvrir"})
    return actions


def build_notification_payload(echeance: Echeance, delta: int) -> dict[str, Any]:
    """Construct the notify.* payload for one échéance at the given `delta` (days)."""
    return {
        "title": _format_title(echeance, delta),
        "message": _format_message(echeance, delta),
        "data": {
            "tag": f"{NOTIFICATION_TAG_PREFIX}{echeance.id}",
            "group": "echeances",
            "url": f"/echeances?id={echeance.id}",
            "actions": _build_actions(echeance, delta),
        },
    }


# ---------- Sender -----------------------------------------------------------


async def async_send_notification(
    hass: HomeAssistant,
    notify_service: str,
    echeance: Echeance,
    delta: int,
) -> bool:
    """Send one notification via the configured `notify.<service>`.

    Returns True on success, False on failure. Fires EVENT_NOTIFICATION_SENT or
    EVENT_NOTIFICATION_FAILED so automations / log consumers can react.
    """
    payload = build_notification_payload(echeance, delta)
    try:
        await hass.services.async_call("notify", notify_service, payload, blocking=True)
    except Exception as exc:  # defensive: catch any downstream failure
        _LOGGER.error(
            "echeances notify.%s failed for %s (delta=%s): %s",
            notify_service,
            echeance.id,
            delta,
            exc,
        )
        hass.bus.async_fire(
            EVENT_NOTIFICATION_FAILED,
            {"id": echeance.id, "delta": delta, "error": str(exc)},
        )
        return False

    hass.bus.async_fire(
        EVENT_NOTIFICATION_SENT, {"id": echeance.id, "delta": delta}
    )
    return True


# ---------- Action listener (mobile_app_notification_action) -----------------


def async_register_action_listener(hass: HomeAssistant) -> Callable[[], None]:
    """Subscribe to mobile_app_notification_action events. Returns unsub callable."""

    async def _handle(event: Event) -> None:
        action = event.data.get("action", "")
        tag = event.data.get("tag", "")
        if not action.startswith("ECHEANCES_"):
            return
        if not tag.startswith(NOTIFICATION_TAG_PREFIX):
            _LOGGER.warning("Received ECHEANCES_* action with bad tag %r", tag)
            return
        echeance_id = tag[len(NOTIFICATION_TAG_PREFIX) :]

        if echeance_id == TEST_NOTIFICATION_UUID:
            _LOGGER.info(
                "Test notification action received (%s) — short-circuit, no side effect",
                action,
            )
            return

        if action == ACTION_RENEW:
            await hass.services.async_call(
                DOMAIN, "renew", {"id": echeance_id}, blocking=False
            )
        elif action == ACTION_PAID:
            await hass.services.async_call(
                DOMAIN, "delete", {"id": echeance_id}, blocking=False
            )
        elif action == ACTION_SNOOZE:
            await hass.services.async_call(
                DOMAIN, "snooze", {"id": echeance_id, "days": 7}, blocking=False
            )
        elif action == ACTION_OPEN:
            # Mobile app opens the `url` from the payload; backend does nothing.
            return
        else:
            _LOGGER.warning("Unknown ECHEANCES_* action: %r", action)

    return hass.bus.async_listen(MOBILE_APP_ACTION_EVENT, _handle)
