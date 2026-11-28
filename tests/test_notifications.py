"""Tests for notifications.py — payload builder + action routing."""

from __future__ import annotations

from datetime import date, datetime, timezone
from unittest.mock import AsyncMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.echeances.const import (
    ACTION_OPEN,
    ACTION_PAID,
    ACTION_RENEW,
    ACTION_SNOOZE,
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DOMAIN,
    EVENT_NOTIFICATION_FAILED,
    EVENT_NOTIFICATION_SENT,
    NOTIFICATION_TAG_PREFIX,
    TEST_NOTIFICATION_UUID,
)
from custom_components.echeances.models import Echeance, Recurrence
from custom_components.echeances.notifications import (
    async_send_notification,
    build_notification_payload,
)


_NOW = datetime(2026, 11, 28, 14, 2, 11, tzinfo=timezone.utc)


def _make_echeance(
    *,
    id: str = "uuid-abc",
    name: str = "Assurance voiture",
    amount: float | None = 420.5,
    due_date: date = date(2026, 12, 5),
    recurrent: bool = True,
) -> Echeance:
    return Echeance(
        id=id,
        name=name,
        category="Assurance",
        due_date=due_date,
        amount=amount,
        note=None,
        recurrence=Recurrence(1, "years") if recurrent else None,
        created_at=_NOW,
        updated_at=_NOW,
    )


# ---------- Payload builder --------------------------------------------------


class TestPayloadBuilder:
    def test_tag_and_group(self) -> None:
        e = _make_echeance()
        p = build_notification_payload(e, delta=7)
        assert p["data"]["tag"] == f"{NOTIFICATION_TAG_PREFIX}{e.id}"
        assert p["data"]["group"] == "echeances"

    def test_url_deep_link(self) -> None:
        e = _make_echeance()
        p = build_notification_payload(e, delta=7)
        assert p["data"]["url"] == f"/echeances?id={e.id}"

    def test_j30_title(self) -> None:
        p = build_notification_payload(_make_echeance(), delta=30)
        assert p["title"].startswith("J-30")

    def test_j7_title(self) -> None:
        p = build_notification_payload(_make_echeance(), delta=7)
        assert p["title"].startswith("⚠️ J-7")

    def test_overdue_title(self) -> None:
        p = build_notification_payload(_make_echeance(), delta=-3)
        assert p["title"].startswith("🔴")

    def test_message_includes_amount_when_present(self) -> None:
        p = build_notification_payload(_make_echeance(amount=420.5), delta=7)
        assert "420" in p["message"]

    def test_message_excludes_amount_when_none(self) -> None:
        p = build_notification_payload(_make_echeance(amount=None), delta=7)
        # No "€" symbol if no amount
        assert "€" not in p["message"]

    def test_actions_for_recurrent_future(self) -> None:
        p = build_notification_payload(_make_echeance(recurrent=True), delta=7)
        action_ids = [a["action"] for a in p["data"]["actions"]]
        assert ACTION_RENEW in action_ids
        assert ACTION_PAID not in action_ids
        assert ACTION_SNOOZE not in action_ids  # delta >= 0
        assert ACTION_OPEN in action_ids

    def test_actions_for_oneshot_future(self) -> None:
        p = build_notification_payload(_make_echeance(recurrent=False), delta=7)
        action_ids = [a["action"] for a in p["data"]["actions"]]
        assert ACTION_PAID in action_ids
        assert ACTION_RENEW not in action_ids
        assert ACTION_SNOOZE not in action_ids
        assert ACTION_OPEN in action_ids

    def test_actions_for_overdue_recurrent(self) -> None:
        p = build_notification_payload(_make_echeance(recurrent=True), delta=-3)
        action_ids = [a["action"] for a in p["data"]["actions"]]
        assert ACTION_RENEW in action_ids
        assert ACTION_SNOOZE in action_ids
        assert ACTION_OPEN in action_ids

    def test_actions_for_overdue_oneshot(self) -> None:
        p = build_notification_payload(_make_echeance(recurrent=False), delta=-3)
        action_ids = [a["action"] for a in p["data"]["actions"]]
        assert ACTION_PAID in action_ids
        assert ACTION_SNOOZE in action_ids
        assert ACTION_OPEN in action_ids

    def test_action_titles_are_french(self) -> None:
        p = build_notification_payload(_make_echeance(recurrent=True), delta=-3)
        titles = {a["action"]: a["title"] for a in p["data"]["actions"]}
        assert titles[ACTION_RENEW] == "Renouveler"
        assert titles[ACTION_SNOOZE] == "Reporter 7j"
        assert titles[ACTION_OPEN] == "Ouvrir"


# ---------- Sender -----------------------------------------------------------


class TestSender:
    """Fake notify services are registered instead of patching ServiceRegistry.

    `ServiceRegistry.async_call` is a read-only descriptor; it can't be replaced
    with a Mock. Registering a capturing / raising fake is cleaner anyway.
    """

    async def test_calls_notify_service_with_payload(self, hass) -> None:
        captured: list[dict] = []

        async def _fake_notify(call) -> None:
            captured.append(dict(call.data))

        hass.services.async_register("notify", "mobile_app_jb_iphone", _fake_notify)

        ok = await async_send_notification(
            hass, "mobile_app_jb_iphone", _make_echeance(), delta=7
        )
        assert ok is True
        assert len(captured) == 1
        assert captured[0]["title"].startswith("⚠️ J-7")
        assert "actions" in captured[0]["data"]

    async def test_fires_sent_event_on_success(self, hass) -> None:
        async def _fake_notify(call) -> None:
            return None

        hass.services.async_register("notify", "mobile_app_x", _fake_notify)

        events: list[dict] = []
        hass.bus.async_listen(
            EVENT_NOTIFICATION_SENT, lambda ev: events.append(ev.data)
        )
        await async_send_notification(hass, "mobile_app_x", _make_echeance(), delta=7)
        await hass.async_block_till_done()

        assert len(events) == 1
        assert events[0]["delta"] == 7

    async def test_fires_failed_event_on_error(self, hass) -> None:
        async def _failing_notify(call) -> None:
            raise RuntimeError("boom")

        hass.services.async_register("notify", "mobile_app_x", _failing_notify)

        events: list[dict] = []
        hass.bus.async_listen(
            EVENT_NOTIFICATION_FAILED, lambda ev: events.append(ev.data)
        )
        ok = await async_send_notification(
            hass, "mobile_app_x", _make_echeance(), delta=7
        )
        await hass.async_block_till_done()

        assert ok is False
        assert len(events) == 1
        assert "boom" in events[0]["error"]


# ---------- Action listener (routing mobile_app_notification_action) ---------


class TestActionListener:
    @pytest.fixture
    async def entry(self, hass):
        """Set up the integration so echeances.* services are registered."""
        entry = MockConfigEntry(
            domain=DOMAIN,
            data={
                CONF_NOTIFY_SERVICE: "mobile_app_x",
                CONF_CHECK_HOUR: 9,
                CONF_REMINDER_DAYS: [30, 7],
            },
        )
        entry.add_to_hass(hass)
        await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        return entry

    async def test_renew_action_calls_renew_service(self, hass, entry) -> None:
        resp = await hass.services.async_call(
            DOMAIN, "add",
            {
                "name": "CT",
                "due_date": "2026-12-05",
                "recurrence_value": 1,
                "recurrence_unit": "years",
            },
            blocking=True, return_response=True,
        )
        echeance_id = resp["id"]
        before = resp["echeance"]["due_date"]

        hass.bus.async_fire(
            "mobile_app_notification_action",
            {
                "action": ACTION_RENEW,
                "tag": f"{NOTIFICATION_TAG_PREFIX}{echeance_id}",
            },
        )
        await hass.async_block_till_done()

        # The échéance should now have due_date = before + 1 year
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        after = await store.async_get(echeance_id)
        assert after.due_date.isoformat() != before

    async def test_paid_action_deletes(self, hass, entry) -> None:
        resp = await hass.services.async_call(
            DOMAIN, "add",
            {"name": "X", "due_date": "2026-12-05"},
            blocking=True, return_response=True,
        )
        echeance_id = resp["id"]

        hass.bus.async_fire(
            "mobile_app_notification_action",
            {
                "action": ACTION_PAID,
                "tag": f"{NOTIFICATION_TAG_PREFIX}{echeance_id}",
            },
        )
        await hass.async_block_till_done()

        store = hass.data[DOMAIN][entry.entry_id]["store"]
        assert await store.async_get(echeance_id) is None

    async def test_snooze_action_shifts_7_days(self, hass, entry) -> None:
        resp = await hass.services.async_call(
            DOMAIN, "add",
            {"name": "X", "due_date": "2026-12-05"},
            blocking=True, return_response=True,
        )
        echeance_id = resp["id"]

        hass.bus.async_fire(
            "mobile_app_notification_action",
            {
                "action": ACTION_SNOOZE,
                "tag": f"{NOTIFICATION_TAG_PREFIX}{echeance_id}",
            },
        )
        await hass.async_block_till_done()

        store = hass.data[DOMAIN][entry.entry_id]["store"]
        after = await store.async_get(echeance_id)
        assert after.due_date == date(2026, 12, 12)  # +7 days

    async def test_open_action_is_noop(self, hass, entry) -> None:
        """OPEN is handled by the mobile app (opens url). Backend does nothing."""
        resp = await hass.services.async_call(
            DOMAIN, "add",
            {"name": "X", "due_date": "2026-12-05"},
            blocking=True, return_response=True,
        )
        hass.bus.async_fire(
            "mobile_app_notification_action",
            {
                "action": ACTION_OPEN,
                "tag": f"{NOTIFICATION_TAG_PREFIX}{resp['id']}",
            },
        )
        await hass.async_block_till_done()
        # Still there, unchanged
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        kept = await store.async_get(resp["id"])
        assert kept.due_date == date(2026, 12, 5)

    async def test_unknown_action_is_noop(self, hass, entry) -> None:
        hass.bus.async_fire(
            "mobile_app_notification_action",
            {"action": "SOMETHING_ELSE", "tag": "echeance_whatever"},
        )
        await hass.async_block_till_done()
        # No exception, no state change — just completes

    async def test_non_echeances_prefix_ignored(self, hass, entry) -> None:
        """Another integration's action with its own prefix must not trigger ours."""
        resp = await hass.services.async_call(
            DOMAIN, "add",
            {"name": "X", "due_date": "2026-12-05"},
            blocking=True, return_response=True,
        )
        hass.bus.async_fire(
            "mobile_app_notification_action",
            {
                "action": "OTHER_INTEGRATION_RENEW",
                "tag": f"{NOTIFICATION_TAG_PREFIX}{resp['id']}",
            },
        )
        await hass.async_block_till_done()
        # The échéance still exists unchanged
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        assert (await store.async_get(resp["id"])).due_date == date(2026, 12, 5)

    async def test_test_notification_uuid_short_circuits(
        self, hass, entry
    ) -> None:
        """Action against the reserved test UUID must not call any service.

        Verified by adding a real échéance, firing the action against the test UUID,
        and asserting the real one wasn't touched (no renew service collision).
        """
        resp = await hass.services.async_call(
            DOMAIN, "add",
            {
                "name": "Real",
                "due_date": "2026-12-05",
                "recurrence_value": 1,
                "recurrence_unit": "years",
            },
            blocking=True, return_response=True,
        )
        before = resp["echeance"]["due_date"]

        hass.bus.async_fire(
            "mobile_app_notification_action",
            {
                "action": ACTION_RENEW,
                "tag": f"{NOTIFICATION_TAG_PREFIX}{TEST_NOTIFICATION_UUID}",
            },
        )
        await hass.async_block_till_done()

        store = hass.data[DOMAIN][entry.entry_id]["store"]
        kept = await store.async_get(resp["id"])
        assert kept.due_date.isoformat() == before  # untouched
