"""Tests for the echeances/* WebSocket API commands."""

from __future__ import annotations

from datetime import date

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.echeances.const import (
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DOMAIN,
    EVENT_UPDATED,
)


@pytest.fixture
async def entry(hass):
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={
            CONF_NOTIFY_SERVICE: "mobile_app_x",
            CONF_CHECK_HOUR: 9,
            CONF_REMINDER_DAYS: [30, 7],
        },
        title="Échéances",
    )
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


# ---------- echeances/list ---------------------------------------------------


class TestList:
    async def test_empty(self, hass, hass_ws_client, entry) -> None:
        client = await hass_ws_client(hass)
        await client.send_json({"id": 1, "type": "echeances/list"})
        resp = await client.receive_json()
        assert resp["success"] is True
        assert resp["result"] == {"echeances": []}

    async def test_sorted_by_due_date(self, hass, hass_ws_client, entry) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        await store.async_add(name="Later", due_date=date(2026, 12, 15))
        await store.async_add(name="Earlier", due_date=date(2026, 11, 20))

        client = await hass_ws_client(hass)
        await client.send_json({"id": 1, "type": "echeances/list"})
        resp = await client.receive_json()

        items = resp["result"]["echeances"]
        assert [e["name"] for e in items] == ["Earlier", "Later"]


# ---------- echeances/create -------------------------------------------------


class TestCreate:
    async def test_minimal(self, hass, hass_ws_client, entry) -> None:
        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/create",
                "name": "Nouvelle",
                "due_date": "2027-06-01",
            }
        )
        resp = await client.receive_json()
        assert resp["success"] is True
        e = resp["result"]["echeance"]
        assert e["name"] == "Nouvelle"
        assert e["due_date"] == "2027-06-01"
        assert e["recurrence"] is None
        assert "id" in e

    async def test_with_recurrence(self, hass, hass_ws_client, entry) -> None:
        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/create",
                "name": "Assurance",
                "due_date": "2027-06-01",
                "category": "Assurance",
                "amount": 420.5,
                "note": "yearly",
                "recurrence": {"value": 1, "unit": "years"},
            }
        )
        resp = await client.receive_json()
        assert resp["success"] is True
        e = resp["result"]["echeance"]
        assert e["recurrence"] == {"value": 1, "unit": "years"}
        assert e["amount"] == 420.5
        assert e["category"] == "Assurance"

    async def test_fires_updated_event(
        self, hass, hass_ws_client, entry
    ) -> None:
        events: list = []
        hass.bus.async_listen(EVENT_UPDATED, lambda ev: events.append(ev.data))

        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/create",
                "name": "X",
                "due_date": "2027-06-01",
            }
        )
        await client.receive_json()
        await hass.async_block_till_done()
        assert len(events) == 1

    async def test_rejects_empty_name(self, hass, hass_ws_client, entry) -> None:
        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/create",
                "name": "",
                "due_date": "2027-06-01",
            }
        )
        resp = await client.receive_json()
        assert resp["success"] is False

    async def test_rejects_invalid_date(
        self, hass, hass_ws_client, entry
    ) -> None:
        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/create",
                "name": "X",
                "due_date": "not-a-date",
            }
        )
        resp = await client.receive_json()
        assert resp["success"] is False


# ---------- echeances/update -------------------------------------------------


class TestUpdate:
    async def test_patches(self, hass, hass_ws_client, entry) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(
            name="old", due_date=date(2027, 6, 1), amount=10.0
        )

        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/update",
                "echeance_id": e.id,
                "name": "new",
            }
        )
        resp = await client.receive_json()
        assert resp["success"] is True
        updated = resp["result"]["echeance"]
        assert updated["name"] == "new"
        assert updated["amount"] == 10.0  # unchanged

    async def test_unknown_id(self, hass, hass_ws_client, entry) -> None:
        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/update",
                "echeance_id": "nonexistent",
                "name": "new",
            }
        )
        resp = await client.receive_json()
        assert resp["success"] is False
        assert resp["error"]["code"] == "not_found"

    async def test_can_clear_amount(self, hass, hass_ws_client, entry) -> None:
        """Passing None explicitly clears an optional field."""
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(
            name="x", due_date=date(2027, 6, 1), amount=10.0
        )

        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/update",
                "echeance_id": e.id,
                "amount": None,
            }
        )
        resp = await client.receive_json()
        assert resp["result"]["echeance"]["amount"] is None


# ---------- echeances/delete -------------------------------------------------


class TestDelete:
    async def test_removes(self, hass, hass_ws_client, entry) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(name="X", due_date=date(2027, 6, 1))

        client = await hass_ws_client(hass)
        await client.send_json(
            {"id": 1, "type": "echeances/delete", "echeance_id": e.id}
        )
        resp = await client.receive_json()
        assert resp["success"] is True
        assert resp["result"] == {"success": True}
        assert await store.async_get(e.id) is None

    async def test_unknown_id(self, hass, hass_ws_client, entry) -> None:
        client = await hass_ws_client(hass)
        await client.send_json(
            {"id": 1, "type": "echeances/delete", "echeance_id": "nope"}
        )
        resp = await client.receive_json()
        assert resp["success"] is False
        assert resp["error"]["code"] == "not_found"


# ---------- echeances/renew --------------------------------------------------


class TestRenew:
    async def test_advances_due_date(self, hass, hass_ws_client, entry) -> None:
        resp_add = await hass.services.async_call(
            DOMAIN,
            "add",
            {
                "name": "CT",
                "due_date": "2026-05-15",
                "recurrence_value": 2,
                "recurrence_unit": "years",
            },
            blocking=True,
            return_response=True,
        )

        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/renew",
                "echeance_id": resp_add["id"],
            }
        )
        resp = await client.receive_json()
        assert resp["success"] is True
        assert resp["result"]["echeance"]["due_date"] == "2028-05-15"

    async def test_non_recurrent_errors(
        self, hass, hass_ws_client, entry
    ) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(name="X", due_date=date(2027, 6, 1))

        client = await hass_ws_client(hass)
        await client.send_json(
            {"id": 1, "type": "echeances/renew", "echeance_id": e.id}
        )
        resp = await client.receive_json()
        assert resp["success"] is False
        assert resp["error"]["code"] == "not_recurrent"


# ---------- echeances/snooze -------------------------------------------------


class TestSnooze:
    async def test_defaults_7_days(self, hass, hass_ws_client, entry) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(name="X", due_date=date(2027, 6, 1))

        client = await hass_ws_client(hass)
        await client.send_json(
            {"id": 1, "type": "echeances/snooze", "echeance_id": e.id}
        )
        resp = await client.receive_json()
        assert resp["success"] is True
        assert resp["result"]["echeance"]["due_date"] == "2027-06-08"

    async def test_explicit_days(self, hass, hass_ws_client, entry) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(name="X", due_date=date(2027, 6, 1))

        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/snooze",
                "echeance_id": e.id,
                "days": 14,
            }
        )
        resp = await client.receive_json()
        assert resp["result"]["echeance"]["due_date"] == "2027-06-15"


# ---------- Mutations all fire EVENT_UPDATED ---------------------------------


class TestEventEmission:
    async def test_update_fires_event(self, hass, hass_ws_client, entry) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(name="X", due_date=date(2027, 6, 1))

        events: list = []
        hass.bus.async_listen(EVENT_UPDATED, lambda ev: events.append(ev.data))

        client = await hass_ws_client(hass)
        await client.send_json(
            {
                "id": 1,
                "type": "echeances/update",
                "echeance_id": e.id,
                "name": "y",
            }
        )
        await client.receive_json()
        await hass.async_block_till_done()
        assert len(events) == 1

    async def test_delete_fires_event(self, hass, hass_ws_client, entry) -> None:
        store = hass.data[DOMAIN][entry.entry_id]["store"]
        e = await store.async_add(name="X", due_date=date(2027, 6, 1))

        events: list = []
        hass.bus.async_listen(EVENT_UPDATED, lambda ev: events.append(ev.data))

        client = await hass_ws_client(hass)
        await client.send_json(
            {"id": 1, "type": "echeances/delete", "echeance_id": e.id}
        )
        await client.receive_json()
        await hass.async_block_till_done()
        assert len(events) == 1
