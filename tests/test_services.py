"""Tests for the echeances.* service registrations."""

from __future__ import annotations

from datetime import date
from unittest.mock import patch

import pytest
import voluptuous as vol
from homeassistant.core import SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.echeances.const import (
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DOMAIN,
    SIGNAL_DATA_CHANGED,
)


@pytest.fixture
async def entry(hass):
    """Create and set up a config entry — services are registered on setup."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={
            CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
            CONF_CHECK_HOUR: 9,
            CONF_REMINDER_DAYS: [30, 7],
        },
        title="Échéances",
    )
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


@pytest.fixture
def store(hass, entry):
    return hass.data[DOMAIN][entry.entry_id]["store"]


# ---------- Service registration ---------------------------------------------


class TestRegistration:
    async def test_all_six_services_registered(self, hass, entry) -> None:
        services = hass.services.async_services().get(DOMAIN, {})
        assert set(services.keys()) == {
            "add",
            "update",
            "delete",
            "renew",
            "snooze",
            "test_notification",
        }


# ---------- echeances.add ----------------------------------------------------


class TestAdd:
    async def test_minimal(self, hass, entry, store) -> None:
        response = await hass.services.async_call(
            DOMAIN,
            "add",
            {"name": "Nouvelle", "due_date": "2027-06-01"},
            blocking=True,
            return_response=True,
        )
        assert "id" in response
        echeance = response["echeance"]
        assert echeance["name"] == "Nouvelle"
        assert echeance["due_date"] == "2027-06-01"
        assert echeance["recurrence"] is None

        # Persisted in Store
        items = await store.async_list()
        assert len(items) == 1
        assert items[0].name == "Nouvelle"

    async def test_with_recurrence(self, hass, entry, store) -> None:
        response = await hass.services.async_call(
            DOMAIN,
            "add",
            {
                "name": "Assurance",
                "due_date": "2027-06-01",
                "category": "Assurance",
                "amount": 420.5,
                "note": "yearly",
                "recurrence_value": 1,
                "recurrence_unit": "years",
            },
            blocking=True,
            return_response=True,
        )
        assert response["echeance"]["recurrence"] == {"value": 1, "unit": "years"}
        items = await store.async_list()
        assert items[0].amount == 420.5
        assert items[0].category == "Assurance"

    async def test_rejects_empty_name(self, hass, entry) -> None:
        with pytest.raises((ServiceValidationError, vol.Invalid)):
            await hass.services.async_call(
                DOMAIN,
                "add",
                {"name": "", "due_date": "2027-06-01"},
                blocking=True,
                return_response=True,
            )

    async def test_rejects_recurrence_value_without_unit(self, hass, entry) -> None:
        with pytest.raises((HomeAssistantError, ServiceValidationError)):
            await hass.services.async_call(
                DOMAIN,
                "add",
                {"name": "X", "due_date": "2027-06-01", "recurrence_value": 1},
                blocking=True,
                return_response=True,
            )

    async def test_rejects_recurrence_unit_without_value(self, hass, entry) -> None:
        with pytest.raises((HomeAssistantError, ServiceValidationError)):
            await hass.services.async_call(
                DOMAIN,
                "add",
                {"name": "X", "due_date": "2027-06-01", "recurrence_unit": "years"},
                blocking=True,
                return_response=True,
            )

    async def test_dispatches_signal(self, hass, entry) -> None:
        with patch(
            "custom_components.echeances.services.async_dispatcher_send"
        ) as mock_dispatch:
            await hass.services.async_call(
                DOMAIN,
                "add",
                {"name": "X", "due_date": "2027-06-01"},
                blocking=True,
                return_response=True,
            )
            mock_dispatch.assert_called_with(hass, SIGNAL_DATA_CHANGED)


# ---------- echeances.update -------------------------------------------------


class TestUpdate:
    async def test_patches_fields(self, hass, entry, store) -> None:
        add_resp = await hass.services.async_call(
            DOMAIN,
            "add",
            {"name": "old", "due_date": "2027-06-01", "amount": 10.0},
            blocking=True,
            return_response=True,
        )
        update_resp = await hass.services.async_call(
            DOMAIN,
            "update",
            {"id": add_resp["id"], "name": "new"},
            blocking=True,
            return_response=True,
        )
        assert update_resp["echeance"]["name"] == "new"
        assert update_resp["echeance"]["amount"] == 10.0  # unchanged

    async def test_unknown_id_raises(self, hass, entry) -> None:
        with pytest.raises(HomeAssistantError):
            await hass.services.async_call(
                DOMAIN,
                "update",
                {"id": "nonexistent", "name": "x"},
                blocking=True,
                return_response=True,
            )


# ---------- echeances.delete -------------------------------------------------


class TestDelete:
    async def test_removes(self, hass, entry, store) -> None:
        add_resp = await hass.services.async_call(
            DOMAIN,
            "add",
            {"name": "X", "due_date": "2027-06-01"},
            blocking=True,
            return_response=True,
        )
        delete_resp = await hass.services.async_call(
            DOMAIN,
            "delete",
            {"id": add_resp["id"]},
            blocking=True,
            return_response=True,
        )
        assert delete_resp == {"success": True}
        assert await store.async_list() == []

    async def test_unknown_id_raises(self, hass, entry) -> None:
        with pytest.raises(HomeAssistantError):
            await hass.services.async_call(
                DOMAIN,
                "delete",
                {"id": "nonexistent"},
                blocking=True,
                return_response=True,
            )


# ---------- echeances.renew --------------------------------------------------


class TestRenew:
    async def test_advances_by_recurrence(self, hass, entry) -> None:
        add_resp = await hass.services.async_call(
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
        renew_resp = await hass.services.async_call(
            DOMAIN,
            "renew",
            {"id": add_resp["id"]},
            blocking=True,
            return_response=True,
        )
        assert renew_resp["echeance"]["due_date"] == "2028-05-15"

    async def test_non_recurrent_raises(self, hass, entry) -> None:
        add_resp = await hass.services.async_call(
            DOMAIN,
            "add",
            {"name": "X", "due_date": "2027-06-01"},
            blocking=True,
            return_response=True,
        )
        with pytest.raises(HomeAssistantError, match="récurrente"):
            await hass.services.async_call(
                DOMAIN,
                "renew",
                {"id": add_resp["id"]},
                blocking=True,
                return_response=True,
            )


# ---------- echeances.snooze -------------------------------------------------


class TestSnooze:
    async def test_defaults_7_days(self, hass, entry) -> None:
        add_resp = await hass.services.async_call(
            DOMAIN,
            "add",
            {"name": "X", "due_date": "2027-06-01"},
            blocking=True,
            return_response=True,
        )
        snooze_resp = await hass.services.async_call(
            DOMAIN,
            "snooze",
            {"id": add_resp["id"]},
            blocking=True,
            return_response=True,
        )
        assert snooze_resp["echeance"]["due_date"] == "2027-06-08"

    async def test_explicit_days(self, hass, entry) -> None:
        add_resp = await hass.services.async_call(
            DOMAIN,
            "add",
            {"name": "X", "due_date": "2027-06-01"},
            blocking=True,
            return_response=True,
        )
        snooze_resp = await hass.services.async_call(
            DOMAIN,
            "snooze",
            {"id": add_resp["id"], "days": 14},
            blocking=True,
            return_response=True,
        )
        assert snooze_resp["echeance"]["due_date"] == "2027-06-15"


# ---------- echeances.test_notification --------------------------------------


class TestTestNotification:
    async def test_returns_sent_true_when_notify_succeeds(
        self, hass, entry
    ) -> None:
        """Phase E: the service now really dispatches to notify.<configured>."""

        async def _fake_notify(call) -> None:
            return None

        hass.services.async_register(
            "notify", "mobile_app_jb_iphone", _fake_notify
        )

        resp = await hass.services.async_call(
            DOMAIN, "test_notification", {},
            blocking=True, return_response=True,
        )
        assert resp == {"sent": True}


# ---------- Service unload ---------------------------------------------------


class TestUnload:
    async def test_services_removed_on_unload(self, hass, entry) -> None:
        await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()
        services = hass.services.async_services().get(DOMAIN, {})
        assert services == {}
